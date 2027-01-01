/* Shops, homes and ruins along the roads (buildRoads in js/world.js, js/road_props.js): node tools/test_roads.js */
'use strict';
const assert = require('node:assert/strict'), { load } = require('./portal_tiles.js');
const W = load(), R = require('../js/road_props.js'), D = globalThis.AVData, m = W.getMap('world'), check = (name, fn) => { fn(); console.log('ok  ' + name); };
const road = m.buildings.filter(b => ['shop', 'owhouse', 'ruin'].includes(b.type)), open = road.filter(b => !b.noDoor);
check('every shop and home is a house like the towns’, and every ruin is a ruin', () => {
  assert.ok(road.length > 90); for (const b of road) if (b.type === 'ruin') assert.ok(R.has(b) && R.STONE[b.stone], `${b.name} at ${b.x},${b.y}`); else assert.ok(W.THEMES[b.theme].cottage && !b.ruin, `${b.name}: ${b.theme}`);
  assert.deepEqual([...new Set(road.filter(b => b.ruin).map(b => b.ruin))].sort(), ['archive', 'hall', 'house']);
  for (const b of road) assert.equal(b.ruin === 'archive', b.type === 'ruin' && !b.noDoor, `${b.name}: only the archive has a way in`);
});
check('an open door leads in, has a clear doorstep and a line of its own', () => {
  for (const b of open) { const { x, y } = b.door; assert.ok(m.warps[`${x},${y}`], b.name); assert.ok(!W.BLOCKING.has(W.get(m, x, y + 1)) && !m.objs.some(o => o.block && o.x === x && o.y === y + 1), `${b.name} at ${x},${y}`); assert.ok(D.WORLD_HUD.doors[b.name] || D.WORLD_HUD.doors[b.type], b.name); }
});
check('a ruin stays on its own ground and keeps its door free', () => {
  for (const b of road.filter(b => b.ruin)) for (const [shape, size, colour, x, y, z] of R.ruin(b)) { assert.ok([x, y, z, ...[size].flat().filter(n => n !== undefined)].every(Number.isFinite), `${b.ruin}: ${shape}`); assert.match(colour, /^#[0-9a-f]{6}$/); assert.ok(x >= 0 && x <= b.w && z >= -0.1 && z <= b.d + 0.1 && y >= 0 && y < 4, `${b.ruin}: ${shape} at ${x},${y},${z}`); if (b.ruin === 'archive' && z > b.d - 0.6) assert.ok(Math.abs(x - 2.5) > 0.6 || y < 0.2 || y > 1.5, `in the doorway: ${shape} at ${x},${y},${z}`); }
});
check('the roads look the same every time', () => {
  const v = JSON.stringify(m.buildings); delete require.cache[require.resolve('../js/world.js')]; assert.equal(JSON.stringify(load().getMap('world').buildings), v);
});
