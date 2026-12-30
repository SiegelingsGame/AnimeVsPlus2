/* Caves and ore of the open world (js/world_caves.js): node tools/test_caves.js */
'use strict';
const fs = require('node:fs'), path = require('node:path');
const assert = require('node:assert/strict'), { load } = require('./portal_tiles.js');
const W = load(), C = globalThis.AVWorldCaves, D = globalThis.AVData, G = globalThis.AVWorldGeography, K = W.K, m = W.getMap('world');
const check = (name, fn) => { fn(); console.log('ok  ' + name); }, near4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const flood = (map, starts) => { const shut = new Set(map.objs.filter(o => o.block).map(o => o.y * map.w + o.x)); return G.flood(map.w, map.h, starts.map(([x, y]) => y * map.w + x), i => !shut.has(i) && !map.bmask?.[i] && !W.BLOCKING.has(map.tiles[i])); };
const world = flood(m, [[m.spawn.x, m.spawn.y], ...m.passages.map(p => [p.x, p.y + 1])]), walk = (map, d, x, y) => d[y * map.w + x] >= 0, beside = (map, d, o) => near4.some(([a, b]) => walk(map, d, o.x + a, o.y + b));
const ids = Object.keys(C.CAVES);

check('every cave has a door you can walk to, with its own rock around it and nothing else', () => {
  assert.equal(ids.length, 20);
  for (const id of ids) {
    const [x, y] = C.CAVES[id].at; assert.ok(walk(m, world, x, y) && walk(m, world, x, y + 1), `${id}: the door cannot be reached`); assert.equal(m.areaAt(x, y), C.CAVES[id].area);
    for (const [a, b] of C.FOOT) assert.deepEqual(m.objs.filter(o => o.x === x + a && o.y === y + b && o.key !== 'none').map(o => o.key), [], `${id}: something stands in the rock`);
    for (let d = 1; d < 4; d++) assert.ok(!m.objs.some(o => o.ore && o.x === x && o.y === y + d), `${id}: ore in the doorway`);
    assert.equal(m.warps[`${x},${y}`].to, `cave:${id}`);
  }
});
check('every way in looks like its cave, has its name, a clear doorstep and a picture on the map', () => {
  const props = fs.readFileSync(path.join(__dirname, '../js/cave_props.js'), 'utf8'), art = fs.readFileSync(path.join(__dirname, '../js/world_map_art.js'), 'utf8');
  for (const [id, { x, y }] of Object.entries(m.caveDoors)) {
    const door = m.objs.find(o => o.key === 'cave_door' && o.x === x && o.y === y), { name, look } = W.CAVES[id]; assert.equal(door.name, name, id); assert.equal(door.look, look, id);
    for (const side of [-1, 1]) assert.ok(!walk(m, world, x + side, y) || m.objs.some(o => o.block && o.x === x + side && o.y === y), `${id}: one can walk into the rock beside the door`); assert.ok(m.warps[`${x},${y}`] && walk(m, world, x, y + 1), `${id}: the doorstep can be reached`);
    if (look) { assert.match(props, new RegExp(`\\n    ${look}: \\[6, `), `${id}: no entrance called ${look}`); assert.ok(art.includes(`cv_${look}: px`), `${id}: no picture of ${look}`); }
    assert.deepEqual(m.objs.filter(o => Math.abs(o.x - x) < 2 && (o.y === y + 1 || o.y === y + 2) && o.key !== 'none').map(o => o.key), [], `${id}: something on the doorstep`);
  }
});
check('a cave is one minute from the start', () => {
  const from = flood(m, [[m.pois[0].outside.x, m.pois[0].outside.y]]), [x, y] = C.CAVES.burrow_hollow.at; assert.ok(from[y * m.w + x] < 80, `${from[y * m.w + x]} steps`);
});
check('inside: you can get in, reach everything, and come out in front of the door', () => {
  for (const id of ids) {
    const v = W.getMap(`cave:${id}`), warp = m.warps[C.CAVES[id].at.join()], d = flood(v, [[warp.x, warp.y]]), ore = v.objs.filter(o => o.ore);
    assert.ok(walk(v, d, warp.x, warp.y), id); assert.ok(ore.length >= 14 && ore.length <= 30, `${id}: ${ore.length} ore`);
    for (const o of v.objs.filter(o => o.act)) assert.ok(beside(v, d, o), `${id}: ${o.key} at ${o.x},${o.y} cannot be reached`);
    assert.equal(v.objs.filter(o => o.act === 'chest').length, 1); assert.equal(v.objs.some(o => o.act === 'rival'), !!C.CAVES[id].guard, `${id}: guard`);
    const seen = new Set(v.objs.filter(o => o.block).map(o => `${o.x},${o.y}`)); assert.equal(seen.size, v.objs.filter(o => o.block).length, `${id}: two things on one tile`);
    const out = Object.entries(v.warps); assert.equal(out.length, 3);
    for (const [k, to] of out) { const [x, y] = k.split(',').map(Number); assert.ok(walk(v, d, x, y)); assert.deepEqual([to.to, to.x, to.y], ['world', C.CAVES[id].at[0], C.CAVES[id].at[1] + 1]); }
  }
});
check('every rock with ore shows what it is, pays by the table and has a name of its own', () => {
  const all = [m, ...Object.keys(W.CAVES).map(id => W.getMap(`cave:${id}`))].flatMap(v => v.objs.filter(o => o.act === 'ore' || o.act === 'crystal'));
  for (const o of all) { assert.ok(D.MINING[o.ore], o.uid); assert.equal(o.key, `ore_${o.ore}`); assert.ok(o.uid && o.regrow); }
  assert.equal(new Set(all.map(o => o.uid)).size, all.length); assert.deepEqual([...new Set(all.map(o => o.ore))].sort(), Object.keys(D.MINING).sort());
  const loose = m.objs.filter(o => o.uid?.startsWith('vein:world')); assert.ok(loose.length > 200 && loose.length < 350, `${loose.length} in the open`);
  for (const o of loose) assert.ok(beside(m, world, o), `${o.uid} cannot be reached`);
});
check('the ore in the open closes no path', () => {
  const free = { ...m, objs: m.objs.filter(o => !o.uid?.startsWith('vein:world')) }, before = flood(free, [[m.spawn.x, m.spawn.y], ...m.passages.map(p => [p.x, p.y + 1])]), rock = new Set(m.objs.filter(o => o.block).map(o => o.y * m.w + o.x));
  let lost = 0; for (let i = 0; i < before.length; i++) if (before[i] >= 0 && world[i] < 0 && !rock.has(i)) lost++; assert.equal(lost, 0);
});
check('the caves are the same every time', () => {
  const v = JSON.stringify(W.getMap('cave:thornroot_den').objs); for (const f of ['world_caves', 'world']) delete require.cache[require.resolve(`../js/${f}.js`)]; const again = load(); assert.notEqual(again, W); assert.equal(JSON.stringify(again.getMap('cave:thornroot_den').objs), v);
});
