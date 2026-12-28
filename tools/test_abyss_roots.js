#!/usr/bin/env node
/** Exercise crossings and lifetime banking independently of the battle simulator. */
const assert = require('node:assert/strict');
global.window = global;
for (const f of ['siegeling_data', 'data', 'vs_data', 'siegelings', 'traits', 'engine', 'abyss']) require(`../js/${f}.js`);
const X = AVAbyss, A = AVData.ABYSS, E = AVEngine;
const copy = r => X.restore(JSON.parse(JSON.stringify(r)));
const seen = new Set(), totals = [0, 0, 0];
const profile = X.profile('one'), other = X.profile('two');
assert(!X.purchase(profile, 'purse'));
const legacy = X.begin(X.newRun(123));
legacy.v = 1;
delete legacy.earned;
legacy.depth = 5;
assert.equal(copy(legacy).v, 4);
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
    r.fighters[0].hp = 50;
    const clone = copy(r), gold = r.gold;
    const result = X.rollCrossing(r);
    assert.deepEqual(result, X.rollCrossing(clone));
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
    assert.equal(X.tryExit(r).event, 'next');
  }
  assert(r.won);
  X.bank(profile, r);
}
assert.equal(seen.size, A.crossings.length);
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
assert.equal(E.charStats(maxRun.fighters[0]).atk, baseStats.atk + 7);
assert.equal(maxRun.gold, A.startGold + 15);
const prior = X.begin(X.newRun(42));
prior.v = 2;
delete prior.pacts;
assert.deepEqual(copy(prior).pacts, {});
const oldWallet = X.profile();
oldWallet.owned = ['heart','shell','edge','fang','purse','vault'];
const preserved = X.begin(X.newRun(1),1,oldWallet);
assert.equal(E.charStats(preserved.fighters[0]).def, baseStats.def + 4);
assert.equal(maxRun.revealed.filter(Boolean).length, preserved.revealed.filter(Boolean).length + 4);
const fighter = maxRun.fighters[0];
maxRun.depth = 11;
maxRun.room = { resolved: false, used: false, x: 5, y: 5 };
const unit = E.makeUnit(fighter, 'party');
X.preparePacts(maxRun, [unit]);
assert.equal(unit.critStrikes, 1);
assert.equal(unit.abyssRevive, .12);
assert.equal(unit.atk, E.makeUnit(fighter, 'party').atk + 5);
maxRun.depth = 7;
maxRun.rooms[7] = 'elite';
maxRun.room = { resolved: false, used: false, x: 5, y: 5 };
fighter.hp = 100;
X.finishFight(maxRun,true,[]);
assert.equal(fighter.hp,252);
assert(X.rerollLoot(maxRun));
assert(!X.rerollLoot(copy(maxRun)));
X.skipLoot(maxRun);
assert.equal(maxRun.room.gems, 3);
assert.equal(maxRun.gold, A.startGold + 15 + X.goldReward('elite', 7) + 5);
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
  const base = E.charStats(r.choices[index]);
  X.begin(r, index, JSON.parse(JSON.stringify(profile)));
  const stats = E.charStats(r.fighters[0]);
  assert.equal(stats.maxHp, base.maxHp + 60);
  assert.equal(stats.def, base.def + 6);
  assert.equal(r.gold, A.startGold + 6);
  assert.deepEqual(E.charStats(X.newRun(99).choices[index]), base);
}
console.log('100 simulated routes, wins stubbed. Mean gems after floors 12/94/100:', totals.map(n => n/100));

// A paid v3 crossing resumes at the next stop. A v4 receipt remains until Continue.
const paid = X.begin(X.newRun(37));
paid.room.resolved = true;
assert(X.rollCrossing(paid));
paid.v = 3;
const migrated = copy(paid);
assert.equal(migrated.v, 4);
assert(!migrated.room.crossing.awaitingContinue);
assert(!X.rollCrossing(migrated));
migrated.room.crossing.awaitingContinue = true;
const resumed = copy(migrated);
assert.deepEqual(resumed.room.crossing, migrated.room.crossing);
assert(!X.rollCrossing(resumed));
assert.equal(resumed.earned, migrated.earned);
