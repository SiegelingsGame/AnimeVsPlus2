#!/usr/bin/env node
/** Shops sell real VS+ arms; prices scale with AP and slot (Ultimates highest). */
require('../js/data.js');
require('../js/vs_data.js');
require('../js/creature_summons.js');
require('../js/engine.js');
const assert = require('assert');
const E = globalThis.AVEngine;
const VS = globalThis.AVVS;

E.seed(42);
const names = new Set(VS.arms.filter(a => ['BASIC', 'SPECIAL', 'ULTIMATE'].includes(a.k)).map(a => a.n));

for (const slot of ['basic', 'special', 'ultimate']) {
  const m = E.generateShopMove(5, { slot });
  assert.ok(m.arm, `${slot} shop move should come from an arm`);
  assert.ok(names.has(m.name), `${slot} shop move "${m.name}" must be a real arm`);
  assert.equal(m.slot, slot);
}

const prices = { basic: [], special: [], ultimate: [] };
for (let i = 0; i < 40; i++) {
  for (const slot of Object.keys(prices)) {
    const m = E.generateShopMove(8, { slot });
    prices[slot].push(E.moveShopPrice(m));
  }
}
const avg = arr => arr.reduce((a, b) => a + b, 0) / arr.length;
assert.ok(avg(prices.basic) < avg(prices.special), 'specials should cost more than basics on average');
assert.ok(avg(prices.special) < avg(prices.ultimate), 'ultimates should cost more than specials on average');

const weakUlt = { slot: 'ultimate', ap: 250 };
const strongUlt = { slot: 'ultimate', ap: 520 };
assert.ok(E.moveShopPrice(strongUlt) > E.moveShopPrice(weakUlt), 'higher AP ultimates cost more');

const enh = E.generateShopMove(5, { slot: 'enhancer' });
assert.equal(enh.slot, 'enhancer');
assert.ok(E.moveShopPrice(enh) >= 20);

// learnedAt must stay with the stock AP baseline so moveApAt matches the shop preview.
const stockUlt = E.generateShopMove(10, { slot: 'ultimate' });
assert.equal(stockUlt.learnedAt, 10);
const previewAt5 = E.moveApAt(stockUlt, 5);
const trained = { ...stockUlt, id: 't1' }; // dojo keeps learnedAt
assert.equal(E.moveApAt(trained, 5), previewAt5);
const broken = { ...stockUlt, id: 't2', learnedAt: 5 };
assert.notEqual(E.moveApAt(broken, 5), previewAt5);

console.log('ok: shop arms + AP/slot pricing', {
  avgBasic: Math.round(avg(prices.basic)),
  avgSpecial: Math.round(avg(prices.special)),
  avgUltimate: Math.round(avg(prices.ultimate)),
  sample: E.generateShopMove(5, { slot: 'ultimate' }),
});
