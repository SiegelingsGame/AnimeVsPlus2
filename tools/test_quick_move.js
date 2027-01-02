#!/usr/bin/env node
/* Quick move away from the main world (js/journal.js quickSpot): in every portal universe, each of the five worlds and the Bastion it walks
 * map by map to where the goal's arrow points, through doors, and always ends. Followed here as js/explore.js marchLeg does it. */
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
globalThis.window = globalThis; globalThis.AVCustom = { registerSpecies() {} };
const ROOT = path.join(__dirname, '..'), html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
for (const [, f] of html.matchAll(/src="js\/(\w+)\.js/g)) if (!['game', 'explore', 'render', 'battle3d', 'world3d', 'audio'].includes(f)) try { require(path.join(ROOT, 'js', f + '.js')); } catch {}
const F = AVFiveWorlds, W = AVWorld, J = AVJournal, Q = AVWorldQuests, BA = AVBastion;
const state = (keys = {}) => ({ ws: { keys, gone: {}, mined: {}, visited: [] }, quests: {}, progress: {}, universeProgress: { unlocked: {}, essence: {} }, roster: [{ level: 3 }], settings: {} });
const isGone = S => o => !!o.uid && !!(AVWorldAreas.isGone(S, o.uid) ?? F.gone(S, o.uid) ?? S.ws.gone[o.uid]);
function walk(S, goal, here) {
  let doors = 0; const seen = [];
  for (let n = 0; n < 16; n++) {
    const spot = J.quickSpot(goal, here, S, { closed: () => false, gone: isGone(S), seen }); if (!spot) return { here, doors, ok: n > 0 };
    assert(spot.leg && spot.map === here.map, 'one map at a time');
    const m = W.getMap(here.map), door = m.warps[`${spot.x},${spot.y}`]; assert.equal(!!spot.enter, !!door);
    if (!door) { assert(!W.BLOCKING.has(W.get(m, spot.x, spot.y)), 'open ground'); assert(!m.objs.some(o => o.block && !isGone(S)(o) && o.x === spot.x && o.y === spot.y), 'nothing stands there');
      const again = J.quickSpot(goal, { ...here, x: spot.x, y: spot.y }, S, { closed: () => false, gone: isGone(S) }); assert.deepEqual([again.x, again.y], [spot.x, spot.y], 'it stays where it arrives'); return { here: { map: here.map, x: spot.x, y: spot.y }, doors, ok: true }; }
    doors++; if (door.to !== here.map) seen.push(here.map); const to = W.getMap(door.to); here = { map: door.to, x: door.x ?? to.spawn.x, y: door.y ?? to.spawn.y };
  }
  assert.fail(`${goal.id} goes round in circles at ${here.map}`);
}
// the player's own case: Sinners, step 4 of 6, in the Policy Vaults
const sinners = F.worlds.find(w => w.key === 'sinners'), at3 = state(Object.fromEntries(sinners.level.steps.slice(0, 3).map(s => [`five:sinners:did:${s.k}`, 1])));
const home = { map: 'five:sinners', ...W.getMap('five:sinners').spawn }, trail = J.followed(at3, home); assert.match(trail.step, /^4 of 6 .*Policy Vaults/);
const end = walk(at3, trail, home); assert(end.ok); assert.equal(end.here.map, 'five:sinners:cave:vaults', 'through the door, to what is inside');
let five = 0;
for (const w of F.worlds) for (let n = 0; n <= w.level.steps.length; n++) {
  const S = state(Object.fromEntries(w.level.steps.slice(0, n).map(s => [`five:${w.key}:did:${s.k}`, 1]))), here = { map: `five:${w.key}`, ...W.getMap(`five:${w.key}`).spawn };
  for (const goal of J.goals(S, here)) { const r = walk(S, goal, here); assert(r.ok, `${w.key} after ${n}: ${goal.name}`); five++; }
}
let portal = 0, shut = [];
for (const [u, w] of Q.byUniverse) { const r = Q.recovery(u), start = Array.isArray(r) ? { map: r[0], x: r[1], y: r[2] } : r && { map: r.map, x: r.x, y: r.y }, S = state(); if (!start?.map) { shut.push(u); continue; }
  for (const goal of J.goals(S, start)) if (walk(S, goal, start).ok) portal++; else shut.push(`${u}: ${goal.name}`); } // Souls has no goal on arrival, so no arrow
assert.deepEqual(shut, [], 'a way to every goal in every portal universe');
const hall = { map: BA.id, x: BA.ARRIVE.x, y: BA.ARRIVE.y }, out = J.quickSpot({ id: 'x', targets: [{ map: 'world', x: 5, y: 5 }] }, hall, state()); assert(out?.leg, 'out of the Bastion');
const vex = J.quickSpot({ id: 'x', targets: [{ map: BA.id, x: 5, y: 5 }] }, { map: 'town:0', ...W.getMap('town:0').spawn }, state(), { closed: () => false }); assert(vex && Math.abs(vex.x - BA.ARCH.x) + Math.abs(vex.y - BA.ARCH.y) <= 4, 'to the Old Arch for the Bastion');
console.log(`Quick move test passed: ${five} goals in the five worlds, ${portal} in the portal universes`);
