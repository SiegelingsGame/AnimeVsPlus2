'use strict';
const assert = require('node:assert/strict');
require('./portal_tiles').load(['site_scenes','sister_scenes','unbound','companion_arcs']);
const A = AVArcs, U = AVUnbound;
const cases = {
  tessa:[{focusGains:{}},{}], kaede:[{resolveGains:{}},{}], brakk:[{taken:1},{taken:1}],
  lumi:[{healed:1,focusGains:{}},{}], riko:[{focusGains:{}},{focusGains:{}}],
  garrow:[{dealt:1},{summons:1}], vex:[{dealt:1},{}], onimaru:[{taken:1,focusGains:{}},{}],
  seren:[{dealt:1,focusGains:{}},{}]
};
const unit = (charId,x) => ({charId, side:'party', dead:false, ...x, stats:{summons:0,...x}});
const endings = new Set(), temptations = new Set();
for (const [id,[member,leader]] of Object.entries(cases)) {
  const s = {roster:[], heroId:'h', ws:{keys:{}},progress:{}};
  assert.equal(A.view(s,id),null); assert(!A.start(s,id));
  s.roster.push({id:'r',name:id,recruitId:id});
  const units = [unit('h',leader),unit('r',member)];
  assert.equal(A.list(s).length,1); temptations.add(A.view(s,id).temptation);
  assert.deepEqual(A.battle(s,units,true),[]);
  assert(A.start(s,id)); assert(!A.start(s,id));
  assert(!A.respond(s,id,0)); assert(!A.view(s,id).done);
  for (const [team,win] of [[units,false],[units.slice(0,1),true],[[unit('h',{}),unit('r',{})],true]]) assert.deepEqual(A.battle(s,team,win),[]);
  if (id === 'vex') assert.deepEqual(A.battle(s,[...units,unit('x',{summons:1})],true),[]);
  assert.equal(A.battle(s,units,true).length,1); assert.deepEqual(A.battle(s,units,true),[]);
  assert(A.view(s,id).done); assert(!A.respond(s,id,1));
  U.remember(s,'letter'); const letter = A.view(s,id).lines;
  U.remember(s,'campaign:chair'); assert.notDeepEqual(letter,A.view(s,id).lines);
  U.remember(s,'come'); for (const r of AVData.REGIONS) s.progress[r.id]=r.stages.length;
  assert(!A.respond(s,id,2));
  for (const n of [0,1]) {
    const copy = structuredClone(s);
    if (n) U.remember(copy,'home');
    assert(A.respond(copy,id,n)); assert(!A.respond(copy,id,1-n));
    U.remember(copy,'home');
    const v = A.view(JSON.parse(JSON.stringify(copy)),id);
    assert.equal(v.response,n); assert(v.postgame); endings.add(v.postgame);
  }
}
assert.equal(endings.size,18); assert.equal(temptations.size,9);
console.log('Nine personal quests, retries, recruitment, late choices and 18 saved consequences passed.');
const heroes = new Set(), sisters = new Set();
for (const signal of ['here','come']) {
  const s = {heroId:'h', roster:[], progress:{},ws:{keys:{}}};
  U.remember(s,signal);
  assert.equal(A.echo(s),'');
  assert.deepEqual(A.sister(s),[]);
  for (const r of AVData.REGIONS) s.progress[r.id] = r.stages.length;
  const n = Number(signal === 'come');
  for (const [id,[member,leader]] of Object.entries(cases)) {
    s.roster.push({id,name:id,recruitId:id});
    A.start(s,id);
    const hero = unit('h',leader);
    hero.dead = id === 'brakk';
    assert.equal(A.battle(s,[unit(id,member),hero],true).length,1);
    if (hero.dead) assert.match(A.view(s,id).lines[0],/went down/);
    assert(A.respond(s,id,n));
    const echo = A.echo(JSON.parse(JSON.stringify(s)));
    assert(echo); heroes.add(echo);
    assert(!A.respond(s,id,1-n)); assert.equal(A.echo(s),echo);
  }
  U.remember(s,'home');
  const lines = A.sister(s);
  assert.equal(lines.length,10);
  assert.match(lines[0],n ? /Three tugs/ : /Two tugs/);
  lines.forEach(line => sisters.add(line));
}
assert.equal(heroes.size,18); assert.equal(sisters.size,20);
const bench = A.list({roster:Object.keys(cases).map(recruitId => ({recruitId})),ws:{keys:{}}});
assert.deepEqual(A.council([]),[]);
const replies = new Set();
for (const [i,a] of bench.entries()) {
  assert.deepEqual(A.council([a]),[a.name + ' · ' + a.temptation]);
  for (const b of bench.slice(i+1)) {
    const lines = A.council([a,b]);
    assert.deepEqual(lines,A.council([b,a]));
    assert.equal(lines.length,2);
    const lead = lines[0].endsWith(a.temptation) ? a : b;
    const other = lead === a ? b : a;
    assert.equal(lines[0],lead.name + ' · ' + lead.temptation);
    assert(lines[1].startsWith(other.name + ' · '));
    assert(!lines[1].includes('undefined') && !lines[1].includes(other.temptation));
    replies.add(lines[1].split(' · ')[1]);
  }
}
assert.equal(replies.size,36);
assert.equal(A.council(bench).length,2);
console.log('Council: solo, full bench and 36 distinct pair exchanges passed.');
