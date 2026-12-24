'use strict';
const assert = require('node:assert/strict');
const W = require('./portal_tiles.js').load();
const { AVOperations: O, AVWorldAreas: A, AVMissions: M, AVEngine: E } = globalThis;
const world = O.world, hub = world.areas.fivegate;
const fresh = () => ({ ws: { keys: {}, gone: {} } });
const rng = { chance: () => true, pick: xs => xs[0] };
const old = require('./fixtures/save_before_areas.json');
const reload = s => JSON.parse(JSON.stringify(s));
const entry = W.getMap(AVShinobi.id), door = entry.objs.find(o => o.areaDoor);
assert.equal(door.target.to, A.id('fivegate'));
assert.equal(entry.objs.filter(o=>o.x===door.x && o.y===door.y).length,1);
assert.deepEqual(A.count(world),{areas:14,fights:60,posts:44,boardOnly:0});
// Returning via a shortcut requires the clear at its far end. Tracking the
// far end before that clear must route via the ordinary gate instead.
const journal = globalThis.AVJournal || (require('../js/journal.js'),globalThis.AVJournal);
for (const [area,key] of A.fightsOf(world)) {
  const state={...fresh(),progress:{},quests:{},follow:'area:'+A.id(area)+'|'+key};
  const here={map:entry.id,...entry.spawn};
  const goal=journal.goals(state,here).find(g=>g.id===state.follow);
  const [way]=AVWorldQuests.waypoints(goal.targets,here,state);
  assert.deepEqual([way.x,way.y],[door.x,door.y],area+'/'+key);
}
const win = (s,k,t) => {
  const id=A.id(k);
  for(let n=0;n<6;n++) if(A.winRound(s,id,t)) return;
  assert.fail(k+' did not finish');
};
for (let s of [fresh(),reload(old)]) {
  const earned=[];
  for (const [k,t] of [...world.road,['echovault','seal']]) {
    const a=world.areas[k], id=A.id(k), m=W.getMap(id);
    const {zone:[x,y],code,rank}=a.operation;
    const from=a.exits[0].to, edge=world.areas[from].exits.find(e=>e.to===k);
    assert(!edge.bar || A.barOpen(s,from,edge.bar),k);
    for (const b of hub.bars.filter(b=>b.by[0]===k)) assert(!A.barOpen(s,'fivegate',b.key));
    for(let i=-2;i<=2;i++) assert(!W.BLOCKING.has(W.get(m,x+i,y)));
    const loud=reload(s);
    assert.equal(O.cross(loud,k,x,y),'patrol');
    O.resolve(loud,k,'withdraw');
    assert.equal(O.status(loud,k).alert,1);
    O.scout(loud,k);
    O.resolve(loud,k,Number(code)%3+1);
    assert.equal(O.status(loud,k).alert,2);
    assert.equal(A.encounter(loud,id,t).foes.length,A.encounter(s,id,t).foes.length+1);
    assert(O.scout(loud,k));
    assert.equal(O.cross(loud,k,x+3,y),'flank');
    assert.equal(O.status(loud,k).alert,0);
    O.scout(s,k);
    O.resolve(s,k,code);
    assert.equal(O.status(s,k).route,'signal');
    assert.deepEqual(O.reward(s,k,rng),[]);
    win(s,k,t);
    earned.push(...O.reward(s,k,rng));
    assert.deepEqual(O.reward(s,k,rng),[]);
    s=reload(s);
    assert(A.isGone(s,A.uid(k,t)));
    for(const b of hub.bars.filter(b=>b.by[0]===k)) assert(A.barOpen(s,'fivegate',b.key));
    if(['A','S'].includes(rank)) {
      assert(O.retry(s,k));
      assert(!O.retry(s,k));
      assert(!A.isGone(s,A.uid(k,t)) && A.cleared(s,id,t));
      O.cross(s,k,x-3,y);
      win(s,k,t);
      assert.deepEqual(O.reward(s,k,rng).map(d=>d[0]),['arms']);
      assert.equal(O.status(s,k).runs,2);
    } else assert(!O.retry(s,k));
  }
  assert(A.dawn(s,world));
  assert.equal(O.decoded(s),13);
  assert(earned.some(([,name])=>name==='Aoda'));
  for(const [kind,n] of earned) assert.equal(({titles:E.findTitle,pets:E.findPet,arms:E.findArm})[kind](n).u,'Naruto');
}
for(const mission of M.board('Naruto').byId.values()) {
  const post=A.placeOf(mission.id);
  for(const order of [['board','field'],['field','board']]) {
    const s=fresh();
    for(const [i,source] of order.entries()) {
      const m=source==='field'?M.board('Naruto').byId.get(A.byMap.get(post.mapId).area.fights.find(f=>f.key===post.key).mission):mission;
      const r=m.rounds.map((_,j)=>M.winRound(s.ws.keys,m,j)).at(-1);
      assert.equal(r.first,!i);
      assert.equal(M.reward(m,r.first).essence>0,!i);
      assert(A.cleared(s,post.mapId,post.key) && M.isDone(s.ws.keys,m.id));
    }
  }
}
console.log('Fresh and legacy patrols, rank gates, alerts, repeats, gear and 44 two-way board clears passed.');
// Picking up revised orders after the ordinary signal cannot mint a bonus.
{
  const s=fresh(), key='frostreed', {target,code}=world.areas[key].operation;
  O.scout(s,key); O.resolve(s,key,code); O.findDrop(s,key);
  win(s,key,target);
  assert.deepEqual(O.reward(s,key,{chance:()=>false,pick:xs=>xs[0]}),[]);
}
