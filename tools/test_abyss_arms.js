const assert = require('node:assert/strict');
global.window = global;
for (const js of ['data','vs_data','traits','engine','abyss']) require('../js/' + js);
const E = AVEngine, X = AVAbyss;
const fighter = E.charFromCard(E.findCard('Atomic Samurai'), { level:5 });
const regular = E.makeUnit(fighter, 'party');
assert.equal(regular.moves.special.name, 'Atomic Beeline Slash');
const run = X.begin(X.newRun(22));
run.fighters = [fighter]; run.party = [fighter.id]; run.heroId = fighter.id;
run.phase = 'loot';
X.applyOffer(run, fighter.id, {kind:'arm',name:'Miasma'});
const loaded = X.restore(JSON.parse(JSON.stringify(run))).fighters[0];
assert.equal(loaded.gear.arm,'Miasma');
const make = () => E.makeUnit(loaded,'party',{abyssArms:true});
const unit = make(), ap = E.abyssArmMove(loaded,E.findArm('Miasma')).ap;
assert.deepEqual([unit.moves.special.name,unit.moves.special.element,unit.moves.special.ap], ['Miasma','POISON',ap]);
assert.equal(unit.moves.enhancer.name,regular.moves.enhancer.name);
assert.equal(E.makeUnit(loaded,'party').moves.special.element,'BLEED');
let poisonHit = false;
for (let seed=1; seed<=10 && !poisonHit; seed++) {
  const actor = make();
  const enemy = E.makeEnemy({name:'Test foe',cls:'FIGHTER',element:'PHYSICAL'},10);
  const battle = E.newBattle([actor],[enemy]);
  E.seed(seed);
  assert(E.act(battle,actor,'special',enemy.uid).ok);
  assert.equal(enemy.bleedHits,0);
  poisonHit = enemy.poison > 0;
}
assert(poisonHit, 'a Miasma hit applies Poison');
for (const kind of ['BASIC','SPECIAL','ULTIMATE']) {
  const arm = AVVS.arms.find(a=>a.k===kind && a.av && AVData.ELEMENTS[a.e]);
  loaded.gear.arm = arm.n;
  const m = make().moves[kind.toLowerCase()];
  assert.equal(m.name,arm.n);
  assert.equal(m.element,arm.e);
}
const low = E.charFromCard(E.findCard('Atomic Samurai'),{level:1,gear:{arm:'Miasma'}});
assert.equal(E.makeUnit(low,'party',{abyssArms:true}).moves.special,undefined);
const m = regular.moves.enhancer;
const training = {...m,armLevel:2,armXp:2};
const adventure = E.makeUnit(fighter,'party',{gear:{arm:{n:m.name,k:'ENHANCER',move:training}}});
assert.equal(adventure.moves.enhancer.type,m.type);
assert.equal(adventure.arm.move,training);
console.log('Abyss Arm swaps, reload, slot locks, Poison and Adventure enhancer passed');
