const assert = require('node:assert/strict');
for (const f of ['data', 'vs_data', 'traits', 'engine', 'combat_tutorial']) require('../js/' + f + '.js');
const E = globalThis.AVEngine, D = globalThis.AVData, T = globalThis.AVCombatTutorial;
// What a new hero has comes first, then everything in the order it unlocks.
const unlocks = T.steps.map(s => T.unlockLevel(s.action));
assert.deepEqual(unlocks, [...unlocks].sort((a, b) => a - b), 'Lessons follow the unlock levels');
assert.deepEqual(T.ladder()[0], [1, 'Basic, Block, Focus']);
assert.deepEqual(T.steps.map(s => s.action).sort(), ['basic', 'blitz', 'block', 'enhancer', 'focus', 'resolve', 'special', 'summon', 'ultimate']);
// The first real fight's tip, by playing it: a premade with the meter is led by its moves and Focus to the Ultimate.
{
  E.seed(3);
  const unit = level => { const u = E.makeUnit(E.charFromCard(E.findCard('E Rank Jin Woo'), { isHero: true, level }), 'party'); u.maxHp = u.hp = 1e6; return u; };
  const play = (u, ultMeter) => {
    const foe = E.makeEnemy(D.REGIONS[0].enemies[0], 1), keys = []; foe.maxHp = foe.hp = 1e6;
    const B = E.newBattle([u], [foe], { rules: { ultMeter } });
    for (let i = 0; i < 80; i++) {
      const r = E.nextTurn(B); if (r.skipped) continue;
      if (r.unit !== u) { E.act(B, r.unit, 'block'); continue; }
      const list = E.actionList(B, u), tip = T.firstFight(u, list), open = a => list.find(x => x.action === a)?.enabled;
      assert.ok(!/[{}]|undefined/.test(tip.title + tip.text), tip.title + tip.text);
      if (tip.act) assert.ok(open(tip.act), `${tip.key} points at a button that works`);
      if (keys.at(-1) !== tip.key) keys.push(tip.key);
      const act = tip.act || (open('special') ? 'special' : 'basic');
      assert.ok(E.act(B, u, act, foe.uid).ok, `${tip.key}: ${act}`);
      if (T.firstFightDone(list, act)) return keys;
    }
    assert.fail(`The tip never led to an Ultimate: ${keys}`);
  };
  const led = play(unit(D.PREMADE_LEVEL), true);
  assert.equal(led[0], 'charge'); assert.ok(led.includes('blitz') || led.includes('again'), led.join()); assert.equal(led.at(-1), 'ready');
  assert.deepEqual(play(unit(D.PREMADE_LEVEL), false), ['ready'], 'Without the meter it is there at once');
  assert.deepEqual(play(unit(1), true), ['basic'], 'A new hero just attacks');
}
for (let seed = 1; seed <= 200; seed++) {
  E.seed(seed);
  const {units: [learner], enemies: [dummy]} = T.encounter(E, D);
  assert.equal(learner.name, D.TUTORIAL.fight.name);
  assert.equal(learner.tier, 10);
  assert.equal(learner.summon.name, D.TUTORIAL.fight.summon);
  const battle = E.newBattle([learner], [dummy]);
  const practice = T.start();
  assert.equal(T.card(practice, true).button, D.TUTORIAL.meet.button, 'The lesson opens by saying whose fighter this is');
  practice.meet = practice.pause = false;
  T.begin(practice, battle);
  assert.equal(T.complete(practice, 'ultimate'), false);
  let realFocus = false, blocked = 0;
  for (let turn = 0; turn < 30 && T.current(practice); turn++) {
    const before = learner.focusCount;
    const { unit, skipped } = E.nextTurn(battle);
    if (skipped) {
      if (unit === learner && learner.focusCount > before) {
        assert.equal(T.complete(practice, 'focus'), true);
        T.begin(practice, battle);
        realFocus = true;
      }
      continue;
    }
    const action = unit === learner ? T.current(practice).action : T.foeAction(practice);
    const hp = learner.hp;
    if (action === 'ultimate') { // what the buttons show has to agree with "your biggest hit"
      const [special, ultimate] = ['special', 'ultimate'].map(slot => E.movePower(battle, learner, learner.moves[slot]).ap);
      assert.ok(ultimate > special * 1.5, `Ultimate ${ultimate} is visibly more than Special ${special}`);
    }
    const result = E.act(battle, unit, action, unit === learner ? dummy.uid : learner.uid);
    assert.equal(result.ok, true, 'Real combat allows ' + action);
    if (unit === learner) {
      assert.equal(T.complete(practice, action), true);
      T.begin(practice, battle);
      if (action === 'resolve') assert.ok(learner.resolved);
      if (action === 'summon') assert.ok(result.keepTurn);
    } else if (action === 'special') {
      assert.ok(learner.blocking, 'The big swing always meets the Block');
      T.noteBlock(practice, E, battle, hp);
      const [full, took] = practice.note.match(/[\d,]+/g).map(n => Number(n.replace(/,/g, '')));
      assert.equal(took, hp - learner.hp, 'The card gives the damage really taken');
      assert.ok(took > 0 && took < full * 0.7, `The Block visibly helps (${full} to ${took})`);
      blocked++;
    }
    // The fight ends with the last lesson and not before.
    assert.equal(battle.over, !T.current(practice));
  }
  assert.equal(practice.step, T.steps.length);
  assert.equal(realFocus, true);
  assert.equal(blocked, 1);
  assert.equal(battle.winner, 'party');
  assert.equal(dummy.hp, 0, 'The dummy is at 0 HP when the lesson says so');
}
console.log('200 complete battle-tutorial lessons through the real engine passed.');
