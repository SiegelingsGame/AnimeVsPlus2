#!/usr/bin/env node
/** Guild fee and gem-trade numbers live in ECONOMY so the hall and the guides read the same prices. */
const assert = require('node:assert/strict');
globalThis.window = globalThis;
require('../js/data.js');
const D = AVData;

assert.equal(D.ECONOMY.guildFee, 1000);
assert.equal(D.ECONOMY.gemTradeGold, 40);
assert.deepEqual(D.ECONOMY.gemTradePacks, [5, 10, 25, 50]);
for (const gems of D.ECONOMY.gemTradePacks) {
  assert.equal(gems * D.ECONOMY.gemTradeGold % 1, 0);
  assert.ok(gems > 0);
}
const hall = D.GUIDE_CODEX.bosses.find(card => card.name === 'Guild Hall');
assert.ok(hall, 'the guide lists the Guild Hall');
assert.match(hall.desc, /1000 gold/);
assert.match(hall.desc, /40 gold/);
console.log('ok: guild fee and gem trade');
