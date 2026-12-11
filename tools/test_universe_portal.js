#!/usr/bin/env node
/* Universe Portal entries: every universe has a known arena biome for its Tale, Dungeon and boss fights,
 * and every boss has intro text for the pre-battle panel.
 * Usage: node tools/test_universe_portal.js */
const path = require('path'), assert = require('assert');
globalThis.window = globalThis;
for (const f of ['data', 'vs_data', 'engine', 'traits', 'universe_progression']) require(path.join(__dirname, '../js/' + f + '.js'));
const D = AVData, P = AVUniverseProgression;

assert(P.entries.length >= 27, `portal lists every universe (${P.entries.length})`);
for (const entry of P.entries) {
  assert(Object.hasOwn(D.BIOMES, entry.biome), `${entry.name} uses a known biome (${entry.biome})`);
  assert(entry.boss.intro && entry.boss.intro.trim().length > 20, `${entry.name} boss ${entry.boss.name} has an intro`);
}
// Only Bleach and Digimon keep the starry rift look on purpose; everyone else has a themed arena.
const rift = P.entries.filter(entry => entry.biome === 'rift').map(entry => entry.name).sort();
assert.deepStrictEqual(rift, ['Bleach', 'Digimon']);
console.log(`universe portal OK: ${P.entries.length} universes, ${new Set(P.entries.map(e => e.biome)).size} arena biomes`);
