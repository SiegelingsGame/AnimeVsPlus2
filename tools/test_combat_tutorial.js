const assert = require('node:assert/strict');
for (const f of ['data', 'vs_data', 'traits', 'engine', 'combat_tutorial']) require('../js/' + f + '.js');
const E = globalThis.AVEngine, D = globalThis.AVData, T = globalThis.AVCombatTutorial;
for (let seed = 1; seed <= 25; seed++) {
  E.seed(seed);
  const {units: [learner], enemies: [dummy]} = T.encounter(E, D);
  assert.equal(learner.universe, 'Souls');
  assert.equal(learner.tier, 10);
  assert.equal(learner.summon.name, 'Wartortle Bud');
  const battle = E.newBattle([learner], [dummy]);
  const practice = { step: 0 };
  assert.equal(T.complete(practice, 'ultimate'), false);
  let realFocus = false;
  for (let turn = 0; turn < 30 && T.current(practice); turn++) {
    const before = learner.focusCount;
    const { unit, skipped } = E.nextTurn(battle);
    if (skipped) {
      if (unit === learner && learner.focusCount > before) {
        assert.equal(T.complete(practice, 'focus'), true);
        realFocus = true;
      }
      continue;
    }
    const action = unit === learner ? T.current(practice).action : 'basic';
    const result = E.act(battle, unit, action, unit === learner ? dummy.uid : learner.uid);
    assert.equal(result.ok, true, 'Real combat allows ' + action);
    if (unit === learner) {
      assert.equal(T.complete(practice, action), true);
      if (action === 'resolve') assert.ok(learner.tr.originalBasic);
      if (action === 'summon') assert.ok(result.keepTurn);
    }
    assert.equal(battle.over, false);
  }
  assert.equal(practice.step, T.steps.length);
  assert.equal(realFocus, true);
}
console.log('25 complete battle-tutorial lessons through the real engine passed.');
