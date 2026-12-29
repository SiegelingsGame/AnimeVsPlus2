const assert = require('node:assert/strict');
global.window = global;
for (const file of ['data', 'vs_data', 'traits', 'engine']) require('../js/' + file);
const E = AVEngine;
function battle(name) {
  const unit = E.makeUnit(E.charFromCard(E.findCard(name), { level: 10 }), 'party');
  const enemy = E.makeUnit(E.createCharacter({ name: 'Dummy', cls: 'FIGHTER', element: 'FIRE' }), 'enemy');
  const state = E.newBattle([unit], [enemy]);
  return { unit, state };
}
function focus(state, unit, round) {
  state.round = round;
  state.queue = [unit.uid];
  unit.stamina = 0;
  assert(E.nextTurn(state).skipped);
}
for (const [from, to] of Object.entries(AVData.DIGIVOLUTION.next)) {
  assert.equal(E.findCard(from)?.u, 'Digimon');
  assert.equal(E.findCard(to)?.u, 'Digimon');
}
const { state, unit } = battle('Keramon');
state.round = 1;
assert.equal(E.digivolutionCountdown(state, unit), 3);
state.round = 2;
assert.equal(E.digivolutionCountdown(state, unit), 2);
const hp = unit.maxHp, speed = unit.spd;
focus(state, unit, 2);
assert.equal(unit.name, 'Infermon', 'skip Chrysalimon on round two');
assert.equal(unit.maxHp, hp * 2);
assert.equal(unit.spd, speed * 2);
assert(!E.canResolve(unit));
state.round = 3;
assert.equal(E.digivolutionCountdown(state, unit), 3, 'new form receives a new window');
focus(state, unit, 3);
assert.equal(unit.name, 'Diaboromon', 'round one advances only one form');
focus(state, unit, 7);
assert.equal(unit.name, 'Diaboromon', 'late Focus requires manual Resolve');
assert.equal(E.digivolutionCountdown(state, unit), 0);
const result = E.act(state, unit, 'resolve');
assert(result.ok, result.msg);
assert(!result.keepTurn);
assert.equal(unit.name, 'Armageddemon');
assert(!E.canResolve(unit));
assert.equal(E.digivolutionCountdown(state, unit), 0);
const agumon = battle('Agumon');
focus(agumon.state, agumon.unit, 3);
assert.equal(agumon.unit.name, 'Metal Greymon');
console.log('Digivolution countdown, stage skipping, chained Focus and late Resolve passed');
