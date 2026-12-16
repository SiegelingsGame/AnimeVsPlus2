#!/usr/bin/env node
const assert = require('node:assert/strict');
globalThis.window = globalThis;
require('../js/vs_data');
require('../js/anime_journeys');
const aj = AVAnimeJourneys;
const scenes = ['division4', 'tokyolockdown', 'hellshore'].map(k => aj.scenes.get(aj.id(k)));
const campaign = aj.campaigns.find(c => c.universe === 'Chainsawman');
assert.equal(campaign.start, 'division4');
assert(scenes.every(s => s.campaign === campaign));
assert(scenes[0].portal);
assert.deepEqual(scenes.map(s => s.fights.length), [3, 3, 4]);
for (const s of scenes) {
  for (const f of s.fights) {
    assert(AVVS.cards.some(c => c.u === 'Chainsawman' && c.n === f.card), f.card);
    if (f.requires) assert(s.fights.some(other => other.key === f.requires));
  }
  for (const [, , , dest, , , guard] of s.links) {
    assert(aj.scenes.has(aj.id(dest)), dest);
    if (guard) assert(s.fights.some(f => f.key === guard), guard);
  }
}
const end = scenes[2].fights;
assert.equal(end.find(f => f.key === 'makima').requires, 'gun');
assert.equal(end.find(f => f.key === 'makima').boss, true);
assert.equal(end.find(f => f.key === 'darkness').repeat, true);
assert(!end.some(f => f.requires === 'darkness'));
console.log('Chainsaw Man: 3 maps, 10 catalog battles, guarded links and optional raid passed.');
