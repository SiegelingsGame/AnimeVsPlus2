#!/usr/bin/env node
/* Independent campaign diagnostic. Run node tools/shinobi_audit.js [sample size].
 * Report both isolated untrained fights and the engine's XP/affinity road model.
 * Lived is a model (rests on retries, no board XP, advances after 12 losses).
 * Its duel party size differs from the picker, so keep isolated figures alongside it. */
'use strict';
const assert = require('node:assert/strict');
const W = require('./portal_tiles.js').load();
const { parties, lived, PARTIES } = require('./area_balance.js');
const { AVWorldAreas: AR, AVMissions: MS, AVOperations: OP } = globalThis;
const w = AR.byUniverse.get('Naruto'), sample = Number(process.argv[2] || 30);
const fresh = () => ({ ws: { keys: {}, gone: {} } });
const board = MS.board('Naruto'), seen = new Set(), fights = [], bosses = new Set();
for (const [area, a] of Object.entries(w.areas)) {
  const id = AR.id(area), m = W.getMap(id);
  assert.ok(m && m.spawn, area);
  for (const f of a.fights) {
    const at = area + '/' + f.key;
    assert(m.objs.some(o => o.fight === f.key), at);
    if (f.mission) {
      const mission = board.byId.get(f.mission), state = fresh();
      assert(mission && !seen.has(f.mission), at);
      seen.add(f.mission);
      assert(!AR.cleared(state, id, f.key));
      for (const first of [true, false]) {
        const done = mission.rounds.map((_, i) => MS.winRound(state.ws.keys, mission, i)).at(-1);
        assert.equal(done.first, first, at);
        assert.equal(MS.reward(mission, first).essence > 0, first);
        assert(AR.cleared(JSON.parse(JSON.stringify(state)), id, f.key), at);
      }
      continue;
    }
    if (f.kind === 'boss') bosses.add(at);
    fights.push({ at, id, f });
  }
  if (!a.operation) continue;
  const { zone: [x, y], target, code } = a.operation;
  const s = fresh();
  assert.equal(OP.cross(s, area, x, y), 'patrol', area);
  OP.resolve(s, area, 'withdraw');
  assert.equal(OP.status(s, area).alert, 1);
  OP.scout(s, area);
  OP.resolve(s, area, code);
  assert.equal(OP.status(s, area).route, 'signal');
  if (a.operation.drop) {
    const sheet = m.objs.find(o => o.act === 'field_orders');
    assert.deepEqual([sheet.x,sheet.y], [a.operation.drop.x,a.operation.drop.y]);
    const revised = fresh(), rng = { pick: xs => xs[0], chance: () => false };
    const corrected = { frostreed: 2, paperlantern: 2, watchbell: 3, quietground: 2, echovault: 3 }[area];
    for (let i = 0; i < 2; i++) {
      if (i) assert(OP.retry(revised, area));
      OP.scout(revised, area);
      OP.findDrop(revised, area);
      assert.notEqual(Number(code), corrected);
      OP.resolve(revised, area, corrected);
      assert.equal(OP.status(revised, area).route, 'signal', area);
      for (let j=0; j<5; j++) if (AR.winRound(revised,id,target)) break;
      const reward = OP.reward(revised,area,rng);
      assert.equal(reward.filter(([kind]) => kind==='arms').length, i ? 0 : 1, area+' corrected arm once');
    }
  }
  const quiet = AR.encounter(s, id, target), loud = fresh();
  OP.resolve(loud, area, 'engage');
  assert.equal(OP.status(loud, area).alert, 2);
  const alarm = AR.encounter(loud, id, target);
  console.log(area, 'patrol', quiet.foes.length, '→', alarm.foes.length, 'foes');
}
console.log('areas, non-board, bosses, board, total:', Object.keys(w.areas).length, fights.length, bosses.size, seen.size, seen.size + fights.length);
assert.equal(seen.size, board.missions.length);
const names = ['plain','wall'];
const road = lived(w, 4, 8, 5, 12, Object.fromEntries(names.map(k => [k, PARTIES[k]])), 'untrained');
let low = 1, floor;
for (const { at, id, f } of fights) {
  const { each, worst } = parties(id, f.key, f.lv, sample, 11, false, 'untrained', names);
  if (each[worst].win < low) { low = each[worst].win; floor = at + ' ' + worst; }
  if (bosses.has(at) || each[worst].win < .8 || names.some(k => road[k][at].tries > 1.5)) {
    console.log(at, ...names.map(k => {
      const r = road[k][at], iso = each[k];
      return k + ' ' + Math.round(100 * iso.win) + '% ' + iso.parts.join('+') + ' rounds, road L' + r.level + ' ' + r.tries + ' tries ' + r.rounds.join('+') + ' rounds';
    }));
  }
}
console.log('Lowest listed-level win rate', floor || 'all', low);
