// Exercise the actual scene builder without booting the whole game.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
require('../js/data.js');
const source = fs.readFileSync(require.resolve('../js/game.js'), 'utf8');
const builder = source.slice(source.indexOf('  const EL_ART ='), source.indexOf('  function elFlair('));
const { elementArt, cache } = vm.runInNewContext(builder + '\n({elementArt, cache: elementScenes})');
const { ELEMENTS, ENHANCERS } = globalThis.AVData;
const outputs = new Set();
for (const type of Object.keys(ENHANCERS)) {
  const expected = elementArt(type, { type });
  assert.ok(expected.includes('svg+xml'), type);
  outputs.add(expected);
  for (const element of Object.keys(ELEMENTS)) {
    assert.equal(elementArt(element, { type, element }), expected);
    assert.equal(elementArt(type, { type }, { element }), expected);
  }
}
assert.equal(outputs.size, 22);
assert.equal(Object.keys(cache).length, 22);
for (const element of Object.keys(ELEMENTS)) {
  assert.ok(!outputs.has(elementArt(element)), element);
}
console.log('22 independent enhancer scenes, separate from all elemental attacks.');
