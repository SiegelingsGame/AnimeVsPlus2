#!/usr/bin/env node
const assert = require('node:assert/strict');
const path = require('node:path');
for (const file of ['data.js', 'vs_data.js', 'creature_summons.js', 'traits.js', 'engine.js']) {
  require(path.join(__dirname, '..', 'js', file));
}

const D = globalThis.AVData;
const E = globalThis.AVEngine;

function battleFor(cls, level = 1) {
  const hero = E.makeUnit(
    { name: cls, cls, element: 'FIRE', level },
    'party',
    { moves: { basic: { name: 'Test Attack', element: 'FIRE', ap: 1 } } },
  );
  const foe = E.makeUnit(
    { name: 'Training Dummy', cls: 'TANK', element: 'EARTH', level },
    'enemy',
    { hpMult: 100, moves: {} },
  );
  return { hero, foe, battle: E.newBattle([hero], [foe]) };
}

for (const level of [D.RESOLVE_UNLOCK, 30]) { // Resolve unlocks at D.RESOLVE_UNLOCK
  for (const [cls, key, count] of [
    ['SWORDSMAN', 'critStrikes', value => value + 1],
    ['MONSTROSITY', 'doubleStrikes', value => value],
  ]) {
    const { hero, foe, battle } = battleFor(cls, level);
    assert.equal(hero[key], 0, `${cls} has no charges before Resolve`);
    hero.focusCount = 1;
    assert.equal(E.act(battle, hero, 'resolve').ok, true);
    const expected = count(D.classValues(hero.tier).value);
    assert.equal(hero[key], expected, `${cls} gains its full tier-based charges on Resolve`);
    assert.equal(E.act(battle, hero, 'basic', foe.uid).ok, true);
    assert.equal(hero[key], expected - 1, `${cls} spends one charge when attacking`);
  }
}

const { hero: tactician, battle } = battleFor('TACTICIAN');
tactician.stamina = D.COST.block;
assert.equal(E.act(battle, tactician, 'block').ok, true);
assert.equal(tactician.stamina, 0);
assert.equal(tactician.strategy, 1, 'Block earns Strategy even when it triggers Focus');
battle.queue = [tactician.uid];
assert.equal(E.nextTurn(battle).skipped, true);
assert.equal(tactician.focusCount, 1);
assert.equal(tactician.strategy, 1, 'Focus preserves the earned Strategy');
tactician.stamina = D.COST.block;
assert.equal(E.act(battle, tactician, 'block').ok, true);
assert.equal(tactician.strategy, 2);
assert.ok(tactician.shield > 0 && tactician.barrier > 0 && tactician.parry > 0,
  'second Block grants all Tactician protections');

console.log('Class timing checks passed.');
