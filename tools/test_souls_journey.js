#!/usr/bin/env node
const assert = require('node:assert/strict');
globalThis.window = globalThis;
for (const name of ['data','vs_data','traits','engine','souls_overworld', 'souls_journey','anime_journeys','world']) require('../js/'+name);
const S = AVSoulsJourney, J = AVAnimeJourneys, W = AVWorld, E = AVEngine;
const k = id => 'souls_' + id;
const map = id => J.scenes.get(J.id(k(id)));
const campaign = J.campaigns.find(c=>c.universe==='Souls');
const cards=AVVS.universes.find(u=>u.n==='Souls').tales;
assert.equal(campaign.start,k('cemetery'));
assert.deepEqual(S.scenarios.flatMap(([, , , , , , foes])=>foes),cards,'all fifty fights keep the imported order');
assert.equal(S.raids.length,12);
assert.equal(S.keys.length,31);
const atlas = map('lands'), lands = W.getMap(J.id(atlas.key));
assert(lands.w > 55 && lands.h > 40, 'Lands Between is an explorable regional map, not a travel list');
assert(lands.areaLabels.some(a=>a.name==='Caelid') && lands.areaAt(42,38)==='Caelid');
assert.notEqual(lands.groundArt[W.idx(lands,42,38)],lands.groundArt[W.idx(lands,20,32)],'regions have distinct tile palette');
assert(map('yharnam').fights.some(f=>f.card==='Father Gascoigne'));
assert.equal(map('yharnam').fights.at(-1).card,'Moon Presence');
assert.equal(map('yharnam').fights[0].requires,undefined,'the Cleric Beast is optional');
assert.equal(map('yharnam').fights.find(f=>f.key==='amelia').requires,'gascoigne');
const cleared = new Set();
function route(area, target) {
  return W.getMap(J.id(area.key)).objs.find(o=>o.target?.to===J.id(target));
}
function open(link, area) {
  const obj = route(area,link[3]);
  assert(obj,area.name+' actual route exists');
  return !J.routeStatus(obj,(mapId,key)=>cleared.has(J.scenes.get(mapId).key+':'+key));
}
function links(area) { return area.links.filter(l=>open(l,area)).map(l=>l[3]); }
// Follow every scenario through the DLC and require the exact prior victory for a forward link.
const ordered = S.keys.slice(0,S.scenarios.length+1).map(key=>J.scenes.get(J.id(key)));
for (let i=0;i<ordered.length;i++) {
  const a=ordered[i], next=ordered[i+1];
  assert(a.retryHere && a.bonfire,a.name+' local checkpoint');
  if (i) assert(links(a).includes(ordered[i-1].key),a.name+' return route');
  if (next) assert.equal(links(a).includes(next.key), i===1,a.name+' advance requires the final foe');
  for(const [j,f] of a.fights.entries()) {
    assert.equal(f.requires,j?'fight'+j:undefined);
    if(f.requires) assert(cleared.has(a.key+':'+f.requires));
    cleared.add(a.key+':'+f.key);
  }
  if(next) assert(links(a).includes(next.key));
  const shrine=map('shrine');
  assert.equal(links(shrine).includes(k('lands')),cleared.has(k('kiln')+':fight1'));
  assert(links(shrine).includes(k('yharnam')), 'The Hunt never requires Cinder or an Elden Ring raid');
}
const available = id => links(atlas).includes(k(id));
for (const early of ['stormveil','raya','caelid','volcano']) assert(available(early),'exploration starts nonlinearly');
const win = (area,fight) => cleared.add(k(area)+':fight'+fight);
assert(!available('leyndell'));
win('stormveil',3);
assert(!available('leyndell'), 'one Great Rune is insufficient');
win('raya',2);
assert(available('leyndell'), 'any two offered Great Runes open Leyndell');
assert(!available('mountains') && !available('haligtree') && !available('mohgwyn'));
win('leyndell',2);
assert(available('mountains') && available('haligtree') && available('mohgwyn'));
assert(!available('farum') && !available('erdtree'));
win('mountains',1); assert(available('farum'));
win('farum',1); assert(available('erdtree'));
const mohg=map('mohgwyn');
win('mohgwyn',2); assert(!links(mohg).includes(k('shadow')),'Mohg alone does not open the DLC');
win('caelid',2); assert(links(mohg).includes(k('shadow')),'Mohg and Radahn open the DLC');
const shadow=map('shadow');
assert(links(shadow).includes(k('shadowkeep')) && !links(shadow).includes(k('enir')));
win('shadowkeep',2); assert(links(shadow).includes(k('enir')));
for (const [atlasId,stations] of [['lands',AVSoulsExpeditions.stations],['shadow',AVSoulsExpeditions.shadowStations]]) {
  for (const [id,,,rx,ry] of stations) {
    assert.equal(S.raids.find(r=>r[0]===id)?.[0],id);
    const back=route(map(id),k(atlasId));
    assert.deepEqual(back.target,{to:J.id(k(atlasId)),x:rx,y:ry,dir:'up'},id+' returns to its geographic entrance');
    assert(links(map(id)).includes(k(atlasId)),id+' has an unconditional return');
    assert(map(id).fights.at(-1).rematch,id+' boss can be replayed');
  }
}
assert.equal(map('erdtree').fights.at(-1).title,'Elden Beast');
assert.equal(map('enir').fights.at(-1).card,'Radahn, Consort of Miquella');
const sprites=require('../assets/sprites.json').frames;
let ambushes = 0, invasions = 0;
for (const id of S.keys) {
  const a=J.scenes.get(J.id(id));
  const m=W.getMap(J.id(id));
  assert(m.objs.some(o=>o.act==='field_rest'&&o.key==='lm_campfire'),a.name+' usable rest');
  assert.equal(a.links.every(l=>J.scenes.get(J.id(l[3]))?.campaign.universe==='Souls'),true);
  assert(S.services[id],a.name+' shop/commission data');
  for(const f of a.ambushes || []) {
    ambushes++;
    if (f.card === 'Red Phantoms') invasions++;
    else assert(f.card.startsWith('Hollow '),'an ambush uses an actual Hollow card');
    const pos=W.key(f.x,f.y);
    assert(m.fieldEncounters[pos] === f && !m.warps[pos] && !W.BLOCKING.has(W.get(m,f.x,f.y)),id+' walkable ambush tile');
    assert(!m.objs.some(o=>o.block&&o.x===f.x&&o.y===f.y),id+' ambush is not hidden inside scenery');
    // The encounter is a side path, not a new story gate or a spawn trap.
    assert(!(m.spawn.x===f.x && m.spawn.y===f.y));
    const block=new Set(m.objs.filter(o=>o.block).concat(m.npcs,[f]).map(o=>W.key(o.x,o.y)));
    const visited=new Set([W.key(m.spawn.x,m.spawn.y)]), q=[[m.spawn.x,m.spawn.y]];
    const near=(x,y)=>[[x+1,y],[x-1,y],[x,y+1],[x,y-1]];
    for(let i=0;i<q.length;i++) for(const p of near(...q[i])) {
      const k=W.key(...p); if(!visited.has(k)&&!block.has(k)&&!W.BLOCKING.has(W.get(m,...p))) {visited.add(k);q.push(p);}
    }
    assert(near(f.x,f.y).some(p=>visited.has(W.key(...p))),id+' reachable ambush tile');
    for(const o of m.objs.filter(o=>o.fight||o.target||o.act==='field_rest'))
      assert(near(o.x,o.y).some(p=>visited.has(W.key(...p))),id+' ambush tile does not choke '+o.name);
  }
  for(const f of [...a.fights,...a.ambushes||[]]) {
    const card = E.findCard(f.card);
    assert(card?.u==='Souls' && sprites[f.sprite],a.name+' '+f.card+' uses a valid Souls card and sprite');
    const foe = E.makeEnemy(f,f.level,{isBoss:f.boss});
    assert(foe.hp>0 && foe.sprite===f.sprite && foe.name===(f.name||card.n));
  }
  const rematch = a.fights.find(f=>f.rematch);
  if(rematch) assert.equal(m.objs.find(o=>o.fight===rematch.key).uid,undefined,'repeatable boss remains after a win');
}
assert.equal(ambushes,14); assert.equal(invasions,4);
console.log('Souls: 50 ordered fights, 12 raid gates and returns, Yharnam, and 14 optional field encounters verified.');
