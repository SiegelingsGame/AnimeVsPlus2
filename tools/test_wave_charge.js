#!/usr/bin/env node
const assert = require('node:assert/strict');
for (const name of ['data', 'vs_data', 'traits', 'engine']) require('../js/' + name + '.js');
const E = globalThis.AVEngine;

function fixture(cap) {
  E.seed(1);
  const mk = (name, side, level, tier) => E.makeUnit(
    E.createCharacter({ name, cls: 'MAGE', level, element: 'FIRE', enhancer: 'WAVE' }), side, { tier, hpMult: 25 });
  const u = mk('Wave user', 'party', 12, 2), foe = mk('Rival', 'enemy', 20, 3);
  if (cap !== undefined) u.moves.enhancer.ap = cap;
  const B = E.newBattle([u], [foe]);
  const move = x => E.movePower(B, x, x.moves.enhancer);
  const turn = x => { B.queue = [x.uid]; return E.nextTurn(B); };
  const use = (x, act, target) => { E.seed(1); assert.ok(E.act(B, x, act, target?.uid).ok); };
  const focus = () => { u.stamina = 0; const prior = u.focusCount; assert.ok(turn(u).skipped); assert.equal(u.focusCount, prior + 1); };
  return { B, u, foe, move, turn, use, focus };
}

{
  const { B, u, foe, move, turn, use, focus } = fixture(500);
  assert.equal(move(u).ap, 500);
  assert.equal(move(u).atCap, true);
  focus(); // Focus at base cannot overcharge.
  assert.equal(move(u).ap, 500);
  for (const [damage, next] of [[500,250],[250,125],[125,62],[62,31]]) {
    u.stamina = 75;
    assert.equal(turn(u).skipped, false);
    const hp = foe.hp;
    use(u, 'enhancer', foe);
    assert.equal(hp - foe.hp, damage);
    assert.equal(move(u).ap, next);
    assert.equal(move(u).atCap, false);
    const theirPower = move(foe).ap;
    foe.stamina = 75;
    turn(foe);
    use(foe, 'block');
    assert.equal(move(u).ap, next, 'opposing turn must not spend your charge');
    assert.equal(move(foe).ap, Math.floor(theirPower / 2), 'the foe uses the same mechanic on its own turns');
  }
  B.round = 10;
  assert.equal(move(u).ap, 31, 'the old tenth-round reset no longer applies');
  for (const n of [62,125,250,500,500]) { focus(); assert.equal(move(u).ap, n); }
}
{
  const { B, u, foe, move, turn, use, focus } = fixture(500);
  turn(u); use(u,'enhancer',foe);
  assert.equal(move(u).ap,250);
  focus();
  assert.equal(move(u).ap,500, 'saving the next cast until just after Focus restores maximum');
  turn(u); use(u,'basic',foe);
  assert.equal(move(u).ap,250, 'a non-Wave action still spends one owner turn');
  turn(u); use(u,'enhancer',foe);
  assert.equal(move(u).ap,125);
  focus(); assert.equal(move(u).ap,250, 'Focus only recharges one step after consecutive uses');
  u.stunned = true;
  assert.ok(turn(u).skipped);
  assert.equal(move(u).ap,125, 'a lost turn still counts');
  u.stamina = 5; u.rest = 1;
  assert.ok(turn(u).skipped);
  assert.equal(move(u).ap,62, 'sleep prevented this Focus from restoring charge');
  u.stamina = 100;
  assert.equal(E.act(B,u,'not-an-action').ok,false);
  assert.equal(move(u).ap,62, 'invalid actions do not spend a turn');
}
{
  const { u, foe, move, turn, use, focus } = fixture();
  assert.notEqual(u.moves.enhancer.ap, foe.moves.enhancer.ap);
  for (const x of [u, foe]) {
    assert.equal(move(x).ap, x.moves.enhancer.ap);
    assert.equal(move(x).atCap, true);
  }
  turn(u); use(u, 'enhancer', foe);
  assert.equal(move(u).ap, Math.floor(u.moves.enhancer.ap / 2));
  focus();
  assert.equal(move(u).ap, u.moves.enhancer.ap);
  assert.equal(move(u).atCap, true);
}
for (const slot of ['basic', 'special', 'ultimate']) {
  const { B, u, foe, move, turn, focus } = fixture(500);
  // Mastered Wave moved to an alternate slot, leaving Enhancer empty.
  const wave = u.moves.enhancer;
  delete u.moves.enhancer;
  u.moves[slot] = wave;
  u.stamina = 20;
  turn(u);
  E.seed(1);
  const res = E.act(B,u,slot,foe.uid);
  assert.deepEqual(res.waveSpent, {from:500,to:250}, 'a cast reports the spend immediately, in any slot');
  assert.equal(E.movePower(B,u,wave).ap,250);
  assert.match(B.log.at(-1).text,/500 → 250 AP/);
  focus();
  assert.equal(E.movePower(B,u,wave).ap,500, 'the auto-Focus which follows an empty stamina cast can restore Wave');
}
console.log('Wave: per-owner half-steps, actual damage, skipped turns, Focus and distinct scaled move caps passed.');
