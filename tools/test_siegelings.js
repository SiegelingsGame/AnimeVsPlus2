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
// The art pipeline (tools/build_siegelings.py): five states for every fighter, Legendaries built from a walk strip alone, and the one-picture creatures kept apart as stills.
const fs = require('fs'), root = path.join(__dirname, '..');
for (const [id, sp] of Object.entries(S.sprites)) {
  assert(fs.existsSync(path.join(root, sp.sheet)), `${id} sheet is in the repo`);
  for (const st of ['idle', 'walk', 'attack', 'hurt', 'pose']) assert(sp.states[st] && sp.states[st].frames > 0, `${id} can ${st}`);
  assert(S.cards.some(c => c.id === id), `${id} has a card`);
}
assert(S.sprites.squirebud.states.idle.frames === 4 && S.sprites.squirebud.states.walk.frames === 4, 'Squire Bud has a whole sheet, not one speck per strip');
const legends = Object.entries(S.sprites).filter(([, sp]) => sp.legendary);
assert.deepStrictEqual(legends.map(l => l[0]).sort(), ['aerovane', 'glaciemperor', 'gymstone', 'pylord'], 'the four Legendaries with a walk sheet fight');
for (const [id, sp] of legends) { assert.deepStrictEqual(sp.real, ['walk'], `${id} says which states are the owner's frames`); assert.strictEqual(S.cards.find(c => c.id === id).t, 5, `${id} is a top-tier card`); }
// Size: the Siegelings game's rule (rarity or evolution, then build), on both the sheets and the stills.
{
  const all = { ...S.sprites, ...S.stills.at }, tall = AVSiegelings.heightVsSquire, ids = Object.keys(all), Z = D.SIEGELING.size;
  for (const id of ids) {
    const f = all[id], s = AVSiegelings.stature(id);
    assert(Z.rarity[f.rarity] && f.stage >= 0 && f.tall > 0.2 && f.tall <= 1 && f.foot >= 0 && f.foot < 0.3 && f.fill > 0.3, `${id} has its size numbers`);
    assert(Math.abs(s.bulk * s.quad * f.tall / Z.stand / Z.squire - tall(id)) < 1e-9, `${id}: the drawn body is as tall as the rule says, however little of its cell it fills`);
    if (f.evolves && all[f.evolves]) assert(tall(id) >= tall(f.evolves) * Z.grow - 1e-9, `${id} stands taller than ${f.evolves}`);
  }
  assert(S.sprites.dracoil.evolves === 'draco' && tall('dracoil') > tall('draco') * 1.4, 'Dracoil is much bigger than Draco');
  for (const line of [['sundile', 'raydile', 'solgator'], ['cacty', 'jackedty', 'cactyjackedty'], ['squirebud', 'floraknight', 'generoot'], ['breezee', 'gagglestand', 'hurricrane'], ['fawny', 'chilldoe', 'frostag']])
    assert(tall(line[0]) < tall(line[1]) && tall(line[1]) < tall(line[2]), line.join(' < '));
  const legend = ids.filter(id => all[id].rarity === 'LEGENDARY'), rest = ids.filter(id => all[id].rarity !== 'LEGENDARY');
  assert(legend.length >= 12 && Math.min(...legend.map(tall)) > Math.max(...rest.map(tall)), 'every Legendary stands over everything else');
  assert(Math.min(...legend.map(tall)) >= 2.3 && tall('draco') < 1, 'a Legendary is more than twice the height of a squire; a Common does not reach one');
}
assert(fs.existsSync(path.join(root, S.stills.sheet)), 'the stills sheet is in the repo');
for (const [id, st] of Object.entries(S.stills.at)) { assert(!S.sprites[id] && !S.cards.some(c => c.id === id), `${id} is a still, so it is not a fighter`); assert(st.name && st.col >= 0 && st.row >= 0, `${id} has a name and a cell`); }
assert.strictEqual(AVSiegelings.stills.length, Object.keys(S.stills.at).length, 'the stills list matches the sheet');
for (const id of ['blinky', 'lumina', 'echo', 'kilokong', 'lichking']) { assert(S.leftOut[id], `${id} is listed as left out`); assert(!S.sprites[id] && !S.stills.at[id] && !cards.some(c => c.id === id), `${id} is not in the game`); }
for (const id of Object.keys(S.leftOut)) assert(!S.sprites[id] && !S.stills.at[id], `${id} is left out everywhere`);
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
