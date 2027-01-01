#!/usr/bin/env node
/* The two playtest battle rules (D.BATTLE_RULES): the speed track and the Ultimate meter. Also enhancer keywords,
 * healing credit and taking back a growth point. */
const assert = require('node:assert/strict'), path = require('node:path');
for (const f of ['data', 'vs_data', 'traits', 'engine']) require(path.join(__dirname, `../js/${f}.js`));
const D = globalThis.AVData, E = globalThis.AVEngine, M = D.BATTLE_RULES.ultMeter;
E.seed(11);
const hero = (name, spd, o = {}) => { const u = E.makeUnit(E.createCharacter({ name, cls: 'FIGHTER', element: 'FIRE', level: 8, ...o }), 'party'); u.spd = spd; return u; };
const foe = spd => { const u = E.makeEnemy(D.REGIONS[1].enemies[0], 8); u.spd = spd; u.maxHp = u.hp = 1e6; return u; };
const fight = (rules, ...units) => E.newBattle(units.filter(u => u.side === 'party'), units.filter(u => u.side === 'enemy'), { rules });

// Standard rules are the default and leave no trace of either prototype.
let B = fight(undefined, hero('A', 50), foe(40));
assert.deepEqual(B.rules, { turnOrder: 'rounds', ultMeter: false });
assert.equal(B.track, undefined); assert.equal(B.units[0].ult, undefined);

// Track: turns follow Speed, and the forecast is right without moving anything.
B = fight({ turnOrder: 'track' }, hero('Fast', 90), foe(30));
const [fast, slow] = B.units, before = JSON.stringify(B), forecast = E.turnForecast(B, 12);
assert.equal(JSON.stringify(B), before, 'forecasting is read-only');
const seen = [];
for (let i = 0; i < 12; i++) { fast.stamina = slow.stamina = 100; fast.hp = fast.maxHp; seen.push(E.nextTurn(B).unit.uid); }
assert.deepEqual(seen, forecast);
assert.equal(seen.filter(id => id === fast.uid).length, 9, 'three times the Speed, three times the turns');
assert.equal(B.round, 6, 'two fighters: a round is two turns');

// However far apart the Speeds are, nobody is locked out: at most maxTurnRatio turns in a row, alone or in a crowd.
const ratio = D.BATTLE_RULES.track.maxTurnRatio;
for (const [mine, theirs] of [[10, [770]], [0.5, [100]], [15, [200, 100, 100]], [770, [1]]]) {
  const F = fight({ turnOrder: 'track' }, hero('Me', mine), ...theirs.map(foe)), order = E.turnForecast(F, 200);
  for (const a of F.units) for (const b of F.units) {
    let run = 0;
    for (const id of order) { if (id === b.uid) run = 0; else if (id === a.uid) assert.ok(++run <= ratio + 1, `${a.spd} against ${b.spd}: ${run} turns without an answer`); }
    const n = u => order.filter(id => id === u.uid).length;
    assert.ok(n(a) <= n(b) * ratio + ratio, `${a.spd} against ${b.spd}`);
  }
}
for (const card of globalThis.AVVS.cards) assert.ok(card.spd <= D.BATTLE_RULES.track.maxSpeed, `${card.n} has SPD ${card.spd}`);

// A guard holds until the slow fighter's own next turn, through every turn the fast one takes.
slow.stamina = 100; B.current = slow.uid;
assert.ok(E.act(B, slow, 'block').ok);
const guarded = slow.def; E.nextTurn(B); assert.equal(slow.def, guarded);

// Track state survives the battle checkpoint's JSON round trip.
const copy = JSON.parse(JSON.stringify(B)); assert.deepEqual(E.turnForecast(copy, 8), E.turnForecast(B, 8));

// Timeline rows (the turn-order display): right order and round numbers under both rules, and nothing moves.
for (const turnOrder of ['rounds', 'track']) {
  B = fight({ turnOrder }, hero('Fast', 90), hero('Mid', 60), foe(30));
  const rest = b => { for (const x of b.units) { x.stamina = 100; x.hp = x.maxHp; } };
  for (let start = 0; start < 5; start++) {
    rest(B);
    const was = JSON.stringify(B), rows = E.turnTimeline(B, 9), sim = JSON.parse(was);
    assert.equal(JSON.stringify(B), was, 'the timeline is read-only');
    assert.deepEqual(rows.map(t => t.uid), E.turnForecast(B, 9));
    const real = rows.map(() => { rest(sim); const id = E.nextTurn(sim).unit.uid; return [id, sim.round]; });
    assert.deepEqual(rows.map(t => [t.uid, t.round]), real, `${turnOrder} after ${start} turns`);
    assert.equal(rows.filter(t => t.first).length, new Set(rows.map(t => t.uid)).size, 'one soonest turn each');
    for (const t of rows) assert.ok(turnOrder === 'track' ? t.charge >= 0 && t.charge <= 1 : t.charge === null);
    E.nextTurn(B);
  }
  // A lost turn is marked once, on the soonest turn only.
  const slowest = B.units[2]; slowest.stunned = true;
  assert.deepEqual(E.turnTimeline(B, 14).filter(t => t.uid === slowest.uid).map(t => t.skip).slice(0, 2), ['stunned', null]);
  slowest.stunned = false; slowest.stamina = 0; slowest.sneak = 0;
  assert.equal(E.turnTimeline(B, 14).find(t => t.uid === slowest.uid).skip, 'focus');
}
for (const s of Object.values(D.TURN_SKIPS)) assert.ok(s.icon && s.label);

// Meter: starts empty, blocks the Ultimate, fills by Focus and by trading blows, empties on use.
B = fight({ ultMeter: true }, hero('Ult', 50), foe(40));
const u = B.units[0], t = B.units[1], ult = () => E.actionList(B, u).find(a => a.action === 'ultimate');
assert.ok(ult().move, 'the fighter has an Ultimate');
assert.equal(ult().enabled, false); assert.equal(ult().needsCharge, true);
assert.match(E.act(B, u, 'ultimate', t.uid).msg, /0% charged/);
u.focusCount = 1; u.stamina = 10; assert.ok(E.act(B, u, 'blitz').ok); // Blitz is a Focus
assert.equal(Math.floor(u.ult), M.focus);
t.hp = t.maxHp = 4000; t.barrier = t.parry = t.shield = 0; u.stamina = 100; u.critStrikes = 1;
const had = u.ult; E.act(B, u, 'special', t.uid); assert.ok(u.ult > had && t.ult > 0, 'both sides of a hit charge');
u.ult = M.max; u.stamina = 100; assert.equal(ult().enabled, true);
assert.ok(E.act(B, u, 'ultimate', t.uid).ok); assert.ok(u.ult < M.max, 'spent');

// AI battles finish under every combination.
for (const rules of [{ turnOrder: 'track' }, { ultMeter: true }, { turnOrder: 'track', ultMeter: true }]) for (let n = 0; n < 15; n++) {
  B = fight(rules, hero('A', 75), hero('B', 35), E.makeEnemy(D.REGIONS[1].enemies[n % 4], 8), E.makeEnemy(D.REGIONS[1].enemies[1], 8));
  for (let g = 0; !B.over && g < 2000; g++) {
    const r = E.nextTurn(B); if (!r || r.skipped) continue;
    for (let k = 0; k < 4 && !B.over; k++) { const c = E.aiChoose(B, r.unit), x = E.act(B, r.unit, c.action, c.target); if (!x.ok) { E.act(B, r.unit, 'block'); break; } if (!x.keepTurn) break; }
  }
  assert.ok(B.over, JSON.stringify(rules));
}

// Keywords: every enhancer has a plain tag of its own and an effect line with its numbers filled in.
const tags = Object.keys(D.ENHANCERS).map(D.enhancerTag);
assert.equal(new Set(tags).size, tags.length); assert.equal(D.enhancerTag('HLT'), 'Heal');
for (const k of Object.keys(D.ENHANCERS)) assert.ok(!/[{}]/.test(D.enhancerDoes(k, 120)), k);
assert.equal(D.enhancerDoes('HLT', 1245), 'Heals 1,245 HP');

// Healing an ally is credited to the healer; the ally's own `healed` still counts what it got back.
const healer = hero('Mend', 50, { cls: 'HEALER' }), ally = hero('Hurt', 50); healer.moves.enhancer = E.generateEnhancer('HLT', 8, []);
B = fight({}, healer, ally, foe(10)); ally.hp = 1; healer.stamina = 100;
E.act(B, healer, 'enhancer', ally.uid);
assert.ok(ally.stats.healed > 0); assert.equal(healer.stats.mended, ally.stats.healed); assert.equal(ally.stats.mended, 0);

// A growth point can be taken back, never below zero.
const c = E.createCharacter({ name: 'G', cls: 'MAGE', element: 'FIRE', level: 3 }); E.growthOf(c).plan = 'manual'; E.respecGrowth(c);
assert.equal(E.spendGrowth(c, 'atk'), 1); assert.equal(E.unspendGrowth(c, 'atk'), 1); assert.equal(E.unspendGrowth(c, 'atk'), 0); assert.equal(E.growthFree(c), 2);
console.log('battle rules OK');
