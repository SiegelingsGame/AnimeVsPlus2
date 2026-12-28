#!/usr/bin/env node
/* Early-battle scaling (Lv 1–4) and Level 1 Summoner innate elemental summon tests. */
const assert = require('node:assert/strict');
const path = require('node:path');
for (const file of ['data.js', 'vs_data.js', 'traits.js', 'engine.js']) {
  require(path.join(__dirname, '..', 'js', file));
}

const D = globalThis.AVData;
const E = globalThis.AVEngine;
E.seed(11);

// 1. Early-battle scaling table & application
assert.ok(D.EARLY_BATTLE && D.EARLY_BATTLE.maxLevel === 4, 'EARLY_BATTLE table exists for levels 1–4');
assert.equal(E.earlyBattleScale(5, 1, 1, 1), null, 'Lv 5+ party gets no early scaling');
assert.equal(E.earlyBattleScale(1, 5, 1, 1), null, 'Lv 5+ foe gets no early scaling');
const s1 = E.earlyBattleScale(1, 1, 1, 1);
const s2 = E.earlyBattleScale(2, 2, 1, 1);
const s3Multi = E.earlyBattleScale(3, 3, 1, 3);
assert.ok(s1.hp < s2.hp && s2.hp < 1, 'early HP scaling ramps smoothly toward 1.0');
assert.ok(s3Multi.hp < E.earlyBattleScale(3, 3, 3, 3).hp, 'outnumbered early fights scale foe HP further');

{
  const hero = E.makeUnit(E.createCharacter({ name: 'Hero', cls: 'FIGHTER', element: 'FIRE', level: 1, isHero: true }), 'party', { tier: 1 });
  const rawBandit = E.makeEnemy(D.REGIONS[0].enemies[1], 1);
  const rawHp = rawBandit.maxHp, rawParry = rawBandit.parry;
  assert.ok(rawParry >= 2, 'unscaled Fighter foe starts with Parries');
  E.newBattle([hero], [rawBandit]);
  assert.equal(rawBandit.maxHp, Math.round(rawHp * s1.hp), 'Lv 1 Road Ambush foe HP is scaled');
  assert.equal(rawBandit.hp, rawBandit.maxHp);
  assert.equal(rawBandit.parry, s1.guardCap, 'Lv 1 foe opening Parries are capped');
}
{
  // Bosses and Lv 5+ parties are untouched.
  const hero1 = E.makeUnit(E.createCharacter({ name: 'Hero', cls: 'FIGHTER', element: 'FIRE', level: 1, isHero: true }), 'party', { tier: 1 });
  const boss = E.makeEnemy(D.REGIONS[0].enemies[1], 1, { isBoss: true });
  const bossHp = boss.maxHp;
  E.newBattle([hero1], [boss]);
  assert.equal(boss.maxHp, bossHp, 'bosses are not weakened by early scaling');

  const hero5 = E.makeUnit(E.createCharacter({ name: 'Hero5', cls: 'FIGHTER', element: 'FIRE', level: 5, isHero: true }), 'party', { tier: 2 });
  const foe1 = E.makeEnemy(D.REGIONS[0].enemies[1], 1);
  const foe1Hp = foe1.maxHp;
  E.newBattle([hero5], [foe1], { noLevelGap: true });
  assert.equal(foe1.maxHp, foe1Hp, 'Lv 5+ party does not trigger early scaling');

  const heroNo = E.makeUnit(E.createCharacter({ name: 'Hero', cls: 'FIGHTER', element: 'FIRE', level: 1, isHero: true }), 'party', { tier: 1 });
  const foeNo = E.makeEnemy(D.REGIONS[0].enemies[1], 1);
  const foeNoHp = foeNo.maxHp;
  E.newBattle([heroNo], [foeNo], { noEarlyScale: true });
  assert.equal(foeNo.maxHp, foeNoHp, 'meta.noEarlyScale disables early scaling');
}

// 2. Solo Lv 1 Road Ambush stays crisp across every class.
for (const cls of Object.keys(D.CLASSES)) {
  E.seed(200);
  const el = D.STARTER_ELEMENTS[cls][0];
  let wins = 0, rounds = 0;
  const N = 20;
  for (let i = 0; i < N; i++) {
    const u = E.makeUnit(E.createCharacter({ name: 'Hero', cls, element: el, level: 1, isHero: true }), 'party', { tier: 1 });
    const f = E.makeEnemy(D.REGIONS[0].enemies[1], 1);
    const B = E.newBattle([u], [f]);
    for (let g = 0; !B.over && g < 1000; g++) {
      const r = E.nextTurn(B);
      if (!r || B.over || r.skipped) continue;
      for (let k = 0; k < 4 && !B.over; k++) {
        const c = E.aiChoose(B, r.unit);
        const res = E.act(B, r.unit, c.action, c.target);
        if (!res.ok) { E.act(B, r.unit, 'block'); break; }
        if (!res.keepTurn) break;
      }
    }
    if (B.winner === 'party') wins++;
    rounds += B.round;
  }
  assert.ok(wins >= 18, `${cls}/${el} wins Lv 1 Road Ambush reliably (${wins}/${N})`);
  if (cls !== 'MONSTROSITY') assert.ok(rounds / N <= 5.0, `${cls}/${el} finishes Lv 1 Road Ambush promptly (${(rounds / N).toFixed(1)} avg rounds)`);
}

// 3. Summoner starts at Lv 1 with an unlocked elemental summon that deals its element's damage type.
for (const el of D.STARTER_ELEMENTS.SUMMONER) {
  E.seed(77);
  const ch = E.createCharacter({ name: 'Caller', cls: 'SUMMONER', element: el, level: 1, isHero: true });
  const u = E.makeUnit(ch, 'party', { tier: 1 });
  assert.ok(u.summon, `Lv 1 ${el} Summoner gets an innate summon`);
  assert.equal(u.summon.type, el, `innate summon matches Summoner element (${el})`);
  assert.equal(u.summon.attack, true, 'innate summon is marked as an elemental attack');
  assert.equal(E.summonLevelUnlocked(u), true, 'Summoner unlocks summoning at Lv 1');
  assert.equal(E.summonUnlocked(u), true, 'Summoner can summon immediately before Resolve at Lv 1');
  assert.equal(u.summonUses, 2, 'Summoner starts with 2 summon charges');

  const foe = E.makeEnemy({ name: 'Dummy', cls: 'FIGHTER', element: 'PHYSICAL' }, 1, { hpMult: 5 });
  const B = E.newBattle([u], [foe], { noEarlyScale: true });
  const entry = E.actionList(B, u).find(a => a.action === 'summon');
  assert.ok(entry && !entry.locked && !entry.requiresResolve && entry.enabled, `${el} Summoner summon action is unlocked and enabled at Lv 1`);
  assert.equal(entry.target, 'enemy', `${el} Summoner innate summon targets enemy (including LIFE)`);

  // Verify the summon deals elemental damage of `el`, keeps the turn, and emits the element in its anim.
  u.hp = Math.round(u.maxHp * 0.6); // so LIFE / NATURE healing is observable
  const foeHpBefore = foe.hp, foeMaxBefore = foe.maxHp, heroHpBefore = u.hp, foeStBefore = foe.stamina;
  // Guarantee a hit by clearing barriers/parries and giving high speed
  foe.parry = 0; foe.barrier = 0; foe.shield = 0;
  // Check affinity interaction: making foe immune to `el` blocks the summon attack!
  const immuneFoe = E.makeEnemy({ name: 'ImmuneDummy', cls: 'FIGHTER', element: 'PHYSICAL' }, 1, { hpMult: 5 });
  immuneFoe.immune = [el]; immuneFoe.parry = 0;
  const BImm = E.newBattle([E.makeUnit(ch, 'party', { tier: 1 })], [immuneFoe], { noEarlyScale: true });
  const uImm = BImm.units[0];
  const rImm = E.act(BImm, uImm, 'summon', immuneFoe.uid);
  assert.equal(rImm.ok, true);
  assert.equal(immuneFoe.hp, immuneFoe.maxHp, `${el} summon respects ${el} immunity`);
  assert.ok(BImm.log.some(l => l.text.includes(`immune to ${el}`)), `${el} summon logs ${el} immunity`);

  // Now strike normal foe (force hit with a seed that lands; retry if roll === 1 miss).
  let landed = false;
  for (let trySeed = 1; trySeed <= 10 && !landed; trySeed++) {
    E.seed(trySeed);
    const u2 = E.makeUnit(ch, 'party', { tier: 1 });
    u2.hp = Math.round(u2.maxHp * 0.6);
    const f2 = E.makeEnemy({ name: 'Target', cls: 'FIGHTER', element: 'PHYSICAL' }, 1, { hpMult: 5 });
    f2.parry = 0; f2.barrier = 0; f2.shield = 0;
    const B2 = E.newBattle([u2], [f2], { noEarlyScale: true });
    const hpBefore = u2.hp, fHpBefore = f2.hp, fMaxBefore = f2.maxHp, fStBefore = f2.stamina;
    const res = E.act(B2, u2, 'summon', f2.uid);
    assert.equal(res.ok, true);
    assert.equal(res.keepTurn, true, 'summon is a free action that keeps the turn');
    assert.equal(u2.summonUses, 1, 'summon spends 1 of 2 charges');
    const anim = B2.anims.find(a => a.type === 'summon');
    assert.equal(anim.element, el, `${el} summon animation carries element ${el}`);
    assert.equal(anim.side, 'enemy');
    if (f2.hp < fHpBefore) {
      landed = true;
      if (el === 'LIFE') {
        assert.ok(u2.hp > hpBefore, 'LIFE summon heals the Summoner via LIFE element effect (not ENHANCERS.LIFE HP loss)');
        assert.ok(f2.maxHp < fMaxBefore, 'LIFE summon steals target max HP');
      }
      if (el === 'DARK') assert.ok(f2.stamina < fStBefore, 'DARK summon drains target stamina');
      if (el === 'DEATH') assert.ok(f2.maxHp < fMaxBefore && u2.reap > 0, 'DEATH summon cuts max HP and reaps');
      if (el === 'PSYCHIC') assert.ok(B2.log.some(l => l.text.includes('Psychic insight') || l.text.includes('weakness')), 'PSYCHIC summon hits PHYSICAL weakness and applies Psychic insight');
      if (el === 'LIGHT') assert.ok(f2.lightStored > 0, 'LIGHT summon stores light damage on target');
      if (el === 'NATURE') assert.ok(u2.hp > hpBefore, 'NATURE summon heals Summoner');
    }
  }
  assert.ok(landed, `${el} summon landed damage on target`);
}

// 4. Focus recharges Summoner charges back to 2, Strategy 5 still seals it, and non-Summoners remain Lv 4 gated.
{
  const sumU = E.makeUnit(E.createCharacter({ name: 'Caller', cls: 'SUMMONER', element: 'DARK', level: 1, isHero: true }), 'party', { tier: 1 });
  const nonU = E.makeUnit(E.createCharacter({ name: 'Blade', cls: 'FIGHTER', element: 'FIRE', level: 1, isHero: true, gear: { title: null, arm: null, pet: 'Chick' } }), 'party', { tier: 1 });
  const foe = E.makeEnemy(D.REGIONS[0].enemies[1], 1, { hpMult: 5 });
  const B = E.newBattle([sumU, nonU], [foe], { noEarlyScale: true });

  const nonAct = E.actionList(B, nonU).find(a => a.action === 'summon');
  assert.equal(nonAct.locked, true, 'non-Summoner summon stays locked below Lv 4');
  assert.equal(nonAct.unlockLevel, D.RESOLVE_UNLOCK);
  assert.equal(nonAct.enabled, false);

  sumU.summonUses = 0;
  sumU.stamina = 0;
  B.queue = [sumU.uid];
  E.nextTurn(B); // automatic Focus
  assert.equal(sumU.summonUses, 2, 'Focus restores 2 summon charges for a Lv 1 Summoner');

  sumU.tr.summonSealed = true;
  assert.equal(E.summonUnlocked(sumU), false, 'Strategy seal still blocks Summoner summoning');
}

// 5. Equipping a real pet overrides the innate familiar; enemy Summoners do not get an unintended innate pet.
{
  const ch = E.createCharacter({ name: 'Caller', cls: 'SUMMONER', element: 'LIFE', level: 1, isHero: true, gear: { title: null, arm: null, pet: 'Akamaru' } });
  const u = E.makeUnit(ch, 'party', { tier: 1 });
  assert.equal(u.summon.name, 'Akamaru', 'equipped pet overrides innate familiar');

  const foeSum = E.makeEnemy({ name: 'Enemy Summoner', cls: 'SUMMONER', element: 'DARK' }, 5);
  assert.equal(foeSum.summon, null, 'enemy Summoners without gear.pet stay without an innate summon');
}

console.log('Early-battle scaling and Level 1 Summoner tests passed.');
