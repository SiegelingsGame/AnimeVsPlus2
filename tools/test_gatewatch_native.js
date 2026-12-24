'use strict';
const assert = require('node:assert/strict');
const { canTravel, areas } = require('./gatewatch');
const W = require('./portal_tiles').load(['journal']);
const { AVGatewatch:G, AVAnimeJourneys:AJ, AVJournal:J } = globalThis;
const state = { ws:{ gone:{} }, quests:{} }, wins = new Set();
const keys = Object.keys(G.maps);
assert.equal(keys.length,10);
assert.equal(G.total,52);
const marks = [];
for (const key of keys) {
  const map = AJ.id(key), m = W.getMap(map);
  assert.equal(G.keyOf(map),key);
  assert.ok(m.sceneIntro && G.maps[key].note,key+' needs both dispatch and field text');
  if (key==='gatewatch') {
    assert.ok(m.litStreets && m.buildings.length>=4);
    assert.ok(m.groundArt.includes(73) && m.groundArt.includes(74));
    assert.equal(m.objs.find(o=>o.to==='coldwell').key,'survey_red');
    assert.equal(m.objs.find(o=>o.to==='tower').key,'survey_fire');
  }
  if (key==='emberworks') assert.ok(m.tiles.includes(W.K.WATER) && m.waterBiome==='ember');
  if (key==='sandglass') assert.ok(m.objs.some(o=>o.key==='survey_colossus'));
  for (const b of m.buildings) for(let y=b.y;y<b.y+b.d;y++) for(let x=b.x;x<b.x+b.w;x++)
    assert.ok(W.BLOCKING.has(W.get(m,x,y)),key+' building obstructs an old path');
  const here = {map,...m.spawn};
  assert.ok(J.route(J.followed(state,here),here,state),key+' needs an initial waypoint');
  for (const o of m.objs.filter(o=>o.act==='survey_beacon')) {
    assert.equal(o.uid,G.uid(key,o.beacon));
    marks.push([key,o.beacon]);
  }
  for (const door of m.objs.filter(o=>o.act==='survey_gate')) {
    const {to,x,y} = door.target, dest = W.getMap(to);
    assert.ok(dest.objs.some(o=>o.act==='survey_gate' && o.target.to===map),key+' return');
    assert.ok(!W.BLOCKING.has(W.get(dest,x,y)) && !dest.warps[x+','+y],key+' landing');
    assert.ok(![...dest.objs,...dest.npcs].some(o=>o.x===x && o.y===y),key+' occupied arrival');
  }
}
assert.equal(marks.length,G.total);
function parity() {
  assert.equal(G.count(state),wins.size);
  for (const key of keys) for (const e of areas[key].exits)
    assert.equal(!G.lock(state,key,e.to),canTravel(e,wins),key+' to '+e.to+' at '+wins.size);
}
for (const order of [marks,marks.slice().reverse(),marks.slice().sort((a,b)=>a[1].localeCompare(b[1]))]) {
  wins.clear();
  state.ws.gone = {'survey:unknown:extra':true};
  parity();
  for (const [key,b] of order) {
    wins.add(key+'/'+b);
    state.ws.gone[G.uid(key,b)] = true;
    parity();
  }
}
for (const key of keys) {
  const map = AJ.id(key), here = {map,...W.getMap(map).spawn};
  const goal = J.followed(state,here);
  assert.equal(goal.id,'survey-home');
  assert.ok(J.route(goal,here,state),key+' needs a way home');
}
console.log('Gatewatch native arrivals, lock parity, survey flags and journal routes passed.');

// Follow only the HUD recommendation, with no knowledge of the intended gate order.
const plaza = AJ.id('gatewatch');
let here = {map:plaza,...W.getMap(plaza).spawn};
state.ws.gone = {};
for (let step=0; step<180 && here.map!==AJ.id('hunterhq'); step++) {
  const m = W.getMap(here.map), goal = J.followed(state,here);
  const p = J.route(goal,here,state);
  assert.ok(p,here.map+' has no next step at '+G.count(state));
  const o = m.objs.find(o=>o.x===p.x && o.y===p.y);
  if (o?.act==='survey_beacon') {
    assert.ok(!state.ws.gone[o.uid]);
    state.ws.gone[o.uid] = true;
  } else {
    if (o?.act==='survey_gate') assert.equal(G.lock(state,o.from,o.to),null);
    const dest = o?.target || m.warps[p.x+','+p.y];
    assert.ok(dest,here.map+' unexpected waypoint '+JSON.stringify(p));
    here = {map:dest.to,x:dest.x,y:dest.y};
  }
}
assert.equal(G.count(state),G.total);
assert.equal(here.map,AJ.id('hunterhq'));
console.log('Auto-follow reached all signals and returned to HQ.');
