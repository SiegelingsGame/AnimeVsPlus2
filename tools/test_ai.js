#!/usr/bin/env node
/* Battle AI scenario tests: each case sets up a battle state and checks the move aiChoose picks.
 * The `why` key on each choice names the rule. Run: node tools/test_ai.js
 * These are also the reference cases for the Godot AI port. */
const path = require('path');
const assert = require('node:assert/strict');
for (const f of ['data.js', 'vs_data.js', 'traits.js', 'engine.js']) require(path.join(__dirname, '../js', f));
const D = globalThis.AVData, E = globalThis.AVEngine;

function duel(me, foe, setup) {
  E.seed(1);
  const mk = (o, side, name) => E.makeUnit(E.createCharacter({ name, level: 12, cls: 'FIGHTER', element: 'FIRE', enhancer: 'ATK', ...o }), side);
  const u = mk(me, 'party', 'Me'), t = mk(foe, 'enemy', 'Foe');
  const B = E.newBattle([u], [t]);
  B.round = 3; B.turn = 6; B.queue = [];
  for (const x of [u, t]) { x.barrier = 0; x.parry = 0; x.shield = 0; x.sneak = 0; x.stamina = 60; }
  setup(B, u, t);
  return { B, u, t, c: E.aiChoose(B, u) };
}
let fails = 0;
function check(name, me, foe, setup, expect) {
  const { c, t } = duel(me, foe, setup);
  const ok = Object.entries(expect).every(([k, v]) => k === 'why' && v.endsWith('*') ? String(c.why).startsWith(v.slice(0, -1)) : v === '@foe' ? c[k] === t.uid : c[k] === v);
  if (!ok) fails++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: ${c.action}${c.why ? ` (${c.why})` : ''}${ok ? '' : `  expected ${JSON.stringify(expect)}`}`);
}

// --- Tactics from the Discord bot ---
check('blocks a strong foe when blocking lifts DEF above its ATK', {}, {}, (B, u, t) => {
  u.stamina = 40; u.def = 300; u.atk = 300; t.atk = 520; t.def = 900; t.stamina = 90; t.hp = 99999;
}, { action: 'block', why: 'block' });
check('does not block when blocking still leaves DEF under the foe ATK', {}, {}, (B, u, t) => {
  u.stamina = 40; u.def = 200; t.atk = 520; t.stamina = 90; t.hp = 99999;
}, { why: 'special' });
check('follows a tactical Block with an attack even while the same threat persists', {}, {}, (B, u, t) => {
  u.stamina = 60; u.def = 300; u.atk = 300; t.atk = 520; t.def = 900; t.stamina = 90; t.hp = 99999;
  const first = E.aiChoose(B, u);
  assert.equal(first.action, 'block');
  assert.equal(E.act(B, u, first.action).ok, true);
  B.queue = [u.uid];
  E.nextTurn(B);
}, { action: 'special' });
check('blocks when damage estimates show that guarding prevents a KO', {}, {}, (B, u, t) => {
  u.stamina = 40; u.def = 300; t.atk = 520; t.stamina = 90; t.hp = 99999;
  u.hp = E.estimateHit(B, t, u, 'ultimate', u.def * 2) + 1;
}, { action: 'block', why: 'surviveHit' });
check('Tactician blocks when it can enter Focus and craft a point', { cls: 'TACTICIAN' }, {}, (B, u, t) => {
  u.stamina = 25; u.strategy = 1; t.stamina = 90; t.hp = 99999;
}, { action: 'block', why: 'strategy' });
check('Tactician does not chase Strategy if Block will not trigger Focus', { cls: 'TACTICIAN' }, {}, (B, u, t) => {
  u.stamina = 50; u.strategy = 1; u.lastTurnAction = 'block'; t.stamina = 90; t.hp = 99999;
}, { action: 'special' });
// DRAIN works on foes or allies (LIFE steals from foes or allies): add a second party member when testing ally cases.
const addAlly = (B, o = {}) => { const a = E.makeUnit(E.createCharacter({ name: 'Pal', level: 12, cls: 'FIGHTER', element: 'FIRE', enhancer: 'ATK' }), 'party'); Object.assign(a, { barrier: 0, parry: 0, shield: 0, stamina: 60 }, o); B.units.push(a); return a; };
check('DRAIN steals an incoming foe Ultimate (urgent, outranks blocking)', { enhancer: 'DRAIN' }, {}, (B, u, t) => {
  u.stamina = 40; u.def = 300; t.atk = 520; t.def = 900; t.stamina = 90; t.hp = 99999;
}, { action: 'enhancer', why: 'enh:DRAIN', target: '@foe' });
check('DRAIN pushes a hurt ally into Focus', { enhancer: 'DRAIN' }, {}, (B, u, t) => {
  const a = addAlly(B); a.stamina = 20; a.hp = Math.round(a.maxHp * 0.3); t.hp = 99999;
}, { action: 'enhancer', why: 'enh:DRAIN' });
check('DRAIN takes foe stamina to reach the Ultimate', { enhancer: 'DRAIN' }, {}, (B, u, t) => {
  u.stamina = 75; t.stamina = 60; t.hp = 99999; u.moves.ultimate.ap *= 3;
}, { action: 'enhancer', why: 'enh:DRAIN', target: '@foe' });
check('DRAIN takes ally stamina to reach the Ultimate when foe is dry', { enhancer: 'DRAIN' }, {}, (B, u, t) => {
  addAlly(B, { stamina: 60 }); u.stamina = 75; t.stamina = 0; t.hp = 99999; u.moves.ultimate.ap *= 3;
}, { action: 'enhancer', why: 'enh:DRAIN' });
check('DRAIN is not used when neither foe nor ally has a reason to drain', { enhancer: 'DRAIN' }, {}, (B, u, t) => {
  u.stamina = 40; t.stamina = 40; t.hp = 99999;
}, { why: 'special' });
check('LIFE steals HP from a tough foe when the heal is needed', { enhancer: 'LIFE' }, {}, (B, u, t) => {
  u.hp = Math.round(u.maxHp * 0.3); u.stamina = 60; t.hp = 3000; t.maxHp = 3000; t.def = 2000; t.atk = 100; t.stamina = 20;
}, { action: 'enhancer', why: 'enh:LIFE', target: '@foe' });
check('no LIFE at full HP, where the heal would be wasted', { enhancer: 'LIFE' }, {}, (B, u, t) => {
  u.stamina = 60; t.hp = 3000; t.maxHp = 3000; t.def = 2000; t.atk = 100; t.stamina = 20;
}, { why: 'special' });
check('LIFE aims at the foe, not a hurt ally', { enhancer: 'LIFE' }, {}, (B, u, t) => {
  const a = addAlly(B); a.hp = Math.round(a.maxHp * 0.25); u.hp = Math.round(u.maxHp * 0.3); t.hp = 3000; t.maxHp = 3000; t.def = 2000; t.atk = 100; t.stamina = 20;
}, { action: 'enhancer', why: 'enh:LIFE', target: '@foe' });
check('STAM to reach 80 for the Ultimate', { enhancer: 'STAM' }, {}, (B, u, t) => {
  u.stamina = 65; t.hp = 99999; t.stamina = 20; u.moves.ultimate.ap *= 3;
}, { action: 'enhancer', why: 'enh:STAM' });
check('no STAM when the Ultimate is not worth a turn', { enhancer: 'STAM' }, {}, (B, u, t) => {
  u.stamina = 65; t.hp = 99999; t.stamina = 20; u.moves.ultimate.ap = u.moves.special.ap;
}, { why: 'special' });
check('FLOG a foe with higher ATK', { enhancer: 'FLOG' }, {}, (B, u, t) => {
  u.atk = 300; t.atk = 600; t.stamina = 20; t.hp = 99999; u.moves.enhancer.ap = 30;
}, { action: 'enhancer', why: 'enh:FLOG' });
check('no FLOG when the foe is so far ahead that its hits stay on the flat top of the engagement curve', { enhancer: 'FLOG' }, {}, (B, u, t) => {
  u.atk = 300; u.def = 100; t.atk = 900; t.stamina = 20; t.hp = 99999;
}, { why: 'special' });
check('no FLOG when the foe ATK is lower', { enhancer: 'FLOG' }, {}, (B, u, t) => {
  u.atk = 900; t.atk = 300; t.stamina = 20; t.hp = 99999;
}, { why: 'special' });
check('WITHER so your ATK beats their DEF', { enhancer: 'WITHER' }, {}, (B, u, t) => {
  u.atk = 500; t.def = 560; t.stamina = 20; t.hp = 99999;
}, { action: 'enhancer', why: 'enh:WITHER' });
check('foe is about to focus: with 20 stamina, Basic (hit twice) instead of the enhancer', {}, {}, (B, u, t) => {
  u.stamina = 25; t.stamina = 5; t.hp = 99999;
}, { action: 'basic', why: 'doubleTurn' });
check('WAVE at full charge, even on an off round', { enhancer: 'WAVE' }, {}, (B, u, t) => {
  B.round = 27; t.hp = 99999; t.stamina = 20;
}, { action: 'enhancer', why: 'enh:WAVE' });
check('no weak WAVE even on the tenth round', { enhancer: 'WAVE' }, {}, (B, u, t) => {
  B.round = 10; u.waveDecay = 4; t.hp = 99999; t.stamina = 20;
}, { why: 'special' });
check('BLAST once it has ramped to its cap', { enhancer: 'BLAST' }, {}, (B, u, t) => {
  B.round = 30; t.hp = 99999; t.stamina = 20;
}, { action: 'enhancer', why: 'enh:BLAST' });
check('no BLAST on round 1 (it grows every round)', { enhancer: 'BLAST' }, {}, (B, u, t) => {
  B.round = 1; t.hp = 99999; t.stamina = 20;
}, { why: 'special' });

// --- Other tactics ---
check('finishes a low foe with the cheapest attack that kills', {}, {}, (B, u, t) => { u.stamina = 90; t.hp = 60; }, { action: 'basic', why: 'finish' });
check('Ultimate at 80+ stamina', {}, {}, (B, u, t) => { u.stamina = 90; t.hp = 99999; }, { action: 'ultimate', why: 'ultimate' });
check('holds the Ultimate when the only foe is blocking', {}, {}, (B, u, t) => { u.stamina = 90; t.hp = 99999; t.blocking = 2; t.stamina = 20; }, { action: 'basic' });
check('pops a last barrier with a Basic, keeping 80 for the Ultimate', {}, {}, (B, u, t) => { u.stamina = 90; t.barrier = 1; t.hp = 99999; }, { action: 'basic', why: 'popBarrier' });
check('pops a barrier with a Special when not saving for the Ultimate', {}, {}, (B, u, t) => { u.stamina = 60; t.barrier = 2; t.hp = 99999; }, { action: 'special', why: 'popBarrier' });
check('does not block while it already has a barrier', {}, {}, (B, u, t) => {
  u.stamina = 40; u.barrier = 1; u.def = 300; t.atk = 520; t.stamina = 90; t.hp = 99999;
}, { why: 'special' });
check('Sneak Attack: free Ultimate', { cls: 'ASSASSIN' }, {}, (B, u, t) => { u.stamina = 40; u.sneak = 1; t.hp = 99999; }, { action: 'ultimate' });
check('stored Crit Strikes go into the Special', {}, {}, (B, u, t) => { u.stamina = 50; u.critStrikes = 1; t.hp = 99999; }, { action: 'special', why: 'burst' });
check('blocks for a boss Death Blow even after a previous Block', {}, {}, (B, u, t) => { B.round = 5; t.mechanics = ['DEATH_BLOW']; t.hp = 99999; u.lastTurnAction = 'block'; }, { action: 'block', why: 'deathBlow' });
check('Resolve when hurt, timed so the stamina reaches an Ultimate', {}, {}, (B, u, t) => {
  u.focusCount = 1; u.hp = u.maxHp * 0.5; u.stamina = 30; t.hp = 99999;
}, { action: 'resolve' });
check('delays Resolve when its stamina would not reach the Ultimate (speed-Blitzes instead)', {}, {}, (B, u, t) => {
  u.focusCount = 1; u.hp = u.maxHp * 0.5; u.stamina = 15; t.hp = 99999; t.stamina = 20;
}, { action: 'blitz', why: 'blitz:lowStamina' });
check('no Blitz before the first Focus', {}, {}, (B, u, t) => { u.stamina = 15; t.hp = 99999; t.stamina = 20; }, { action: 'basic' });
check('Swordsman resolves at once (Crit Strikes)', { cls: 'SWORDSMAN' }, {}, (B, u, t) => {
  u.focusCount = 1; u.hp = u.maxHp * 0.5; u.stamina = 15; t.hp = 99999;
}, { action: 'resolve' });
check('does not attack when poison would kill it', {}, {}, (B, u, t) => { u.poison = 500; u.hp = 400; t.hp = 99999; t.stamina = 20; }, { action: 'block', why: 'poisoned' });
// Poison ticks on a Blitz as well as on an attack.
{
  const r = duel({}, {}, (B, u, t) => { u.focusCount = 1; u.stamina = 15; u.hp = 400; u.poison = 90; t.hp = 99999; });
  E.act(r.B, r.u, 'blitz');
  let ok = r.u.hp === 310 && !r.u.dead;
  const k = duel({}, {}, (B, u, t) => { u.focusCount = 1; u.stamina = 15; u.hp = 50; u.poison = 90; t.hp = 99999; });
  ok = ok && k.c.action !== 'blitz';           // the party AI won't Blitz into a fatal stack
  E.act(k.B, k.u, 'blitz');
  ok = ok && k.u.dead;
  if (!ok) fails++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} a Blitz sets poison off, and can knock the blitzer out`);
}
// A Block sets off half the poison, and never less than D.STACK_ELEMENTS.POISON.blockMin.
{
  const blocked = (poison, hp) => { const r = duel({}, {}, (B, u, t) => { u.hp = hp; u.poison = poison; t.hp = 99999; }); E.act(r.B, r.u, 'block'); return r.u; };
  const half = blocked(90, 400), floor = blocked(6, 400), clean = blocked(0, 400), out = blocked(90, 40);
  const ok = half.hp === 355 && floor.hp === 390 && clean.hp === 400 && out.dead;
  if (!ok) fails++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} a Block sets off half the poison, at least 10, and none without poison`);
}
check('attacks when even a Block would set off fatal poison', {}, {}, (B, u, t) => { u.poison = 5000; u.hp = 400; t.hp = 99999; t.stamina = 20; }, { why: 'special' });
// A Focus halves poison and rot (rounded down, so they reach 0); a Blitz keeps both stacks whole.
{
  const focused = n => { const r = duel({}, {}, (B, u, t) => { u.stamina = 0; u.hp = 400; u.poison = n; u.rot = n; t.hp = 99999; }); r.B.queue = [r.u.uid]; E.nextTurn(r.B); return r.u; }; // out of stamina: the turn becomes a Focus
  const a = focused(90), b = focused(1);
  const z = duel({}, {}, (B, u, t) => { u.focusCount = 1; u.stamina = 15; u.hp = 400; u.maxHp = 1000; u.poison = 90; u.rot = 90; t.hp = 99999; });
  E.act(z.B, z.u, 'blitz');
  const ok = a.focusCount === 1 && a.poison === 45 && a.rot === 45 && b.poison === 0 && b.rot === 0 && z.u.poison === 90 && z.u.rot === 90 && z.u.maxHp === 910;
  if (!ok) fails++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} a Focus halves poison and rot, a Blitz sets both off and keeps them: ${a.poison}/${a.rot}, ${b.poison}/${b.rot}, ${z.u.poison}/${z.u.rot}, max HP ${z.u.maxHp}`);
}
// A Block sets off half the rot as lost max HP, at least blockMin.
{
  const blocked = rot => { const r = duel({}, {}, (B, u, t) => { u.hp = 400; u.maxHp = 1000; u.rot = rot; t.hp = 99999; }); E.act(r.B, r.u, 'block'); return r.u; };
  const ok = blocked(90).maxHp === 955 && blocked(6).maxHp === 990 && blocked(0).maxHp === 1000;
  if (!ok) fails++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} a Block sets off half the rot, at least 10`);
}
// Enemies don't get to dodge their poison: it never wears off, so holding back would stall the battle for ever.
{
  const poisoned = (stamina, focused) => {
    E.seed(1);
    const mk = (side, name) => E.makeUnit(E.createCharacter({ name, level: 12, cls: 'FIGHTER', element: 'FIRE', enhancer: 'ATK' }), side);
    const hero = mk('party', 'Hero'), foe = mk('enemy', 'Foe');
    const B = E.newBattle([hero], [foe]);
    B.round = 3; B.turn = 6; B.queue = [];
    for (const x of [hero, foe]) { x.barrier = 0; x.parry = 0; x.shield = 0; x.sneak = 0; }
    hero.hp = 99999; hero.stamina = 20; foe.stamina = stamina; foe.focusCount = focused; foe.hp = 32; foe.poison = 94;
    return { B, foe, c: E.aiChoose(B, foe) };
  };
  let r = poisoned(60, 0);
  let ok = ['basic', 'special', 'ultimate'].includes(r.c.action);
  if (ok) { E.act(r.B, r.foe, r.c.action, r.c.target); ok = r.foe.dead; }
  if (!ok) fails++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} a poisoned enemy attacks anyway and its poison knocks it out: ${r.c.action}`);
  // Across several of its own turns it must attack at least once (no endless Block / Blitz loop).
  r = poisoned(10, 1);
  let attacked = false;
  for (let i = 0; i < 4 && !attacked && !r.foe.dead; i++) {
    const c = E.aiChoose(r.B, r.foe);
    attacked = ['basic', 'special', 'ultimate'].includes(c.action);
    E.act(r.B, r.foe, c.action, c.target);
    if (r.foe.stamina < D.FOCUS_THRESHOLD) r.foe.stamina = D.FOCUS_RECOVERY; // stand-in for the Focus between turns
  }
  if (!attacked) fails++;
  console.log(`${attacked ? 'ok  ' : 'FAIL'} a poisoned enemy low on stamina does not loop Block and Blitz`);
}
// Blocks (immune / absorb / repel) are learned in battle (B.intel), then avoided.
const immuneSetup = learned => (B, u, t) => {
  const t2 = E.makeUnit(E.createCharacter({ name: 'Foe2', level: 12, cls: 'FIGHTER', element: 'FIRE' }), 'enemy');
  t2.uid = 'foe2'; t2.immune = []; t.immune = ['FIRE', 'PHYSICAL']; t.hp = 99999; t2.hp = 99999; t2.stamina = 20; t.stamina = 20; B.units.push(t2);
  u.stamina = 40;
  if (learned) B.intel = { [u.side]: { [t.uid]: { FIRE: 'immune', PHYSICAL: 'immune' } } };
};
check('avoids a foe it has learned is immune to its element', {}, {}, immuneSetup(true), { target: 'foe2' });
check('learns a repel from a real hit', {}, {}, (B, u, t) => {
  t.repel = [u.moves.basic.element]; t.hp = 99999;
  E.act(B, u, 'basic', t.uid);
  if (E.knownAffinity(B, u.side, t, u.moves.basic.element) !== 'repel') throw Error('repel not learned');
  u.stamina = 40;
}, {});

// --- Boss tactics ---
check('boss blocks the last turn of its Damage Check when the party is one hit from passing', {}, {}, (B, u, t) => {
  u.isBoss = true; u.mechanics = ['DAMAGE_CHECK']; u.dmgCheck = { start: u.hp, turns: 1, need: 300, round: 4 }; t.stamina = 90;
}, { action: 'block', why: 'boss:stallCheck' });
check('boss does not stall a Damage Check the party cannot reach', {}, {}, (B, u, t) => {
  u.isBoss = true; u.mechanics = ['DAMAGE_CHECK']; u.dmgCheck = { start: u.hp, turns: 1, need: 99999, round: 4 }; u.def = 3000; t.stamina = 90; t.hp = 99999;
}, { why: 'special' });
check('Bloodlust boss under 75% HP attacks instead of blocking', {}, {}, (B, u, t) => {
  u.isBoss = true; u.mechanics = ['BLOODLUST']; u.hp = Math.round(u.baseMaxHp * 0.5);
  u.stamina = 40; u.def = 300; u.atk = 300; t.atk = 520; t.def = 900; t.stamina = 90; t.hp = 99999;
}, { why: 'special' });
check('blocking a Bloodlust boss counts the healing it denies', {}, {}, (B, u, t) => {
  t.isBoss = true; t.mechanics = ['BLOODLUST']; t.hp = Math.round(t.baseMaxHp * 0.5);
  u.stamina = 40; u.def = 300; u.atk = 300; t.atk = 520; t.def = 900; t.stamina = 90;
}, { action: 'block', why: 'block' });

// --- Learning affinities ---
check('Psychic attacks reveal one unknown affinity each', { element: 'PSYCHIC' }, {}, (B, u, t) => {
  t.weak = ['FIRE']; t.resist = ['ICE']; t.repel = []; t.immune = []; t.absorb = []; t.hp = 99999;
  const count = () => Object.keys((B.intel?.[u.side] || {})[t.uid] || {}).length;
  if (u.moves.basic.element !== 'PSYCHIC') throw Error('test fighter needs a Psychic basic');
  E.act(B, u, 'basic', t.uid);
  if (!B.log.some(l => l.text.includes('Psychic insight')) && !B.log.some(l => l.text.includes('misses'))) throw Error('no insight');
  if (B.log.some(l => l.text.includes('Psychic insight')) && count() < 1) throw Error('insight not recorded');
  u.stamina = 40;
}, {});
{
  const foe = E.makeEnemy({ card: 'Bulbasaur' }, 10), me = E.makeUnit(E.createCharacter({ name: 'Me', level: 10, cls: 'FIGHTER', element: 'FIRE' }), 'party');
  const B = E.newBattle([me], [foe], { noLevelGap: true, known: { Bulbasaur: { FIRE: 'weak' } } });
  const ok = E.knownAffinity(B, 'party', foe, 'FIRE') === 'weak' && !B.meta.known;
  if (!ok) fails++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} carries affinities learned in earlier battles (meta.known)`);
}

console.log(fails ? `\n${fails} AI case(s) failed` : '\nall AI cases passed');
process.exit(fails ? 1 : 0);
