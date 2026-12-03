#!/usr/bin/env node
/* Hidden fighters: the original game's Dungeon, Scenario, Destiny, Raid and Tales characters start hidden from the
 * premade picker and become available once the player has met them (the profile's found list).
 * Usage: node tools/test_card_discovery.js */
const path = require('path'), assert = require('assert');
globalThis.window = globalThis;
for (const f of ['data', 'vs_data']) require(path.join(__dirname, '../js/' + f + '.js'));
const D = AVData, V = AVVS;

const card = n => V.cards.find(c => c.n === n);
const playable = (u, found) => V.cards.filter(c => c.u === u && c.d !== 'BOSS' && c.d !== 'SKIN' && D.cardAvailable(c, found));

// Chainsaw Man ships four flagged-available fighters; the rest are hidden until found.
const start = playable('Chainsawman');
assert.deepStrictEqual(start.map(c => c.n).sort(), ['Beam', 'Three Brothers', 'Tomato Devil', 'Zombie Devil']);
const hidden = V.cards.filter(c => c.u === 'Chainsawman' && D.cardFindable(c));
assert(hidden.length >= 15, `Chainsaw Man has hidden fighters to find (${hidden.length})`);

// Finding one fighter unlocks that fighter and nobody else.
const denji = card('Denji');
assert(!D.cardAvailable(denji) && !D.cardAvailable(denji, new Set()));
const found = new Set([D.cardKey(denji)]);
assert(D.cardAvailable(denji, found), 'a found fighter is available');
assert(!D.cardAvailable(card('Power'), found), 'other hidden fighters stay hidden');
assert.strictEqual(playable('Chainsawman', found).length, start.length + 1);

// The found list never unlocks a boss or a skin (the picker filters those out separately).
for (const c of V.cards.filter(c => c.d === 'BOSS' || c.d === 'SKIN')) {
  assert(!D.cardFindable(c), `${c.n} (${c.d}) cannot be found`);
  assert.strictEqual(D.cardAvailable(c, new Set([D.cardKey(c)])), D.cardAvailable(c), `${c.n} gains nothing from being found`);
}

// Pokémon keep their rule-based unlocks, and a name that repeats across universes is keyed per universe.
assert(D.cardAvailable(card('Charmander')), 'Pokémon starters stay playable');
const kings = V.cards.filter(c => c.n === 'King');
assert(kings.length > 1 && new Set(kings.map(D.cardKey)).size === kings.length, 'King is keyed per universe');

// Every hidden fighter of a region universe roams at least one region, so it can be met and found.
const regionUnis = new Set(D.REGION_FOES.unis.flat());
const regionless = [];
for (const c of V.cards.filter(c => D.cardFindable(c) && !D.HIDDEN_UNIVERSES.includes(c.u))) {
  if (!regionUnis.has(c.u)) { regionless.push(c.n); continue; }
  assert(D.REGION_FOES.unis.some((_, ri) => D.cardRoamsRegion(c, ri)), `${c.n} (${c.u}, tier ${c.t}) roams a region`);
}
assert.deepStrictEqual(regionless, ['Park Ilpyo'], 'only the Unbound starter has no region to roam');
// A fighter whose tier fits some region roams exactly those regions; one that fits none roams the last region of its universe.
for (const c of V.cards.filter(c => D.cardFindable(c) && regionUnis.has(c.u) && !D.HIDDEN_UNIVERSES.includes(c.u))) {
  const listed = D.REGION_FOES.unis.map((us, ri) => us.includes(c.u) ? ri : -1).filter(ri => ri >= 0);
  const fits = listed.filter(ri => c.t >= D.REGION_FOES.tiers[ri][0] && c.t <= D.REGION_FOES.tiers[ri][1]);
  const expected = fits.length ? fits : [listed[listed.length - 1]];
  const actual = D.REGION_FOES.unis.map((_, ri) => ri).filter(ri => D.cardRoamsRegion(c, ri));
  assert.deepStrictEqual(actual, expected, `${c.n} roams ${expected}`);
}
for (const n of ['Power', 'Aki', 'Santa Claus', 'Full Devil Denji']) assert(D.cardRoamsRegion(card(n), 3), `${n} can be met in the Chainsaw Man region`);
assert(D.cardRoamsRegion(card('Gol D. Roger'), 0), 'Gol D. Roger roams the only region with One Piece');

// Every universe has its flagged fighters plus a pool still to find.
let findable = 0;
for (const c of V.cards) if (D.cardFindable(c)) findable++;
assert(findable > 200, `there are fighters to find across the world (${findable})`);
console.log(`Card discovery OK: ${findable} hidden fighters, Chainsaw Man starts with ${start.length} and has ${hidden.length} to find.`);
