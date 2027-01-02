'use strict';
/* The search for the hero's sister (js/unbound.js): what is open when, where the goal points, both answers, and the memories of battle. */
const assert = require('node:assert/strict');
const W = require('./portal_tiles').load(['journal', 'site_scenes', 'sister_scenes', 'unbound', 'combat_tutorial', 'town_life']);
const U = AVUnbound, J = AVJournal, E = AVEngine, T = AVTownLife, P = AVUniverseProgression;
const home = { map: 'town:0', x: 15, y: 20 };
const save = (level = 1) => ({ quests: {}, progress: {}, heroId: 'h', roster: [{ id: 'h', level }], ws: { keys: {}, gone: {}, visited: [] } });
const post = W.getMap('town:0').objs.find(o => o.examine === U.mailbox);

// Nobody hears of her before the story starts. An older save finds the letter in its list, but its own goal stays.
const s = save();
assert.equal(U.goal(s), null); assert.equal(U.journal(s), null);
const old = save(); old.ws.keys['beat:arrive:0'] = 1;
assert(J.goals(old, home).some(g => g.id === U.id)); assert.equal(J.followed(old, home).id, 'main');

// After the prologue: the letter. Nobody is sent to a rift that isn't there.
U.remember(s, 'origin'); J.follow(s, U.id, home);
const way = J.route(J.followed(s, home), home, s);
assert.deepEqual([way.x, way.y], [post.x, post.y]);
assert.deepEqual([U.marker(s, 'town:0').label, U.marker(s, 'town:0').x], ['A letter', post.x]);
assert.equal(U.traceAt(s, 'wq:nine-lamps'), null, 'no clue shows before the letter');
assert.equal(T.linesFor({ id: 't0n2', lines: ['usual'] }, s)[0], 'usual');
U.remember(s, 'letter');
assert.match(T.linesFor({ id: 't0n2', lines: ['usual'] }, s)[0], /letter/);
assert.equal(U.goal(s), null); assert.equal(J.followed(s, home).id, 'main');
assert(!U.pullDue(s)); assert.match(U.journal(s).status, /Gorran’s cage/); assert(U.why(s));

// Every region's boss leaves a trace of her, told in that town, and never without the letter.
assert.equal(U.road.length, AVData.REGIONS.length);
for (const [ri, r] of AVData.REGIONS.entries()) {
  const beat = T.beats.find(b => b.id === `after:${ri}`), blank = save(), read = save(); read.ws.keys = { ...s.ws.keys };
  assert(!T.beatLines(beat, blank).includes(U.road[ri]));
  const lines = T.beatLines(beat, read); assert(lines.includes(U.road[ri]) && lines.length <= 4, beat.id);
  if (beat.onward) assert.equal(lines.at(-1), beat.onward.line);
  read.progress[r.id] = r.stages.length; assert.equal(U.journal(read).notes.at(-1).line, U.road[ri]);
}

// Boggrin has opened the rift: the cord pulls, and the goal leads through it to four landmarks and back to the mailbox.
s.ws.keys[P.PORTAL_SCENE.key] = 1;
assert(U.pullDue(s)); U.remember(s, 'pull'); assert(!U.pullDue(s)); J.follow(s, U.id, home);
const rift = J.route(J.followed(s, home), home, s); assert.deepEqual([rift.x, rift.y], [P.PORTAL.x, P.PORTAL.y]);
assert.equal(J.followed(s, AVWorldQuests.recovery('One Piece')).where, 'One Piece', 'every world has a memory of her to walk to');
const been = JSON.parse(JSON.stringify(s)); U.meet(been, 'One Piece');
assert.notEqual(J.followed(been, AVWorldQuests.recovery('One Piece')).id, U.id, 'after it, a world without a postmark shows its own road'); assert.equal(U.missing(been).length, 4);
for (const universe of U.missing(s).reverse()) {
  const here = AVWorldQuests.recovery(universe), goal = J.followed(s, here), route = J.route(goal, here, s);
  assert.equal(goal.where, universe); assert.equal(U.marker(s, here.map === goal.targets[0].map ? here.map : goal.targets[0].map).label, 'Red cord');
  const obj = W.getMap(here.map).objs.find(o => o.x === route.x && o.y === route.y && o.examine);
  assert.equal(U.traceAt(s, obj.examine), universe);
  const older = JSON.parse(JSON.stringify(s)); U.remember(older, universe); assert.equal(U.traceAt(older, obj.examine), universe, 'a clue read before there were scenes counts, and its scene still waits'); assert(!U.missing(older).includes(universe));
  U.meet(s, universe); assert.equal(U.traceAt(s, obj.examine), null);
  assert.match(J.route(J.followed(s, here), here, s).label, /Willowmere/);
}
const back = J.route(J.followed(s, home), home, s); assert.deepEqual([back.x, back.y], [post.x, post.y]);
assert.deepEqual(s.quests, {}, 'reading a clue never touches that world’s quest');
for (const part of Object.keys(U.reply)) {
  const done = JSON.parse(JSON.stringify(s)); U.remember(done, part);
  // was 'main': since 2027-01-02 the six regions are optional once the rift is open, and go by their own id (this test loads no Bastion, so they are all that is left)
  assert.equal(U.answer(done), part); assert.equal(U.goal(done), null); assert.equal(J.followed(done, home).id, J.REGIONS_ID); assert.equal(J.tier(J.followed(done, home)), 'optional'); assert.equal(U.marker(done, 'town:0'), null); assert.match(U.journal(done).status, /answered/);
}

// The tutorial's own fight does all three things. Each memory comes once, and only to somebody who was there.
E.seed(1);
const { units: [hero], enemies: [foe] } = AVCombatTutorial.encounter(E, AVData), B = E.newBattle([hero], [foe]), lesson = { step: 0 };
const mine = { ...save(), heroId: hero.charId }; U.remember(mine, 'origin');
assert.deepEqual(U.battleMemories(mine, B.units), []);
for (let i = 0; i < 30 && AVCombatTutorial.current(lesson); i++) {
  const { unit, skipped } = E.nextTurn(B), action = skipped ? 'focus' : unit === hero ? AVCombatTutorial.current(lesson).action : 'basic';
  if (!skipped) assert(E.act(B, unit, action, unit === hero ? foe.uid : hero.uid).ok);
  if (unit === hero) AVCombatTutorial.complete(lesson, action);
}
assert.equal(hero.stats.summons, 1);
assert.deepEqual(U.battleMemories({ ...save(), heroId: hero.charId }, B.units), [], 'no prologue, no memories');
assert.equal(U.battleMemories(mine, B.units).length, 3); assert.deepEqual(U.battleMemories(mine, B.units), []);

const words = JSON.stringify([U.meeting, U.told, U.letter, U.plan, U.ready, U.road, U.pull, U.worlds, U.reply, U.closing]);
assert(!/portal/i.test(words), 'players read “rift”');
console.log('Unbound: the letter, six regions, four postmarks, both answers and three memories passed.');
