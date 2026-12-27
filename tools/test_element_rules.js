#!/usr/bin/env node
// Element rule checks: Shock discharges on non-Electric moves, Death reaps AP, Burn halves until a tick would be <= 5.
const assert = require('node:assert/strict');
const path = require('node:path');
for (const file of ['data.js', 'vs_data.js', 'traits.js', 'engine.js']) require(path.join(__dirname, '..', 'js', file));
const E = globalThis.AVEngine, D = globalThis.AVData;
E.seed(7);

const moves = (b, s) => ({
  basic: { slot: 'basic', name: 'Bolt', element: b, ap: 120 },
  special: { slot: 'special', name: 'Other', element: s, ap: 150 },
  ultimate: { slot: 'ultimate', name: 'Ult', element: b, ap: 300 },
});
const dummy = () => { const f = E.makeUnit({ name: 'Dummy', cls: 'FIGHTER', element: 'PHYSICAL', level: 10 }, 'enemy', { hpMult: 50, moves: {} }); f.shield = 0; f.barrier = 0; f.parry = 0; return f; };

// Shock: Electric builds it and keeps it; a non-Electric move spends it on that move, then it is 0.
{
  const u = E.makeUnit({ name: 'Volt', cls: 'FIGHTER', element: 'ELECTRIC', level: 10 }, 'party', { moves: moves('ELECTRIC', 'FIRE') });
  const t = dummy(); const B = E.newBattle([u], [t]);
  u.stamina = 100;
  E.act(B, u, 'basic', t.uid);
  const s1 = u.shock; assert.ok(s1 > 0, 'Electric hit builds shock');
  u.stamina = 100; E.act(B, u, 'basic', t.uid);
  assert.ok(u.shock >= s1, 'another Electric hit keeps the charge');
  u.stamina = 100; E.act(B, u, 'special', t.uid);
  assert.equal(u.shock, 0, 'a Fire move discharges shock to 0');
  assert.ok(B.log.some(l => /shock discharges/.test(l.text)), 'discharge is logged');
}
// The non-Electric move that discharges Shock still gets the Shock AP bonus on that hit.
{
  const hitWith = shock => {
    E.seed(11);
    const u = E.makeUnit({ name: 'Volt', cls: 'FIGHTER', element: 'ELECTRIC', level: 10 }, 'party', { moves: moves('ELECTRIC', 'FIRE') });
    const t = dummy(); const B = E.newBattle([u], [t]);
    u.stamina = 100; u.shock = shock; u.critStrikes = 0; t.hp = t.maxHp = 1e7; t.burn = 0;
    const hp = t.hp; E.act(B, u, 'special', t.uid);
    assert.equal(u.shock, 0, 'discharged after the hit');
    return hp - t.hp;
  };
  const plain = hitWith(0), charged = hitWith(400);
  assert.ok(charged > plain * 1.5, `Fire hit with 400 Shock (${charged}) beats the same hit without (${plain})`);
}

// Death: damage reaped raises Death-move AP (capped), no longer raises ATK.
{
  const u = E.makeUnit({ name: 'Reaper', cls: 'FIGHTER', element: 'DEATH', level: 10 }, 'party', { moves: moves('DEATH', 'FIRE') });
  const t = dummy(); const B = E.newBattle([u], [t]);
  const atk0 = u.atk; u.stamina = 100;
  E.act(B, u, 'basic', t.uid);
  assert.ok(u.reap > 0, 'Death hit reaps AP');
  assert.equal(u.atk, atk0, 'Death no longer raises ATK');
  const cap = D.DEATH_REAP.capPerLevel * u.level + D.DEATH_REAP.capBase;
  for (let i = 0; i < 40; i++) { u.stamina = 100; E.act(B, u, 'ultimate', t.uid); }
  assert.ok(u.reap <= cap, 'reap stays under its cap');
  const withReap = E.estimateHit(B, u, t, 'basic'); const r = u.reap; u.reap = 0;
  assert.ok(withReap > E.estimateHit(B, u, t, 'basic'), 'reap raises Death-move damage'); u.reap = r;
}

// Burn: ticks each of the target's turns, halving, ending once the next tick would be <= 5.
{
  const u = E.makeUnit({ name: 'Pyro', cls: 'FIGHTER', element: 'FIRE', level: 10 }, 'party', { moves: moves('FIRE', 'FIRE') });
  const t = dummy(); const B = E.newBattle([u], [t]);
  t.moves = moves('PHYSICAL', 'PHYSICAL'); // Keep Focus healing from masking the burn ticks.
  t.burn = 40;
  const ticks = [];
  for (let i = 0; i < 6; i++) {
    const hp = t.hp; t.stamina = 100; B.queue = [t.uid];
    E.nextTurn(B);
    ticks.push(hp - t.hp);
  }
  assert.deepEqual(ticks, [40, 20, 10, 0, 0, 0], 'burn ticks 40, 20, 10, then ends (next tick would be 5)');
  assert.equal(t.burn, 0);
}
console.log('element rules: ok');

// Enhancers: LIFE always steals HP (from foes or allies, leaving allies at >= 1 HP); DRAIN takes an ally's ST and can send them into Focus.
{
  const mk = (n, enh) => E.makeUnit(E.createCharacter({ name: n, level: 12, cls: 'FIGHTER', element: 'FIRE', enhancer: enh }), 'party');
  const leech = mk('Leech', 'LIFE'), pal = mk('Pal', 'ATK'), foe = E.makeUnit(E.createCharacter({ name: 'Foe', level: 12, cls: 'FIGHTER', element: 'FIRE' }), 'enemy');
  const B = E.newBattle([leech, pal], [foe]);
  // Stealing from a foe hurts the foe and heals the caster.
  leech.hp = 500; leech.stamina = 100; const foeBefore = foe.hp;
  assert.equal(E.act(B, leech, 'enhancer', foe.uid).ok, true);
  const fromFoe = foeBefore - foe.hp;
  assert.ok(fromFoe > 0, 'LIFE steals HP from a foe');
  assert.equal(leech.hp, 500 + fromFoe, 'caster heals for the HP stolen from the foe');
  // Stealing from an ally also steals HP from the ally (leaving at least 1 HP) and heals the caster.
  leech.hp = 500; leech.stamina = 100; const palBefore = pal.hp;
  assert.equal(E.act(B, leech, 'enhancer', pal.uid).ok, true);
  const fromAlly = palBefore - pal.hp;
  assert.ok(fromAlly > 0 && pal.hp >= 1, 'LIFE steals HP from an ally while leaving at least 1 HP');
  assert.equal(leech.hp, 500 + fromAlly, 'caster heals for the HP stolen from the ally');
  // An ally at 1 HP cannot be KO'd by LIFE.
  pal.hp = 1; leech.hp = 500; leech.stamina = 100;
  assert.equal(E.act(B, leech, 'enhancer', pal.uid).ok, true);
  assert.equal(pal.hp, 1, 'ally stays at 1 HP');
  assert.equal(pal.dead, false, 'LIFE never KOs an ally');

  const drainer = mk('Drainer', 'DRAIN'), pal2 = mk('Pal2', 'ATK'), foe2 = E.makeUnit(E.createCharacter({ name: 'Foe2', level: 12, cls: 'FIGHTER', element: 'FIRE' }), 'enemy');
  const B2 = E.newBattle([drainer, pal2], [foe2]);
  drainer.stamina = 40; pal2.stamina = 20;
  assert.equal(E.act(B2, drainer, 'enhancer', pal2.uid).ok, true);
  assert.ok(pal2.stamina < D.FOCUS_THRESHOLD, 'ally drained under the Focus line');
  assert.ok(drainer.stamina > 40 - D.COST.enhancer, 'drainer gains the stamina');
  const hp0 = pal2.hp; pal2.hp = Math.round(pal2.maxHp / 2); B2.queue = [pal2.uid]; E.nextTurn(B2);
  assert.equal(pal2.stamina, D.FOCUS_RECOVERY, 'drained ally Focuses on their next turn'); void hp0;
}
console.log('ally enhancers: ok');

// Resolve ATK gain grows with missing HP (measured before the heal).
{
  const gain = hpShare => {
    E.seed(5);
    const u = E.makeUnit(E.createCharacter({ name: 'R', level: 12, cls: 'FIGHTER', element: 'FIRE' }), 'party');
    const f = E.makeUnit(E.createCharacter({ name: 'F', level: 12, cls: 'FIGHTER', element: 'FIRE' }), 'enemy');
    const B = E.newBattle([u], [f]);
    u.focusCount = 1; u.hp = Math.max(1, Math.round(u.maxHp * hpShare)); const atk = u.atk;
    assert.equal(E.act(B, u, 'resolve').ok, true);
    return (u.atk - atk) / atk;
  };
  const full = gain(1), half = gain(0.5), low = gain(0.1), RR = D.RESOLVE_RULES;
  assert.ok(Math.abs(full - RR.atkBase) < 0.01, `full HP gains the base (${full})`);
  assert.ok(Math.abs(half - (RR.atkBase + RR.atkMissing / 2)) < 0.01, `half HP gains base + half (${half})`);
  assert.ok(low > half && half > full, 'more missing HP, bigger ATK gain');
}
console.log('resolve scaling: ok');
