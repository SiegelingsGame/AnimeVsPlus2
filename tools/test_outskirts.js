/* The land outside a town's walls (js/outskirts.js): the same every time, clear of its road and brook, and low where the town camera stands. */
const assert = require('assert'); require('../js/outskirts.js');
const O = globalThis.AVOutskirts, seeded = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
for (const [id, land] of Object.entries(O.LAND)) {
  assert.deepEqual(JSON.parse(JSON.stringify(land)), land, 'plain data');
  const at = O.layout(land, seeded(land.seed)); assert.deepEqual(at, O.layout(land, seeded(land.seed)), 'the same land every visit');
  for (const [what] of at.props) assert(O.MODELS[what] || what.startsWith('wm_'), 'a model for ' + what);
  for (const [x, y] of [...at.trees, ...at.far]) assert(O.offRoad(land, x, y) > 2.2, `${id}: no tree in the road at ${x}, ${y}`);
  for (const [, x, y] of at.props.filter(p => !['bridge'].includes(p[0]))) assert(O.offRoad(land, x, y) > 1.2, `the road is clear at ${x}, ${y}`);
  assert(!at.trees.some(([x, y]) => y < 17 && x > -8 && x < 42), 'nothing tall between the town camera and the last street');
  assert([...at.props, ...at.trees.map(t => [0, ...t]), ...land.animals].every(p => p[2] > 0), 'nothing stands inside the town');
  assert(at.trees.length + at.far.length < 700, 'light enough for a phone');
  console.log(`ok    ${id}: ${at.props.length} props, ${at.trees.length} trees and ${at.far.length} far ones outside`);
}
