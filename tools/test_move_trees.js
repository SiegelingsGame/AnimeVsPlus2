#!/usr/bin/env node
const assert = require('node:assert/strict');
const path = require('node:path');
for (const file of ['data.js', 'vs_data.js', 'traits.js', 'engine.js']) require(path.join(__dirname, '..', 'js', file));
const D = globalThis.AVData, E = globalThis.AVEngine;
// Seeded so every run rolls the same: unseeded, the Drain check below failed ~5% of runs (a random miss left stamina at 15).
E.seed(1);

function advance(ch, level) {
  while (ch.level < level) E.gainXp(ch, E.xpToNext(ch.level));
}

function learnEnhancer(ch) {
  advance(ch, 2);
  assert.deepEqual(ch.pendingChoices, ['enhancer']);
  assert.equal(E.equippedMove(ch, 'enhancer'), null);
  assert.deepEqual(E.standardChoices(ch, 'enhancer').map(c => c.type), D.CLASS_ENHANCERS[ch.cls]);
  E.chooseStandardMove(ch, 'enhancer', D.CLASS_ENHANCERS[ch.cls][0]);
  advance(ch, 3);
}

for (const [cls, branches] of Object.entries(D.MOVE_TREES)) {
  assert.equal(Object.keys(branches).length, 3, `${cls} has three subclasses`);
  for (const [specialElement, [name, ultimates]] of Object.entries(branches)) {
    assert.ok(name);
    assert.equal(ultimates.length, 3, `${cls}/${specialElement} has three specialities`);
    assert.equal(D.STARTER_ELEMENTS[cls].length, 6);
    assert.ok(!D.STARTER_ELEMENTS[cls].includes('DRACONIC'));
    const ch = E.createCharacter({ name: 'Test', cls, element: D.STARTER_ELEMENTS[cls][0], isHero: true });
    learnEnhancer(ch);
    assert.deepEqual(ch.pendingChoices, ['special']);
    assert.equal(E.equippedMove(ch, 'special'), null, 'no automatic Special before the choice');
    assert.equal(E.standardChoices(ch, 'special').length, 3);
    assert.equal(E.chooseStandardMove(ch, 'special', 'DRACONIC'), null, 'invalid branch is rejected');
    const special = E.chooseStandardMove(ch, 'special', specialElement);
    assert.equal(special.element, specialElement);
    assert.equal(ch.subclass.name, name);
    assert.equal(ch.sprite, D.SUBCLASS_SPRITES[cls][specialElement], 'subclass changes the persistent sprite');
    advance(ch, 4);
    assert.equal(E.slotUnlocked(ch, 'ultimate'), false);
    advance(ch, 5);
    assert.deepEqual(ch.pendingChoices, ['ultimate']);
    assert.deepEqual(E.standardChoices(ch, 'ultimate').map(c => c.element), ultimates.map(([element]) => element));
    assert.equal(E.equippedMove(ch, 'ultimate'), null, 'no automatic Ultimate before the choice');
    for (const [ultimateElement, specialityName] of ultimates) {
      const branchChar = E.createCharacter({ name: 'Specialist', cls, element: D.STARTER_ELEMENTS[cls][0], isHero: true });
      learnEnhancer(branchChar);
      E.chooseStandardMove(branchChar, 'special', specialElement);
      advance(branchChar, 5);
      const ultimate = E.chooseStandardMove(branchChar, 'ultimate', ultimateElement);
      assert.equal(ultimate.element, ultimateElement);
      assert.equal(branchChar.speciality.name, specialityName);
    }
  }
}
const summoner = E.createCharacter({ name: 'Dragon Caller', cls: 'SUMMONER', element: 'LIFE', isHero: true });
learnEnhancer(summoner);
E.chooseStandardMove(summoner, 'special', 'PSYCHIC');
advance(summoner, 5);
assert.equal(E.chooseStandardMove(summoner, 'ultimate', 'DRACONIC').element, 'DRACONIC');

const starter = E.makeUnit(E.createCharacter({ name: 'Starter', cls: 'FIGHTER', element: 'PHYSICAL', isHero: true }), 'party');
// Drain takes an ally's stamina, so the drainer fights on the starter's side.
const drainer = E.makeUnit({ name: 'Drainer', cls: 'TACTICIAN', element: 'DARK', level: 2 }, 'party', { moves: { enhancer: { slot: 'enhancer', type: 'DRAIN', ap: 10 } } });
const foeDummy = E.makeUnit({ name: 'Dummy', cls: 'FIGHTER', element: 'FIRE', level: 2 }, 'enemy', { moves: {} });
const battle = E.newBattle([starter, drainer], [foeDummy]);
const action = name => E.actionList(battle, starter).find(a => a.action === name);
starter.stamina = 16;
assert.equal(starter.universe, 'Unbound');
assert.equal(action('basic').cost, 0);
assert.equal(action('focus'), undefined, 'there is no Focus action: Focus only triggers below the threshold');
starter.stamina = 15;
assert.equal(action('basic').cost, 10);
assert.equal(action('focus'), undefined);
assert.equal(E.act(battle, drainer, 'enhancer', starter.uid).ok, true);
assert.equal(starter.stamina, 5);
battle.queue = [starter.uid];
assert.equal(E.nextTurn(battle).skipped, true, 'Drain can cause automatic Focus at level 1');
assert.equal(starter.focusCount, 1);
assert.equal(starter.stamina, 90);

const basic = starter.moves.basic;
drainer.parry = 0;
for (const affinity of ['immune', 'resist', 'repel', 'absorb']) {
  drainer[affinity] = [basic.element];
  starter.talisman = 'ICE';
  assert.ok(E.moveMatchup(starter, drainer, basic).affinity.text);
  starter.talisman = basic.element;
  drainer.barrier = 1;
  const matchup = E.moveMatchup(starter, drainer, basic);
  assert.equal(matchup.affinity.text, 'TALISMAN PIERCE');
  assert.match(matchup.defenses[0].text, /Barrier/);
  drainer[affinity] = [];
}
console.log('Move tree checks passed.');
