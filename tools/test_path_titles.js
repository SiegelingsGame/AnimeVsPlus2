#!/usr/bin/env node
/* Path titles (js/path_titles.js): every subclass and speciality has one title, the names are unique in the whole
 * title list, the effects are ones the engine knows, and a title works in a battle. */
const assert = require('node:assert/strict');
global.window = global;
for (const f of ['data', 'vs_data', 'traits', 'engine']) require(`../js/${f}.js`);
const before = AVVS.titles.map(t => t.n);
const PT = require('../js/path_titles.js'), D = AVData, E = AVEngine, TR = AVTraits;

let subs = 0, specs = 0;
for (const [cls, tree] of Object.entries(D.MOVE_TREES)) for (const [element, [name, paths]] of Object.entries(tree)) {
  const sub = PT.titleFor(cls, element); subs++;
  assert.ok(sub, `${name} has a title`);
  assert.deepEqual(sub.a, [['ELEMENTAL BUFF', PT.POWER.subclass, element, 0]]);
  for (const [ultimate, speciality] of paths) {
    const t = PT.titleFor(cls, element, ultimate); specs++;
    assert.ok(t, `${speciality} has a title`);
    assert.deepEqual(t.a[0], ['ELEMENTAL BUFF', PT.POWER.speciality, ultimate, 0]);
    assert.equal(t.a[1][0], PT.CLASS_EFFECT[cls][0], `${speciality} carries the ${cls} effect`);
  }
}
assert.equal(subs, 30); assert.equal(specs, 90); assert.equal(PT.titles.length, 120, 'no title for a route that does not exist');
const names = PT.titles.map(t => t.n);
assert.equal(new Set(names).size, 120, 'path title names are unique');
for (const n of names) { assert.ok(!before.includes(n), `"${n}" is already a title`); assert.equal(E.findTitle(n).n, n); assert.ok(n.length <= 30, `"${n}" fits a title chip`); }
for (const t of PT.titles) { assert.equal(t.av, false); for (const [ab] of t.a) assert.ok(TR.TITLE_FX[ab] || TR.TITLE_RULES[ab], `the engine knows ${ab}`); assert.ok(TR.titleDesc(t)); assert.doesNotMatch(PT.words(t), /undefined/); }
assert.equal(PT.words(PT.titleFor('RANGER', 'RANGED', 'GUN')), '+15% Gun damage · attacks never miss');

// earned(): subclass first, then speciality; nothing for a card fighter with no route
const mage = { cls: 'MAGE', subclass: { element: 'WATER', name: 'Tidecaller' } };
assert.deepEqual(PT.earned(mage).map(t => t.n), ['Voice of the Tide']);
assert.deepEqual(PT.earned({ ...mage, speciality: { element: 'ICE', name: 'Frostweaver' } }).map(t => t.n), ['Voice of the Tide', 'Winter\'s Loom']);
assert.deepEqual(PT.earned({ cls: 'MAGE' }), []); assert.deepEqual(PT.earned({ cls: 'NOPE', subclass: { element: 'FIRE' } }), []);

// In a battle the subclass title raises that element's damage by its power and leaves other elements alone.
const hit = (title, element) => {
  E.seed(7);
  const c = E.createCharacter({ name: 'A', cls: 'MAGE', element, level: 20 }); if (title) c.gear = { ...(c.gear || {}), title };
  const foe = E.createCharacter({ name: 'B', cls: 'HEALER', element: 'PHYSICAL', level: 20 });
  const B = E.newBattle([E.makeUnit(c, 'party')], [E.makeUnit(foe, 'enemy')]), u = B.units.find(x => x.side === 'party'), t = B.units.find(x => x.side === 'enemy');
  let turn; do { turn = E.nextTurn(B); if (turn && turn.unit !== u && !turn.skipped) E.act(B, turn.unit, 'block'); } while (turn && turn.unit !== u);
  const hp = t.hp; assert.ok(E.act(B, u, 'basic', t.uid).ok);
  return hp - t.hp;
};
const plain = hit(null, 'WATER'), buffed = hit('Voice of the Tide', 'WATER');
assert.ok(plain > 0, 'the test hit lands');
assert.ok(Math.abs(buffed / plain - (1 + PT.POWER.subclass / 100)) < 0.02, `Water hit ${plain} becomes ${buffed}`);
assert.equal(hit('Voice of the Tide', 'FIRE'), hit(null, 'FIRE'), 'another element is unchanged');
console.log(`path titles ok: ${subs} subclass and ${specs} speciality titles`);
