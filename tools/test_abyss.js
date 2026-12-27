#!/usr/bin/env node
/** The Abyss run rules: seeded rooms, random builds, loot that replaces gear. */
const assert = require('node:assert/strict');
global.window = global;
for (const f of ['siegeling_data', 'data', 'vs_data', 'siegelings', 'traits', 'engine', 'abyss']) require(`../js/${f}.js`);
const X = AVAbyss, A = AVData.ABYSS, E = AVEngine;

const a = X.newRun(42), b = X.newRun(42);
assert.equal(a.fighters[0].card, b.fighters[0].card, 'the same seed rolls the same fighter');
assert.deepEqual(a.rooms, b.rooms, 'the same seed plans the same rooms');
assert.equal(a.rooms[0], 'fight');
assert.equal(a.rooms[a.rooms.length - 1], 'boss');
assert.equal(a.rooms.length, A.rooms);
for (const kind of ['rest', 'shop', 'recruit', 'loot']) assert.ok(a.rooms.includes(kind), `a descent includes a ${kind} room`);

const other = X.newRun(99);
assert.notEqual(a.fighters[0].id, other.fighters[0].id);

assert.equal(a.choices.length, A.choices, 'new run offers 3 starter choices');
assert.equal(new Set(a.choices.map(c => c.card)).size, A.choices, 'all 3 starter choices are distinct fighters');
assert.equal(a.locked, false);
X.selectChoice(a, 1);
assert.equal(a.picked, 1);
const kept = a.fighters[0].card;
assert.equal(kept, a.choices[1].card);
X.begin(a);
assert.equal(a.phase, 'room');
assert.equal(a.locked, true, 'descending locks in the chosen champion');
assert.equal(a.choices, null);
assert.equal(a.fighters[0].card, kept);
X.selectChoice(a, 0);
assert.equal(a.fighters[0].card, kept, 'locked run cannot change champion');

for (let depth = 0; depth < a.rooms.length; depth++) {
  a.depth = depth;
  const map = X.roomMap(a);
  const again = X.roomMap(a);
  assert.deepEqual(map.tiles, again.tiles, `room ${depth} map is stable`);
  assert.equal(X.tile(map, map.spawn.x, map.spawn.y), X.FLOOR);
  assert.equal(X.tile(map, map.exit.x, map.exit.y), X.FLOOR);
  const path = X.pathTo({ ...a, room: { ...a.room, x: map.spawn.x, y: map.spawn.y, resolved: true } }, map.exit.x, map.exit.y);
  assert.ok(path.length, `room ${depth} exit can be reached`);
  const foes = X.roomFoes({ ...a, depth });
  for (const foe of foes) assert.ok(E.findCard(foe.card), `${foe.card} is a database card`);
}

a.depth = 0;
a.room = { resolved: false, used: false, x: X.roomMap(a).spawn.x, y: X.roomMap(a).spawn.y };
const locked = X.walkTo(a, X.roomMap(a).exit.x, X.roomMap(a).exit.y);
assert.notEqual(locked.event, 'next', 'the north door stays shut until the room is cleared');

const hero = a.fighters[0];
const before = { title: hero.gear.title, arm: hero.gear.arm, pet: hero.gear.pet };
X.finishFight(a, true, [{ id: hero.id, hp: null, level: hero.level, xp: hero.xp, moves: hero.moves, equipped: hero.equipped, gear: hero.gear }]);
assert.equal(a.phase, 'loot');
assert.equal(a.offers.length, 4);
const title = a.offers.find(o => o.kind === 'title');
X.applyOffer(a, hero.id, title);
assert.equal(hero.gear.title, title.name);
assert.notEqual(hero.gear.title, before.title === title.name ? '' : before.title);
assert.equal(hero.gear.arm, before.arm, 'taking a title leaves the arm');
assert.equal(a.room.resolved, true);

const lost = X.newRun(7);
X.begin(lost);
X.finishFight(lost, false, [{ id: lost.fighters[0].id, hp: 0, level: 5, xp: 0 }]);
assert.equal(lost.phase, 'over');

const shopRun = X.newRun(3);
X.begin(shopRun);
shopRun.rooms[0] = 'shop';
shopRun.gold = 200;
const stock = X.openShop(shopRun);
const gear = stock.find(i => i.kind === 'arm');
const worn = shopRun.fighters[0].gear.arm;
assert.equal(X.buy(shopRun, gear.id, shopRun.heroId).ok, true);
assert.equal(shopRun.fighters[0].gear.arm, gear.name);
assert.notEqual(shopRun.fighters[0].gear.arm, worn === gear.name ? 'nope' : worn);
assert.ok(shopRun.gold < 200);
X.leaveShop(shopRun);
assert.equal(shopRun.room.resolved, true);

const rest = X.newRun(5);
X.begin(rest);
rest.rooms[0] = 'rest';
rest.fighters[0].hp = 12;
X.useRest(rest);
assert.equal(rest.fighters[0].hp, null);
assert.equal(rest.room.resolved, true);

const rec = X.newRun(8);
X.begin(rec);
const ally = X.offerRecruit(rec).fighter;
X.takeRecruit(rec);
assert.equal(rec.party.length, 2);
assert.ok(rec.fighters.some(c => c.id === ally.id));
const ally2 = X.offerRecruit(rec).fighter;
X.takeRecruit(rec);
assert.equal(rec.party.length, 3);
// Even if someone asks to replace heroId when full, the locked starter champion stays in the party.
const ally3 = X.offerRecruit(rec).fighter;
X.takeRecruit(rec, rec.heroId);
assert.ok(rec.party.includes(rec.heroId), 'locked starter champion cannot be replaced by a recruit');
assert.ok(rec.party.includes(ally3.id));

const up = X.newRun(11);
X.begin(up);
const atk = E.charStats(up.fighters[0]).atk;
X.applyOffer(up, up.heroId, { kind: 'upgrade', stat: 'atk', amount: A.upgrade.atk });
assert.equal(E.charStats(up.fighters[0]).atk, atk + A.upgrade.atk);

assert.equal(X.restore(null), null);
assert.equal(X.restore(a).seed, a.seed);

const z0 = X.zoneOf(0), z4 = X.zoneOf(4), z11 = X.zoneOf(11);
assert.equal(z0.id, 'ruin');
assert.equal(z4.id, 'crystal');
assert.equal(z11.id, 'rift');

// Stratum threshold reveal progression
const revRun = X.newRun(77);
X.begin(revRun);
assert.equal(X.revealedZoneIdx(revRun), 0);
assert.equal(X.revealedDepth(revRun), 3);
assert.equal(X.isFloorRevealed(revRun, 3), true);
assert.equal(X.isFloorRevealed(revRun, 4), false);
revRun.depth = 3; revRun.room.resolved = true; // cleared Floor 4 -> reveals Crystal Cavern
assert.equal(X.revealedZoneIdx(revRun), 1);
assert.equal(X.revealedDepth(revRun), 7);
assert.equal(X.isFloorRevealed(revRun, 7), true);
assert.equal(X.isFloorRevealed(revRun, 8), false);
revRun.depth = 7; revRun.room.resolved = true; // cleared Floor 8 -> reveals Rift Core
assert.equal(X.revealedZoneIdx(revRun), 2);
assert.equal(X.revealedDepth(revRun), 11);
assert.equal(X.isFloorRevealed(revRun, 11), true);

const snap = JSON.stringify(a);
const bossPrev = X.floorPreview(a, A.rooms - 1);
assert.equal(bossPrev.kind, 'boss');
assert.ok(bossPrev.lead && bossPrev.lead.card && bossPrev.lead.cls);
assert.equal(X.floorPreview(a, 0).kind, a.rooms[0]);
assert.equal(JSON.stringify(a), snap, 'floorPreview must not mutate run');

// Stratum-end fights and stepping-stone trail nodes
const tr = X.newRun(42);
assert.ok(['fight', 'elite'].includes(tr.rooms[3]), 'end of Ruin Shaft (Floor 4) is a fight');
assert.ok(['fight', 'elite'].includes(tr.rooms[7]), 'end of Crystal Cavern (Floor 8) is a fight');
assert.equal(tr.trail.length, A.rooms - 1, 'trail has one leg between each pair of numbered floors');
assert.ok(tr.trail.every(leg => leg.length === A.trailNodes), 'each leg has the configured number of trail nodes');
assert.deepEqual(tr.trail, X.newRun(42).trail, 'same seed plans identical trail nodes');
const flatTrail = tr.trail.flat();
assert.ok(flatTrail.some(n => n.predetermined), 'some trail nodes are predetermined');
assert.ok(flatTrail.some(n => !n.predetermined && !n.revealed), 'some trail nodes start as mystery "?" nodes');
assert.ok(flatTrail.some(n => n.kind === 'fight'), 'trail includes ambush fights between numbered floors');

// Stepping through Floor 1 -> Trail 1.1 -> Trail 1.2 -> Floor 2
X.begin(tr);
assert.equal(tr.step, -1);
tr.room.resolved = true;
const step1 = X.advance(tr);
assert.equal(step1.event, 'node');
assert.equal(tr.depth, 0);
assert.equal(tr.step, 0);
X.revealNode(tr);
assert.equal(tr.trail[0][0].revealed, true);
tr.trail[0][0].resolved = true;
const step2 = X.advance(tr);
assert.equal(step2.event, 'node');
assert.equal(tr.step, 1);
tr.trail[0][1].resolved = true;
const step3 = X.advance(tr);
assert.equal(step3.event, 'floor');
assert.equal(tr.depth, 1);
assert.equal(tr.step, -1);

// Trail fight encounter + resolution
const tf = X.newRun(55);
X.begin(tf);
tf.room.resolved = true;
X.advance(tf);
tf.trail[0][0].kind = 'fight';
tf.trail[0][0].revealed = true;
const enc = X.encounter(tf);
assert.match(enc.title, /Trail 1·1/);
assert.ok(enc.foes.length >= 1);
X.finishFight(tf, true, [{ id: tf.heroId, hp: null, level: 5, xp: 0 }]);
assert.equal(tf.phase, 'loot');
X.skipLoot(tf);
assert.equal(tf.trail[0][0].resolved, true);

// New specialty stop 1: Summon Shrine
const sr = X.newRun(61);
X.begin(sr);
sr.rooms[0] = 'summon';
const sumOffer = X.offerSummons(sr);
assert.equal(sumOffer.choices.length, 3, 'Summon Shrine rolls 3 summons');
X.takeSummon(sr, sr.heroId, sumOffer.choices[0].name);
assert.equal(sr.fighters[0].gear.pet, sumOffer.choices[0].name);
assert.equal(sr.room.resolved, true);

// New specialty stop 2: Item Found
const fr = X.newRun(62);
X.begin(fr);
fr.rooms[0] = 'find';
const found = X.rollFind(fr);
assert.ok(['gold', 'elixir', 'crystal', 'relic'].includes(found.type));
X.claimFind(fr, fr.heroId);
assert.equal(fr.room.resolved, true);

// New specialty stop 3: Trial Mini-Game
const mgr = X.newRun(63);
X.begin(mgr);
mgr.rooms[0] = 'minigame';
const mg = X.openMinigame(mgr);
assert.ok(['timing', 'shells'].includes(mg.game));
const goldBefore = mgr.gold;
const mgRes = X.settleMinigame(mgr, 2, mgr.heroId);
assert.equal(mgRes.tier, 2);
assert.ok(mgr.gold > goldBefore);
assert.ok(mgRes.boost && mgRes.boost.amount > 0);
assert.equal(mgr.room.resolved, true);

// New specialty stop 4: Abyssal Altar (Shrine)
const alr = X.newRun(64);
X.begin(alr);
alr.rooms[0] = 'shrine';
const atkBefore = E.charStats(alr.fighters[0]).atk;
X.useShrine(alr, 'blood', alr.heroId);
assert.ok(E.charStats(alr.fighters[0]).atk > atkBefore);
assert.ok(alr.fighters[0].hp > 0, 'Blood Pact never kills fighter');
assert.equal(alr.room.resolved, true);

// Legacy save without trail restores cleanly
const legacy = X.newRun(77);
delete legacy.trail; delete legacy.step;
const restored = X.restore(legacy);
assert.equal(restored.step, -1);
assert.equal(restored.trail.length, A.rooms - 1);

console.log('The Abyss rules passed.');
