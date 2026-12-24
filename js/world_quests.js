/* World quests: the rules for one quest in every portal universe. Pure (runs in Node): content is js/world_quest_data.js,
 * landmark art is js/world_quest_props.js, and js/game.js shows it all.
 *  - registers the quests with AVWillowmere, so accepting, reporting and saving work as they do for town quests
 *  - place(map) adds a universe's people, landmark and quest sites to the finished map, without moving anything on it
 *  - route() finds the way to a quest target through doors, links, ferries and portals, and names a fight that blocks it
 * A quest's save is { visited: [], done, picks?: { step: key }, rounds?: { step: roundsWon } }; the last two are new and optional.
 * Godot: a WorldQuests autoload. `place` runs once after a region scene loads; `stages` picks a landmark's child scene. */
(function (root) {
  'use strict';
  const { worlds } = root.AVWorldQuestData, WQ = root.AVWillowmere;
  const AJ = root.AVAnimeJourneys, PK = root.AVPokemonRegion, CF = root.AVCrystalfront, SH = root.AVShinobi, WM = root.AVWallMaria, DW = root.AVDigital;
  const npcId = (world, who) => `wq:${world.id}:${who}`;
  const byUniverse = new Map(worlds.map(w => [w.universe, w])), byId = new Map(worlds.map(w => [w.id, w]));

  // ------------------------------------------------------------------ register the quests
  function step(world, s, i) {
    const o = { ...s, after: s.after || (i ? [i - 1] : []) };
    if (s.kind === 'talk') {
      const p = world.people[s.who];
      Object.assign(o, { npc: npcId(world, s.who), map: p.map, npcX: p.x, npcY: p.y });
    }
    return o;
  }
  for (const w of worlds) {
    // Souls has no giver: its quest starts and ends at a stone. The hidden entry keeps every lookup by giver working.
    const g = w.giver || { name: w.start.label, map: w.start.map, x: w.start.x, y: w.start.y, hidden: true };
    WQ.givers[npcId(w, 'giver')] = { npc: npcId(w, 'giver'), name: g.name, map: g.map, x: g.x, y: g.y, sprite: g.sprite, lines: g.idle, universe: w.universe, hidden: !!g.hidden };
    const quest = {
      name: w.name, giver: npcId(w, 'giver'), universe: w.universe, requires: [], start: w.start, closing: w.closing,
      dialogue: [w.offer, w.remind, w.thanks], accept: w.accept, report: w.report,
      thanksVariants: w.thanksVariants, reward: w.reward, rewardVariants: w.rewardVariants,
      objectives: w.steps.map((s, i) => step(w, s, i)),
    };
    WQ.quests[w.id] = quest;
    WQ.entries.push([w.id, quest]);
  }

  // ------------------------------------------------------------------ answers that are remembered
  const matches = (v, state) => !!state?.visited.includes(v.step) && (v.pick == null || state.picks?.[v.step] === v.pick);
  /** A step with the fields its variants replace, given the answers in this save. */
  function resolve(objective, state) {
    return Object.assign({}, objective, ...(objective.variants || []).filter(v => matches(v, state)));
  }
  const thanks = (quest, state) => quest.thanksVariants?.find(v => matches(v, state))?.text || quest.dialogue[2];
  const reward = (quest, state) => quest.rewardVariants?.find(v => matches(v, state))?.reward || quest.reward;
  const choose = (state, index, key) => { if (key) (state.picks ??= {})[index] = key; };

  /** What finishing step `index` teaches: [[foe name, [elements it is weak to]]]. True facts only (tested against D.ELEMENTS). */
  function lessons(quest, state, index) {
    const out = quest.objectives[index].knows ? [quest.objectives[index].knows] : [];
    for (const o of quest.objectives) for (const v of o.variants || []) {
      if (v.known && v.step === index && matches(v, state)) out.push([(v.rounds || o.rounds).flat()[0].name, v.known]);
    }
    return out;
  }
  /** Write those lessons into the affinity log that battles keep (save: affinityLog). Returns them for the message. */
  function learn(quest, state, index, log) {
    const found = lessons(quest, state, index);
    for (const [name, elements] of found) for (const el of elements) (log[name] ??= {})[el] = 'weak';
    return found;
  }
  /** Lessons from this quest about the foes in one round. */
  function known(quest, state, foes) {
    const names = new Set(foes.map(f => f.name));
    return state.visited.flatMap(i => lessons(quest, state, i)).filter(([name]) => names.has(name));
  }

  // ------------------------------------------------------------------ fights
  const roundsWon = (state, index) => state?.rounds?.[index] || 0;
  /** Record a won round. True when that was the last one, so the step is finished. */
  function winRound(quest, state, index) {
    const total = resolve(quest.objectives[index], state).rounds.length, won = roundsWon(state, index) + 1;
    if (won >= total) return true;
    (state.rounds ??= {})[index] = won;
    return false;
  }
  /** The next round of a quest fight as plain values, ready for AVEngine.makeEnemy. Only the last round's lead has tactics. */
  function round(quest, state, index, E) {
    const o = resolve(quest.objectives[index], state), n = Math.min(roundsWon(state, index), o.rounds.length - 1);
    const last = n === o.rounds.length - 1, foes = o.rounds[n].map((f, i) => ({ ...f, mechanics: last && !i ? o.mechanics || [] : [] }));
    if (o.shuffle) for (let i = foes.length - 1; i > 0; i--) { const j = E.randInt(0, i); [foes[i], foes[j]] = [foes[j], foes[i]]; }
    return { step: o, number: n, total: o.rounds.length, last, foes, text: n ? o.between[n - 1] : o.intro };
  }

  /** The units for one round: foes at their own strength for three fighters, scaled down for fewer (`partyScale`). */
  function units(step, foes, level, fighters, E, formats) {
    const scale = step.format === 'duel' ? null : root.AVWorldQuestData.partyScale[fighters]?.[foes.length];
    return foes.map((f, i) => {
      const u = E.makeEnemy(f, level, { hpMult: f.hpMult, mechanics: f.mechanics, gear: { title: null, arm: null, pet: null } });
      if (!i && step.format) E.applyFormat(u, formats[step.format].foe.boss);
      // Only expansion encounters supply this multiplier. Keep ordinary quest and board stats intact.
      if (step.areaAtk != null) E.applyFormat(u, { atk: step.areaAtk });
      return E.applyFormat(u, scale);
    });
  }

  // ------------------------------------------------------------------ where things are
  const REGIONS = [[PK.id, 'Pokemon'], [CF.id, 'League Of Legends'], [SH.id, 'Naruto'], [WM.id, 'Attack On Titan'], [DW.id, 'Digimon']];
  /** The universe a map belongs to, or null in the main world. Rooms count as part of the map they open from. */
  function universeOf(mapId) {
    const outside = root.AVRegionServices?.rooms.get(mapId)?.map || mapId;
    return AJ.scenes.get(outside)?.campaign.universe || REGIONS.find(([id]) => outside === id || outside.startsWith(`${id}:`))?.[1] || null;
  }
  /** Where a party that loses a quest fight wakes up: always inside the same universe. */
  function recovery(universe) {
    const at = {
      Pokemon: [PK.id, PK.clinic.x, PK.clinic.y + 1, 'up', PK.clinic.name],
      'League Of Legends': [CF.id, CF.home.x, CF.home.y, CF.home.dir, 'Azure Nexus'],
      'Attack On Titan': [WM.id, WM.infirmary.x, WM.infirmary.y, WM.infirmary.dir, WM.infirmary.name],
      Digimon: [DW.id, DW.clinic.x, DW.clinic.y, DW.clinic.dir, DW.clinic.name],
      Naruto: [SH.id, 42, 38, 'up', 'door of Ichiraku Ramen'],
    }[universe];
    if (at) return { map: at[0], x: at[1], y: at[2], dir: at[3], name: at[4] };
    const { start } = AJ.campaigns.find(c => c.universe === universe), warp = AJ.warp(start);
    return { map: warp.to, x: warp.x, y: warp.y, dir: warp.dir, name: AJ.scenes.get(warp.to).name };
  }
  const seenKey = universe => `wq-seen:${universe}`;
  /** Has the player been to this universe? Old saves count as "yes" once a quest or a fight there is on record. */
  const visited = (universe, state) => !!(state.ws?.keys?.[seenKey(universe)] || state.quests?.[byUniverse.get(universe).id]);

  // ------------------------------------------------------------------ placing it on the map
  /* Landmark stage by quest id: 0 before, 1 while the quest is open, 2 after. Derived from the save by refresh(); it only
   * lives here because maps are built once and shared. */
  const stages = {};
  const stageOf = (world, state) => state.quests?.[world.id] ? state.quests[world.id].done ? 2 : 1 : 0;
  const landmarkKey = world => `wl_${world.id}_${stages[world.id] || 0}`;
  const placed = new Map(); // quest id -> landmark object, for refresh()

  function place(m, reachable) {
    if (m.worldQuestsPlaced) return m;
    const mine = worlds.filter(w => [w.landmark, w.giver, w.start, ...w.steps, ...Object.values(w.people || {}), ...w.look].some(o => o?.map === m.id));
    if (!mine.length) return m;
    m.worldQuestsPlaced = true;
    m.paving ??= root.AVWorldQuestData.paving[m.id.replace('journey:anime:', '')];
    m.willowmereSites ??= [];
    for (const w of mine) {
      const quest = WQ.quests[w.id];
      const add = (who, p) => m.npcs.push({
        id: npcId(w, who), x: p.x, y: p.y, home: { x: p.x, y: p.y }, key: p.sprite, name: p.name, lines: p.idle, wander: 0, wq: w.id,
        ...(who === 'giver' && { quest: quest.giver }),
      });
      if (w.giver?.map === m.id) add('giver', w.giver);
      for (const [who, p] of Object.entries(w.people || {})) if (p.map === m.id) add(who, p);
      if (w.landmark.map === m.id) {
        const { x, y, name, light, scale } = w.landmark;
        const o = { x, y, key: landmarkKey(w), scale: scale || 3, block: true, light, act: 'examine', examine: `wq:${w.id}`, name, wq: w.id };
        m.objs.push(o); placed.set(w.id, o);
      }
      if (w.start?.map === m.id) m.willowmereSites.push({ id: w.id, index: -1, x: w.start.x, y: w.start.y });
      quest.objectives.forEach((o, index) => { if (o.kind !== 'talk' && o.map === m.id) m.willowmereSites.push({ id: w.id, index, x: o.x, y: o.y }); });
      const open = w.look.some(l => l.map === m.id) && reachable(m);
      w.look.forEach((l, n) => {
        if (l.map !== m.id) return;
        // of the props with that art, the one nearest the landmark that can be walked up to
        const near = o => Math.abs(o.x - w.landmark.x) + Math.abs(o.y - w.landmark.y);
        const prop = m.objs.filter(o => o.key === l.key && !o.act && beside(open, o.x, o.y)).sort((a, b) => near(a) - near(b))[0];
        if (prop) Object.assign(prop, { act: 'examine', examine: `wq:${w.id}:${n}`, name: l.name, wqLook: true });
      });
    }
    return m;
  }
  /** Set every landmark to its look for this save. Returns the objects whose art changed, for the renderers to redraw. */
  function refresh(state) {
    const changed = [];
    for (const w of worlds) {
      stages[w.id] = stageOf(w, state);
      const o = placed.get(w.id), key = landmarkKey(w);
      if (o && o.key !== key) { o.key = key; changed.push(o); }
    }
    return changed;
  }

  // ------------------------------------------------------------------ words
  const PHASES = ['before', 'during', 'after'];
  function examineFor(key, state) {
    const [kind, id, n] = String(key).split(':');
    if (kind !== 'wq') return null;
    const w = byId.get(id), stage = stageOf(w, state);
    return n == null ? w.landmark[PHASES[stage]] : w.look[n][stage === 2 ? 'after' : 'before'];
  }
  /** Has the universe's last boss fallen? */
  function bossBeaten(w, state) {
    if (!w.boss) return false;
    const [area, key] = w.boss, gone = state.ws?.gone || {};
    if (area) return !!gone[AJ.uid(AJ.id(area), key)];
    return { core: () => !!gone[DW.fightUid('core')], siege: () => !!state.crystalfront?.won, titan: () => WM.titans.every(t => gone[WM.titanUid(t.id)]) }[key]();
  }
  /** What a world-quest resident says, or null for anyone else. */
  function linesFor(npc, state) {
    if (!npc.wq) return null;
    const w = byId.get(npc.wq), giver = npc.quest != null, p = giver ? w.giver : w.people[npc.id.split(':')[2]];
    const lines = p[['idle', 'during', 'after'][stageOf(w, state)]];
    return giver && bossBeaten(w, state) ? [w.boss[2], ...lines] : lines;
  }

  /** What a giver says before the offer or the reminder. `declined` counts earlier “Maybe later” answers, so a player who
   *  comes back hears the next idle line. */
  function greeting(w, state, declined = 0) {
    const open = state.quests?.[w.id], news = bossBeaten(w, state) ? [w.boss[2]] : [];
    return [...news, ...(open ? w.giver.during : [w.giver.idle[declined % w.giver.idle.length]])];
  }

  // ------------------------------------------------------------------ the way there
  const STEPS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  const beside = (tiles, x, y) => tiles.has(`${x},${y}`) || STEPS.some(([dx, dy]) => tiles.has(`${x + dx},${y + dy}`));
  const AR = root.AVWorldAreas, WHOLE = new Map();
  const areas = new Map(); // map id -> [{ tiles }], the parts of a map you can walk between without a link
  /** The walkable area around a tile. Foes don't close a road here: the player can beat them. */
  function areaAt(mapId, x, y) {
    if (AR?.byMap.has(mapId)) return WHOLE.get(mapId) || WHOLE.set(mapId, { has: () => true }).get(mapId); // tested to be one connected place
    const W = root.AVWorld, m = W.getMap(mapId), list = areas.get(mapId) || areas.set(mapId, []).get(mapId);
    const hit = list.find(a => a.has(`${x},${y}`)) || list.find(a => beside(a, x, y));
    if (hit) return hit;
    const shut = new Set(m.objs.filter(o => o.block && !o.uid && !/battle|titan|challenge/.test(o.act || '')).map(o => `${o.x},${o.y}`));
    for (const b of m.buildings) for (let by = b.y; by < b.y + b.d; by++) for (let bx = b.x; bx < b.x + b.w; bx++) shut.add(`${bx},${by}`);
    const free = (tx, ty) => tx >= 0 && ty >= 0 && tx < m.w && ty < m.h && !shut.has(`${tx},${ty}`) && !m.warps?.[`${tx},${ty}`] && !W.BLOCKING.has(W.get(m, tx, ty));
    const queue = [[x, y]], area = new Set([`${x},${y}`]);
    for (const [cx, cy] of queue) for (const [dx, dy] of STEPS) {
      const k = `${cx + dx},${cy + dy}`;
      if (!area.has(k) && free(cx + dx, cy + dy)) { area.add(k); queue.push([cx + dx, cy + dy]); }
    }
    list.push(area);
    return area;
  }
  function exits(mapId, area) {
    const known = AR?.exits(mapId); if (known) return known; // expansion areas: read from data, no map is built
    const m = root.AVWorld.getMap(mapId), out = [];
    for (const o of m.objs) {
      const to = o.act === 'courier_gate' || o.act === 'survey_gate' || o.act === 'anime_journey' || o.act === 'region_service_door' || o.act === 'sea_chart' ? o.target : o.act === 'maria_ferry' ? o.destination : null;
      if (to && beside(area, o.x, o.y)) out.push({ x: o.x, y: o.y, label: o.name, to, o });
    }
    for (const [k, to] of Object.entries(m.warps || {})) {
      const [x, y] = k.split(',').map(Number);
      if (to.to === 'world' || /^town:/.test(to.to) || !beside(area, x, y)) continue;
      out.push({ x, y, label: to.to === mapId ? 'Shifting Stair' : `Enter ${root.AVWorld.getMap(to.to).name}`, to });
    }
    return out;
  }
  const cleared = state => (mapId, key) => AR ? AR.cleared(state, mapId, key) : !!state.ws?.gone?.[AJ.uid(mapId, key)];
  /** What stands behind a locked link: a list of places to head for, or null when it is open. A named fight gives one place,
   *  following "beat X first" back to one that can be fought now. A link that counts wins gives every fight that would count. */
  function gate(o, state) {
    const lock = o && AJ.routeStatus(o, cleared(state));
    if (!lock) return null;
    if (lock.hint) return o.guardSet.of.filter(g => !cleared(state)(g.mapId, g.key)).map(g => first(g.mapId, g.key, state, `${lock.remaining} more to win`));
    return [first(lock.mapId, lock.key, state)];
  }
  function first(mapId, key, state, why = 'First beat') {
    for (;;) {
      const fight = AJ.scenes.get(mapId).fights.find(f => f.key === key);
      const before = [].concat(fight.requires || []).find(k => !cleared(state)(mapId, k));
      if (!before) return { map: mapId, x: fight.x, y: fight.y, label: `${why}${why === 'First beat' ? ' ' : ': '}${AJ.fightLabel(fight)}` };
      key = before;
    }
  }
  /** Shortest list of exits from `here` to a target, or null. Locked links count only when `state` is null. */
  function path(here, targets, state) {
    const first = areaAt(here.map, here.x, here.y), queue = [{ map: here.map, area: first, trail: [] }], seen = new Set([first]);
    for (const at of queue) {
      const goal = targets.filter(t => t.map === at.map && beside(at.area, t.x, t.y));
      if (goal.length) return { goal, trail: at.trail };
      for (const exit of exits(at.map, at.area)) {
        if (exit.o?.act === 'courier_gate') {
          if (!root.AVFivegate.keyOf(here.map) && !targets.some(t=>root.AVFivegate.keyOf(t.map))) continue;
          if (root.AVFivegate.lock(state || {},exit.o.from,exit.o.to)) continue;
        }
        if (exit.o?.act === 'survey_gate') {
          // Keep normal campaign routing out of the optional survey branch.
          if (!root.AVGatewatch.keyOf(here.map) && !targets.some(t => root.AVGatewatch.keyOf(t.map))) continue;
          if (root.AVGatewatch.lock(state || {}, exit.o.from, exit.o.to)) continue;
        }
        if (state ? gate(exit.o, state) : exit.o?.returnShortcut) continue;
        const { to } = exit.to, m = exit.to.x == null && root.AVWorld.getMap(to), area = areaAt(to, exit.to.x ?? m.spawn.x, exit.to.y ?? m.spawn.y);
        if (!seen.has(area)) { seen.add(area); queue.push({ map: to, area, trail: [...at.trail, exit] }); }
      }
    }
    return null;
  }
  /** Spots to head for on this map: [{ x, y, label, via }]. `via` is null when a target itself is here. [] if there is no way. */
  function spots(targets, here, state, depth = 0) {
    const open = path(here, targets, state);
    if (open) {
      const [exit] = open.trail;
      return exit ? [{ x: exit.x, y: exit.y, label: exit.label, via: 'exit' }] : open.goal.map(t => ({ ...t, via: t.via || null }));
    }
    const shut = path(here, targets, null)?.trail.map(e => gate(e.o, state)).find(Boolean);
    return shut && depth < 24 ? spots(shut.map(t => ({ ...t, via: 'gate' })), here, state, depth + 1).map(s => s.via === 'gate' ? s : { ...s, label: `${shut.length > 1 ? shut[0].label.split(':')[0] : shut[0].label}: ${s.label}` }) : [];
  }
  /** The door back to the main world, somewhere in this universe. */
  function portalOut(universe) {
    const start = { Pokemon: PK.id, 'League Of Legends': CF.id, Naruto: SH.id, 'Attack On Titan': WM.id, Digimon: DW.id }[universe] ||
      AJ.id(AJ.campaigns.find(c => c.universe === universe).start);
    const gateObject = root.AVWorld.getMap(start).objs.find(o => o.act === 'universePortal');
    return { map: start, x: gateObject.x, y: gateObject.y, label: 'Portal back to Willowmere', via: 'exit' };
  }
  /** Where to walk next, for js/journal.js. Handles every case where the player or the target is in a portal universe. */
  function waypoints(targets, here, state) {
    const mine = universeOf(here.map), local = targets.filter(t => universeOf(t.map) === mine);
    return mine ? spots(local.length ? local : [portalOut(mine)], here, state) : null;
  }

  /** The goal to show in a portal universe when the player follows nothing that lies there: its quest, or who has one. */
  function localGoal(state, mapId) {
    const universe = universeOf(mapId), w = byUniverse.get(universe);
    if (!w || !w.giver || state.quests?.[w.id]) return null;
    const { map, x, y, name, role } = w.giver;
    return { id: `meet:${w.id}`, kind: 'side', name, where: root.AVWorld.getMap(map).name, ready: false, step: role, targets: [{ map, x, y, label: role[0].toUpperCase() + role.slice(1) }] };
  }

  root.AVWorldQuests = {
    worlds, byUniverse, byId, resolve, thanks, reward, choose, learn, known, roundsWon, winRound, round, units, greeting,
    universeOf, recovery, seenKey, visited, place, refresh, stageOf, examineFor, linesFor, bossBeaten, waypoints, localGoal,
  };
})(typeof window !== 'undefined' ? window : globalThis);
