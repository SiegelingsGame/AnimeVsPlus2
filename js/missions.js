/* Universe Mission Boards: the ANIME VS+ scenario export (js/scenario_data.js) as chapters of short missions and raids.
 * Pure rules, no DOM or storage: game.js keeps progress in S.ws.keys and builds the battles.
 * Godot: port as a plain script over the same data (a JSON Resource) and tuning table (AVData.MISSIONS). */
(function (root) {
  'use strict';
  const D = root.AVData, V = root.AVVS, SRC = root.AVScenarioData || { universes: {}, skipped: {} };
  const T = D.MISSIONS;
  const cards = new Map();
  for (const c of (V && V.cards) || []) cards.set(`${c.u}\u0000${c.n}`, c);
  /** The card a mission names: the one from the mission's universe first, else the first card with that name. */
  function card(universe, name) {
    return cards.get(`${universe}\u0000${name}`) || ((V && V.cards) || []).find(c => c.n === name) || null;
  }
  const progressKey = id => `mission:${id}`;   // rounds won in the current attempt
  const doneKey = id => `mission-done:${id}`;  // times cleared

  /** Rounds of a mission: [{ foes: [card names], boss }]. Raids: escorts first, then the boss alone. */
  function rounds(universe, m) {
    const tier = n => (card(universe, n) || { t: 0 }).t;
    if (m.raid && m.enemies.length) {
      let boss = m.enemies[0];
      for (const n of m.enemies) if (tier(n) >= tier(boss)) boss = n;
      const others = m.enemies.filter(n => n !== boss);
      const escorts = others.slice().sort((a, b) => tier(b) - tier(a)).slice(0, 2);
      const ordered = others.filter(n => escorts.includes(n));
      return ordered.length ? [{ foes: ordered, boss: false }, { foes: [boss], boss: true }] : [{ foes: [boss], boss: true }];
    }
    const list = m.enemies;
    const n = Math.min(list.length, T.maxFoes);
    const picked = n === list.length ? list.slice()
      : Array.from({ length: n }, (_, i) => list[Math.round(i * (list.length - 1) / (n - 1))]);
    const count = Math.ceil(picked.length / 2), out = [];
    let at = 0;
    for (let r = 0; r < count; r++) {
      const size = r === 0 ? picked.length - 2 * (count - 1) : 2;
      out.push({ foes: picked.slice(at, at + size), boss: false });
      at += size;
    }
    // A mission with tactics: its strongest final foe carries them.
    if (m.tactics && m.tactics.length) out[out.length - 1].boss = true;
    return out;
  }

  const boards = new Map();
  /** A universe with scenario scenes (js/scenario_quests.js): its board is a quest log. Each story arc is a chapter,
   *  and each scenario is a scene map in the world (`place.scene`) that you clear by beating every foe on it. */
  function questBoard(universe, raw, arcs) {
    const byId = new Map(raw.map(m => [m.id, m])), used = new Set(), chapters = [], missions = [];
    for (const arc of arcs) {
      const ch = { number: chapters.length + 1, name: arc.name, game: arc.game, intro: arc.intro, missions: [] };
      let before = null;
      for (const [id, area, voice, line, level] of arc.quests) {
        const m = byId.get(id);
        if (!m || used.has(id)) continue;
        used.add(id);
        const mission = { ...m, universe, chapter: ch.number, arc: arc.id, level: Math.min(T.levelMax + T.raidBonus, level || T.levelMin),
          rounds: rounds(universe, m), requires: before ? [before] : [],
          place: { area, scene: root.AVScenarioQuests?.at(area).find(q => q.id === id)?.scene || area, voice, line } };
        ch.missions.push(mission);
        missions.push(mission);
        before = id;
      }
      if (ch.missions.length) chapters.push(ch);
    }
    // Scenarios no arc places stay on the board as plain missions in a closing chapter.
    const rest = raw.filter(m => !used.has(m.id));
    if (rest.length) {
      const ch = { number: chapters.length + 1, missions: [] };
      rest.forEach((m, i) => {
        const level = Math.min(T.levelMax, Math.round(T.levelMin + (missions.length + i) * T.levelStep)) + (m.raid ? T.raidBonus : 0);
        const mission = { ...m, universe, chapter: ch.number, level, rounds: rounds(universe, m) };
        ch.missions.push(mission);
        missions.push(mission);
      });
      chapters.push(ch);
    }
    return { universe, quests: true, chapters, missions, byId: new Map(missions.map(m => [m.id, m])) };
  }
  /** The universe's board: { universe, chapters: [{ number, missions }], missions } with each mission's rounds,
   *  base level, chapter and requirements worked out once. */
  function board(universe) {
    if (boards.has(universe)) return boards.get(universe);
    const raw = SRC.universes[universe];
    if (!raw || !raw.length) return null;
    const quests = root.AVScenarioQuests?.universes?.[universe];
    if (quests) {
      const b = questBoard(universe, raw.map(m => quests.titles?.[m.id] ? { ...m, title: quests.titles[m.id] } : m), quests.arcs);
      boards.set(universe, b);
      return b;
    }
    const plain = raw.filter(m => !m.raid), raids = raw.filter(m => m.raid);
    const chapters = [];
    for (let i = 0; i < plain.length; i += T.chapterSize) chapters.push({ number: chapters.length + 1, missions: plain.slice(i, i + T.chapterSize) });
    if (!chapters.length) chapters.push({ number: 1, missions: [] });
    // A raid closes the last chapter that starts at or below its source level.
    for (const r of raids) {
      let ch = chapters[0];
      for (const c of chapters) if (c.missions.length && c.missions[0].lvl <= r.lvl) ch = c;
      ch.missions.push(r);
    }
    const missions = [];
    let index = 0;
    for (const c of chapters) {
      c.missions = c.missions.map(m => {
        const level = Math.min(T.levelMax, Math.round(T.levelMin + index++ * T.levelStep)) + (m.raid ? T.raidBonus : 0);
        const mission = { ...m, universe, chapter: c.number, level: Math.min(T.levelMax + T.raidBonus, level), rounds: rounds(universe, m) };
        missions.push(mission);
        return mission;
      });
      // the chapter's raid waits for the rest of the chapter
      const others = c.missions.filter(m => !m.raid).map(m => m.id);
      for (const m of c.missions) if (m.raid) m.requires = [...new Set([...(m.requires || []), ...others])];
    }
    const b = { universe, chapters, missions, byId: new Map(missions.map(m => [m.id, m])) };
    boards.set(universe, b);
    return b;
  }

  const universes = () => Object.keys(SRC.universes).filter(u => SRC.universes[u].length);
  const isDone = (keys, id) => (keys[doneKey(id)] || 0) > 0;
  const roundsWon = (keys, m) => Math.min(m.rounds.length - 1, Math.max(0, keys[progressKey(m.id)] || 0));
  const chapterDone = (keys, ch) => ch.missions.every(m => isDone(keys, m.id));
  function chapterOpen(keys, b, number) {
    // Quest arcs run side by side: the world itself gates where you can go.
    return b.quests || number === 1 || chapterDone(keys, b.chapters[number - 2]);
  }
  /** 'done' | 'open' | 'locked', with why it is locked. */
  function status(keys, m) {
    const b = board(m.universe);
    if (isDone(keys, m.id)) return { state: 'done' };
    const th = theme(m.universe);
    if (!chapterOpen(keys, b, m.chapter)) return { state: 'locked', why: `Clear ${th.chapter} ${m.chapter - 1} first` };
    const missing = (m.requires || []).filter(id => !isDone(keys, id) && b.byId.has(id));
    if (missing.length && m.place) return { state: 'locked', why: `Finish “${b.byId.get(missing[0]).title}” first` };
    if (missing.length) return { state: 'locked', why: m.raid ? `Clear every other ${th.mission.toLowerCase()} in this ${th.chapter.toLowerCase()} first` : `Clear “${b.byId.get(missing[0]).title}” first` };
    return { state: 'open' };
  }
  function summary(keys, universe) {
    const b = board(universe);
    if (!b) return null;
    const done = b.missions.filter(m => isDone(keys, m.id)).length;
    const chapter = b.chapters.find(c => !chapterDone(keys, c)) || b.chapters[b.chapters.length - 1];
    return { done, total: b.missions.length, quests: !!b.quests, raids: b.missions.filter(m => m.raid).length, chapter: chapter.number, chapters: b.chapters.length };
  }
  /** First-clear reward: gold and Essence of the mission's universe (raids pay raidMult times as much). Repeats pay repeatShare. */
  function reward(m, first) {
    const mult = (m.raid ? T.raidMult : 1) * (first ? 1 : T.repeatShare);
    return {
      gold: Math.round((T.gold.base + T.gold.perLevel * m.level) * mult),
      essence: first ? Math.round((T.essence.base + T.essence.perChapter * (m.chapter - 1)) * (m.raid ? T.raidMult : 1)) : 0,
    };
  }
  /** Record a won round. Returns { roundsLeft, completed, first }. */
  function winRound(keys, m, round) {
    const next = round + 1;
    if (next < m.rounds.length) { keys[progressKey(m.id)] = next; return { roundsLeft: m.rounds.length - next, completed: false, first: false }; }
    const first = !isDone(keys, m.id);
    keys[doneKey(m.id)] = (keys[doneKey(m.id)] || 0) + 1;
    delete keys[progressKey(m.id)];
    return { roundsLeft: 0, completed: true, first };
  }
  /** The next quest in a finished quest's arc, or null (only on quest boards). */
  function nextQuest(m) {
    const ch = m.place && board(m.universe).chapters[m.chapter - 1];
    return ch ? ch.missions[ch.missions.indexOf(m) + 1] || null : null;
  }
  const hpMult = (m, r) => (r.boss && m.raid ? T.raidBossHp : r.boss && r.foes.length === 1 ? T.bossHp : T.hpMult[Math.min(r.foes.length, T.hpMult.length - 1)]);
  /** Level and stat boost for a raid's boss round (AVData.MISSIONS.raidBoss); null for every other round. */
  const raidBoost = (m, r) => (m.raid && r.boss ? T.raidBoss : null);
  /** The board's story theme for a universe (name, NPC, chapter/mission/raid words, emblem, colours). */
  const theme = universe => ({ ...T.defaultTheme, ...(T.themes[universe] || {}) });
  /** Does this foe shrug off physical hits (absorbs, immune to or repels PHYSICAL)? Alex's rule: bring Move Arms. */
  function blocksPhysical(c) {
    return !!c && ['ab', 'im', 'rp'].some(k => (c[k] || []).includes('PHYSICAL'));
  }

  root.AVMissions = { card, rounds, board, universes, status, summary, reward, winRound, roundsWon, isDone, chapterOpen,
    hpMult, raidBoost, blocksPhysical, theme, nextQuest, progressKey, doneKey, skipped: SRC.skipped, source: SRC.source };
})(typeof window !== 'undefined' ? window : globalThis);
