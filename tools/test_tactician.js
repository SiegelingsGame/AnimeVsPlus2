#!/usr/bin/env node
const assert = require('node:assert/strict');
for (const f of ['data','vs_data','traits','engine']) require('../js/'+f+'.js');
const D=globalThis.AVData,E=globalThis.AVEngine;
function setup(tier=1) {
  E.seed(46);
  const u=E.makeUnit(E.createCharacter({name:'Roc',cls:'TACTICIAN',element:'TIME',level:12,isHero:true}), 'party',{tier});
  const friend=E.makeUnit(E.createCharacter({name:'Ally',cls:'FIGHTER',element:'TIME',level:12}), 'party');
  const foes=['Poacher','Boar'].map(name=>E.makeEnemy({name,cls:'FIGHTER',element:'TIME'},12,{hpMult:8}));
  const B=E.newBattle([u,friend],foes,{noLevelGap:true});
  return { B,u,friend,foes };
}
function turn(B,u) {
  B.queue=[u.uid]; return E.nextTurn(B);
}
function blockIntoFocus(B,u) {
  u.stamina=D.COST.block;
  const previous=u.strategy;
  assert.equal(E.act(B,u,'block').ok,true);
  assert.equal(u.strategy,previous,'Block does not award a point before Focus');
  assert.equal(turn(B,u).skipped,true);
  assert.equal(u.stamina,D.FOCUS_RECOVERY);
}
for (const [i,count] of [1,1,1,2,2,3,3,4,4,5].entries()) {
  const {B,u}=setup(i+1);
  blockIntoFocus(B,u);
  assert.deepEqual([u.strategy,u.shield,u.barrier,u.parry],[1,(i+1)*100,count,count]);
}
{
  const {B,u,friend,foes}=setup();
  const [f]=foes, mv=u.moves.basic;
  f.talisman='TIME'; u.immune=['TIME']; f.immune=['TIME']; f.resist=['FIRE']; f.weak=['WIND'];
  for(const foe of foes) {
    foe.resolved=true; foe.summon={name:'Fixture',ability:'Splash',type:'WATER',power:30}; foe.summonUses=1;
    assert.ok(E.actionList(B,foe).find(x=>x.action==='summon').enabled);
  }
  blockIntoFocus(B,u);
  assert.match(E.moveMatchup(f,u,f.moves.basic).affinity.text,/PIERCE/);
  blockIntoFocus(B,u);
  assert.equal(u.strategy,2);
  assert.equal(f.talisman,'TIME','equipped gear is not destroyed');
  assert.equal(E.moveMatchup(f,u,f.moves.basic).affinity.text,'IMMUNE');
  blockIntoFocus(B,u);
  assert.equal(u.strategy,3);
  assert.match(E.moveMatchup(u,f,mv).affinity.text,/PIERCE/);
  assert.match(E.moveMatchup(u,f,{element:'FIRE'}).affinity.text,/PIERCE/);
  assert.equal(E.moveMatchup(u,f,{element:'WIND'}).affinity,null,'Tactician Talisman bypasses even natural weakness');
  foes.forEach(foe=>{foe.shield=200;foe.barrier=2;foe.parry=3;});
  blockIntoFocus(B,u);
  assert.equal(u.strategy,4);
  assert.equal(u.critStrikes,1);
  foes.forEach(foe=>assert.deepEqual([foe.shield,foe.barrier,foe.parry],[0,0,0]));
  blockIntoFocus(B,u);
  assert.equal(u.strategy,5);
  assert.match(E.moveMatchup(u,f,mv).affinity.text,/WEAK/);
  assert.equal(E.moveMatchup(friend,f,friend.moves.basic).affinity.text,'IMMUNE','only the Tactician gains the weakness');
  for (const foe of foes) {
    assert.equal(E.summonUnlocked(foe),false);
    assert.equal(E.act(B,foe,'summon',u.uid).ok,false);
    foe.stamina=0; turn(B,foe);
    assert.equal(foe.summonUses,0,'Focus cannot restore a sealed summon');
  }
  blockIntoFocus(B,u);
  assert.equal(u.strategy,5,'no cycling or duplicate rewards at cap');
  assert.equal(u.critStrikes,1);
}
{
  const {B,u}=setup();
  u.stamina=70;
  assert.ok(E.act(B,u,'block').ok);
  assert.equal(turn(B,u).skipped,false);
  u.stamina=0;
  assert.equal(turn(B,u).skipped,true);
  assert.equal(u.strategy,0,'normal Block and ordinary Focus do not craft');
  u.stamina=25;
  assert.ok(E.act(B,u,'block').ok);
  u.stamina=70; // e.g. an ally restored stamina before Focus.
  assert.equal(turn(B,u).skipped,false);
  u.stamina=0; turn(B,u);
  assert.equal(u.strategy,0,'restoring stamina breaks the connection to that Block');
  u.stamina=40; assert.ok(E.act(B,u,'blitz').ok);
  assert.equal(u.strategy,0,'Blitz Focus is not Block Focus');
  u.stamina=20; assert.ok(E.act(B,u,'block').ok);
  u.rest=1; turn(B,u);
  assert.equal(u.strategy,0,'Sleep delays the actual Focus and milestone');
  turn(B,u);
  assert.equal(u.strategy,1);
}
console.log('Tactician: original five milestones, all protection tiers, and Block-to-Focus timing passed.');
