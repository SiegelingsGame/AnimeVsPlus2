#!/usr/bin/env node
/** Exercise crossings and lifetime banking independently of the battle simulator. */
const assert = require('node:assert/strict');
global.window = global;
for (const f of ['siegeling_data', 'data', 'vs_data', 'siegelings', 'traits', 'engine', 'abyss']) require(`../js/${f}.js`);
const X = AVAbyss, A = AVData.ABYSS, E = AVEngine;
const copy = r => X.restore(JSON.parse(JSON.stringify(r)));
const sprites = require('../assets/sprites.json').frames;
for (const event of A.crossings) assert(sprites[event.sprite], event.sprite);
let repeated = false, diverse = false;
const seen = new Set(), totals = [0, 0, 0];
const profile = X.profile('one'), other = X.profile('two');
assert(!X.purchase(profile, 'purse'));
const legacy = X.begin(X.newRun(123));
legacy.v = 1;
delete legacy.earned;
legacy.depth = 5;
assert.equal(copy(legacy).v, 6);
legacy.room.resolved = true;
const old = copy(legacy);
assert.equal(X.tryExit(old).event, 'next');
assert.equal(old.depth, 6);
assert.equal(old.earned, 0);

for (let seed = 1; seed <= 100; seed++) {
  const meta = X.profile();
  let r = X.begin(X.newRun(seed));
  assert.equal(r.rooms.length, 100);
  assert.equal(r.rooms[0], 'fight');
  assert.equal(r.rooms[11], 'boss');
  assert.equal(r.rooms[96], 'boon');
  assert.equal(r.rooms[99], 'boss');
  for (let d = 0; d < 100; d++) {
    assert.equal(r.depth, d);
    assert.ok(X.revealedDepth(r) >= d);
    assert.equal(X.rollCrossing(r), null);
    X.revealFloor(r);
    switch (X.currentKind(r)) {
      case 'fight': case 'elite': case 'boss':
        X.finishFight(r, true, []);
        r = copy(r);
        if (r.phase === 'won') break;
        if (r.phase === 'layerClear') X.claimLayerReward(r, r.heroId, r.offers && r.offers[0]);
        else {
          assert.equal(r.phase, 'loot');
          X.skipLoot(r);
        }
        break;
      case 'boon': X.claimBoon(r, r.heroId); break;
      case 'loot': X.takeCache(r); X.skipLoot(r); break;
      case 'shop': X.leaveShop(r); break;
      case 'recruit': X.skipRecruit(r); break;
      case 'summon': X.skipSummon(r); break;
      case 'find': X.claimFind(r); break;
      case 'rest': X.useRest(r); break;
      case 'shrine': X.useShrine(r, 'skip'); break;
      case 'minigame': X.settleMinigame(r, 0); break;
      default: assert.fail(X.currentKind(r));
    }
    X.bank(meta, r);
    if ([11, 93, 99].includes(d)) totals[[11, 93, 99].indexOf(d)] += meta.gems;
    if (d === 99) {
      assert.equal(r.phase, 'won');
      break;
    }
    assert.equal(X.tryExit(r).event, 'crossing');
    assert.ok(X.revealedDepth(r) >= d);
    const outcomes = new Set();
    for (let stop = 0; stop < A.crossingStops; stop++) {
      r.fighters[0].hp = 50;
      const clone = copy(r), gold = r.gold;
      const result = X.rollCrossing(r);
      assert.deepEqual(result, X.rollCrossing(clone));
      outcomes.add(result.name);
      assert.equal(result.name, X.crossing(r.seed, d, stop).name);
      if (result.clue) assert(r.revealed[r.depth + 1]);
      seen.add(result.name);
      assert.equal(r.gold, gold + result.gold);
      assert.equal(r.fighters[0].hp, 50 + result.hp);
      assert(r.gold >= 0);
      X.bank(meta, r);
      const balance = meta.gems;
      r = copy(r);
      assert.equal(X.rollCrossing(r), null);
      X.bank(meta, r);
      assert.equal(meta.gems, balance);
      assert(X.acknowledgeCrossing(r));
      assert(!X.acknowledgeCrossing(r));
    }
    repeated ||= outcomes.size < A.crossingStops;
    diverse ||= outcomes.size === A.crossingStops;
    assert.equal(X.tryExit(r).event, 'next');
  }
  assert(r.won);
  X.bank(profile, r);
}
assert.equal(seen.size, A.crossings.length);
assert(repeated, "a link can repeat events");
assert(diverse, "a link can draw three different events");
assert(!X.purchase(profile, 'shell'));
const capped = X.profile();
capped.earned = capped.gems = A.branches.flat().reduce((sum,n) => sum + n.cost, 0);
for (const n of A.branches.flat()) {
  assert(X.purchase(capped, n.id));
  assert(!X.purchase(capped, n.id));
}
assert.equal(capped.gems, 0);
const maxRun = X.newRun(1), baseStats = E.charStats(maxRun.choices[1]);
X.begin(maxRun, 1, capped);
X.begin(maxRun, 1, capped);
assert.equal(E.charStats(maxRun.fighters[0]).atk, Math.round(baseStats.atk * 1.32));
assert.equal(maxRun.gold, A.startGold + 80);
const prior = X.begin(X.newRun(42));
prior.v = 2;
delete prior.pacts;
assert.deepEqual(copy(prior).pacts, {});
const oldWallet = X.profile();
oldWallet.owned = ['heart','shell','edge','fang','purse','vault'];
const preserved = X.begin(X.newRun(1),1,oldWallet);
assert.equal(E.charStats(preserved.fighters[0]).def, Math.round(baseStats.def * 1.20));
assert.equal(maxRun.revealed.filter(Boolean).length, preserved.revealed.filter(Boolean).length + 16);
const fighter = maxRun.fighters[0];
maxRun.depth = 11;
maxRun.room = { resolved: false, used: false, x: 5, y: 5 };
const unit = E.makeUnit(fighter, 'party');
X.preparePacts(maxRun, [unit]);
assert.equal(unit.critStrikes, 3);
assert.equal(unit.abyssRevive, .45);
assert.equal(unit.atk, Math.round(E.makeUnit(fighter, 'party').atk * 1.35));
const once = [unit.atk, unit.def, unit.critStrikes];
X.preparePacts(maxRun, [unit]);
assert.deepEqual([unit.atk, unit.def, unit.critStrikes], once, 'Pacts cannot apply twice to a battle unit');
const legacyPacts = copy(maxRun);
delete legacyPacts.pactRules;
legacyPacts.pacts = { bossAtk: 5, bossDef: 5, crit: 1, revive: .12 };
const legacyUnit = E.makeUnit(fighter, 'party'), legacyAtk = legacyUnit.atk;
X.preparePacts(legacyPacts, [legacyUnit]);
assert.equal(legacyUnit.atk, legacyAtk + 5, 'saved runs keep their original flat bonuses');
assert.equal(legacyUnit.abyssRevive, .12);
const baseBoss = E.makeUnit(fighter, 'party');
assert.equal(unit.def, baseBoss.def + Math.round(baseBoss.def * .35));
const eliteRun = copy(maxRun);
eliteRun.depth = 7;
eliteRun.rooms[7] = 'elite';
const elite = E.makeUnit(fighter, 'party');
X.preparePacts(eliteRun, [elite]);
assert.equal(elite.atk, baseBoss.atk + Math.round(baseBoss.atk * .25));
assert.equal(elite.def, baseBoss.def + Math.round(baseBoss.def * .25));
assert.equal(elite.critStrikes, 0);
const shopRun = copy(maxRun);
shopRun.fighters[0].hp = 100;
const shopHero = shopRun.fighters[0];
X.leaveShop(shopRun);
assert.equal(shopHero.hp, 100 + Math.round(E.charStats(shopHero).maxHp * .25));
maxRun.depth = 7;
maxRun.rooms[7] = 'elite';
maxRun.room = { resolved: false, used: false, x: 5, y: 5 };
fighter.hp = 100;
X.finishFight(maxRun,true,[]);
assert.equal(fighter.hp, Math.min(E.charStats(fighter).maxHp, 100 + Math.round(E.charStats(fighter).maxHp * .43)));
assert(X.rerollLoot(maxRun));
assert(X.rerollLoot(copy(maxRun)));
X.skipLoot(maxRun);
assert.equal(maxRun.room.gems, 5);
assert.equal(maxRun.gold, A.startGold + 80 + X.goldReward('elite', 7) + 18);
console.log('Pact cost:', capped.earned);
for (const name of ['Toll bridge', 'Briar snare']) {
  let seed = 1;
  while (X.crossing(seed, 0).name !== name) seed++;
  const low = X.begin(X.newRun(seed));
  low.room.resolved = true;
  low.fighters[0].hp = 1;
  low.gold = 0;
  X.rollCrossing(low);
  assert.equal(low.fighters[0].hp, 1);
  assert.equal(low.gold, 0);
}
const active = X.begin(X.newRun(99), 0, profile);
const before = E.charStats(active.fighters[0]);
assert(X.purchase(profile, 'heart'));
assert(!X.purchase(profile, 'heart'));
assert(X.purchase(profile, 'ward'));
assert(X.purchase(profile, 'shell'));
assert(X.purchase(profile, 'purse'));
assert.deepEqual(E.charStats(active.fighters[0]), before);
X.finishFight(active, false, []);
assert.equal(active.phase, 'over');
X.bank(profile, active);
assert.equal(other.gems, 0);
for (const index of [0,1,2]) {
  const r = X.newRun(99);
  // The roots multiply the starter's own stat multiplier (+12% HP, +32% DEF), so the expected number is worked out from
  // that multiplier, not from the already rounded stat: rounding twice is off by one for some fighters.
  const choice = JSON.parse(JSON.stringify(r.choices[index])), m = choice.statMul || {};
  const base = E.charStats(choice), want = E.charStats({ ...choice, statMul: { ...m, hp: (m.hp || 1) * 1.12, def: (m.def || 1) * 1.32 } });
  X.begin(r, index, JSON.parse(JSON.stringify(profile)));
  const stats = E.charStats(r.fighters[0]);
  assert.equal(stats.maxHp, want.maxHp);
  assert.equal(stats.def, want.def);
  assert.equal(r.gold, A.startGold + 25);
  assert.deepEqual(E.charStats(X.newRun(99).choices[index]), base);
}
console.log('100 simulated routes, wins stubbed. Mean gems after floors 12/94/100:', totals.map(n => n/100));

// Legacy acknowledgment counts as one stop. An active receipt can be reloaded and acknowledged once.
const paid = X.begin(X.newRun(37));
paid.room.resolved = true;
assert(X.rollCrossing(paid));
const legacyActive = JSON.parse(JSON.stringify(paid));
legacyActive.v = 4;
const resumed = copy(legacyActive);
assert.equal(resumed.v, 6);
assert.deepEqual(resumed.room.crossing, paid.room.crossing);
assert(!X.rollCrossing(resumed));
assert(X.acknowledgeCrossing(resumed));
assert(!X.acknowledgeCrossing(resumed));
assert.equal(X.crossingCount(resumed), 1);
assert.equal(resumed.earned, paid.earned);
delete legacyActive.room.crossing.awaitingContinue;
legacyActive.v = 3;
const migrated = copy(legacyActive);
assert.equal(X.crossingCount(migrated), 1);
assert(X.rollCrossing(migrated));

const rewardRun = X.begin(X.newRun(27));
rewardRun.rooms[0] = 'find';
rewardRun.find = { type: 'gold', gold: 28 };
const priorGold = rewardRun.gold;
X.claimFind(rewardRun);
const restoredReward = copy(rewardRun);
X.claimFind(restoredReward);
assert.equal(restoredReward.gold, priorGold + 28);
const recruitRun = X.newRun(91);
const bench = recruitRun.choices.slice(1);
X.begin(recruitRun, 0);
recruitRun.fighters.push(...bench);
recruitRun.party.push(...bench.map(c => c.id));
recruitRun.rooms[0] = 'recruit';
const recruit = X.offerRecruit(recruitRun).fighter;
X.takeRecruit(recruitRun, bench[0].id);
assert.deepEqual(recruitRun.party, [recruitRun.heroId, recruit.id, bench[1].id]);
const restoredRecruit = copy(recruitRun);
X.takeRecruit(restoredRecruit, bench[1].id);
assert.deepEqual(restoredRecruit.party, recruitRun.party);

const merchantRun = X.begin(X.newRun(91));
merchantRun.gold = 1000;
const stock = X.openShop(merchantRun);
const buyer = X.partyOf(merchantRun)[0];
assert(stock.some(item => item.id === 'protection-arm' && ['SHIELD', 'BARRIER', 'PARRY'].includes(E.findArm(item.name).k)));
const level = buyer.level;
assert(X.buy(merchantRun, 'level', buyer.id).ok);
assert.equal(buyer.level, level + 1);
const tierBeforePurchase = buyer.classTier;
assert(X.buy(merchantRun, 'tier', buyer.id).ok);
assert.equal(buyer.classTier, tierBeforePurchase + 1);
const candidates = stock.filter(item => item.kind === 'recruit');
assert(candidates.length >= 1 && candidates.length <= 2);
assert(X.buy(merchantRun, candidates[0].id, buyer.id).ok);
const resumedMerchant = copy(merchantRun);
assert(resumedMerchant.party.includes(candidates[0].fighter.id));
assert(!X.buy(resumedMerchant, candidates[0].id, buyer.id).ok);

function crossingFixture(key) {
  const run = X.begin(X.newRun(9));
  run.room.resolved = true;
  while (!X.crossing(run.seed, run.depth)[key]) run.seed++;
  return run;
}

const lessonRun = crossingFixture('xpShare');
assert(X.rollCrossing(lessonRun).xp > 0);
const resumedLesson = copy(lessonRun);
assert.deepEqual(resumedLesson.room.crossing, lessonRun.room.crossing);
assert.equal(X.rollCrossing(resumedLesson), null);
assert.deepEqual(resumedLesson.fighters, lessonRun.fighters);
assert(X.autoCross(resumedLesson));
assert.equal(resumedLesson.depth, 1);
assert.equal(resumedLesson.room.resolved, false);
assert(!X.autoCross(resumedLesson));

const sparRun = crossingFixture('fight');
assert(X.rollCrossing(sparRun).fight);
assert.equal(X.encounter(sparRun, true).foes.length, 1);
X.finishFight(sparRun, true, X.partyOf(sparRun), true);
X.finishFight(sparRun, true, X.partyOf(sparRun), true);
assert.equal(X.crossingCount(sparRun), 1);
assert(sparRun.room.resolved);

const allyRun = crossingFixture('recruit');
assert(X.rollCrossing(allyRun).recruit);
const allyOffer = X.offerRecruit(allyRun).fighter;
const resumedAlly = copy(allyRun);
X.takeRecruit(resumedAlly);
X.takeRecruit(resumedAlly);
assert(resumedAlly.party.includes(allyOffer.id));
assert.equal(resumedAlly.party.length, 2);
assert.equal(X.crossingCount(resumedAlly), 1);
