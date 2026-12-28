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

// Enhancers: LIFE always steals HP (flat AP + 9% of the target's current HP) and heals the caster by what it takes: from a foe past
// shields and never more than they have, from an ally leaving at least 1 HP. DRAIN takes an ally's ST and can send them into Focus.
{
  const mk = (n, enh) => E.makeUnit(E.createCharacter({ name: n, level: 12, cls: 'FIGHTER', element: 'FIRE', enhancer: enh }), 'party');
  const leech = mk('Leech', 'LIFE'), foe = E.makeUnit(E.createCharacter({ name: 'Foe', level: 12, cls: 'FIGHTER', element: 'FIRE' }), 'enemy');
  const B = E.newBattle([leech], [foe]);
  assert.equal(E.actionList(B, leech).find(a => a.move?.type === 'LIFE')?.target, 'any', 'LIFE can aim at a foe or an ally');
  E.seed(11);
  leech.hp = 200; leech.stamina = 100; foe.shield = 500; foe.def = 5000;
  const foeHp = foe.hp, ap = leech.moves.enhancer.ap;
  assert.equal(E.act(B, leech, 'enhancer', foe.uid).ok, true);
  const drained = foeHp - foe.hp, healed = leech.hp - 200;
  const plain = Math.round(ap + 0.09 * foeHp);
  assert.ok(drained === plain || drained === Math.round(2 * ap + 0.09 * foeHp), `foe loses AP + 9% of current HP (${drained}, expected ${plain} or a crit)`);
  assert.equal(foe.shield, 500, 'drain goes past the shield');
  assert.equal(healed, drained, 'caster heals by exactly what was drained');
  assert.ok(B.log.some(l => /steals .* HP from Foe/.test(l.text)), 'the steal is logged');
  // At full HP the heal is capped, but the foe still loses the HP.
  leech.hp = leech.maxHp; leech.stamina = 100; const hp2 = foe.hp;
  E.act(B, leech, 'enhancer', foe.uid);
  assert.ok(foe.hp < hp2, 'foe is drained even when the caster is full');
  assert.equal(leech.hp, leech.maxHp, 'caster never heals past max HP');
  // A finishing drain still heals the caster.
  const foe4 = E.makeUnit(E.createCharacter({ name: 'Foe4', level: 12, cls: 'FIGHTER', element: 'FIRE' }), 'enemy');
  const leech3 = mk('Leech3', 'LIFE'), B4 = E.newBattle([leech3], [foe4]);
  leech3.stamina = 100; leech3.hp = 100; foe4.hp = 50;
  E.act(B4, leech3, 'enhancer', foe4.uid);
  assert.ok(foe4.dead, 'drain can finish a foe');
  assert.equal(leech3.hp, 150, 'caster heals by the HP the foe actually had');
  {
    const pal = mk('Pal', 'ATK'), foeP = E.makeUnit(E.createCharacter({ name: 'FoeP', level: 12, cls: 'FIGHTER', element: 'FIRE' }), 'enemy'), Bp = E.newBattle([leech, pal], [foeP]);
    // Stealing from an ally also steals HP from the ally (leaving at least 1 HP) and heals the caster.
    leech.hp = 500; leech.stamina = 100; const palBefore = pal.hp;
    assert.equal(E.act(Bp, leech, 'enhancer', pal.uid).ok, true);
    const fromAlly = palBefore - pal.hp;
    assert.ok(fromAlly > 0 && pal.hp >= 1, 'LIFE steals HP from an ally while leaving at least 1 HP');
    assert.equal(leech.hp, 500 + fromAlly, 'caster heals for the HP stolen from the ally');
    // An ally at 1 HP cannot be KO'd by LIFE.
    pal.hp = 1; leech.hp = 500; leech.stamina = 100;
    assert.equal(E.act(Bp, leech, 'enhancer', pal.uid).ok, true);
    assert.equal(pal.hp, 1, 'ally stays at 1 HP');
    assert.equal(pal.dead, false, 'LIFE never KOs an ally');
  }
  const drainer = mk('Drainer', 'DRAIN'), pal2 = mk('Pal2', 'ATK'), foe2 = E.makeUnit(E.createCharacter({ name: 'Foe2', level: 12, cls: 'FIGHTER', element: 'FIRE' }), 'enemy');
  const B2 = E.newBattle([drainer, pal2], [foe2]);
  assert.equal(E.actionList(B2, drainer).find(a => a.move?.type === 'DRAIN')?.target, 'any', 'DRAIN can aim at a foe or an ally');
  // DRAIN works on an ally and can push them into Focus.
  drainer.stamina = 40; pal2.stamina = 20;
  assert.equal(E.act(B2, drainer, 'enhancer', pal2.uid).ok, true);
  assert.ok(pal2.stamina < D.FOCUS_THRESHOLD, 'ally drained under the Focus line');
  assert.ok(drainer.stamina > 40 - D.COST.enhancer, 'drainer gains the stamina');
  const hp0 = pal2.hp; pal2.hp = Math.round(pal2.maxHp / 2); B2.queue = [pal2.uid]; E.nextTurn(B2);
  assert.equal(pal2.stamina, D.FOCUS_RECOVERY, 'drained ally Focuses on their next turn'); void hp0;
  // DRAIN also works on an enemy, stealing their stamina to deny an Ultimate or trigger Focus.
  drainer.stamina = 50; foe2.stamina = 90;
  assert.equal(E.act(B2, drainer, 'enhancer', foe2.uid).ok, true);
  assert.ok(foe2.stamina < 80, 'foe loses stamina below Ultimate cost');
  assert.ok(drainer.stamina > 50 - D.COST.enhancer, 'drainer gains the foe stamina');

  // Every enhancer can target enemies or allies ('all' includes self; 'any' targets any other fighter).
  for (const [k, def] of Object.entries(D.ENHANCERS)) {
    assert.ok(def.target === 'all' || def.target === 'any', `${k} targets enemies or allies (got ${def.target})`);
  }
  // Single-target buff/trade/stance enhancers ('all') can target self, an ally, or a foe.
  const caster = mk('Caster', 'RAGE'), ally3 = mk('Ally3', 'STANCE'), foe3 = E.makeUnit(E.createCharacter({ name: 'Foe3', level: 12, cls: 'FIGHTER', element: 'FIRE' }), 'enemy');
  const B3 = E.newBattle([caster, ally3], [foe3]);
  caster.stamina = 100; const foeDef0 = foe3.def, foeAp0 = foe3.apBuff;
  assert.equal(E.act(B3, caster, 'enhancer', foe3.uid).ok, true);
  assert.ok(foe3.def < foeDef0 && foe3.apBuff > foeAp0, 'RAGE can target an enemy');
  caster.stamina = 100; const allyDef0 = ally3.def, allyAp0 = ally3.apBuff;
  assert.equal(E.act(B3, caster, 'enhancer', ally3.uid).ok, true);
  assert.ok(ally3.def < allyDef0 && ally3.apBuff > allyAp0, 'RAGE can target an ally');
  ally3.stamina = 100; foe3.atk = 120; foe3.def = 400;
  assert.equal(E.act(B3, ally3, 'enhancer', foe3.uid).ok, true);
  assert.equal(foe3.atk, 400, 'STANCE can swap an enemy ATK and DEF');
  // Offensive/steal enhancers ('any') can also target an ally as well as an enemy.
  const flogger = mk('Flogger', 'FLOG'), B4f = E.newBattle([flogger, ally3], [foe3]);
  flogger.stamina = 100; ally3.atk = 400; const flogAtk0 = flogger.atk;
  assert.equal(E.act(B4f, flogger, 'enhancer', ally3.uid).ok, true);
  assert.ok(ally3.atk < 400 && flogger.atk > flogAtk0, 'FLOG can target an ally');
}
console.log('life steal and drain enhancers: ok');

// LIFE moves: every hit, a Double Strike's second hit included, takes HP from the foe and heals 40% of the damage dealt.
{
  const lifeHit = double => {
    E.seed(3);
    const u = E.makeUnit({ name: 'Vamp', cls: 'FIGHTER', element: 'LIFE', level: 10 }, 'party', { moves: moves('LIFE', 'LIFE') });
    const t = dummy(); const B = E.newBattle([u], [t]);
    u.stamina = 100; u.hp = 100; u.doubleStrikes = double ? 1 : 0;
    const tHp = t.hp, tMax = t.maxHp;
    E.act(B, u, 'basic', t.uid);
    const dealt = B.events.filter(e => e.uid === t.uid && ['dmg', 'crit'].includes(e.kind)).map(e => e.amount);
    const heals = B.events.filter(e => e.uid === u.uid && e.kind === 'heal').map(e => e.amount);
    return { dealt, heals, lost: tHp - t.hp, maxCut: tMax - t.maxHp };
  };
  const one = lifeHit(false), two = lifeHit(true);
  assert.equal(one.dealt.length, 1); assert.ok(one.lost > 0, 'a LIFE hit takes HP from the foe');
  assert.ok(one.maxCut > 0, 'a LIFE hit steals max HP');
  assert.deepEqual(one.heals, one.dealt.map(d => Math.round(d * 0.4)), 'heals 40% of the hit');
  assert.equal(two.dealt.length, 2, 'Double Strike hits twice');
  assert.deepEqual(two.heals, two.dealt.map(d => Math.round(d * 0.4)), 'each Double Strike hit heals 40% of itself');
}
console.log('life moves: ok');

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
