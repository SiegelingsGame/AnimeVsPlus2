#!/usr/bin/env node
const assert = require('node:assert/strict');
globalThis.window = globalThis;
for (const name of ['data','vs_data','traits','engine','souls_journey','anime_journeys','world']) require('../js/'+name);
const S = AVSoulsJourney, J = AVAnimeJourneys, W = AVWorld, E = AVEngine;
const k = id => 'souls_' + id;
const map = id => J.scenes.get(J.id(k(id)));
const campaign = J.campaigns.find(c=>c.universe==='Souls');
const cards=AVVS.universes.find(u=>u.n==='Souls').tales;
assert.equal(campaign.start,k('cemetery'));
assert.deepEqual(S.scenarios.flatMap(([, , , , , , foes])=>foes),cards,'all fifty fights keep the imported order');
assert.equal(S.raids.length,12);
assert.equal(S.keys.length,28);
const cleared = new Set();
function open(link, area) {
  const guard = link[6];
  if (!guard) return true;
  return cleared.has(typeof guard === 'string' ? area.key+':'+guard : guard.area+':'+guard.key);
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
  assert.equal(links(shrine).includes(k('stormveil')),cleared.has(k('kiln')+':fight1'));
}
const unlocked = [map('shrine').key];
const visited = new Set(unlocked);
for (let i=0;i<unlocked.length;i++) {
  const a=J.scenes.get(J.id(unlocked[i]));
  const newRaids=()=>a.links.filter(l=>!visited.has(l[3])&&J.scenes.get(J.id(l[3])).soulKind==='Raid');
  const branches=newRaids();
  if(a.soulKind==='Raid') {
    assert(a.retryHere && a.bonfire,a.name+' local grace');
    assert(links(a).includes(k('shrine')),a.name+' hub exit');
    assert(branches.every(l=>!open(l,a)),a.name+' children gated');
    assert(a.fights.at(-1).rematch,a.name+' boss can be replayed');
    for(const f of a.fights) cleared.add(a.key+':'+f.key);
  }
  for(const l of branches.filter(l=>open(l,a))) { visited.add(l[3]);unlocked.push(l[3]); }
}
assert.equal([...visited].filter(x=>J.scenes.get(J.id(x)).soulKind==='Raid').length,12);
assert.equal(map('erdtree').fights.at(-1).title,'Elden Beast');
assert.equal(map('enir').fights.at(-1).card,'Radahn, Consort of Miquella');
const sprites=require('../assets/sprites.json').frames;
for (const id of S.keys) {
  const a=J.scenes.get(J.id(id));
  const m=W.getMap(J.id(id));
  assert(m.objs.some(o=>o.act==='field_rest'&&o.key==='lm_campfire'),a.name+' usable rest');
  assert.equal(a.links.every(l=>J.scenes.get(J.id(l[3]))?.campaign.universe==='Souls'),true);
  assert(S.services[id],a.name+' shop/commission data');
  for(const f of a.fights) {
    const card = E.findCard(f.card);
    assert(card?.u==='Souls' && sprites[f.sprite],a.name+' '+f.card+' uses a valid Souls card and sprite');
    const foe = E.makeEnemy(f,f.level,{isBoss:f.boss});
    assert(foe.hp>0 && foe.sprite===f.sprite && foe.name===(f.name||card.n));
  }
  const rematch = a.fights.find(f=>f.rematch);
  if(rematch) assert.equal(m.objs.find(o=>o.fight===rematch.key).uid,undefined,'repeatable boss remains after a win');
}
console.log('Souls: 50 legacy-order scenario fights, 12 gated raid branches, 28 bonfire/grace maps and real battle units verified.');
