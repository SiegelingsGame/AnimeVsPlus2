#!/usr/bin/env node
const assert = require('node:assert/strict');
globalThis.window = globalThis;
globalThis.AVCustom = { registerSpecies() {} }; // Asset registration is browser-only; use the real scatter logic below.
for (const f of ['data', 'vs_data', 'traits', 'engine', 'region_props', 'universe_progression', 'pokemon_region', 'crystalfront', 'shinobi_region', 'wall_maria', 'digital_world', 'souls_overworld', 'souls_journey', 'anime_journeys', 'region_services', 'world']) require('../js/' + f);
const W = AVWorld, RS = AVRegionServices, AJ = AVAnimeJourneys;
const adjacent = (x, y) => [[x+1,y],[x-1,y],[x,y+1],[x,y-1]];
function reachable(m, start, { skip = new Set(), locks = false } = {}) {
  const block = new Set([...m.objs.filter(o => o.block), ...m.npcs].map(o => W.key(o.x,o.y)));
  for (const b of m.buildings) for (let y=b.y;y<b.y+b.d;y++) for (let x=b.x;x<b.x+b.w;x++)
    if (b.door?.x !== x || b.door?.y !== y) block.add(W.key(x,y));
  const pass = (x,y) => {
    const k = W.key(x,y), t = W.get(m,x,y);
    return !block.has(k) && !skip.has(k) && !W.BLOCKING.has(t) && (!locks || t !== W.K.GATE);
  };
  const queue = [[start.x,start.y]], seen = new Set([W.key(start.x,start.y)]);
  for (let i=0;i<queue.length;i++) {
    const [x,y] = queue[i];
    const warp = m.warps[W.key(x,y)];
    if (warp && warp.to !== m.id) continue;
    const next = warp ? [[warp.x,warp.y]] : adjacent(x,y);
    for (const p of next) {
      const k = W.key(...p);
      if (!seen.has(k) && pass(...p)) { seen.add(k); queue.push(p); }
    }
  }
  return { seen, pass, near: (x,y) => adjacent(x,y).some(p=>seen.has(W.key(...p))) };
}
function state() { return { ws: { keys: {}, gone: {} }, crystalfront: { seals: {} }, pokemonTrainers: {} }; }
assert.equal(new Set([...RS.records.values()].map(r=>r.universe)).size, 26);
for (const [id] of AJ.scenes) assert(RS.records.has(id), id+' must have an Arms shop and commission');
let arms = 0;
for (const [id, r] of RS.records) {
  const m = W.getMap(id), room = W.getMap(r.room);
  assert.equal(room.kind,'interior');
  assert.equal(room.service,id);
  const {x,y,back} = m.serviceDoor;
  const k = W.key(x,y);
  const entry = m.warps[k] || m.objs.find(o=>o.act==='region_service_door')?.target;
  assert.deepEqual(entry, {to:r.room,x:6,y:9,dir:'up'});
  assert.deepEqual(room.warps[W.key(6,10)],back);
  assert.equal(back.to,id);
  const field = reachable(m,m.spawn,{ locks:true });
  assert(field.seen.has(k),id+': walkable storefront');
  assert(field.pass(back.x,back.y),id+': exit lands safely');
  assert(!m.warps[W.key(back.x,back.y)],id+': exit does not warp again');
  const inside = reachable(room,room.spawn);
  assert(inside.near(4,5) && room.npcs.some(n=>n.shop==='regionalArms'&&n.x===4&&n.y===4),id+': counter reachable');
  assert(inside.near(9,6) && room.npcs.some(n=>n.act==='region_service_quest'),id+': steward reachable');
  assert(inside.seen.has('6,10'),id+': door reachable');
  const stock = RS.stock(r,AVVS,AVData);
  assert(stock.length>=5 && stock.every(a=>a.u===r.universe&&a.av!==false),id+': only buyable Arms from this universe');
  for (const slot of ['BASIC','SPECIAL','ULTIMATE']) assert(stock.some(a=>a.k===slot),id+': '+slot);
  arms += stock.length;
  const title = AVEngine.findTitle(r.title), summon = RS.rewardSummon(r, AVEngine);
  assert(title?.u===r.universe && title.av!==false,id+': missing or off-universe title '+r.title);
  assert(summon?.u===r.universe && summon.av!==false,id+': missing or off-universe summon '+(r.summon || r.summonCard));
  if (r.summonCard) assert.equal(summon.fromCard,r.summonCard,id+': generates a persistable card summon');
  const s = state();
  assert(!RS.goal(r,s).done);
  if (!r.target) {
    const cache=m.objs.find(o=>o.act==='region_service_survey');
    assert(cache && field.near(cache.x,cache.y),id+': survey cache reachable');
    s.ws.keys[RS.stateKey(r,'survey')]=true;
  } else if (typeof r.target==='string') {
    const fight=AJ.scenes.get(id).fights.find(f=>f.key===r.target);
    assert(fight,id+': real encounter');
    if (fight.repeat) s.ws.keys[RS.stateKey(r,'battle')]=true;
    else s.ws.gone[AJ.uid(id,r.target)]=true;
  } else {
    const [kind,id] = r.target;
    if (kind==='gone') s.ws.gone[id]=true;
    else if (kind==='seal') s.crystalfront.seals[id]=true;
    else if (kind==='siege') s.crystalfront.won=true;
    else s.pokemonTrainers[id]=true;
  }
  assert(RS.goal(r,s).done,id+': objective recognized on existing saves');
  // An added doorway must not cut off a route, fight, NPC or survey objective.
  if (AJ.scenes.has(id)) {
    const path = reachable(m,m.spawn,{skip:new Set(m.warps[k] ? [k] : [])});
    for (const o of [...m.objs.filter(o=>o.act && o.act!=='region_service_door'), ...m.npcs])
      assert(path.near(o.x,o.y),id+': service entrance does not block '+(o.name||o.key));
  }
}
console.log(`${RS.records.size} explorable maps across 26 universes: door/exit, services, ${arms} stock entries and local rewards checked.`);
