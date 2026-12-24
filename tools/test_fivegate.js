'use strict';
const assert = require('node:assert/strict');
const W = require('./portal_tiles').load(['journal']);
const { AVFivegate: F, AVJournal: J } = globalThis;
const home = 'journey:shinobi';
const id = key => key === 'shinobi' ? home : home + ':' + key;
const pairs = [['rain','library'], ['sand','bath'], ['kite','caves'], ['ferry','lake'], ['log','bell']];
assert.deepEqual([...F.keys].sort(), ['market', ...pairs.flat(), 'proving'].sort());
const map = key => W.getMap(id(key));
const gates = key => map(key).objs.filter(o => o.act === 'courier_gate');
const marks = new Map();
const entry = gates('shinobi').find(o => o.to === 'market');
assert.deepEqual([entry.x, entry.y], [51, 38]);
const ranked = map('shinobi').objs.find(o=>o.target?.to===AVAnimeJourneys.id('fivegate'));
assert.deepEqual([ranked.x,ranked.y],[50,37]);
assert.notEqual(ranked.target.to,entry.target.to);
assert.equal(entry.name,'Courier Practice');
assert.equal(F.keyOf(ranked.target.to),undefined);
assert.ok(map('shinobi').npcs.some(n => n.x === 50 && n.y === 38));
const back = gates('market').find(o => o.to === 'shinobi');
assert.deepEqual([back.target.x, back.target.y], [51, 39]);

// Every landing must share a walkable component with all interactions.
// Treat NPCs as stationary, even if they can wander away in the game.
for (const key of ['shinobi', ...F.keys]) {
  const m = map(key);
  const sites = m.objs.filter(o => o.act === 'courier_mark');
  assert.equal(sites.length, ['shinobi','market'].includes(key) ? 0 : 1, key);
  if (sites.length) {
    assert.ok(sites[0].uid, key);
    marks.set(key, sites[0].uid);
  }
  const walk = W.reachable({...m, objs: [...m.objs, ...m.npcs.map(n => ({...n, block:true}))]});
  for (const o of [...sites, ...gates(key)]) {
    assert.ok([[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy]) => walk.has(W.key(o.x+dx,o.y+dy))),
      key + ' unreachable ' + (o.to || o.uid));
  }
  for (const door of gates(key)) {
    const {to,x,y} = door.target, dest = map(door.to);
    const label = key + ' to ' + door.to;
    assert.equal(to, id(door.to), label);
    assert.ok(gates(door.to).some(o => o.to === key), label + ' needs a return gate');
    assert.ok(!W.BLOCKING.has(W.get(dest,x,y)) && !dest.warps[W.key(x,y)], label);
    assert.ok(![...dest.objs,...dest.npcs].some(o => o.x === x && o.y === y), label + ' occupied');
    const incoming = gates(door.to).find(o => o.to === key).target;
    assert.ok(walk.has(W.key(incoming.x,incoming.y)), label + ' disconnected arrival');
  }
}
assert.equal(new Set(marks.values()).size, 11);
for (const [inner,outer] of pairs) {
  assert.ok(gates('market').some(o => o.to === inner), inner);
  assert.ok(gates(inner).some(o => o.to === outer), outer);
}
const state = { ws:{ gone:{'survey:gatewatch:deskduel':true} }, quests:{} };
const earned = () => [...marks.values()].filter(uid => state.ws.gone[uid]).length;
const arrive = ({to,x,y}) => ({map:to,x,y});
let here = arrive(entry.target);
// Follow the same goal and waypoint as the HUD, without prescribing a visit order.
for (let step = 0; step < 80 && here.map !== home; step++) {
  const key = here.map.slice(home.length + 1);
  const label = key + ' with ' + earned() + ' marks';
  assert.equal(!!F.lock(state,'market','proving'), earned() < 10, label);
  const p = J.route(J.followed(state,here),here,state);
  assert.ok(p, label + ' needs a waypoint');
  const o = map(key).objs.find(o => o.x === p.x && o.y === p.y);
  if (o?.act === 'courier_mark') {
    assert.ok(!state.ws.gone[o.uid], label + ' repeated mark');
    if (key === 'proving') assert.equal(earned(), 10);
    state.ws.gone[o.uid] = true;
  } else {
    assert.equal(o?.act, 'courier_gate', label);
    assert.ok(!F.lock(state,key,o.to), label + ' routed to locked ' + o.to);
    here = arrive(o.target);
  }
}
assert.equal(earned(), 11);
assert.deepEqual(here, {map:home, x:51, y:39});
console.log('Fivegate landings, journal route, 11 marks and return to Shinobi passed.');

// A countersign is only available to a courier carrying that road's dispatch.
// Side trails are open in either direction, even before the first pickup.
const alternate = {ws:{gone:{}}};
for(const [i,[inner,outer]] of pairs.entries()){
  assert.ok(F.lock(alternate,inner,outer));
  assert.ok(F.message(alternate,outer).blocked);
  const neighbour=pairs[(i+1)%pairs.length][0];
  assert.ok(gates(inner).some(o=>o.to===neighbour));
  assert.equal(F.lock(alternate,inner,neighbour),null);
  assert.equal(F.lock(alternate,neighbour,inner),null);
  alternate.ws.gone[marks.get(inner)]=true;
  assert.equal(F.lock(alternate,inner,outer),null);
  const msg=F.message(alternate,outer);
  assert.equal(new Set(msg.choices).size,2);
  assert.ok(msg.choices.includes(msg.word));
}
assert.ok(F.lock(alternate,'market','proving'));
assert.ok(F.message(alternate,'proving').blocked);
assert.ok(!F.complete(alternate));
assert.ok(F.complete(state));
console.log('Countersigns, alternate roads and final bell passed.');
