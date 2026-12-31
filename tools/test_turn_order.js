#!/usr/bin/env node
const assert = require('node:assert/strict');
for (const file of ['data', 'vs_data', 'traits', 'engine', 'willowmere_quests']) require('../js/' + file + '.js');
const E = globalThis.AVEngine;
const ambush = globalThis.AVWillowmere.quests['road-watch'].objectives[0];
function duel(seed, speeds, mechanics) {
  E.seed(seed);
  const roc = E.makeUnit({name:'Roc', cls:'TACTICIAN', element:'TIME', level:1}, 'party', { moves: { basic: { name:'Tempo Strike', ap:99, element:'TIME', slot:'basic' } } });
  const poacher = E.makeEnemy(ambush.enemies[0], ambush.level, { mechanics });
  if (speeds) [roc.spd, poacher.spd] = speeds;
  return { roc, poacher, B:E.newBattle([roc], [poacher]) };
}

for (let seed=1; seed<=50; seed++) {
  for (const speeds of [[50,50],[50,51],[51,50]]) {
    const { B }=duel(seed, speeds);
    const first=E.nextTurn(B);
    const second=E.nextTurn(B);
    assert.notEqual(first.unit.uid, second.unit.uid);
    assert.ok(!first.skipped && !second.skipped);
    if (speeds[0] !== speeds[1]) assert.equal(first.unit.spd, Math.max(...speeds));
    for (let round=2; round<=8; round++) {
      assert.equal(E.nextTurn(B).unit.uid, first.unit.uid, 'unchanged speed must not reshuffle at the round boundary');
      assert.equal(E.nextTurn(B).unit.uid, second.unit.uid);
      assert.equal(B.round, round);
      assert.equal(B.turn, round*2);
    }
  }
}

{
  const { B, roc, poacher } = duel(32, [51,50]);
  assert.equal(E.nextTurn(B).unit, roc);
  poacher.spd=65;
  assert.deepEqual(E.roundOrder(B), [poacher,roc]);
  assert.equal(E.nextTurn(B).unit, poacher, 'current round still resolves its existing queue');
  assert.equal(E.nextTurn(B).unit, poacher, 'a real Speed change can alter the next round');
  roc.stunned=true;
  assert.deepEqual(E.nextTurn(B), {unit:roc,skipped:true}, 'stun still spends one scheduled turn');
  assert.equal(E.nextTurn(B).unit, poacher);
  assert.deepEqual(E.nextTurn(B), {unit:roc,skipped:false});
}
{
  const { B, roc, poacher } = duel(32, [51,50]);
  assert.equal(E.nextTurn(B).unit, roc);
  poacher.stamina=0;
  assert.deepEqual(E.nextTurn(B), {unit:poacher,skipped:true}, 'automatic Focus still consumes the queued turn');
  assert.equal(poacher.focusCount,1);
  assert.equal(E.nextTurn(B).unit, roc);
  assert.deepEqual(E.nextTurn(B), {unit:poacher,skipped:false});
}
{
  const { B, roc, poacher } = duel(32, [51,50], ['PETRIFIED_FEAR']);
  let fearTurns=0;
  while(E.nextTurn(B).unit===poacher) fearTurns++;
  assert.ok(fearTurns===2 || fearTurns===3, 'boss opening extra turns are intentional');
  assert.equal(E.nextTurn(B).unit,poacher);
  assert.equal(E.nextTurn(B).unit,roc);
}
console.log('Round order: 150 seeded Northern Road duels, live Speed changes, Focus, stun and boss bonus turns passed.');


{
  const { B, roc, poacher } = duel(32, [51,50]);
  roc.level=2;
  roc.shock=12; roc.apBuff=5; roc.waterBuff=21; roc.reap=8;
  B.turn=9; B.round=5; B.wind={party:25,enemy:25};
  const m={ap:100,slot:'basic'};
  assert.deepEqual(E.movePower(B,roc,{...m,element:'TIME'}),{ap:153,wind:0});
  assert.deepEqual(E.movePower(B,roc,{...m,element:'WIND'}),{ap:117,wind:25});
  assert.equal(E.movePower(B,roc,{...m,element:'WATER'}).ap,138);
  assert.equal(E.movePower(B,roc,{...m,element:'DEATH'}).ap,125);
  const d={type:'DESTRUCTION',slot:'enhancer',name:'Scorched Earth',ap:31};
  roc.moves.enhancer=d;
  assert.equal(E.movePower(B,roc,d).ap,155);
  B.round=50;
  assert.equal(E.movePower(B,roc,d).ap,420,'round-scaled power respects cap');
  B.round=5;
  E.seed(1);
  const before=poacher.maxHp;
  assert.ok(E.act(B,roc,'enhancer',poacher.uid).ok);
  assert.equal(before-poacher.maxHp,155,'the displayed non-critical power matches Destruction');
  assert.equal(E.movePower(B,roc,{type:'WAVE',ap:48}).ap,48);
  B.round=10;
  assert.equal(E.movePower(B,roc,{type:'CREATION',ap:48}).ap,48);
}
console.log('Live move power: Time, Shock, Wind, Water, Death, Destruction, Wave and Creation passed.');
