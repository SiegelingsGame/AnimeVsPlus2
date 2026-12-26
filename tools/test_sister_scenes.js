'use strict';
/* The hero's sister in every universe (js/sister_scenes.js): nobody is missing, every branch reaches its end, and what is open when. */
const assert = require('node:assert/strict');
const W = require('./portal_tiles').load(['site_scenes', 'sister_scenes', 'reunion', 'unbound', 'journal']);
const U = AVUnbound, Q = AVWorldQuests, S = AVSiteScenes, C = AVData.CLASSES, KINDS = ['enter', 'leave', 'wake', 'fade', 'say', 'note', 'jolt', 'edge', 'ask', 'act', 'gift', 'fight'];
assert.deepEqual([...U.universes].sort(), [...Q.byUniverse.keys()].sort(), 'something in each universe');
let fights = 0, choices = 0;
for (const [u, scene] of Object.entries(U.worlds)) {
  const at = U.landmark(u), map = W.getMap(at.map), all = S.lists(scene).flat(), words = JSON.stringify(scene);
  assert(map.objs.some(o => o.x === at.x && o.y === at.y && o.examine === `wq:${Q.byUniverse.get(u).id}`), `${u}: the landmark can be looked at`);
  assert(scene.line.length > 30 && scene.home.length > 15 && !/portal/i.test(words), u);
  for (const s of all) assert(KINDS.includes(s[0]), `${u}: ${s[0]}`);
  assert(all.some(s => s[0] === 'say' && s[1] === 'sister'), `${u}: she speaks`);
  assert.equal(all.filter(s => s[0] === 'wake').length, 1, u);
  assert(all.some(s => s[0] === 'ask' || s[0] === 'act'), `${u}: the player does something`);
  for (const s of all) {
    if (['enter', 'leave', 'wake', 'fade'].includes(s[0])) for (const id of s.slice(1)) assert(scene.cast[id], `${u}: ${id}`);
    if (['say', 'note'].includes(s[0])) assert(s.at(-1).length <= 190, `${u}: long line: ${s.at(-1)}`);
    if (s[0] === 'say') assert(scene.cast[s[1]], `${u}: ${s[1]}`);
    if (s[0] === 'ask') { choices++; assert(s.length >= 5, u); if (s[1]) assert(scene.cast[s[1]], u); }
    if (s[0] === 'fight') { fights++; for (const [id, cls, el] of s[1]) assert(scene.cast[id] && C[cls] && AVData.ELEMENTS[el], `${u}: ${id} ${cls} ${el}`); }
  }
  // a fight ends its branch, and somebody who fades is not heard again
  for (const list of S.lists(scene)) { const f = list.findIndex(s => s[0] === 'fight'); assert(f < 0 || f === list.length - 1, `${u}: fight last`); }
  const top = scene.steps, gone = top.findIndex(s => s[0] === 'fade'), here = top.findIndex(s => s[0] === 'wake');
  assert(here >= 0 && gone > here, `${u}: she comes and goes`); assert(!top.slice(gone).some(s => s[0] === 'say' && s[1] === 'sister'), u);
  assert(!top.slice(0, here).some(s => s[1] === 'sister'), u);
  // everybody but her, the foes and one old dog lives in that world
  const foes = new Set(all.filter(s => s[0] === 'fight').flatMap(s => s[1].map(f => f[0])));
  for (const [id, [, name]] of Object.entries(scene.cast)) if (id !== 'sister' && id !== 'pup' && !foes.has(id)) assert(map.npcs.some(n => n.name === name), `${u}: ${name} is on ${at.map}`);
}
const fresh = keys => ({ quests: {}, progress: {}, heroId: 'h', roster: [{ id: 'h', level: 10 }], ws: { keys, gone: {}, visited: [] } });
const s = fresh({ 'beat:unbound:origin': 1 }), id = u => `wq:${Q.byUniverse.get(u).id}`;
assert(U.universes.every(u => !U.traceAt(s, id(u)) && !U.marker(s, U.landmark(u).map)), 'nothing before the letter');
U.remember(s, 'letter');
for (const u of U.universes) { assert.equal(U.traceAt(s, id(u)), u); assert.equal(U.marker(s, U.landmark(u).map).label, 'Red cord'); assert.equal(U.goal(s, u).targets[0].map, U.landmark(u).map); }
// the four postmarks are what the reunion needs; the others stay open after it, and she has something to say about each
for (const u of U.postmarks) U.meet(s, u);
assert.equal(U.missing(s).length, 0); assert.deepEqual(U.journal(s).trail, { found: 4, total: 27 });
U.remember(s, 'come'); U.remember(s, 'table'); U.remember(s, 'home');
assert.match(U.journal(s).status, /23 worlds/); assert.equal(U.homeLines(s).length, 4);
for (const u of U.universes) { if (!U.postmarks.includes(u)) assert.equal(U.traceAt(s, id(u)), u, 'still open once she is home'); U.meet(s, u); assert.equal(U.traceAt(s, id(u)), null); assert.equal(U.goal(s, u), null); }
assert.equal(U.homeLines(s).length, 27); assert.doesNotMatch(U.journal(s).status, /past the rift/); assert.deepEqual(JSON.parse(JSON.stringify(s)), s);
console.log(`Sister scenes: ${U.universes.length} worlds, ${choices} choices and ${fights} fight endings passed.`);
