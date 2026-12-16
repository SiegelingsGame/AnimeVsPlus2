#!/usr/bin/env node
const assert=require('node:assert/strict');
globalThis.window=globalThis;
globalThis.AVCustom={registerSpecies(){}};
for(const f of ['data','vs_data','traits','engine','region_props','universe_progression','pokemon_region','crystalfront','shinobi_region','wall_maria','digital_world','souls_overworld','souls_journey','world_operations','anime_journeys','region_services','world']) require('../js/'+f);
const {routes,areas,campaignByArea}=AVWorldOperations,AJ=AVAnimeJourneys,W=AVWorld;
const sprites=require('../assets/sprites.json').frames;
const adjacent=(x,y)=>[[x+1,y],[x-1,y],[x,y+1],[x,y-1]];
const active=AVUniverseProgression.entries.map(e=>e.name);
assert.deepEqual([...routes.keys()].sort(),active.sort(),'All trial universes have Field Operations');
assert(!routes.has('Unbound'));
const stableIds=new Set();
let scenarios=0,raids=0,chapters=0;
for(const [universe,route] of routes){
  let id=AJ.id(route.start),count=0,sc=0,ra=0,previous=null;
  const recovered={};
  const resume=()=>AVWorldOperations.resume(universe,(area,fight)=>cleared(AJ.id(area),fight));
  assert.equal(resume(),route.start);
  function cleared(map,key){return Boolean(recovered[AJ.uid(map,key)]);}
  while(id){
    const scene=AJ.scenes.get(id),map=W.getMap(id);
    assert.equal(AJ.id(resume()),id);
    assert(scene?.worldOperation && scene.retryHere);
    assert.equal(scene.campaign.universe,universe);
    assert(!AJ.campaigns.includes(scene.campaign),'Operations are not substituted for authored portal worlds');
    assert.equal(AJ.warp(scene.key).to,id);
    assert(map.spawn && map.objs.some(o=>o.act==='universePortal'));
    assert(map.npcs.some(n=>n.act==='field_rest'));
    const obstacles=new Set([...map.objs.filter(o=>o.block),...map.npcs].map(o=>W.key(o.x,o.y)));
    const seen=new Set([W.key(map.spawn.x,map.spawn.y)]),queue=[[map.spawn.x,map.spawn.y]];
    for(let i=0;i<queue.length;i++) for(const [x,y] of adjacent(...queue[i])){
      const k=W.key(x,y);
      if(seen.has(k)||obstacles.has(k)||W.BLOCKING.has(W.get(map,x,y))) continue;
      queue.push([x,y]);seen.add(k);
    }
    const near=o=>adjacent(o.x,o.y).some(p=>seen.has(W.key(...p)));
    assert(map.objs.filter(o=>['anime_journey_battle','universePortal','anime_journey'].includes(o.act)).every(near),id+' interaction reachable');
    const back=map.objs.find(o=>o.name?.startsWith('Back to '));
    const firstRaid=previous && scene.operationLane==='raid'&&AJ.scenes.get(previous).operationLane==='scenario';
    assert.equal(back?.target.to,firstRaid?AJ.id(route.start):previous||undefined);
    const raidGate=map.objs.find(o=>o.name==='Raid Dispatch Gate');
    if(scene.operationLane==='scenario'){
      assert(raidGate&&near(raidGate));
      assert.equal(AJ.scenes.get(raidGate.target.to).operationLane,'raid');
      assert.equal(Boolean(AJ.routeStatus(raidGate,cleared)),!previous);
    }
    const onward=map.objs.find(o=>o.name?.startsWith('Open '));
    if(onward) assert(AJ.routeStatus(onward,cleared),id+' gate cannot be walked through early');
    for(const [j,f] of scene.fights.entries()){
      const card=AVWorldOperations.card(f.cardUniverse,f.card);
      assert.equal(card?.u,universe,id+': same-universe encounter '+f.card);
      assert(sprites[f.sprite]);
      const uid=AJ.uid(id,f.key);
      assert(!stableIds.has(uid),uid+' unique');stableIds.add(uid);
      assert.equal(f.requires,scene.fights[j-1]?.key);
      assert.equal(AVEngine.makeEnemy({...f,card},f.level,{isBoss:f.boss}).universe,universe);
      recovered[uid]=true;
      if(scene.operationLane==='raid')ra++;else sc++;
    }
    if(raidGate) assert.equal(AJ.routeStatus(raidGate,cleared),null,'First cleared chapter opens optional raids');
    if(onward) assert.equal(AJ.routeStatus(onward,cleared),null,id+' cleared chapter opens next map');
    else assert(scene.fights.at(-1).boss && scene.operationLane==='raid','Finish at a real in-world raid fight');
    previous=id;id=onward?.target.to;count++;
    assert(count<=route.chapters);
  }
  assert.equal(count,route.chapters);assert.equal(sc,route.scenarios);assert.equal(ra,route.raidTargets);
  scenarios+=sc;raids+=ra;chapters+=count;
}
assert.equal(chapters,campaignByArea.size);
assert.equal(chapters,Object.keys(areas).length);
for(const [,r] of AVRegionServices.records){
 const liaison=W.getMap(r.room).npcs.find(n=>n.act==='world_operations');
 assert.equal(liaison?.universe,r.universe,r.map+' has a local route entrance');
}
console.log(routes.size+' universes, '+chapters+' areas, '+scenarios+' linked scenario battles and '+raids+' raid targets verified.');
