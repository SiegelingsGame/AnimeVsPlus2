/* Hidden rooms (js/secret_rooms.js): node tools/test_secrets.js */
'use strict';
const assert = require('node:assert/strict'), { load } = require('./portal_tiles.js');
const W = load(), R = globalThis.AVSecretRooms, VS = globalThis.AVVS, G = globalThis.AVWorldGeography, J = globalThis.AVJournal;
const check = (name, fn) => { fn(); console.log('ok  ' + name); }, near4 = [[1, 0], [-1, 0], [0, 1], [0, -1]], all = Object.entries(R.SECRETS);
const flood = (m, x, y) => { const shut = new Set(m.objs.filter(o => o.block).map(o => o.y * m.w + o.x)); return G.flood(m.w, m.h, [y * m.w + x], i => !shut.has(i) && !m.bmask?.[i] && !W.BLOCKING.has(m.tiles[i])); };
const walk = (m, d, x, y) => d[y * m.w + x] >= 0;

check('each is on a wall of a real map, on the furniture it says, and can be walked up to', () => {
  for (const [id, s] of all) {
    const m = W.getMap(s.host); assert.equal(m.id, s.host, id);
    const d = flood(m, m.spawn.x, m.spawn.y); assert.ok(W.BLOCKING.has(W.get(m, s.x, s.y)), `${id}: not a wall`); assert.ok(walk(m, d, s.x, s.y + 1), `${id}: cannot stand in front`); assert.ok(walk(m, d, s.x, s.y + 2), `${id}: no room to step back`);
    const key = R.LOOKS[s.as].key; assert.equal(m.objs.filter(o => o.hides === id).length, key ? 1 : 0, `${id}: no ${s.as}`);
    assert.equal(m.ladders.filter(l => l.secret === id).length, 1); assert.equal(W.getMap(s.host), m); assert.equal(m.ladders.filter(l => l.secret === id).length, 1, 'only put in once');
  }
});
check('Willowmere has several, and every town, village, road and mine has its share', () => {
  const at = re => all.filter(([, s]) => re.test(s.host)).length;
  assert.ok(at(/^int:0:[a-z0-9]+$/) >= 5); for (let r = 1; r < 6; r++) assert.ok(at(new RegExp(`^int:${r}:[a-z0-9]+$`)) >= 2, `town ${r}`);
  for (const v of W.VILLAGES) assert.ok(at(new RegExp(`village:${v.id}$`)) >= 1, v.id); assert.ok(at(/^cave:/) >= 5); assert.ok(at(/^int:\d:[a-z0-9]+:\d+:\d+$/) >= 5);
});
check('each prize is a real card, given once', () => {
  for (const [id, s] of all) assert.ok(VS[s.prize[0]].some(x => x.n === s.prize[1] && x.av), `${id}: ${s.prize}`);
  assert.equal(new Set(all.map(([, s]) => s.prize.join())).size, all.length); assert.equal(new Set(all.map(([, s]) => s.name)).size, all.length);
});
check('the rooms: everything in reach, and the way out leads back to where you stood', () => {
  for (const [id, s] of all) {
    const l = W.getMap(s.host).ladders.find(l => l.secret === id), m = W.getMap(l.warp.to); assert.equal(m.id, `secret:${id}`); assert.equal(m.name, s.name);
    const d = flood(m, l.warp.x, l.warp.y); assert.ok(walk(m, d, l.warp.x, l.warp.y));
    for (const o of m.objs.filter(o => o.act)) { assert.ok(o.uid); assert.ok(near4.some(([a, b]) => walk(m, d, o.x + a, o.y + b)), `${id}: ${o.act}`); }
    assert.deepEqual(m.objs.filter(o => o.act).map(o => o.act).sort(), ['chest', 'secret_prize']);
    const solid = m.objs.filter(o => o.block).map(o => `${o.x},${o.y}`); assert.equal(new Set(solid).size, solid.length, `${id}: two things on one tile`);
    const [[at, out]] = Object.entries(m.warps), [x, y] = at.split(',').map(Number); assert.ok(walk(m, d, x, y)); assert.deepEqual([out.to, out.x, out.y], [s.host, s.x, s.y + 1]);
  }
});
check('counting what was found', () => { assert.equal(R.found({}), 0); assert.equal(R.found(undefined), 0); assert.equal(R.found({ 'secret:hobbs_den': true, 'woodlands-hatch': true }), 1); assert.equal(R.count, all.length); });
