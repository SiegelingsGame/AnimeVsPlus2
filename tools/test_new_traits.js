'use strict';
// The ten playtest traits (AVTraits.NEW_TRAITS): one battle check per rule, and nothing about them reaches the save.
const assert = require('node:assert/strict');
global.window = global;
for (const file of ['data', 'vs_data', 'traits', 'engine']) require('../js/' + file);
const E = AVEngine, D = AVData, N = D.NEW_TRAITS, NT = AVTraits.NEW_TRAITS;
E.seed(5);
assert.equal(Object.keys(NT).length, 10);
for (const [k, T] of Object.entries(NT)) { assert(T.desc.length > 20, k); assert(!AVTraits.TRAITS[k], `${k} clashes with a universe`); assert(D.FX.traits[k], `${k} effect`); }

const pet = AVVS.pets.find(p => D.ELEMENTS[p.ty]).n;
const hero = (testTrait, cls = 'FIGHTER') => {
  const c = E.createCharacter({ name: 'Hero', level: 20, cls, element: 'FIRE', universe: 'Naruto' });
  c.testTrait = testTrait; c.gear.pet = pet;
  return c;
};
/** One hero against `foes` dummies that neither miss, die nor dodge. */
function fight(trait, foes = 1, opts = {}) {
  const c = hero(trait), u = E.makeUnit(c, 'party', { gear: c.gear });
  const ts = Array.from({ length: foes }, (_, i) => E.makeUnit(E.createCharacter({ name: 'Dummy' + i, level: 20, cls: 'TANK', element: 'ICE' }), 'enemy', opts));
  for (const t of ts) { t.maxHp = t.hp = 1e6; t.shield = t.parry = t.barrier = 0; t.def = 100; }
  const allies = opts.allies || [];
  const B = E.newBattle([u, ...allies], ts);
  for (const m of [u.moves.basic, u.moves.special, u.moves.ultimate]) Object.assign(m, { element: 'LIGHT' });
  u.parry = 0;
  return { c, u, t: ts[0], ts, B };
}
/** Advance to the next turn this unit takes; everyone else does nothing. */
function turn(B, u) { for (let i = 0; i < 40; i++) { const r = E.nextTurn(B); if (!r || r.unit === u) return r; } throw Error('no turn'); }
const act = (B, u, a, t) => { const r = E.act(B, u, a, t && t.uid); assert(r.ok, `${a}: ${r.msg}`); return r; };
/** Focus happens by itself when a turn starts without the stamina for a move. */
const focus = (B, u) => { u.stamina = 0; const n = u.focusCount; turn(B, u); assert.equal(u.focusCount, n + 1); };
const said = (B, text) => B.log.filter(l => l.text.includes(text)).length;

{ // the trait replaces the universe trait for the battle only
  const { c, u } = fight('Crescendo');
  assert.equal(u.universe, 'Crescendo'); assert.equal(c.universe, 'Naruto');
  assert.equal(E.makeUnit(hero('No such trait'), 'party').universe, 'Naruto');
}
{ // Crescendo: growing AP, free Ultimate on Resolve, keeps the turn
  const { u, t, B } = fight('Crescendo');
  const gains = [];
  for (let i = 0; i < 3; i++) { const ap = u.apBuff; focus(B, u); gains.push(u.apBuff - ap); }
  assert(gains[0] < gains[1] && gains[1] < gains[2], gains.join());
  const st = u.stamina, casts = said(B, u.moves.ultimate.name);
  assert.equal(act(B, u, 'resolve').keepTurn, true);
  assert.equal(u.stamina, st + D.RESOLVE_STAMINA, 'the Ultimate costs nothing');
  assert.equal(said(B, u.moves.ultimate.name), casts + 1);
  const plain = fight('Rival'); plain.u.focusCount = 1;
  assert(!act(plain.B, plain.u, 'resolve').keepTurn, 'other Resolves still end the turn');
}
{ // Counterguard
  const { u, B } = fight('Counterguard');
  const n = said(B, u.moves.basic.name); act(B, u, 'block');
  assert.equal(said(B, u.moves.basic.name), n + 1); assert.equal(u.tr.guards, 1);
  u.focusCount = 1; act(B, u, 'resolve'); assert.equal(said(B, 'turns 1 Blocks'), 1);
}
{ // Bonded: they attack together and never chain
  const { u, t, B } = fight('Bonded');
  assert(D.ELEMENTS[u.summon.type], 'an attacking summon');
  const basics = () => said(B, `'s ${u.moves.basic.name}`), calls = () => u.stats.summons;
  u.focusCount = 1;
  act(B, u, 'resolve'); assert.deepEqual([basics(), calls()], [0, 1], 'Resolve: the summon alone');
  u.stamina = 100; u.summonUses = 1;
  act(B, u, 'summon', t); assert.deepEqual([basics(), calls()], [1, 2], 'summon -> one Basic');
  act(B, u, 'basic', t); assert.deepEqual([basics(), calls()], [2, 3], 'Basic -> one summon');
}
{ // Reservoir
  const { u, B } = fight('Reservoir');
  turn(B, u); const one = u.tr.store; assert(one > 0);
  act(B, u, 'block'); assert(Math.abs(u.tr.store - one * (1 + N.reservoir.block)) <= 1);
  u.focusCount = 1; u.stamina = 20; const bank = u.tr.store, atk = u.atk;
  act(B, u, 'blitz'); assert.equal(u.tr.store, 0); assert(u.atk - atk > bank / 2, 'Blitz spends the bank');
  u.tr.store = 50; const ap = u.apBuff; act(B, u, 'resolve'); assert.deepEqual([u.apBuff - ap, u.tr.store], [50, 0]);
}
{ // Phases
  const { u, t, B } = fight('Phases');
  const swing = a => { B.turn++; u.stamina = 100; act(B, u, a, t); return u.tr.combo; };
  t.spd = 5; u.spd = 95; // fast enough that a roll never misses
  const seen = ['basic', 'special', 'basic', 'basic'].map(swing);
  assert(seen[3] === 0 && Math.max(...seen) >= 1, seen.join());
  const own = u.moves.special.name; u.focusCount = 1; act(B, u, 'resolve');
  assert.equal(u.moves.basic.name, own); u.stamina = 100;
  const orig = u.tr.phaseMoves.basic.name;
  u.hp = u.maxHp; act(B, u, 'basic', t); assert.equal(said(B, 'Phase 3'), 0, 'not above half HP');
  u.hp = Math.round(u.maxHp * 0.4); act(B, u, 'basic', t); assert.equal(said(B, `Phase 3: ${orig}`), 1);
  const early = fight('Phases'); early.u.hp = 50; act(early.B, early.u, 'basic', early.t);
  assert.equal(said(early.B, 'Phase 3'), 0, 'Phase 3 needs Phase 2');
}
{ // Rival
  const { u, t, B } = fight('Rival');
  const atk = u.atk; focus(B, t); assert(u.atk > atk);
  u.focusCount = 2; const hp = u.maxHp; act(B, u, 'resolve'); assert.equal(u.maxHp - hp, 3 * N.rival.hp);
}
{ // Zero Point: dodges
  const { u, t, B } = fight('Zero Point');
  const hit = () => { const hp = u.hp; t.stamina = 100; t.critStrikes = 1; act(B, t, 'basic', u); return hp - u.hp; }; // a crit never misses
  focus(B, u); assert.equal(u.stamina, 100);
  assert(hit() > 0, 'no dodge with stamina left'); u.hp = u.maxHp;
  u.stamina = 0; u.lastTurnAction = 'basic';
  assert.equal(hit(), 0); assert(hit() > 0, 'one dodge per Focus'); u.hp = u.maxHp;
  focus(B, u); act(B, u, 'ultimate', t); assert.equal(u.stamina, 20);
  act(B, u, 'block'); assert.equal(u.stamina, 0);
  assert.deepEqual([hit(), hit(), hit()], [0, 0, 0], 'Block to 0 ST dodges everything');
}
{ // Zero Point: Resolve
  const { c, u, t, B } = fight('Zero Point');
  const saved = JSON.stringify(c);
  u.focusCount = 1; u.stamina = 70; u.burn = 50; act(B, u, 'resolve');
  const copy = B.units.find(x => x.tr.copyOf === u.uid);
  assert.deepEqual([u.stamina, copy.stamina, copy.hp, copy.maxHp, copy.side], [0, 70, 1, 1, 'party']);
  assert.deepEqual([copy.charId, copy.grow, copy.arm, copy.burn], [null, null, null, 0]);
  assert.deepEqual(Object.keys(copy.moves), Object.keys(u.moves));
  assert.deepEqual(E.actionList(B, copy).map(a => a.action).filter(a => ['focus', 'blitz', 'resolve', 'summon'].includes(a)), []);
  for (let i = 0; i < 3; i++) { const hp = u.hp; t.stamina = 100; t.critStrikes = 1; act(B, t, 'basic', u); assert.equal(u.hp, hp); }
  assert.deepEqual(JSON.parse(JSON.stringify(B)).units.length, B.units.length, 'battle state stays plain');
  // half damage: the same critical Basic from both, averaged over the damage roll
  const mean = x => { let sum = 0; for (let i = 0; i < 60; i++) { const hp = t.hp; x.stamina = 100; x.critStrikes = 1; x.apBuff = 0; x.atk = 500; x.burn = 0; act(B, x, 'basic', t); sum += hp - t.hp; } return sum; };
  const ratio = mean(copy) / mean(u); assert(Math.abs(ratio - N.zeroPoint.copyPower) < 0.05, `copy damage share ${ratio}`);
  copy.stamina = 0; copy.sneak = 0;
  turn(B, copy); assert(copy.dead, 'fades when spent'); assert(!B.over);
  u.stamina = 0; if (!u.tr.untouchable) u.tr.untouchable = 1; turn(B, u);
  assert.equal(u.tr.untouchable, 0, 'untouchable ends with your next turn'); assert.equal(u.stamina, 100);
  assert.equal(JSON.stringify(c), saved, 'the saved fighter is untouched');
}
{ // Last Stand
  const { u, t, B } = fight('Last Stand');
  u.focusCount = 1; act(B, u, 'resolve'); u.hp = 1; t.critStrikes = 1; t.atk = 1e5; act(B, t, 'basic', u);
  assert(!u.dead && !u.resolved); assert.equal(u.hp, Math.max(1, Math.round(u.maxHp * N.lastStand.hp)));
  act(B, u, 'resolve'); u.hp = 1; t.stamina = 100; t.critStrikes = 1; act(B, t, 'basic', u); assert(u.dead, 'only once');
}
{ // Final Hour
  const a = fight('Final Hour', 2); assert.equal(a.u.tr.clock, 12);
  for (let i = 0; i < 3; i++) { turn(a.B, a.u); a.u.stamina = 100; a.u.blockDisabled = false; const hp = a.u.hp; act(a.B, a.u, 'block'); assert.equal(a.u.hp, Math.round(hp * 0.9)); }
  assert.equal(a.u.tr.clock, 3); const c = a.u.tr.clock;
  a.t.poison = 5; a.u.stamina = 100; act(a.B, a.u, 'basic', a.t); assert.equal(a.u.tr.clock, c, 'attacks do not tick it');
  for (let i = 0; i < 3 && !a.B.over; i++) { a.u.stamina = 100; turn(a.B, a.u); }
  assert(a.B.over && a.B.winner === 'party' && a.ts.every(t => t.dead));
  const b = fight('Final Hour', 1, { isBoss: true }); b.u.tr.clock = 1; b.u.stamina = 100; turn(b.B, b.u);
  assert(!b.t.dead); assert.equal(b.t.hp, 5e5); turn(b.B, b.u); assert.equal(b.t.hp, 5e5, 'once per battle');
}
{ // Link Chain
  const ally = E.makeUnit(hero('Link Chain'), 'party');
  const { u, B } = fight('Link Chain', 1, { allies: [ally] });
  const T = NT['Link Chain'], H = { alliesOf: () => [u, ally], log() {}, fmt: String }, out = el => T.dmgOut(B, u, H, { dmg: 100, el });
  assert.equal(Math.round(out('FIRE')), 108); T.afterHit(B, u, H, { el: 'FIRE' });
  assert.equal(Math.round(out('FIRE')), 135); assert.equal(Math.round(out('ICE')), 108);
}
console.log('New traits passed: 10 traits.');
