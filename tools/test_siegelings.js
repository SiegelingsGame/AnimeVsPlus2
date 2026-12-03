#!/usr/bin/env node
/* Siegelings universe checks: data shape, element translation, and the Notch Link trait in seeded battles.
 * Usage: node tools/test_siegelings.js */
const path = require('path'), assert = require('assert');
globalThis.window = globalThis;
for (const f of ['data', 'vs_data', 'siegeling_data', 'traits', 'engine', 'siegelings']) require(path.join(__dirname, '../js/' + f + '.js'));
const D = AVData, E = AVEngine, S = AVSiegelingData, V = AVVS;
const cards = V.cards.filter(c => c.u === 'Siegelings');
assert.strictEqual(cards.length, S.cards.length, 'every Siegeling is a premade card');
for (const c of cards) {
  assert(c.m.length >= 3, `${c.n} has 3+ moves`);
  for (const m of c.m) { assert(D.ELEMENTS[m[2]], `${c.n}/${m[0]} element ${m[2]}`); assert(m[1] > 0, `${c.n}/${m[0]} AP`); }
  assert(D.ELEMENTS[c.e[1] && 'PHYSICAL'] && D.ENHANCERS[c.e[1]], `${c.n} enhancer ${c.e[1]}`);
  assert(c.w.length || c.r.length, `${c.n} has affinities`);
  assert(S.sprites[c.id] && S.sprites[c.id].states.idle.frames > 0, `${c.n} has a sprite sheet`);
  assert.strictEqual(AVSiegelings.spriteId(c.n), c.id);
}
assert(!cards.some(c => c.m.some(m => m[2] === 'METAL')), 'Metal translates to Sword');
assert(AVTraits.TRAITS.Siegelings, 'trait registered');

function fight(seed) {
  E.seed(seed);
  const pick = n => cards.find(c => c.n === n);
  const party = ['Draco', 'Generoot', 'Frostag'].map(n => E.makeUnit(E.charFromCard(pick(n), { level: 5 }), 'party'));
  const foes = [E.makeCardUnit(V.cards.find(c => c.n === '10 Tails'), 8)];
  const B = E.newBattle(party, foes);
  let reactions = 0;
  for (let g = 0; !B.over && g < 3000; g++) {
    const r = E.nextTurn(B);
    if (!r || B.over || r.skipped) continue;
    for (let k = 0; k < 4 && !B.over; k++) {
      const c = E.aiChoose(B, r.unit), res = E.act(B, r.unit, c.action, c.target);
      if (!res.ok) { E.act(B, r.unit, 'block'); break; }
      if (!res.keepTurn) break;
    }
  }
  reactions = B.log.filter(l => /Reaction!/.test(l.text)).length;
  return { winner: B.winner, round: B.round, reactions, links: Math.max(...party.map(u => u.tr.links || 0)), shields: B.log.filter(l => /Shield\./.test(l.text)).length, surges: B.log.filter(l => /Notch Surge/.test(l.text)).length };
}
const a = fight(7), b = fight(7);
assert.deepStrictEqual(a, b, 'seeded battles reproduce');
assert(a.round >= 2 && a.links >= 1 && a.reactions > 0, 'Notch Link and Reactions fire: ' + JSON.stringify(a));
console.log(`ok · ${cards.length} Sieglings · seed 7 → winner ${a.winner}, ${a.round} rounds, ${a.reactions} Reactions, ${a.shields} chain Shields, ${a.surges} Surges, max Links ${a.links}`);
