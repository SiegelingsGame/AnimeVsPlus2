const assert = require('node:assert/strict');
for (const f of ['data', 'vs_data', 'traits', 'engine', 'combat_tutorial']) require('../js/' + f + '.js');
const E = globalThis.AVEngine, D = globalThis.AVData, T = globalThis.AVCombatTutorial;
// What a new hero has comes first, then everything in the order it unlocks.
const unlocks = T.steps.map(s => T.unlockLevel(s.action));
assert.deepEqual(unlocks, [...unlocks].sort((a, b) => a - b), 'Lessons follow the unlock levels');
assert.deepEqual(T.ladder()[0], [1, 'Basic, Block, Focus']);
assert.deepEqual(T.steps.map(s => s.action).sort(), ['basic', 'blitz', 'block', 'enhancer', 'focus', 'resolve', 'special', 'summon', 'ultimate']);
for (let seed = 1; seed <= 200; seed++) {
  E.seed(seed);
  const {units: [learner], enemies: [dummy]} = T.encounter(E, D);
  assert.equal(learner.name, D.TUTORIAL.fight.name);
  assert.equal(learner.tier, 10);
  assert.equal(learner.summon.name, D.TUTORIAL.fight.summon);
  const battle = E.newBattle([learner], [dummy]);
  const practice = T.start();
  assert.equal(T.card(practice, true).button, D.TUTORIAL.meet.button, 'The lesson opens by saying whose fighter this is');
  practice.meet = practice.pause = false;
  T.begin(practice, battle);
  assert.equal(T.complete(practice, 'ultimate'), false);
  let realFocus = false, blocked = 0;
  for (let turn = 0; turn < 30 && T.current(practice); turn++) {
    const before = learner.focusCount;
    const { unit, skipped } = E.nextTurn(battle);
    if (skipped) {
      if (unit === learner && learner.focusCount > before) {
        assert.equal(T.complete(practice, 'focus'), true);
        T.begin(practice, battle);
        realFocus = true;
      }
      continue;
    }
    const action = unit === learner ? T.current(practice).action : T.foeAction(practice);
    const hp = learner.hp;
    if (action === 'ultimate') { // what the buttons show has to agree with "your biggest hit"
      const [special, ultimate] = ['special', 'ultimate'].map(slot => E.movePower(battle, learner, learner.moves[slot]).ap);
      assert.ok(ultimate > special * 1.5, `Ultimate ${ultimate} is visibly more than Special ${special}`);
    }
    const result = E.act(battle, unit, action, unit === learner ? dummy.uid : learner.uid);
    assert.equal(result.ok, true, 'Real combat allows ' + action);
    if (unit === learner) {
      assert.equal(T.complete(practice, action), true);
      T.begin(practice, battle);
      if (action === 'resolve') assert.ok(learner.resolved);
      if (action === 'summon') assert.ok(result.keepTurn);
    } else if (action === 'special') {
      assert.ok(learner.blocking, 'The big swing always meets the Block');
      T.noteBlock(practice, E, battle, hp);
      const [full, took] = practice.note.match(/[\d,]+/g).map(n => Number(n.replace(/,/g, '')));
      assert.equal(took, hp - learner.hp, 'The card gives the damage really taken');
      assert.ok(took > 0 && took < full * 0.7, `The Block visibly helps (${full} to ${took})`);
      blocked++;
    }
    // The fight ends with the last lesson and not before.
    assert.equal(battle.over, !T.current(practice));
  }
  assert.equal(practice.step, T.steps.length);
  assert.equal(realFocus, true);
  assert.equal(blocked, 1);
  assert.equal(battle.winner, 'party');
  assert.equal(dummy.hp, 0, 'The dummy is at 0 HP when the lesson says so');
}
console.log('200 complete battle-tutorial lessons through the real engine passed.');
