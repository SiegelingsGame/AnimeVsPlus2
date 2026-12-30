'use strict';
const assert = require('node:assert/strict');
global.window = global;
for (const file of ['data', 'vs_data', 'traits', 'engine']) require('../js/' + file);
const E = AVEngine;
E.seed(73);
const fighter = name => E.createCharacter({ name, level: 30, cls: 'FIGHTER', element: 'FIRE', universe: 'Souls' });
for (const [action, cost] of [['basic', 10], ['special', 30], ['ultimate', 80]]) {
  const ch = fighter('Knight');
  for (const slot of ['basic', 'special', 'ultimate']) {
    Object.assign(E.equippedMove(ch, slot), { name: 'Equipped ' + slot, element: slot === 'basic' ? 'SWORD' : 'PHYSICAL' });
  }
  const save = JSON.stringify(ch);
  const u = E.makeUnit(ch, 'party'), t = E.makeUnit(fighter('Dummy'), 'enemy');
  const B = E.newBattle([u], [t]);
  t.hp = t.maxHp = 1000000;
  t.parry = u.parry = 0;
  const before = structuredClone(u.moves);
  u.focusCount = 1;
  assert(E.act(B, u, 'resolve').ok);
  assert.deepEqual(u.moves.basic, { ...before.special, phaseSlot: 'basic' });
  assert.deepEqual(u.moves.special, { ...before.ultimate, phaseSlot: 'special' });
  assert.deepEqual(u.moves.ultimate, before.ultimate);
  const entry = E.actionList(B, u).find(a => a.action === action);
  assert.equal(entry.cost, cost);
  u.stamina = cost;
  if (action === 'basic') { u.doubleStrikes = 1; u.hp = 10; }
  assert(E.act(B, u, action, t.uid).ok);
  assert.equal(u.stamina, 0);
  assert.equal(B.log.filter(l => l.text.includes("Knight's Equipped basic")).length, 1);
  assert.equal(B.log.filter(l => l.text.includes("Knight's " + entry.move.name)).length, action === 'basic' ? 2 : 1);
  assert.equal(JSON.stringify(ch), save);
  u.mechanics.push('ALMIGHTY_WILL');
  u.hp = 1;
  t.moves.basic = { ...before.basic, ap: 100000, element: 'DRACONIC' };
  t.moves.special = { ...before.special, ap: 100000 };
  assert(E.act(B, t, 'basic', u.uid).ok);
  assert.equal(u.resolved, false);
  assert.deepEqual(u.moves, before);
  assert(E.act(B, u, 'resolve').ok);
  assert.equal(u.moves.basic.name, before.special.name);
}
assert.match(AVTraits.TRAITS.Souls.desc, /10 ST.*30 ST.*free original Basic/);

// Abyss overrides the equipped Special before Resolve. Adventure keeps its own move.
const hero = fighter('Scout');
hero.gear.arm = 'Miasma';
const unit = E.makeUnit(hero, 'party', { abyssArms: true });
const foe = E.makeUnit(fighter('Target'), 'enemy');
const battle = E.newBattle([unit], [foe]);
unit.focusCount = 1;
assert(E.act(battle, unit, 'resolve').ok);
const copy = E.actionList(battle, unit).find(a => a.action === 'basic');
assert.deepEqual([copy.move.name, copy.move.element, copy.cost], ['Miasma', 'POISON', 10]);
assert.notEqual(E.makeUnit(hero, 'party').moves.special.name, 'Miasma');
console.log('Souls Second Phase passed');
