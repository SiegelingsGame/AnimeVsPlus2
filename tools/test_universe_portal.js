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
// The portal itself is hidden until the hero, not a helper, reaches PORTAL_LEVEL.
const save = (hero, ally) => ({ heroId: 'h', roster: [{ id: 'a', level: ally }, { id: 'h', level: hero }] });
assert.strictEqual(P.PORTAL_LEVEL, 6);
assert.deepStrictEqual([save(1, 1), save(5, 40), save(6, 1), save(30, 1)].map(P.portalOpen), [false, false, true, true]);
// the cinematic in which it forms
{
  const P = globalThis.AVUniverseProgression, at = level => ({ heroId: 'h', roster: [{ id: 'h', level }], ws: { keys: {} } }), S = P.PORTAL_SCENE;
  const six = at(6); assert.equal(P.portalFormed(six), false, 'open, but its cinematic has not played'); six.ws.keys[S.key] = 1; assert.equal(P.portalFormed(six), true);
  const five = at(5); five.ws.keys[S.key] = 1; assert.equal(P.portalFormed(five), false);
  assert.deepEqual(P.riftAt(0), { energy: 0, quake: 0, rift: 0, portal: 0, dark: 0, burst: 0 });
  const end = P.riftAt(S.end); assert.ok(end.portal === 1 && end.energy === 0 && end.quake === 0 && end.burst > 1, 'it ends with the portal standing and the ground still');
  for (let t = 0; t <= S.end; t += 50) for (const [k, v] of Object.entries(P.riftAt(t))) assert.ok(v >= 0 && (k === 'burst' || v <= 1), `${k} at ${t}`);
  assert.ok(S.stir < S.quake[0] && S.quake[0] < S.rift[0] && S.rift[1] < S.portal[0], 'the crowd comes, the ground shakes, space tears, the portal stands');
  S.shots.forEach((s, i) => assert.equal(s[0], i ? S.shots[i - 1][1] : 0, 'the shots follow each other')); assert.equal(S.shots.at(-1)[1], S.end);
  assert.ok(S.sounds.every(([ms], i) => ms < S.end && (!i || ms >= S.sounds[i - 1][0])), 'sounds are in order');
  assert.ok(S.captions.every(([from, to], i) => from < to && to < S.end && (!i || from >= S.captions[i - 1][1])), 'one line at a time');
  const names = new Set(S.crowd.map(c => c[0])); assert.ok(S.captions.every(c => !c[2] || names.has(c[2])), 'whoever speaks is there');
  assert.equal(new Set(S.crowd.map(c => c.slice(1, 3).join())).size, S.crowd.length, 'nobody shares a tile');
}
console.log(`universe portal OK: ${P.entries.length} universes, ${new Set(P.entries.map(e => e.biome)).size} arena biomes`);
