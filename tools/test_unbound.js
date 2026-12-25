'use strict';
const assert = require('node:assert/strict');
const W = require('./portal_tiles').load(['journal', 'unbound', 'combat_tutorial']);
const U = AVUnbound, J = AVJournal, E = AVEngine;
const home = { map: 'town:0', x: 15, y: 20 };
const fresh = () => ({ quests: {}, progress: {}, ws: { keys: {}, gone: {} } });
const state = fresh();
assert.equal(U.goal(state), null);
assert.deepEqual(U.moments(state), []);
const old = fresh();
old.ws.keys['beat:arrive:0'] = 1;
assert(J.goals(old, home).some(g => g.id === U.id));
assert.equal(J.followed(old, home).id, 'main', 'do not change the default goal on Continue');
assert.equal(U.traceAt(state, 'wq:nine-lamps'), null);
assert(!JSON.stringify(U.journal(state)).includes('goddess'));
U.remember(state, 'origin');
J.follow(state, U.id, home);
const mail = J.route(J.followed(state, home), home, state);
assert.equal(W.getMap(home.map).objs.find(o => o.x === mail.x && o.y === mail.y).examine, U.mailbox);
U.remember(state, 'letter');
const portal = J.route(J.followed(state, home), home, state);
assert.equal(portal.x, AVUniverseProgression.PORTAL.x);
assert.equal(portal.y, AVUniverseProgression.PORTAL.y);
assert.equal(U.missing(state).length, 4);
assert.notEqual(J.followed(state, AVWorldQuests.recovery('One Piece')).id, U.id);
for (const { universe } of U.missing(state).reverse()) {
  const here = AVWorldQuests.recovery(universe), world = AVWorldQuests.byUniverse.get(universe);
  const goal = J.followed(state, here), route = J.route(goal, here, state);
  assert.equal(goal.where, universe);
  assert.equal(route.label, world.landmark.name);
  const obj = W.getMap(here.map).objs.find(o => o.x === route.x && o.y === route.y && o.examine);
  assert.equal(U.traceAt(state, obj.examine).universe, universe);
  assert(!U.traceAt(state, `${obj.examine}:0`));
  U.remember(state, universe);
  assert.equal(!!U.pendingMoment(state), U.missing(state).length <= 2);
  assert(!U.traceAt(state, obj.examine));
  assert.match(J.route(J.followed(state, here), here, state).label, /Willowmere/);
}
assert.deepEqual(J.route(J.followed(state, home), home, state), mail);
assert.deepEqual(state.quests, {});
for (const part of ['here', 'come']) {
  const copy = structuredClone(state);
  U.remember(copy, part);
  const reloaded = JSON.parse(JSON.stringify(copy));
  assert.equal(U.answer(reloaded), part);
  assert.equal(U.goal(reloaded), null);
  assert.equal(U.journal(reloaded).notes.at(-1).label, U.reply[part].label);
  assert.equal(J.followed(reloaded, home).id, 'main');
  assert.equal(U.moments(reloaded).at(-1).title, U.reply[part].label);
  assert.equal(U.pendingMoment(reloaded).id, 'ink');
  U.remember(reloaded, 'moment:ink');
  const beforeReply = structuredClone(state);
  for (const [i, region] of [...AVData.REGIONS].reverse().entries()) {
    beforeReply.progress[region.id] = reloaded.progress[region.id] = region.stages.length;
    const expected = i === 2 ? 'wish' : i === 5 ? 'pact' : undefined;
    assert.equal(U.pendingMoment(reloaded)?.id, expected, `boss ${i + 1}`);
    if (expected) U.remember(reloaded, `moment:${expected}`);
    assert(!U.moments(beforeReply).some(m => ['wish', 'pact'].includes(m.id)), 'wait for the dragon seal');
  }
  assert(!U.pendingMoment(reloaded));
  U.remember(beforeReply, part);
  assert.deepEqual(U.moments(beforeReply).map(m => m.id), ['origin', 'ink', 'reply', 'wish', 'pact']);
}

// Run the real actions on the tutorial's combatants. Practice itself bypasses settlement.
E.seed(1);
const { units: [hero], enemies: [foe] } = AVCombatTutorial.encounter(E, AVData);
const battle = E.newBattle([hero], [foe]), lesson = { step: 0 };
const save = { ...fresh(), heroId: hero.charId };
assert(hero.charId);
assert(!E.act(battle, hero, 'summon', foe.uid).ok);
assert.deepEqual(U.battleMemories(save, battle.units), []);
for (let i = 0; i < 30 && AVCombatTutorial.current(lesson); i++) {
  const { unit, skipped } = E.nextTurn(battle);
  const action = skipped ? 'focus' : unit === hero ? AVCombatTutorial.current(lesson).action : 'basic';
  if (!skipped) assert(E.act(battle, unit, action, unit === hero ? foe.uid : hero.uid).ok);
  if (unit === hero) AVCombatTutorial.complete(lesson, action);
}
assert.equal(hero.stats.summons, 1);
assert.deepEqual(U.battleMemories({ ...fresh(), heroId: 'absent' }, battle.units), []);
assert.equal(U.battleMemories(save, battle.units).length, 3);
assert.deepEqual(U.battleMemories(save, battle.units), []);
assert(!U.pendingMoment(save));
U.remember(save, 'origin');
assert.equal(U.pendingMoment(save).id, 'summon');
U.remember(save, 'moment:summon');
assert(!U.pendingMoment(save));
console.log('Unbound: portal routing, both replies and one-time combat memories passed.');
