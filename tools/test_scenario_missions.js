#!/usr/bin/env node
/* Universe Mission Boards (js/missions.js over js/scenario_data.js): every portal universe in the export has a board,
 * every enemy is a real card, tactics are real battle rules, rounds and levels follow AVData.MISSIONS, chapters and
 * raids unlock in order, rewards pay once, and no image URL from the export reaches the game.
 * Usage: node tools/test_scenario_missions.js [--sim N]  (--sim runs N AI battles per sampled raid boss round) */
const path = require('path'), assert = require('assert'), fs = require('fs');
globalThis.window = globalThis;
for (const f of ['data', 'vs_data', 'traits', 'engine', 'universe_progression', 'scenario_data', 'scenario_quests', 'missions']) require(path.join(__dirname, '../js/' + f + '.js'));
const D = AVData, E = AVEngine, M = AVMissions, P = AVUniverseProgression, T = D.MISSIONS;

const raw = fs.readFileSync(path.join(__dirname, '../js/scenario_data.js'), 'utf8');
assert(!/https?:\/\//.test(raw), 'no URLs (export image links) in js/scenario_data.js');

const portal = new Set(P.entries.map(e => e.name));
const universes = M.universes();
assert(universes.length >= 20, `boards for ${universes.length} universes`);
let missions = 0, raids = 0, rounds = 0;
for (const u of universes) {
  assert(portal.has(u), `${u} is a portal universe`);
  const b = M.board(u);
  assert(b.chapters.length >= 1, `${u} has chapters`);
  const ids = new Set();
  let prevLevel = 0;
  for (const c of b.chapters) {
    assert(c.missions.length, `${u} chapter ${c.number} has missions`);
    // Quest boards (js/scenario_quests.js) group by story arc instead, and levels climb within each arc.
    if (b.quests) prevLevel = 0;
    else assert(c.missions.filter(m => !m.raid).length <= T.chapterSize, `${u} chapter ${c.number} size`);
    for (const m of c.missions) {
      missions++; if (m.raid) raids++;
      assert(!ids.has(m.id), `${u} ${m.id} unique`); ids.add(m.id);
      assert(m.title && m.enemies.length, `${u} ${m.id} has a title and enemies`);
      for (const n of m.enemies) assert(M.card(u, n), `${u} · ${m.title}: ${n} is a card`);
      for (const k of m.tactics || []) assert(D.MECHANICS[k], `${u} · ${m.title}: tactic ${k}`);
      for (const id of m.requires || []) assert(b.byId.has(id), `${u} · ${m.title}: requires ${id}`);
      assert(m.level >= T.levelMin && m.level <= T.levelMax + T.raidBonus, `${u} · ${m.title}: level ${m.level}`);
      if (!m.raid) { assert(m.level >= prevLevel, `${u} levels climb`); prevLevel = m.level; }
      assert(m.rounds.length >= 1 && m.rounds.length <= Math.ceil(T.maxFoes / 2), `${u} · ${m.title}: ${m.rounds.length} rounds`);
      const foes = m.rounds.flatMap(r => r.foes);
      assert(foes.length <= T.maxFoes, `${u} · ${m.title}: at most ${T.maxFoes} foes`);
      for (const r of m.rounds) assert(r.foes.length >= 1 && r.foes.length <= 3, `${u} · ${m.title}: round size ${r.foes.length}`);
      if (m.raid) {
        const last = m.rounds[m.rounds.length - 1];
        assert(last.boss && last.foes.length === 1, `${u} · ${m.title}: raid ends on the boss alone`);
        const top = Math.max(...m.enemies.map(n => M.card(u, n).t));
        assert.strictEqual(M.card(u, last.foes[0]).t, top, `${u} · ${m.title}: raid boss is the highest tier`);
      }
      rounds += m.rounds.length;
      const r1 = M.reward(m, true), r2 = M.reward(m, false);
      assert(r1.gold > r2.gold && r1.essence > 0 && r2.essence === 0, `${u} · ${m.title}: rewards`);
    }
  }
}

// Unlock order on one board: chapter 2 waits for chapter 1, raids wait for their chapter, rounds then completion.
const b = M.board('7ds'), keys = {};
const ch1 = b.chapters[0], ch2 = b.chapters[1];
assert.strictEqual(M.status(keys, ch2.missions[0]).state, 'locked');
for (const m of ch1.missions) {
  assert.strictEqual(M.status(keys, m).state, 'open', `${m.title} opens`);
  for (let r = 0; r < m.rounds.length; r++) {
    assert.strictEqual(M.roundsWon(keys, m), r);
    const res = M.winRound(keys, m, r);
    assert.strictEqual(res.completed, r === m.rounds.length - 1);
    if (res.completed) assert(res.first);
  }
  assert.strictEqual(M.status(keys, m).state, 'done');
}
assert.strictEqual(M.status(keys, ch2.missions[0]).state, 'open', 'chapter 2 opens after chapter 1');
const again = M.winRound(keys, ch1.missions[0], ch1.missions[0].rounds.length - 1);
assert(again.completed && !again.first, 'replays are not first clears');
const jjk = M.board('Jujutsu Kaisen'), raid = jjk.missions.find(m => m.raid), jkeys = {};
for (const c of jjk.chapters) if (c.number < raid.chapter) for (const m of c.missions) jkeys[M.doneKey(m.id)] = 1;
assert.strictEqual(M.status(jkeys, raid).state, 'locked', 'a raid waits for its chapter');
for (const m of jjk.chapters[raid.chapter - 1].missions) if (!m.raid) jkeys[M.doneKey(m.id)] = 1;
assert.strictEqual(M.status(jkeys, raid).state, 'open', 'the raid opens once its chapter is clear');

// Battles build from every round of every mission.
for (const u of universes) for (const m of M.board(u).missions) for (const r of m.rounds) {
  for (const n of r.foes) {
    const e = E.makeEnemy({ card: M.card(u, n) }, m.level, { hpMult: M.hpMult(m, r), gear: { title: null, arm: null, pet: null } });
    assert(e && e.maxHp > 0 && e.moves && Object.keys(e.moves).length, `${u} · ${m.title}: ${n} builds`);
  }
}
const walls = universes.flatMap(u => M.board(u).missions.filter(m => m.raid).flatMap(m => m.rounds.flatMap(r => r.foes)).filter(n => M.blocksPhysical(M.card(u, n))));
console.log(`missions ok: ${missions} missions (${raids} raids, ${rounds} rounds) in ${universes.length} universes; raid foes that shrug off physical hits: ${[...new Set(walls)].join(', ') || 'none'}`);
console.log(`skipped from the export: ${JSON.stringify(M.skipped.universes)}; tactics with no rule yet: ${JSON.stringify(M.skipped.tactics)}`);

// Optional balance check: a level-matched three-fighter party against sampled raid boss rounds.
const simAt = process.argv.indexOf('--sim');
if (simAt > 0) {
  const N = +(process.argv[simAt + 1] || 20);
  E.seed(7);
  const party = [{ name: 'Hero', cls: 'FIGHTER', element: 'FIRE' }, { name: 'Kaede', cls: 'SWORDSMAN', element: 'SWORD' }, { name: 'Mira', cls: 'MAGE', element: 'ICE' }];
  const fight = (m, r, lv) => {
    const boost = M.raidBoost(m, r), level = E.zoneLevel(m.level, lv, r.boss) + (boost ? boost.levels : 0);
    const pu = party.map(p => E.makeUnit(E.createCharacter({ ...p, level: lv }), 'party'));
    const tier = n => M.card(m.universe, n).t;
    let lead = -1; if (r.boss) r.foes.forEach((n, i) => { if (lead < 0 || tier(n) >= tier(r.foes[lead])) lead = i; });
    const eu = r.foes.map((n, i) => E.makeEnemy({ card: M.card(m.universe, n) }, level, { isBoss: i === lead, hpMult: M.hpMult(m, r), mechanics: i === lead ? (m.tactics || []) : [], gear: { title: null, arm: null, pet: null } }));
    if (boost) E.applyFormat(eu[lead], { atk: boost.atk, def: boost.def });
    const B = E.newBattle(pu, eu);
    for (let g = 0; !B.over && g < 3000; g++) {
      const t = E.nextTurn(B);
      if (!t || B.over || t.skipped) continue;
      for (let k = 0; k < 4 && !B.over; k++) {
        const c = E.aiChoose(B, t.unit), res = E.act(B, t.unit, c.action, c.target);
        if (!res.ok) { E.act(B, t.unit, 'block'); break; }
        if (!res.keepTurn) break;
      }
    }
    return B.winner === 'party';
  };
  const sample = [['7ds', 0], ['Dragon Ball Z', 0], ['Naruto', 0], ['Jujutsu Kaisen', 'raid'], ['That Time I Got Reincarnated as a Slime', 'raid'], ['YuYu Hakusho', 'raid'], ['7ds', 'raid'], ['Death Note', 'raid'], ['Full Metal Alchemist', 'raid'], ['Bleach', 20], ['Souls', 30]];
  for (const [u, which] of sample) {
    const bd = M.board(u), m = which === 'raid' ? bd.missions.find(x => x.raid) : bd.missions[which];
    const lv = m.level;
    const out = m.rounds.map(r => { let w = 0; for (let i = 0; i < N; i++) w += fight(m, r, lv); return `${r.boss ? 'boss' : 'round'} ${Math.round(100 * w / N)}%`; });
    console.log(`${u.padEnd(40)} ${m.title.slice(0, 34).padEnd(34)} Lv ${String(m.level).padStart(2)} party Lv ${lv}: ${out.join(' · ')}`);
  }
}

// Every board is themed to its universe's story (board name, NPC, words, emblem, colours) and none is generic.
{
  const names = new Set();
  for (const u of M.universes()) {
    const th = M.theme(u);
    assert.ok(T.themes[u], `${u} has its own board theme`);
    for (const k of ['board', 'captain', 'tagline', 'chapter', 'mission', 'raid', 'emblem']) assert.ok(th[k] && typeof th[k] === 'string', `${u} theme ${k}`);
    assert.ok(!/database/i.test(Object.values(th).join(' ')), `${u} theme names no database`);
    assert.ok(th.colors.length === 3 && th.colors.every(c => /^#[0-9a-f]{6}$/i.test(c)), `${u} theme colours`);
    assert.ok(!names.has(th.board), `${u} board name is unique`); names.add(th.board);
  }
}
