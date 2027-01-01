#!/usr/bin/env node
const assert = require('node:assert/strict');
const path = require('node:path');
for (const file of ['data.js', 'vs_data.js', 'traits.js', 'engine.js']) require(path.join(__dirname, '..', 'js', file));
const E = globalThis.AVEngine;
E.seed(1); // Draconic rolls for a crit, so the exact-damage checks below need a fixed seed

function run(atk, def) {
  const hero = E.makeUnit({ name: 'Dragon', cls: 'FIGHTER', element: 'FIRE', level: 10 }, 'party', { moves: {
    basic: { slot: 'basic', name: 'Flame', element: 'FIRE', ap: 120 },
    special: { slot: 'special', name: 'Venom', element: 'POISON', ap: 80 },
    ultimate: { slot: 'ultimate', name: 'Dragon Fusion', element: 'DRACONIC', ap: 999 },
  } });
  const foe = E.makeUnit({ name: 'Dummy', cls: 'TANK', element: 'EARTH', level: 10 }, 'enemy', { hpMult: 10, moves: {} });
  hero.atk = atk; hero.apBuff = 1000; hero.shock = 1000;
  foe.def = def; foe.parry = 2; foe.shield = 1000;
  const battle = E.newBattle([hero], [foe]);
  const before = foe.hp;
  assert.equal(E.act(battle, hero, 'ultimate', foe.uid).ok, true);
  assert.equal(before - foe.hp, 200, 'only the two source moves base AP count');
  assert.equal(foe.burn, 60, 'Basic Fire effect uses Basic AP');
  assert.equal(foe.poison, 80 * globalThis.AVData.STACK_ELEMENTS.POISON.mult, 'Special Poison effect stacks from Special AP');
  assert.deepEqual([foe.parry, foe.shield], [2, 1000], 'Poison lets the fusion penetrate Parry and Shield');
  assert.deepEqual(battle.anims.find(a => a.type === 'ultimate').comboElements, ['FIRE', 'POISON']);
  return before - foe.hp;
}

assert.equal(run(25, 5000), run(5000, 25), 'ATK and DEF cannot change Draconic damage');
// Draconic can crit: a stored Critical Strike makes the fixed damage ×2.5, and a crit with Energy fused in penetrates everything.
{
  const hero = E.makeUnit({ name: 'Dragon', cls: 'FIGHTER', element: 'FIRE', level: 10 }, 'party', { moves: {
    basic: { slot: 'basic', name: 'Flame', element: 'FIRE', ap: 120 }, special: { slot: 'special', name: 'Ray', element: 'ENERGY', ap: 80 },
    ultimate: { slot: 'ultimate', name: 'Dragon Fusion', element: 'DRACONIC', ap: 999 } } });
  const foe = E.makeUnit({ name: 'Dummy', cls: 'TANK', element: 'EARTH', level: 10 }, 'enemy', { hpMult: 10, moves: {} });
  foe.barrier = 1; foe.parry = 1; foe.shield = 300; hero.critStrikes = 1;
  const B = E.newBattle([hero], [foe]), hp = foe.hp;
  assert.equal(E.estimateHit(B, hero, foe, 'ultimate'), 500, 'the estimate counts the stored Critical Strike');
  E.act(B, hero, 'ultimate', foe.uid);
  assert.deepEqual([hp - foe.hp, foe.barrier, foe.parry, foe.shield, hero.critStrikes], [500, 1, 1, 300, 0], 'a critical fusion with Energy penetrates all protections');
}
// Draconic can miss on a roll of 1, unless Wind (which never misses) is one of the fused elements.
{
  const outcome = special => { let missed = 0;
    for (let seed = 1; seed <= 400; seed++) {
      const hero = E.makeUnit({ name: 'Dragon', cls: 'FIGHTER', element: 'FIRE', level: 10 }, 'party', { moves: {
        basic: { slot: 'basic', name: 'Flame', element: 'FIRE', ap: 120 }, special: { slot: 'special', name: 'S', element: special, ap: 80 },
        ultimate: { slot: 'ultimate', name: 'Dragon Fusion', element: 'DRACONIC', ap: 999 } } });
      const foe = E.makeUnit({ name: 'Dummy', cls: 'FIGHTER', element: 'EARTH', level: 10 }, 'enemy', { hpMult: 10, moves: {} });
      foe.parry = 0; foe.spd = hero.spd;
      const B = E.newBattle([hero], [foe]), hp = foe.hp; E.seed(seed); E.act(B, hero, 'ultimate', foe.uid);
      if (foe.hp === hp) missed++;
    } return missed; };
  const water = outcome('WATER');
  assert.ok(water > 5 && water < 45, `a Fire + Water fusion misses about 1 time in 20 (${water} of 400)`);
  assert.equal(outcome('WIND'), 0, 'a fusion with Wind never misses');
  E.seed(1);
}
// Wind fused in: a crit adds to the party's Wind power, and that power is added to the fusion's damage.
{
  const hero = E.makeUnit({ name: 'Dragon', cls: 'FIGHTER', element: 'FIRE', level: 10 }, 'party', { moves: {
    basic: { slot: 'basic', name: 'Flame', element: 'FIRE', ap: 120 }, special: { slot: 'special', name: 'Gale', element: 'WIND', ap: 80 },
    ultimate: { slot: 'ultimate', name: 'Dragon Fusion', element: 'DRACONIC', ap: 999 } } });
  const foe = E.makeUnit({ name: 'Dummy', cls: 'FIGHTER', element: 'EARTH', level: 10 }, 'enemy', { hpMult: 10, moves: {} });
  foe.parry = 0; hero.critStrikes = 1;
  const B = E.newBattle([hero], [foe]), hp = foe.hp, share = globalThis.AVData.WIND.share.party;
  E.act(B, hero, 'ultimate', foe.uid);
  assert.equal(B.wind.party, Math.round(500 * share), 'a critical Wind fusion feeds the party Wind power');
  assert.equal(hp - foe.hp, 500 + B.wind.party, 'and adds that Wind power to its damage');
  assert.equal(B.wind.enemy, 0);
  E.seed(1);
}
// Penetration comes from the two fused elements: Fire + Poison penetrates Parry and Shield but not Barrier; Fire + Water penetrates nothing.
{
  const mk = special => E.makeUnit({ name: 'Dragon', cls: 'FIGHTER', element: 'FIRE', level: 10 }, 'party', { moves: {
    basic: { slot: 'basic', name: 'Flame', element: 'FIRE', ap: 120 }, special: { slot: 'special', name: 'S', element: special, ap: 80 },
    ultimate: { slot: 'ultimate', name: 'Dragon Fusion', element: 'DRACONIC', ap: 999 } } });
  const dummy = () => E.makeUnit({ name: 'Dummy', cls: 'TANK', element: 'EARTH', level: 10 }, 'enemy', { hpMult: 10, moves: {} });
  let hero = mk('POISON'), foe = dummy(); foe.barrier = 1; foe.shield = 0; let B = E.newBattle([hero], [foe]), hp = foe.hp;
  assert.deepEqual(E.penetration(hero, 'DRACONIC', false, false), { barrier: false, parry: true, shield: true });
  E.act(B, hero, 'ultimate', foe.uid);
  assert.deepEqual([hp - foe.hp, foe.barrier], [0, 0], 'a Barrier stops a fusion with no Barrier-penetrating element');
  hero = mk('WATER'); foe = dummy(); foe.shield = 50; foe.parry = 0; B = E.newBattle([hero], [foe]); hp = foe.hp;
  assert.equal(E.estimateHit(B, hero, foe, 'ultimate'), 150, 'the estimate takes the Shield off');
  E.act(B, hero, 'ultimate', foe.uid);
  assert.deepEqual([hp - foe.hp, foe.shield], [150, 0], 'a Shield absorbs a fusion with no Shield-penetrating element');
  hero = mk('PSYCHIC'); foe = dummy(); foe.barrier = 1; foe.shield = 0; foe.parry = 0; B = E.newBattle([hero], [foe]); hp = foe.hp;
  E.act(B, hero, 'ultimate', foe.uid);
  assert.deepEqual([hp - foe.hp, foe.barrier], [200, 1], 'Psychic lets the fusion penetrate Barriers');
}
const temporal = E.makeUnit({ name: 'Temporal Dragon', cls: 'FIGHTER', element: 'TIME', level: 10 }, 'party', { moves: {
  basic: { slot: 'basic', name: 'Time', element: 'TIME', ap: 100 },
  special: { slot: 'special', name: 'Reckless', element: 'RECKLESS', ap: 100 },
  ultimate: { slot: 'ultimate', name: 'Fusion', element: 'DRACONIC', ap: 900 },
} });
const target = E.makeUnit({ name: 'Target', cls: 'FIGHTER', element: 'EARTH', level: 10 }, 'enemy', { hpMult: 10, moves: {} });
const temporalBattle = E.newBattle([temporal], [target]);
const oldDef = temporal.def, oldHp = temporal.hp, oldTargetHp = target.hp;
E.act(temporalBattle, temporal, 'ultimate', target.uid);
assert.equal(oldTargetHp - target.hp, 200);
assert.equal(temporal.def, Math.round(oldDef * 1.5), 'Time source braces the user');
// Reckless is a toss-up: recoil from its own AP, or the next turn lost. Never both.
assert.ok(temporal.recover ? temporal.hp === oldHp : temporal.hp === oldHp - 40, 'Reckless source costs recoil or a turn');
assert.equal(E.generateAttackMove('basic', 'DRACONIC', 10, []).element, 'FIRE');
assert.equal(E.generateAttackMove('special', 'DRACONIC', 10, []).element, 'FIRE');
assert.equal(E.generateAttackMove('ultimate', 'DRACONIC', 10, []).element, 'DRACONIC');
const charizard = E.charFromCard(E.findCard('Charizard'), { level: 5 });
assert.equal(E.equippedMove(charizard, 'ultimate').element, 'DRACONIC', 'signature Draconic Ultimate is available to party members');

const souls = globalThis.AVTraits.TRAITS.Souls;
const soulBasic = { element: 'SWORD', ap: 120 };
const soulFighter = { resolved: true, hp: 39, maxHp: 100, tr: {}, moves: { basic: soulBasic, special: { ap: 250 }, ultimate: { ap: 500 } } };
const followUps = [];
const hooks = { log() {}, strikeWith(_b, _u, _t, move, ap) { followUps.push([move.element, ap]); } };
souls.resolve({}, soulFighter, hooks);
souls.afterAttack({}, soulFighter, hooks, {});
souls.afterAttack({}, soulFighter, hooks, {});
assert.deepEqual(followUps, [['SWORD', 120], ['SWORD', 120]], 'every resolved attack uses the original Basic for the follow-up');
console.log('Draconic checks passed.');
