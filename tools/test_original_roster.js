#!/usr/bin/env node
/* The original roster switch (docs/ORIGINAL_ROSTER_SWITCH.md): js/original_roster_data.js gives every borrowed card a new
 * name and move names, and AVEngine.applyOriginalRoster lays them over AVVS.cards.
 *   node tools/test_original_roster.js
 * Checks: every borrowed card is renamed and no stat moves; card ids stay; seeded card battles end exactly as they did
 * before the names changed; an old save's fighters, battle units and Abyss fighters are moved across. */
'use strict';
const assert = require('node:assert'), path = require('node:path'), { execFileSync } = require('node:child_process');
const JS = f => path.join(__dirname, '..', 'js', f);

function load(roster) {
  require(JS('data.js')); require(JS('vs_data.js'));
  if (roster) require(JS('original_roster_data.js'));
  require(JS('traits.js')); require(JS('engine.js'));
  return { D: globalThis.AVData, E: globalThis.AVEngine, V: globalThis.AVVS };
}
// Everything about the cards except what they are called, and how 80 seeded card battles end.
function signature(roster) {
  const { E, V } = load(roster);
  E.findCard('Training Dummy'); // reads the cards, which applies the roster when it is loaded
  const stats = V.cards.map(c => [c.n, c.u, c.t, c.c, c.hp, c.atk, c.def, c.spd, c.m.map(m => [m[1], m[2]]), c.e && c.e[1], c.w, c.r, c.rp, c.im, c.ab, c.d]);
  const fights = [];
  E.seed(20261231);
  const cards = V.cards.filter(c => c.u !== 'Siegelings' && c.n !== 'Training Dummy');
  for (let i = 0; i < 80; i++) {
    const side = (k, s) => [0, 1, 2].map(j => E.makeCardUnit(cards[(i * 97 + k * 31 + j * 211) % cards.length], 30 + (i % 20), { side: s }));
    const B = E.newBattle(side(1, 'party'), side(2, 'enemy'), {});
    for (let g = 0; !B.over && g < 3000; g++) {
      const r = E.nextTurn(B);
      if (!r || B.over || r.skipped) continue;
      for (let k = 0; k < 4 && !B.over; k++) {
        const c = E.aiChoose(B, r.unit), res = E.act(B, r.unit, c.action, c.target);
        if (!res.ok) { E.act(B, r.unit, 'block'); break; }
        if (!res.keepTurn) break;
      }
    }
    fights.push([B.winner, B.round, B.units.map(u => Math.round(u.hp))]);
  }
  return { stats, fights };
}
if (process.argv[2] === '--signature') { process.stdout.write(JSON.stringify(signature(process.argv[3] === 'roster'))); return; }

const child = arg => JSON.parse(execFileSync(process.execPath, [__filename, '--signature', arg], { maxBuffer: 1 << 28 }).toString());
const before = child('plain'), after = child('roster');
assert.deepStrictEqual(after.stats, before.stats, 'the roster must not change a stat, class, element, affinity or card id');
assert.deepStrictEqual(after.fights, before.fights, 'seeded card battles must end the same with the new names');

// The old names, read before the roster is applied.
require(JS('data.js')); require(JS('vs_data.js'));
const old = new Map(globalThis.AVVS.cards.map(c => [c.n + '|' + c.u, { m: c.m.map(m => m[0]), e: c.e && c.e[0] }]));
const { D, E, V } = load(true);
const R = globalThis.AVOriginalRoster;
assert.ok(E.applyOriginalRoster(), 'the roster applies');
const borrowed = V.cards.filter(c => c.u !== 'Siegelings' && c.n !== 'Training Dummy');
assert.equal(borrowed.length, Object.keys(R.cards).length, 'one roster row for every borrowed card');
const oldNames = new Set(borrowed.map(c => c.n.toLowerCase())), seen = new Set();
for (const c of borrowed) {
  const r = R.cards[c.n + '|' + c.u], o = old.get(c.n + '|' + c.u);
  assert.ok(r, `${c.n} (${c.u}) has a row`);
  assert.equal(c.dn, r[0]); assert.equal(E.cardName(c), r[0]); assert.equal(E.cardName(c.n, c.u), r[0]);
  assert.ok(!oldNames.has(c.dn.toLowerCase()), `${c.dn} is not a borrowed name`);
  assert.ok(!seen.has(c.dn), `${c.dn} is used once`); seen.add(c.dn);
  assert.deepStrictEqual(c.m.map(m => m[0]), r.slice(1, 4));
  assert.deepStrictEqual(c.om, [...o.m, o.e], 'the old move names are kept for saves');
  if (c.e) assert.equal(c.e[0], r[4]);
  assert.ok(c.dw && c.dch, `${c.n} has a world and a chapter`);
}
for (const c of V.cards.filter(c => c.u === 'Siegelings')) { assert.equal(c.dn, undefined); assert.equal(E.cardName(c), c.n); }
// ids still work, and so does the new name
const naruto = E.findCard('Naruto Uzumaki');
assert.equal(naruto.n, 'Naruto Uzumaki'); assert.equal(naruto.u, 'Naruto');
assert.equal(E.findCard(naruto.dn), naruto, 'a card is found by its new name too');
assert.equal(D.universeName('Naruto'), 'Gloamwood'); assert.equal(D.universeWorld('Naruto'), 'Siegelings');
assert.equal(D.universeName('Unbound'), 'Unbound', 'Unbound keeps its name'); assert.equal(D.universeWorld('Unbound'), '');
assert.equal(D.universeName('Siegelings'), 'Siegelings');
// new fighters and foes
const fresh = E.charFromCard(naruto, { level: 30 });
assert.equal(fresh.name, naruto.dn); assert.equal(fresh.card, 'Naruto Uzumaki'); assert.equal(fresh.universe, 'Naruto');
assert.equal(E.charFromCard(naruto, { name: 'Mine' }).name, 'Mine');
assert.deepStrictEqual(fresh.moves.filter(m => m.signature).map(m => m.name).sort(), [...naruto.m.map(m => m[0]), naruto.e[0]].sort());
assert.equal(E.makeCardUnit(naruto, 20).name, naruto.dn);
assert.equal(E.makeEnemy({ card: 'Naruto Uzumaki', name: 'Naruto Uzumaki' }, 20).name, naruto.dn, 'a template that repeats the old name gets the new one');
const madara = E.findCard('Madara');
assert.equal(E.makeEnemy({ card: madara.n, name: 'Madara' }, 20).name, madara.dn, 'a short form of the old name gets the new one');
assert.equal(E.makeEnemy({ card: 'Naruto Uzumaki', name: 'The Gatekeeper' }, 20).name, 'The Gatekeeper', 'a name of its own is kept');

// an old save: one fighter with the card's name, one the player renamed, one who is not from a card
const o = old.get('Naruto Uzumaki|Naruto');
const legacy = name => ({ id: 'c1', name, card: 'Naruto Uzumaki', universe: 'Naruto', cls: naruto.c, level: 30,
  cardMoves: { basic: [o.m[0], naruto.m[0][1], naruto.m[0][2]], special: [o.m[1], naruto.m[1][1], naruto.m[1][2]], ultimate: [o.m[2], naruto.m[2][1], naruto.m[2][2]], enhancer: [o.e, naruto.e[1]] },
  moves: [{ id: 'm1', slot: 'basic', name: o.m[0], signature: true }, { id: 'm2', slot: 'special', name: o.m[1], signature: true }, { id: 'm3', slot: 'ultimate', name: o.m[2], signature: true },
    { id: 'm4', slot: 'enhancer', name: o.e, signature: true }, { id: 'm5', slot: 'special', name: 'Taught Move' }] });
const a = legacy('Naruto Uzumaki'), b = legacy('Dattebayo'), copy = JSON.parse(JSON.stringify(a));
assert.ok(E.adoptOriginalNames(a)); E.adoptOriginalNames(b);
assert.equal(a.name, naruto.dn); assert.equal(b.name, 'Dattebayo', 'a name the player typed is kept');
for (const f of [a, b]) {
  assert.deepStrictEqual(f.moves.map(m => m.name), [...naruto.m.map(m => m[0]), naruto.e[0], 'Taught Move']);
  assert.deepStrictEqual([f.cardMoves.basic[0], f.cardMoves.special[0], f.cardMoves.ultimate[0], f.cardMoves.enhancer[0]], [...naruto.m.map(m => m[0]), naruto.e[0]]);
  assert.equal(f.card, 'Naruto Uzumaki'); assert.equal(f.universe, 'Naruto');
  assert.deepStrictEqual(f.cardMoves.basic.slice(1), copy.cardMoves.basic.slice(1), 'power and element are untouched');
}
const again = JSON.stringify(a); E.adoptOriginalNames(a); assert.equal(JSON.stringify(a), again, 'running it twice changes nothing');
// a battle unit keeps its moves by slot
const unit = { name: 'Naruto Uzumaki', card: 'Naruto Uzumaki', universe: 'Naruto', moves: { basic: { slot: 'basic', name: o.m[0], signature: true } } };
E.adoptOriginalNames(unit); assert.equal(unit.name, naruto.dn); assert.equal(unit.moves.basic.name, naruto.m[0][0]);
const plain = { name: 'Kaede', cls: 'SWORDSMAN', moves: [{ slot: 'basic', name: 'Strike' }] };
assert.equal(E.adoptOriginalNames(plain), false); assert.equal(plain.name, 'Kaede');
// the game's own migration calls it and ends at the version new saves start at
const game = require('node:fs').readFileSync(JS('game.js'), 'utf8');
assert.ok(/if \(st\.v < 26\) \{\s*\n\s*for \(const c of st\.roster\) E\.adoptOriginalNames\(c\);/.test(game), 'migrate() moves fighters across at v26');
assert.ok(/\n      v: 27, battleCheckpoint/.test(game), 'a new save starts at the newest version'); // v27 since 2027-01-02: the save version went up when the five worlds became the main story (migrate() un-follows the sister search once)
console.log(`original roster: ${borrowed.length} cards renamed, stats and ${after.fights.length} seeded battles unchanged, old saves move across. OK`);
