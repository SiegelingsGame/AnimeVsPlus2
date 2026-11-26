#!/usr/bin/env node
const assert = require('node:assert/strict');
const path = require('node:path');
for (const file of ['data.js', 'vs_data.js', 'traits.js', 'engine.js']) require(path.join(__dirname, '..', 'js', file));
const D = globalThis.AVData, E = globalThis.AVEngine;

for (const [cls, branches] of Object.entries(D.MOVE_TREES)) {
  assert.equal(Object.keys(branches).length, 3, `${cls} has three subclasses`);
  for (const [specialElement, [name, ultimates]] of Object.entries(branches)) {
    assert.ok(name);
    assert.equal(ultimates.length, 3, `${cls}/${specialElement} has three specialities`);
    const ch = E.createCharacter({ name: 'Test', cls, element: 'FIRE' });
    E.gainXp(ch, E.xpToNext(1));
    assert.deepEqual(ch.pendingChoices, ['special']);
    assert.equal(E.equippedMove(ch, 'special'), null, 'no automatic Special before the choice');
    assert.equal(E.standardChoices(ch, 'special').length, 3);
    assert.equal(E.chooseStandardMove(ch, 'special', 'DRACONIC'), null, 'invalid branch is rejected');
    const special = E.chooseStandardMove(ch, 'special', specialElement);
    assert.equal(special.element, specialElement);
    assert.equal(ch.subclass.name, name);
    assert.equal(ch.sprite, D.SUBCLASS_SPRITES[cls][specialElement], 'subclass changes the persistent sprite');
    E.gainXp(ch, E.xpToNext(2) + E.xpToNext(3));
    assert.deepEqual(ch.pendingChoices, ['ultimate']);
    assert.deepEqual(E.standardChoices(ch, 'ultimate').map(c => c.element), ultimates.map(([element]) => element));
    assert.equal(E.equippedMove(ch, 'ultimate'), null, 'no automatic Ultimate before the choice');
    for (const [ultimateElement, specialityName] of ultimates) {
      const branchChar = E.createCharacter({ name: 'Specialist', cls, element: 'FIRE' });
      E.gainXp(branchChar, E.xpToNext(1));
      E.chooseStandardMove(branchChar, 'special', specialElement);
      E.gainXp(branchChar, E.xpToNext(2) + E.xpToNext(3));
      const ultimate = E.chooseStandardMove(branchChar, 'ultimate', ultimateElement);
      assert.equal(ultimate.element, ultimateElement);
      assert.equal(branchChar.speciality.name, specialityName);
    }
  }
}
const summoner = E.createCharacter({ name: 'Dragon Caller', cls: 'SUMMONER', element: 'FIRE' });
E.gainXp(summoner, E.xpToNext(1));
E.chooseStandardMove(summoner, 'special', 'PSYCHIC');
E.gainXp(summoner, E.xpToNext(2) + E.xpToNext(3));
assert.equal(E.chooseStandardMove(summoner, 'ultimate', 'DRACONIC').element, 'DRACONIC');
console.log('Move tree checks passed.');
