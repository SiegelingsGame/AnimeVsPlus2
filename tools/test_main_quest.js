#!/usr/bin/env node
/* What the main quest is (js/journal.js, AVBastion.portals, AVData.GOAL_TIERS): act one until the rift opens, then the five worlds
 * behind the Bastion's arches, then the table. The six regions and the search through the older universes stay playable but optional:
 * never the default followed goal, never filed as "Main story". Owner, 2027-01-02: "the main quest should be the portals". */
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
globalThis.window = globalThis; globalThis.AVCustom = { registerSpecies() {} };
const ROOT = path.join(__dirname, '..'), html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
for (const [, f] of html.matchAll(/src="js\/(\w+)\.js/g)) if (!['game', 'explore', 'render', 'battle3d', 'world3d', 'audio'].includes(f)) try { require(path.join(ROOT, 'js', f + '.js')); } catch {}
const B = AVBastion, J = AVJournal, U = AVUnbound, F = AVFiveWorlds, EN = AVEnding, P = AVUniverseProgression, D = AVData, WQ = AVWorldQuests;
const R0 = D.REGIONS[0], home = { map: 'town:0', x: 15, y: 12 }, hall = { map: B.id, x: B.ARRIVE.x, y: B.ARRIVE.y };
const state = (keys = {}) => ({ ws: { keys, gone: {}, visited: [] }, quests: {}, progress: {}, universeProgress: { unlocked: {}, essence: {} }, shopSeed: 1, roster: [{ id: 'h', level: 3, gear: { pet: null } }], heroId: 'h', recruited: [],
  gear: { titles: [], arms: [], pets: [] }, settings: {}, follow: null, followIn: null });
// every universe that was here before the five worlds, as the player reads it and as the data keys it
const borrowed = [...new Set([...WQ.worlds.map(w => w.universe), ...U.universes])], own = F.worlds.map(w => w.name);
assert(borrowed.includes('Naruto') && borrowed.includes('Pokemon') && borrowed.includes('League Of Legends') && borrowed.includes('Attack On Titan') && borrowed.includes('Digimon'));
const names = g => [g.name, g.where, g.step, ...g.targets.map(t => t.label)].join(' | ');
const old = g => borrowed.find(u => names(g).includes(u)) || g.targets.some(t => WQ.universeOf(t.map));
const mains = (s, here) => J.goals(s, here).filter(g => J.tier(g) === 'main');
assert.deepEqual([D.GOAL_TIERS.main, D.GOAL_TIERS.optional, D.GOAL_TIERS.side], ['Main story', 'Optional', ''], 'the words are data');

// ---- act one keeps its own guidance: the first region, the letter, Boggrin
const act = state({ 'beat:unbound:origin': 1 });
assert.equal(J.followed(act, home).id, 'main'); assert.equal(J.followed(act, home).name, R0.stages[0].name); assert.equal(J.tier(J.followed(act, home)), 'main');
assert.equal(J.tier(J.goals(act, home).find(g => g.id === U.id)), 'main', 'the letter in the mailbox is part of act one'); assert.equal(B.portals(act), null); assert.equal(B.portalsJournal(act), null);
U.remember(act, 'letter'); act.progress[R0.id] = R0.stages.length; B.remember(act, 'freed');
assert.equal(J.followed(act, home).name, 'Take Boggrin home'); assert.equal(J.tier(J.followed(act, home)), 'main');

// ---- the rift opens: the Bastion, then the five worlds. This is the save the owner was in: letter read, rift open, cord pulled.
act.ws.keys[P.PORTAL_SCENE.key] = 1; assert(P.portalOpen(act) && P.portalFormed(act));
assert.match(J.followed(act, home).name, /Boggrin/); B.remember(act, 'in'); B.remember(act, 'met');
assert.equal(J.followed(act, home).name, 'The empty chair'); assert.equal(J.tier(J.followed(act, home)), 'main', 'the way to the arches is the story before the promise');
assert.equal(B.portalsJournal(act).status, B.PORTALS.status.chair);
const s = act; B.remember(s, 'boggrin'); B.remember(s, 'domminus'); B.remember(s, 'promised'); U.remember(s, 'pull');
{ const list = J.goals(s, home), goal = J.followed(s, home), main = mains(s, home);
  assert.equal(goal.id, B.PORTALS.id, 'with nothing picked, the five worlds are followed'); assert.equal(list[0].id, goal.id); assert.equal(goal.where, own[0]); assert.match(goal.step, /Siegelings · 0 of 5 worlds/);
  assert.deepEqual(main.map(g => g.id), [B.PORTALS.id], 'the only "Main story" row is the five worlds'); assert(main.every(g => !old(g)), 'no main goal names an older universe');
  assert.deepEqual(goal.targets.map(t => t.map), [B.id]); assert.equal(J.route(goal, home, s).label, 'Old Arch'); assert.equal(J.route(goal, hall, s).label, 'Arch to Siegelings');
  const arch = B.worlds[0]; assert.deepEqual([goal.targets[0].x, goal.targets[0].y], [arch.x, arch.y]);
  // the older content is still there to follow, filed as optional
  const sister = list.find(g => g.id === U.id), regions = list.find(g => g.id === J.REGIONS_ID);
  assert(sister && old(sister), 'the search still points at its first postmark'); assert.equal(J.tier(sister), 'optional'); assert.equal(sister.kind, 'side');
  assert(regions && J.tier(regions) === 'optional' && regions.kind === 'side' && regions.name === D.REGIONS[1].stages[0].name); assert(!list.some(g => g.id === 'main'));
  for (const g of list) if (old(g)) assert.notEqual(J.tier(g), 'main', g.name);
  for (const id of [U.id, J.REGIONS_ID]) { J.follow(s, id, home); assert.equal(J.followed(s, home).id, id, id + ' can be picked'); }
  for (const id of ['main', B.PORTALS.id]) { J.follow(s, id, home); assert.equal(s.follow, null); assert.equal(J.followed(s, home).id, B.PORTALS.id, 'back to the story'); }
  assert.equal(J.worldTarget(goal, { map: 'world', x: 240, y: 240 }, s).x, J.worldSpot('town:0').x, 'on the overworld it is marked at Willowmere');
}
// in an older universe nothing is filed as the main story, and the search there is optional
for (const u of ['Naruto', 'Pokemon', 'Digimon', 'Attack On Titan', 'League Of Legends']) { const here = WQ.recovery(u), list = J.goals(s, here);
  assert.deepEqual(list.filter(g => J.tier(g) === 'main'), [], u); assert.equal(J.tier(list.find(g => g.id === U.id)), 'optional', u); assert(!list.some(g => g.id === J.REGIONS_ID)); }

// ---- the next world is the first one not finished; the one you stand in comes first
const walk = key => { const w = F.worlds.find(q => q.key === key); for (const q of w.level.steps) F.use(s, F.idOf(w), 'step:' + q.k); assert.equal(F.progress(s, key).done, F.progress(s, key).of); };
const ids = key => B.worlds.find(w => w.key === key).rangers.map(n => EN.RANGERS.find(id => D.RECRUITS[id].name === n));
assert.deepEqual(B.worlds.flatMap(w => ids(w.key)).sort(), [...EN.RANGERS].sort(), 'the ten of the ending are the ten behind the arches');
walk('anchors'); assert.match(J.followed(s, home).step, /^Bring Amnus and Raiz home from Siegelings/, 'a walked trail is not finished until its Rangers are home');
s.recruited.push(...ids('anchors')); assert.equal(J.followed(s, home).where, 'Magik & Curses'); assert.match(J.followed(s, home).step, /1 of 5 worlds/);
{ const w = F.worlds.find(q => q.key === 'supercity'), m = AVWorld.getMap(F.idOf(w)), here = { map: m.id, x: m.spawn.x, y: m.spawn.y };
  assert.equal(B.portals(s, here).where, 'Super City'); assert.match(B.portals(s, here).step, /^Follow the trail of Mace and York/); assert.equal(J.followed(s, here).id, 'five:supercity', 'inside a world its own trail leads');
  assert.deepEqual(mains(s, here).map(g => g.id), [B.PORTALS.id]); }
{ const j = B.portalsJournal(s); assert.equal(j.progress, '1 / 5'); assert.deepEqual(j.rows.map(r => r.name), own); assert.deepEqual(j.rows.map(r => r.done), [true, false, false, false, false]); assert.match(j.status, /Magik & Curses/);
  assert(!borrowed.some(u => JSON.stringify(j).includes(u)) && !borrowed.some(u => JSON.stringify([B.PORTALS, D.GOAL_TIERS]).includes(u)), 'the five worlds row names none of the older universes'); }

// ---- all ten home: the table. After the ending the arches are stone and nothing is owed.
for (const w of B.worlds.slice(1)) { walk(w.key); s.recruited.push(...ids(w.key)); }
assert(EN.due(s)); { const goal = J.followed(s, home); assert.equal(goal.id, B.PORTALS.id); assert.equal(goal.name, B.PORTALS.table.name); assert.deepEqual([goal.targets[0].x, goal.targets[0].y], [B.CHAIR.x, B.CHAIR.y]); assert.equal(B.portalsJournal(s).status, B.PORTALS.status.table); }
EN.close(s); while (EN.stage(s) < EN.STAGES.length) EN.advance(s); assert(EN.finish(s) && EN.won(s));
assert.equal(B.portals(s), null); assert(B.portalsJournal(s).done); assert.deepEqual(mains(s, home), []); assert.notEqual(J.tier(J.followed(s, home)), 'main', 'what is left is side work and optional stories');
assert.deepEqual(JSON.parse(JSON.stringify(s)), s, 'plain save data');

// ---- the screen files only draw this (read as text: they need a browser)
const game = fs.readFileSync(path.join(ROOT, 'js/game.js'), 'utf8');
assert(!/Catch Pokémon in Verdant Reach/.test(game), 'the old Universe Rift row is gone'); assert(!/where: 'Main story'/.test(game) && !/'Main story · '/.test(game), 'the label comes from AVData.GOAL_TIERS');
assert(/UB\.remember\(S, 'pull'\); save\(\)/.test(game), 'the cord’s pull no longer makes the search the followed goal');
assert(/if \(st\.v < 27\) \{ if \(st\.follow === UB\.id && P\.portalFormed\(st\)\) st\.follow = st\.followIn = null; st\.v = 27; \}/.test(game), 'a save the pull already moved is handed back to the story once');
console.log('ok    main quest: act one, then the five worlds (next world, Rangers home, the table); the six regions and the older universes are optional');
