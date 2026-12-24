/* World quests: one finishable quest in every portal universe, on maps that keep every tile they had.
 * Runs the pure modules only. The browser half is tools/test_world_quests_browser.cjs. */
'use strict';
const assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const tiles = require('./portal_tiles.js'), balance = require('./world_quest_balance.js');
const W = tiles.load(['journal']), D = AVData, E = AVEngine, WQ = AVWillowmere, WQS = AVWorldQuests, J = AVJournal, AJ = AVAnimeJourneys;
const near = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y), key = o => `${o.x},${o.y}`;
const spriteKeys = new Set(Object.keys(JSON.parse(fs.readFileSync(path.join(__dirname, '../assets/sprites.json'), 'utf8')).frames || {}));
const count = {};
const test = (name, run) => { run(); console.log(`ok  ${name}`); };
const fresh = () => ({ quests: {}, progress: {}, wsStory: null, follow: null, affinityLog: {}, ws: { gone: {}, keys: {}, searched: {} } });

test('every campaign universe has exactly one quest', () => {
  const universes = [...new Set([...AJ.campaigns.map(c => c.universe), 'Pokemon', 'League Of Legends', 'Naruto', 'Attack On Titan', 'Digimon'])];
  assert.deepEqual(WQS.worlds.map(w => w.universe).sort(), universes.sort());
  assert.equal(WQS.worlds.length, 27);
  assert.equal(new Set(WQS.worlds.map(w => w.id)).size, 27);
  assert.equal(new Set(WQS.worlds.map(w => w.name)).size, 27);
});

test('no existing tile, door, cache, fight, link or person moved on any portal map', () => {
  const before = require('./fixtures/portal_tiles.json');
  assert.equal(tiles.ids().length, Object.keys(before).length);
  for (const id of tiles.ids()) assert.equal(tiles.print(W.getMap(id)), before[id], id);
});

test('people, sites and landmarks stand where they can be reached and never on top of each other', () => {
  for (const w of WQS.worlds) {
    const quest = WQ.quests[w.id];
    const placed = [w.giver, w.start, ...Object.values(w.people || {}), ...quest.objectives.filter(o => o.kind !== 'talk')].filter(Boolean);
    const seen = new Map();
    for (const o of placed) {
      const m = W.getMap(o.map), name = `${w.id}: ${o.name || o.label}`;
      assert.ok(!W.BLOCKING.has(W.get(m, o.x, o.y)), `${name} is on open ground`);
      assert.ok(!m.warps[key(o)], `${name} is not on a warp`);
      const other = [...m.objs, ...m.npcs].find(p => p.x === o.x && p.y === o.y && p.wq !== w.id);
      assert.ok(!other, `${name} shares a tile with ${other?.name || other?.key}`);
      const at = `${o.map}|${key(o)}`, twin = seen.get(at);
      // a later step may bring the player back to the same spot, but two open at once must not share one
const waits = (i, on) => quest.objectives[i].after.some(n => n === on || waits(n, on)), index = quest.objectives.indexOf(o);
      const together = a => a !== w.start && !waits(index, quest.objectives.indexOf(a));
      assert.ok(!twin || o.kind && twin.kind && !together(twin), `${name} shares a tile with ${twin?.name || twin?.label}`);
      seen.set(at, o);
    }
    const l = w.landmark, m = W.getMap(l.map), o = m.objs.find(p => p.wq === w.id && p.act === 'examine');
    assert.ok(o && o.x === l.x && o.y === l.y && o.block, `${w.id}: landmark is on its map`);
    assert.ok(W.reachable(m).has(`${l.x},${l.y + 1}`) || [[1, 0], [-1, 0], [0, -1]].some(([dx, dy]) => W.reachable(m).has(`${l.x + dx},${l.y + dy}`)), `${w.id}: landmark can be walked up to`);
    for (const p of m.objs) if (p !== o && p.act && !p.wqLook) assert.ok(near(p, o) > 1, `${w.id}: landmark clear of ${p.name || p.act}`);
    for (const b of m.buildings) assert.ok(!(l.x >= b.x - 1 && l.x <= b.x + b.w && l.y >= b.y && l.y <= b.y + b.d), `${w.id}: landmark clear of ${b.name}`);
    w.look.forEach((_, n) => assert.ok(w.look[n].map && W.getMap(w.look[n].map).objs.some(p => p.examine === `wq:${w.id}:${n}`), `${w.id}: detail ${n} is on its map`));
  }
});

test('blocking landmarks and people cut nothing off', () => {
  for (const id of new Set(WQS.worlds.flatMap(w => [w.landmark.map, w.giver?.map, ...Object.values(w.people || {}).map(p => p.map)]).filter(Boolean))) {
    const m = W.getMap(id), added = [...m.objs, ...m.npcs].filter(o => o.wq);
    const all = W.reachable({ ...m, objs: m.objs.filter(o => !o.wq), npcs: m.npcs.filter(n => !n.wq) }), now = W.reachable(m);
    for (const k of all) if (!added.some(o => key(o) === k)) assert.ok(now.has(k), `${id}: ${k} can still be reached`);
  }
});

test('quest steps, answers, foes, items and rewards are sound', () => {
  const priceOf = item => W.ITEMS[item].price ?? W.ITEMS[item].cost;
  for (const w of WQS.worlds) {
    const quest = WQ.quests[w.id];
    quest.objectives.forEach((o, i) => {
      assert.ok(o.after.every(n => n < i), `${w.id} step ${i}: only waits for earlier steps`);
      assert.ok(o.label && (o.lore || o.kind === 'fight'), `${w.id} step ${i} has words`);
      const choices = o.kind === 'talk' ? o.ask : o.ask?.choices;
      if (choices) {
        assert.ok(choices.length >= 2 && choices.length <= 3 && choices.every(c => c.label && c.reply), `${w.id} step ${i}: 2 or 3 full answers`);
        assert.ok(choices.some(c => c.right), `${w.id} step ${i} can be answered`);
        const picks = choices.filter(c => c.pick).map(c => c.pick);
        assert.equal(new Set(picks).size, picks.length);
      }
      if (o.kind === 'cache') assert.ok(W.ITEMS[o.item] && o.count > 0, `${w.id}: ${o.item}`);
      if (o.kind === 'talk') assert.ok(W.getMap(o.map).npcs.some(n => n.id === o.npc), `${w.id}: ${o.npc}`);
      for (const v of [...(o.variants || []), ...(quest.thanksVariants || []), ...(quest.rewardVariants || [])]) if (v.pick) {
        const from = quest.objectives[v.step], asked = from.kind === 'talk' ? from.ask : from.ask.choices;
        assert.ok(asked.some(c => c.pick === v.pick), `${w.id}: pick ${v.pick} exists`);
      }
      const taught = [o.knows, ...(o.variants || []).filter(v => v.known).map(v => [(v.rounds || o.rounds).flat()[0].name, v.known])].filter(Boolean);
      const foes = quest.objectives.flatMap(s => [s, ...(s.variants || [])]).flatMap(s => (s.rounds || []).flat());
      for (const [name, elements] of taught) {
        assert.ok(foes.some(f => f.name === name), `${w.id}: ${name} is a foe`);
        for (const f of foes.filter(f => f.name === name)) for (const el of elements) assert.ok(D.ELEMENTS[f.element].weak.includes(el), `${name} (${f.element}) is weak to ${el}`);
      }
      for (const s of [o, ...(o.variants || [])]) {
        for (const m of s.mechanics || []) assert.ok(D.MECHANICS[m], `${w.id}: ${m}`);
        if (s.rounds?.length > 1) assert.equal((s.between || o.between).length, s.rounds.length - 1, `${w.id}: a line between rounds`);
        for (const f of (s.rounds || []).flat()) {
          assert.ok(f.card ? E.findCard(f.card) : D.CLASSES[f.cls] && D.ELEMENTS[f.element], `${w.id}: ${f.name || f.card}`);
          if (f.sprite && /^(npc_|cls_)/.test(f.sprite) && spriteKeys.size) assert.ok(spriteKeys.has(f.sprite), `${w.id}: sprite ${f.sprite}`);
        }
      }
    });
    for (const r of [quest.reward, ...(quest.rewardVariants || []).map(v => v.reward)]) {
      const worth = r.gold + Object.entries(r.items || {}).reduce((n, [item, c]) => { assert.ok(W.ITEMS[item], item); return n + (priceOf(item) || 0) * c; }, 0);
      assert.ok(worth > 0 && worth <= 640, `${w.id}: reward is worth ${worth}`);
    }
    for (const part of ['before', 'during', 'after']) assert.ok(w.landmark[part].length, `${w.id}: landmark ${part}`);
    assert.notDeepEqual(w.landmark.before, w.landmark.after);
  }
});

test('at least ten quests have their own shape', () => {
  const shape = w => w.steps.map(s => ({ clue: 'C', cache: 'X', talk: 'T' }[s.kind] || (s.format ? s.format[0].toUpperCase() : s.rounds.length > 1 ? 'R' : 'F')) + (s.optional ? '?' : '') + (s.after ? '&' : '') + ((s.ask?.choices || s.ask || []).some?.(c => c.pick) ? '*' : '')).join('');
  const shapes = WQS.worlds.map(shape);
  assert.ok(new Set(shapes).size >= 10, shapes.join(' '));
  console.log(`      ${new Set(shapes).size} different shapes: ${shapes.join(' ')}`);
});

/** Walk to a goal the way the arrow on the HUD points, beating what blocks the road. Returns how many fights that took. */
function follow(targets, at, state) {
  let fights = 0;
  for (let hops = 0; hops < 60; hops++) {
    const here = { map: at.map, x: at.x, y: at.y }, spots = WQS.waypoints(targets, here, state);
    assert.ok(spots?.length, `a way from ${at.map} ${at.x},${at.y} to ${targets[0].map} ${targets[0].label}`);
    const s = spots.slice().sort((a, b) => near(a, at) - near(b, at))[0], m = W.getMap(at.map);
    assert.ok(s.label, 'the way has a name');
    if (!s.via) { at.x = s.x; at.y = s.y; return fights; }
    if (s.via === 'gate') {
      const f = AJ.scenes.get(at.map).fights.find(f => f.x === s.x && f.y === s.y);
      state.ws.gone[AJ.uid(at.map, f.key)] = 1; fights++; at.x = f.x; at.y = f.y; continue;
    }
    const o = m.objs.find(o => o.x === s.x && o.y === s.y && (o.target || o.destination)), to = o?.target || o?.destination || m.warps[key(s)];
    assert.ok(to, `${at.map}: ${s.label} leads somewhere`);
    const next = W.getMap(to.to); Object.assign(at, { map: to.to, x: to.x ?? next.spawn.x, y: to.y ?? next.spawn.y });
  }
  assert.fail(`lost on the way to ${targets[0].label}`);
}
test('all 27 quests can be finished by following the arrow from the portal, with every answer', () => {
  let most = 0;
  for (const w of WQS.worlds) {
    const quest = WQ.quests[w.id], pickSteps = quest.objectives.map((o, i) => [i, (o.kind === 'talk' ? o.ask : o.ask?.choices)?.filter(c => c.right) || []]).filter(([, c]) => c.length > 1);
    const runs = Math.max(1, ...pickSteps.map(([, c]) => c.length));
    for (let run = 0; run < runs; run++) for (const skip of [false, true]) {
      const state = fresh(), home = WQS.recovery(w.universe), at = { map: home.map, x: home.x, y: home.y }; let blockers = 0;
      if (w.giver) {
        const meet = WQS.localGoal(state, at.map); assert.equal(meet.id, `meet:${w.id}`);
        blockers += follow(meet.targets, at, state); assert.equal(blockers, 0, `${w.id}: its giver can be met without a fight`);
        assert.ok(WQ.available(quest, state.quests) !== false);
      } else blockers += follow([w.start], at, state);
      state.quests[w.id] = { visited: [], done: false };
      const q = state.quests[w.id];
      for (let guard = 0; !WQ.ready(quest, q); guard++) {
        assert.ok(guard < 20, `${w.id} gets stuck at ${q.visited}`);
        let index = quest.objectives.findIndex((o, i) => WQ.open(quest, q, i) && !(skip && o.optional));
        assert.ok(index >= 0, `${w.id}: an open step after ${q.visited}`);
        const o = WQS.resolve(quest.objectives[index], q);
        blockers += follow([{ map: o.map, x: o.x ?? o.npcX, y: o.y ?? o.npcY, label: o.label }], at, state);
        const right = ((o.kind === 'talk' ? o.ask : o.ask?.choices) || []).filter(c => c.right), choice = right[run % right.length];
        if (o.kind === 'fight') for (let n = 0; ; n++) {
          const r = WQS.round(quest, q, index, E); assert.equal(r.number, n); assert.ok(r.text && r.foes.length);
          assert.ok(r.foes.every(f => E.makeEnemy(f, o.level, { hpMult: f.hpMult, mechanics: f.mechanics }).maxHp > 0));
          if (WQS.winRound(quest, q, index)) break;
        }
        q.visited.push(index); if (choice?.pick) WQS.choose(q, index, choice.pick); WQS.learn(quest, q, index, state.affinityLog);
      }
      if (!quest.closing) { blockers += follow([{ ...w.giver, label: w.giver.name }], at, state); assert.ok(WQS.thanks(quest, q)); }
      assert.ok(WQS.reward(quest, q).gold > 0);
      q.done = true; assert.equal(WQS.stageOf(w, state), 2);
      assert.ok(!WQS.localGoal(state, at.map));
      most = Math.max(most, blockers); count[w.id] = blockers;
    }
  }
  console.log(`      story fights on the way: ${Object.entries(count).filter(([, n]) => n).map(([id, n]) => `${id} ${n}`).join(', ')}`);
  assert.ok(most <= 6, `at most six story fights stand in the way (${most})`);
});

test('from the main world the arrow leads to the portal, and the journal lists the quest', () => {
  const state = fresh(); state.quests['heavy-lunch'] = { visited: [], done: false }; state.follow = 'quest:heavy-lunch';
  const here = { map: 'town:0', x: 15, y: 20 }, way = J.route(J.followed(state, here), here, state), P = AVUniverseProgression.PORTAL;
  assert.deepEqual([way.x, way.y], [P.x, P.y]);
  // a quest followed in one universe still points home from another
  const kai = WQS.recovery('Bleach'), out = J.route(J.goals(state, kai).find(g => g.id === 'quest:heavy-lunch'), kai, state);
  assert.ok(out && out.label);
});

test('an old save keeps its place, and is stepped aside only from a tile that is now taken', () => {
  for (const w of WQS.worlds) {
    const m = W.getMap(w.landmark.map), l = w.landmark, spot = W.safeSpot(m, l.x, l.y);
    assert.ok(near(spot, l) >= 1 && near(spot, l) <= 2, `${w.id}: stepped aside`);
    assert.ok(W.reachable(m).has(key(spot)), `${w.id}: onto open ground`);
    for (const k of [...W.reachable(m)].filter((_, i) => i % 37 === 0)) {
      const [x, y] = k.split(',').map(Number);
      if (![...m.objs, ...m.npcs].some(o => o.x === x && o.y === y)) assert.deepEqual(W.safeSpot(m, x, y), { x, y }, `${m.id} ${k}`);
    }
  }
  const marley = Object.values(WQS.byId.get('the-eleventh-lantern').people).find(p => p.x > 60), m = W.getMap(marley.map);
  assert.deepEqual(W.safeSpot(m, marley.x + 1, marley.y), { x: marley.x + 1, y: marley.y }, 'a save across the strait stays there');
});

test('a landmark follows the save and goes back for another save', () => {
  const state = fresh(), w = WQS.byId.get('nine-lamps'), o = W.getMap(w.landmark.map).objs.find(p => p.wq === w.id && p.act);
  WQS.refresh(state); assert.equal(o.key, 'wl_nine-lamps_0');
  state.quests[w.id] = { visited: [], done: false }; assert.deepEqual(WQS.refresh(state), [o]); assert.equal(o.key, 'wl_nine-lamps_1');
  state.quests[w.id].done = true; WQS.refresh(state); assert.equal(o.key, 'wl_nine-lamps_2');
  assert.deepEqual(WQS.examineFor(o.examine, state), w.landmark.after);
  WQS.refresh(fresh()); assert.equal(o.key, 'wl_nine-lamps_0');
});

test('every fight can be won in one go by three, two or one, and its special rule turns up', () => {
  // A new player has not paid the Specialist yet (E.classTier is 1), so the first visit is held to the same mark untrained. At level 15 it is only reported.
  let low = 1, alone = 1; const raw = [];
  for (const w of WQS.worlds) for (const f of balance.fights(w)) {
    const name = `${w.id}: ${f.step.label} ${f.pick || ''}`, own = balance.measure(f, balance.ENTRY, 90, 11, 3, 'trained'), later = balance.measure(f, 15, 60, 11, 3, 'trained');
    assert.ok(own.win >= 0.85, `${name}: three at level ${balance.ENTRY} win ${own.win}`); assert.ok(later.win >= 0.75, `${name}: three at level 15 win ${later.win}`);
    assert.ok(own.rounds <= 8 + 4 * f.step.rounds.length, `${name}: ${own.rounds} rounds`);
    const two = balance.measure(f, balance.ENTRY, 60, 11, 2, 'trained'), one = balance.measure(f, balance.ENTRY, 90, 11, 1, 'trained');
    assert.ok(two.win >= 0.6, `${name}: two win ${two.win}`); if (!f.step.optional) { assert.ok(one.win >= 0.35, `${name}: one wins ${one.win}`); alone = Math.min(alone, one.win); }
    low = Math.min(low, own.win);
    const fresh = balance.measure(f, balance.ENTRY, 90, 11, 3, 'untrained').win; assert.ok(fresh >= 0.85, `${name}: three untrained at level ${balance.ENTRY} win ${fresh}`);
    raw.push([balance.measure(f, 15, 60, 11, 3, 'untrained').win, name.trim()]);
    const rule = (f.step.mechanics || []).find(m => m === 'DAMAGE_CHECK' || m === 'DEATH_BLOW');
    if (rule) {
      const due = rule === 'DAMAGE_CHECK' ? 4 : 5, last = own.runs.filter(logs => logs.length === f.step.rounds.length).map(logs => logs[logs.length - 1]);
      const seen = last.filter(B => B.round >= due).length / last.length;
      assert.ok(seen >= 0.5, `${name}: ${rule} is seen in ${seen}`);
    }
  }
  console.log(`      lowest at level ${balance.ENTRY}: three fighters ${Math.round(low * 100)}%, one fighter ${Math.round(alone * 100)}%`);
  raw.sort((a, b) => a[0] - b[0]); console.log(`      untrained at level 15, lowest: ${raw.slice(0, 3).map(([w, n]) => `${Math.round(w * 100)}% ${n}`).join('; ')}`);
});

test('foes hold back only for fewer than three, and never in a duel', () => {
  const step = WQS.byId.get('the-bell-he-waited-for').steps.find(s => s.kind === 'fight'), hp = (s, n) => WQS.units(s, s.rounds[0], 6, n, E, D.BATTLE_FORMATS)[0].maxHp;
  assert.ok(hp(step, 1) < hp(step, 2) && hp(step, 2) < hp(step, 3));
  const f = step.rounds[0][0]; assert.equal(hp(step, 3), E.makeEnemy(f, 6, { hpMult: f.hpMult, gear: { title: null, arm: null, pet: null } }).maxHp);
  const duel = WQS.byId.get('table-nine').steps.find(s => s.format === 'duel'); assert.equal(hp(duel, 1), hp(duel, 3));
});

test('every line a giver has can be heard', () => {
  for (const w of WQS.worlds.filter(w => w.giver)) {
    const state = fresh(), heard = new Set(), hear = n => WQS.greeting(w, state, n).forEach(l => heard.add(l));
    w.giver.idle.forEach((_, n) => hear(n));
    assert.equal(WQS.greeting(w, state, w.giver.idle.length)[0], w.giver.idle[0], `${w.id}: round again`);
    state.quests[w.id] = { visited: [], done: false }; hear(0);
    if (w.boss) { if (!w.boss[0]) continue; state.ws.gone[AJ.uid(AJ.id(w.boss[0]), w.boss[1])] = 1; const first = WQS.greeting(w, state)[0]; assert.equal(first, w.boss[2], `${w.id}: the news comes first`); }
    state.quests[w.id].done = true; WQS.linesFor({ wq: w.id, quest: w.id, name: w.giver.name }, state)?.forEach(l => heard.add(l));
    for (const l of [...w.giver.idle, ...w.giver.during, ...w.giver.after]) assert.ok(heard.has(l), `${w.id}: “${l}”`);
  }
});

test('a goal followed elsewhere gives way to what is in the universe you are in', () => {
  const state = fresh(), here = { map: 'journey:anime:shibuya', x: 18, y: 18 };
  state.quests['road-watch'] = { visited: [], done: false }; J.follow(state, 'quest:road-watch', { map: 'overworld', x: 1, y: 1 });
  for (const w of WQS.worlds.filter(w => w.giver && !globalThis.AVWorldAreas.worlds.some(a => a.universe === w.universe))) assert.equal(J.followed(state, { map: w.giver.map, x: 18, y: 18 }).id, `meet:${w.id}`, 'where there is no long road, whoever has the quest');
  assert.equal(J.followed(state, here).id, 'road:shibuya', 'an expanded world leads out along its road'); assert.ok(J.goals(state, here).some(g => g.id === 'meet:nine-lamps'), 'and Omasa is still on the list');
  { const s = JSON.parse(JSON.stringify(state)); J.follow(s, 'meet:nine-lamps', here); assert.equal(J.followed(s, here).id, 'meet:nine-lamps', 'and can be picked'); }
  assert.equal(state.follow, 'quest:road-watch', 'the choice is kept');
  assert.equal(J.followed(state, { map: 'overworld', x: 1, y: 1 }).id, 'quest:road-watch');
  J.follow(state, 'quest:road-watch', here); assert.equal(J.followed(state, here).id, 'quest:road-watch', 'picked here, it wins here');
});

test('favourite numbers are spread out', () => {
  const only = { forty: ['Black Clover', 'Persona', 'League Of Legends'], nineteen: ['YuYu Hakusho'] };
  for (const w of WQS.worlds) for (const [word, homes] of Object.entries(only)) if (!homes.includes(w.universe)) assert.ok(!new RegExp(`\\b${word}\\b`, 'i').test(JSON.stringify(w)), `${w.universe} says ${word}`);
});
console.log('World quests: all checks passed');
