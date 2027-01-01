#!/usr/bin/env node
/** The Abyss run rules: 8 layers (98 stops) + hidden Floors 99 (Random Boon) & 100 (True Final Boss), boss mechanics, and loot. */
const assert = require('node:assert/strict');
global.window = global;
for (const f of ['siegeling_data', 'data', 'vs_data', 'siegelings', 'traits', 'engine', 'abyss']) require(`../js/${f}.js`);
const X = AVAbyss, A = AVData.ABYSS, E = AVEngine, D = AVData;

const a = X.newRun(42), b = X.newRun(42);
assert.equal(a.fighters[0].card, b.fighters[0].card, 'the same seed rolls the same fighter');
assert.deepEqual(a.rooms, b.rooms, 'the same seed plans the same 100 rooms');
assert.equal(a.rooms.length, 100, 'full Abyss plans 100 rooms (8 layers of 94 + 6-floor Final Layer)');
assert.equal(X.visibleTotal(a), 12, 'before Floor 12 is cleared, only 12 floors are revealed');
assert.equal(a.rooms[0], 'fight');
assert.equal(a.rooms[11], 'boss', 'Floor 12 is Layer 1 Boss');
assert.equal(a.rooms[93], 'boss', 'Floor 94 is Layer 8 Final Boss');
assert.equal(a.rooms[94], 'boss', 'Floor 95 is Final Layer Boss 1');
assert.equal(a.rooms[95], 'boss', 'Floor 96 is Final Layer Boss 2 (multiple of 12)');
assert.equal(a.rooms[96], 'boon', 'Floor 97 is Midpoint Heal & Random Boon Sanctuary');
assert.equal(a.rooms[97], 'boss', 'Floor 98 is Final Layer Boss 3');
assert.equal(a.rooms[98], 'boon', 'Floor 99 is Pre-Final Heal & Random Boon Sanctuary');
assert.equal(a.rooms[99], 'boss', 'Floor 100 is True Final Boss');
for (const kind of ['rest', 'shop', 'recruit', 'loot', 'summon', 'find', 'minigame']) {
  assert.ok(a.rooms.slice(0, 12).includes(kind), `Layer 1 includes a ${kind} stop`);
}

// Verify all 8 layers cover Floors 1-98 contiguously with growing eldritch monsters & progressive darkness
assert.equal(A.layers.length, 8, '8 Abyssal layers defined');
let expectedFrom = 0;
let prevScale = 0;
let prevDark = -1;
const seenIds = new Set(), seenMonsters = new Set();
for (const l of A.layers) {
  assert.equal(l.from, expectedFrom, `Layer ${l.num} starts at depth ${expectedFrom}`);
  expectedFrom = l.to + 1;
  assert.ok(!seenIds.has(l.id), `unique layer id ${l.id}`);
  seenIds.add(l.id);
  assert.ok(!seenMonsters.has(l.monster.kind), `unique eldritch monster ${l.monster.kind}`);
  seenMonsters.add(l.monster.kind);
  assert.ok(l.monster.scale > prevScale, `Layer ${l.num} eldritch monster grows (${l.monster.scale} > ${prevScale})`);
  prevScale = l.monster.scale;
  assert.ok(l.darkness[1] > prevDark, `Layer ${l.num} darkness deepens (${l.darkness[1]} > ${prevDark})`);
  prevDark = l.darkness[1];
}
assert.equal(expectedFrom, 94, '8 layers span exactly 94 numbered stops (depths 0..93)');
assert.equal(X.darknessAt(0), 0, 'Layer 1 starts completely bright');
assert.equal(X.darknessAt(11), 0, 'Layer 1 stays bright');
assert.ok(X.darknessAt(93) >= 0.99, 'Floor 94 reaches near-total darkness');
assert.ok(X.lightRadiusAt(93) <= 0.2, 'Layer 8 shrinks token lantern radius tightly');

// Verify every 12th floor (12..84, 96) plus Layer 8 Boss (94) and Final Layer bosses (95, 96, 98, 100) have real boss mechanics
const requiredBossDepths = [11, 23, 35, 47, 59, 71, 83, 93, 94, 95, 97, 99];
const seenBossCards = new Set();
for (const d of requiredBossDepths) {
  assert.equal(a.rooms[d], 'boss', `Floor ${d + 1} is a Boss`);
  assert.equal(a.revealed[d], true, `Floor ${d + 1} Boss is predetermined`);
  const enc = X.encounter({ ...a, depth: d });
  assert.ok(enc.mechanics.length >= 1, `Floor ${d + 1} Boss has boss fight mechanics`);
  for (const m of enc.mechanics) assert.ok(D.MECHANICS[m], `Floor ${d + 1} mechanic ${m} exists in D.MECHANICS`);
  assert.ok(E.findCard(enc.foes[0].card), `Floor ${d + 1} boss card exists`);
  seenBossCards.add(enc.foes[0].card);
  // Confirm AVEngine builds the boss unit with those mechanics cleanly
  const foeUnit = E.makeEnemy({ card: enc.foes[0].card }, enc.foes[0].level, {
    isBoss: true, hpMult: enc.foes[0].hpMult, mechanics: enc.foes[0].mechanics, gear: enc.foes[0].gear,
  });
  assert.deepEqual(foeUnit.mechanics, enc.mechanics, `Floor ${d + 1} engine enemy unit carries boss mechanics`);
}
assert.equal(seenBossCards.size, requiredBossDepths.length, 'all 10 boss floors pick distinct boss cards');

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
  if (a.rooms[depth] === 'fight' || a.rooms[depth] === 'elite' || a.rooms[depth] === 'boss') {
    const foes = X.roomFoes({ ...a, depth });
    for (const foe of foes) assert.ok(E.findCard(foe.card), `${foe.card} is a database card`);
  }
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
assert.equal(hero.gear.arm, before.arm, 'taking a title leaves the arm');
assert.equal(a.room.resolved, true);

// Floor 12 completion -> Layer 1 Completion Awards -> Layer 1 reveal -> Layer 2 (Floor 13)
const l1Run = X.newRun(55);
X.begin(l1Run);
const h1 = l1Run.fighters[0];
h1.hp = 10;
const atkPre12 = E.charStats(h1).atk;
const goldPre12 = l1Run.gold;
l1Run.depth = 11; // Floor 12 Boss
X.finishFight(l1Run, true, [{ id: h1.id, hp: 10, level: h1.level, xp: h1.xp, moves: h1.moves, equipped: h1.equipped, gear: h1.gear }]);
assert.equal(l1Run.phase, 'layerClear', 'beating Floor 12 enters Layer 1 Completion Awards');
assert.equal(l1Run.layerReward.reveal, 'layers', 'Floor 12 triggers the 8-layer reveal cutscene');
assert.equal(l1Run.offers.length, 4, 'Layer 1 awards include a 4-choice bonus cache');
const claim12 = X.claimLayerReward(l1Run, h1.id, l1Run.offers[0]);
assert.equal(claim12.reveal, 'layers');
assert.equal(l1Run.layer1Revealed, true, 'Layer 1 reveal flag is set');
assert.equal(X.visibleTotal(l1Run), 94, 'after Floor 12 reveal, visibleTotal becomes 94');
assert.equal(l1Run.depth, 11, 'awards stay on Floor 12 until the crossing rolls');
assert.equal(X.pending(l1Run), true);
assert.equal(h1.hp, null, 'Layer Completion Awards full-heal before crossings');
while (X.pending(l1Run)) { assert(X.rollCrossing(l1Run)); assert(X.acknowledgeCrossing(l1Run)); }
assert.equal(X.tryExit(l1Run).event, 'next');
assert.equal(l1Run.depth, 12, 'advances onto Floor 13 (Layer 2) after the crossing');
assert.equal(X.layerOf(l1Run.depth).num, 2);
assert.ok(E.charStats(h1).atk >= atkPre12 + Math.round(202 * A.layers[0].award.boost), 'Layer Completion Awards permanently buff party ATK');
assert.ok(l1Run.gold > goldPre12 + A.layers[0].award.gold, 'Layer Completion Awards pay gold bounty');

// Floor 94 completion -> feels like the end -> Final Layer reveal -> 6-floor Boss Gauntlet (95, 96, 97 Boon, 98, 99 Boon, 100)
l1Run.depth = 93; // Floor 94 Final Boss
l1Run.room.resolved = false;
X.finishFight(l1Run, true, [{ id: h1.id, hp: 50, level: 80, xp: 0, moves: h1.moves, equipped: h1.equipped, bonus: h1.bonus, gear: h1.gear }]);
assert.equal(l1Run.phase, 'layerClear', 'Floor 94 awards completion rewards');
assert.equal(l1Run.layerReward.reveal, 'finale', 'Floor 94 triggers the Final Layer twist cutscene');
const claim94 = X.claimLayerReward(l1Run, h1.id, l1Run.offers[3]);
assert.equal(claim94.reveal, 'finale');
assert.equal(l1Run.finaleRevealed, true);
assert.equal(X.visibleTotal(l1Run), 100, 'after Floor 94 reveal, visibleTotal becomes 100');
assert.equal(l1Run.depth, 93, 'awards stay on Floor 94 until the crossing rolls');
assert.equal(X.pending(l1Run), true);
assert.equal(h1.hp, null, 'Layer Completion Awards full-heal before crossings');
while (X.pending(l1Run)) { assert(X.rollCrossing(l1Run)); assert(X.acknowledgeCrossing(l1Run)); }
assert.equal(X.tryExit(l1Run).event, 'next');
assert.equal(l1Run.depth, 94, 'advances onto Floor 95 (first boss of the 6-floor Final Layer)');
assert.equal(X.currentKind(l1Run), 'boss');

// Midpoint Heal & Random Boon sanctuaries on Floor 97 (depth 96) & Floor 99 (depth 98) roll two distinct boons
l1Run.depth = 96; l1Run.room.resolved = false; h1.hp = 1;
const atkPreBoon97 = E.charStats(h1).atk;
const boon97 = X.rollBoon(l1Run);
assert.ok(boon97 && boon97.name && boon97.desc, 'Floor 97 rolls a valid midpoint random boon');
X.claimBoon(l1Run, h1.id);
assert.equal(h1.hp, null, 'Floor 97 Sanctuary full-heals and revives the party');
assert.ok(E.charStats(h1).atk > atkPreBoon97, 'Floor 97 Boon boosts party stats');

l1Run.depth = 98; l1Run.room.resolved = false; h1.hp = 1;
const atkPreBoon99 = E.charStats(h1).atk;
const boon99 = X.rollBoon(l1Run);
assert.ok(boon99 && boon99.name && boon99.id !== boon97.id, 'Floor 99 rolls a distinct random boon from Floor 97');
X.claimBoon(l1Run, h1.id);
assert.equal(h1.hp, null, 'Floor 99 Sanctuary full-heals and revives the party');
assert.ok(E.charStats(h1).atk > atkPreBoon99, 'Floor 99 Boon boosts party stats');
assert.equal(l1Run.room.resolved, true);
assert.equal(X.tryExit(l1Run).event, 'crossing');
while (X.pending(l1Run)) { assert(X.rollCrossing(l1Run)); assert(X.acknowledgeCrossing(l1Run)); }
const to100 = X.tryExit(l1Run);
assert.equal(to100.event, 'next');
assert.equal(l1Run.depth, 99, 'steps onto Floor 100 True Final Floor');

// Floor 100 True Final Boss -> True Victory
const enc100 = X.encounter(l1Run);
assert.equal(enc100.trueFinal, true);
assert.equal(enc100.mechanics.length, 6, 'Floor 100 True Final Boss wields 6 boss tactics');
X.finishFight(l1Run, true, [{ id: h1.id, hp: 500, level: h1.level, xp: 0, moves: h1.moves, equipped: h1.equipped, bonus: h1.bonus, gear: h1.gear }]);
assert.equal(l1Run.phase, 'won');
assert.equal(l1Run.won, true);
assert.equal(l1Run.trueVictory, true);
assert.equal(l1Run.cleared, 100);

const lost = X.newRun(7);
X.begin(lost);
X.finishFight(lost, false, [{ id: lost.fighters[0].id, hp: 0, level: 5, xp: 0 }]);
assert.equal(lost.phase, 'over');

// Boosts grow with the party's level and are always worth more than one level of that stat.
{
  const r = X.begin(X.newRun(3));
  let last = 0;
  for (const level of [5, 20, 50, 84]) {
    r.fighters[0].level = level;
    const hp = X.upgradeAmount(r, 'hp'), atk = X.upgradeAmount(r, 'atk');
    assert.ok(hp > last && hp > 160 && atk > 13, `level ${level}: +${hp} HP, +${atk} ATK`);
    r.fighters[0].bonus = { hp: 9999 };
    assert.equal(X.upgradeAmount(r, 'hp'), hp, 'earlier boosts do not feed later ones');
    last = hp;
  }
}
// Abyss relics: every record resolves, qualities get stronger, and no catalog item shares a name.
{
  const R = A.relics, known = new Set([...AVVS.titles, ...AVVS.arms, ...AVVS.pets].map(x => x.n));
  const find = { title: E.findTitle, arm: E.findArm, pet: E.findPet };
  for (const kind of ['title', 'arm', 'pet']) {
    for (let layer = 0; layer < 8; layer++) assert.ok(R[kind].some(r => r.layer === layer), `${kind} for layer ${layer + 1}`);
    for (const r of R[kind]) {
      const recs = R.qualities.map(q => (assert.ok(!known.has(q.prefix + r.n), r.n), find[kind](q.prefix + r.n)));
      assert.ok(recs.every(x => x && x.u === R.universe), r.n);
      if (kind === 'title') for (const [ab, , el] of recs[0].a) { assert.ok(AVTraits.TITLE_FX[ab] || AVTraits.TITLE_RULES[ab], ab); if (el) assert.ok(D.ELEMENTS[el], el); }
      else { assert.ok(D.ELEMENTS[r.e || r.ty], r.n); assert.ok(recs.every((x, i) => !i || (x.v || x.p) > (recs[i - 1].v || recs[i - 1].p)), `${r.n} grows with quality`); }
    }
  }
  const hero = X.begin(X.newRun(3)).fighters[0];
  const best = Math.max(...AVVS.arms.filter(a => a.k === 'ULTIMATE' && D.ELEMENTS[a.e]).map(a => E.abyssArmMove(hero, a).ap));
  assert.ok(E.abyssArmMove(hero, E.findArm('Black Tide Requiem')).ap > best, 'the plainest relic move beats any ordinary Arm');
  // The same win always rolls the same rewards; deeper layers roll better qualities; earlier layers never show later relics.
  const clear = (seed, depth) => { const r = X.begin(X.newRun(seed)); r.depth = depth; r.room = {}; r.layer1Revealed = true; return X.finishFight(r, true, []); };
  assert.deepEqual(clear(9, 23).offers, clear(9, 23).offers);
  const good = depth => { let n = 0; for (let s = 1; s <= 200; s++) n += clear(s, depth).offers.filter(o => /^(Mythic|Abyssal) /.test(o.name || '')).length; return n; };
  assert.ok(good(93) > good(11), 'deeper layers are luckier');
  for (let s = 1; s <= 60; s++) for (const o of clear(s, 11).offers) if (o.name) assert.equal(find[o.kind](o.name).layer, 0);
  // A claimed relic survives save and reload, and fights.
  const run = clear(9, 47), arm = run.offers.find(o => o.kind === 'arm');
  X.claimLayerReward(run, run.heroId, arm);
  const back = X.restore(JSON.parse(JSON.stringify(run)));
  const slot = E.findArm(arm.name).k.toLowerCase();
  assert.equal(E.makeUnit(back.fighters[0], 'ally', { abyssArms: true }).moves[slot].name, arm.name);
}
const shopRun = X.newRun(3);
X.begin(shopRun);
shopRun.rooms[0] = 'shop';
shopRun.gold = 200;
const stock = X.openShop(shopRun);
// A preview is the real purchase on a copy: same result, and the run is untouched.
for (const item of stock.filter(i => i.kind !== 'recruit')) {
  const before = JSON.stringify(shopRun), bought = JSON.parse(before);
  bought.gold = Math.max(bought.gold, item.price);
  const seen = X.previewBuy(shopRun, item.id, shopRun.heroId);
  assert.equal(JSON.stringify(shopRun), before);
  assert.equal(X.buy(bought, item.id, shopRun.heroId).ok, seen.ok);
  assert.equal(JSON.stringify(seen.run.fighters[0].gear), JSON.stringify(bought.fighters[0].gear));
  assert.deepEqual(E.charStats(seen.run.fighters[0]), E.charStats(bought.fighters[0]));
}
const gear = stock.find(i => i.kind === 'arm');
assert.equal(X.buy(shopRun, gear.id, shopRun.heroId).ok, true);
assert.equal(shopRun.fighters[0].gear.arm, gear.name);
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
const nextRecruit = () => {
  while (X.pending(rec)) { X.rollCrossing(rec); X.acknowledgeCrossing(rec); }
  assert.equal(X.tryExit(rec).event, 'next');
  rec.rooms[rec.depth] = 'recruit';
};
rec.rooms[0] = 'recruit';
const ally = X.offerRecruit(rec).fighter;
X.takeRecruit(rec);
assert.equal(rec.party.length, 2);
assert.ok(rec.fighters.some(c => c.id === ally.id));
nextRecruit();
X.takeRecruit(rec);
assert.equal(rec.party.length, 3);
nextRecruit();
const ally3 = X.offerRecruit(rec).fighter;
X.takeRecruit(rec, rec.heroId);
assert.ok(rec.party.includes(rec.heroId), 'locked starter champion cannot be replaced by a recruit');
assert.ok(rec.party.includes(ally3.id));

const up = X.newRun(11);
X.begin(up);
const atk = E.charStats(up.fighters[0]).atk;
X.applyOffer(up, up.heroId, { kind: 'upgrade', stat: 'atk', amount: 24 });
assert.equal(E.charStats(up.fighters[0]).atk, atk + 24);

assert.equal(X.restore(null), null);
assert.equal(X.restore(a).seed, a.seed);

// Layer 1 sub-stratum threshold reveal progression (4 stops per stratum: 0..3, 4..7, 8..11)
assert.equal(X.zoneOf(0).id, 'ruin');
assert.equal(X.zoneOf(4).id, 'crystal');
assert.equal(X.zoneOf(11).id, 'rift');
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
assert.equal(X.isFloorRevealed(revRun, 12), false, 'Layer 2 stays hidden before Floor 12 is cleared');

const snap = JSON.stringify(a);
const bossPrev = X.floorPreview(a, 11);
assert.equal(bossPrev.kind, 'boss');
assert.ok(bossPrev.lead && bossPrev.lead.card && bossPrev.lead.cls);
assert.ok(bossPrev.mechanics.length >= 1, 'floorPreview exposes boss mechanics');
assert.equal(X.floorPreview(a, 0).kind, a.rooms[0]);
assert.equal(JSON.stringify(a), snap, 'floorPreview must not mutate run');

// Specialty stops: Summon Shrine, Item Found, Trial Mini-Game, Abyssal Altar
const sr = X.newRun(61);
X.begin(sr); sr.rooms[0] = 'summon';
const sumOffer = X.offerSummons(sr);
assert.equal(sumOffer.choices.length, 3);
X.takeSummon(sr, sr.heroId, sumOffer.choices[0].name);
assert.equal(sr.fighters[0].gear.pet, sumOffer.choices[0].name);
assert.equal(sr.room.resolved, true);

const fr = X.newRun(62);
X.begin(fr); fr.rooms[0] = 'find';
const found = X.rollFind(fr);
assert.ok(['gold', 'elixir', 'crystal', 'relic'].includes(found.type));
X.claimFind(fr, fr.heroId);
assert.equal(fr.room.resolved, true);

const mgr = X.newRun(63);
X.begin(mgr); mgr.rooms[0] = 'minigame';
const mg = X.openMinigame(mgr);
assert.ok(['timing', 'shells'].includes(mg.game));
const goldBefore = mgr.gold;
const mgRes = X.settleMinigame(mgr, 2, mgr.heroId);
assert.equal(mgRes.tier, 2);
assert.ok(mgr.gold > goldBefore);
assert.ok(mgRes.boost && mgRes.boost.amount > 0);
assert.equal(mgr.room.resolved, true);

const alr = X.newRun(64);
X.begin(alr); alr.rooms[0] = 'shrine';
const atkBefore = E.charStats(alr.fighters[0]).atk;
X.useShrine(alr, 'blood', alr.heroId);
assert.ok(E.charStats(alr.fighters[0]).atk > atkBefore);
assert.ok(alr.fighters[0].hp > 0);
assert.equal(alr.room.resolved, true);

// Legacy v1 save without revealed/layer flags restores cleanly
const legacy = X.newRun(77);
legacy.v = 1;
delete legacy.revealed;
delete legacy.layer1Revealed;
delete legacy.finaleRevealed;
const restored = X.restore(legacy);
assert.equal(restored.revealed.length, restored.rooms.length);
assert.ok(restored.revealed.every(Boolean));
assert.equal(restored.layer1Revealed, false);
assert.equal(restored.finaleRevealed, false);

console.log('The Abyss 8-layer / 100-floor rules passed.');
