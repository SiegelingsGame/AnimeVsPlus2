#!/usr/bin/env node
// The prologue's scene table and rules (js/prologue.js): no gaps, no clashes, once per new game, and a clear road into Willowmere.
'use strict';
const assert = require('node:assert/strict');
global.window = global;
for (const f of ['data', 'vs_data', 'traits', 'engine', 'universe_progression', 'town_layouts', 'town_life', 'prologue', 'world']) require(`../js/${f}.js`);
const P = globalThis.AVPrologue, S = P.SCENE, W = globalThis.AVWorld, A = S.arrival, parts = S.parts;
const state = () => ({ ws: { keys: {} }, settings: { cutscenes: 'all' } });

let s = state(); assert(P.due(s)); P.mark(s); assert(!P.due(s), 'plays once'); assert.deepEqual(JSON.parse(JSON.stringify(s)), s);
s = state(); s.settings.cutscenes = 'off'; assert(!P.due(s), 'never with cutscenes off');

S.shots.forEach((shot, i) => { assert.equal(shot[0], i ? S.shots[i - 1][1] : 0, `shot ${i} follows on`); assert(shot[1] > shot[0]); });
assert(S.shots.at(-1)[1] >= parts.ruin[1], 'the camera is there until the stars');
S.captions.forEach((c, i) => { assert(c[1] - c[0] >= Math.max(1900, c[3].length * 32), `time to read "${c[3]}"`); if (i) assert(c[0] > S.captions[i - 1][1], 'one line at a time'); });
for (const list of [S.sounds, S.music]) for (let i = 1; i < list.length; i++) assert(list[i][0] >= list[i - 1][0], 'cues in order');
for (const [, id] of S.sounds) assert(require('node:fs').readFileSync(`${__dirname}/../js/audio.js`, 'utf8').includes(`${id}:`), `sound ${id}`);

// the story, in order: calm, sky opens, something looks through, she jumps in, falls, Focus, Resolve, almost wins, is taken, the cord breaks, it comes through, the world ends
const order = ['tear', 'loom', 'leap', 'fall', 'focus', 'resolve', 'charge', 'circle', 'taken', 'snap', 'emerge', 'ruin', 'stars'];
for (let i = 1; i < order.length; i++) assert(parts[order[i]][0] >= parts[order[i - 1]][0], `${order[i]} after ${order[i - 1]}`);
const [into, out] = S.inside; assert.equal(parts.leap[1], into, 'the leap ends inside'); for (const cut of S.inside) assert(S.shots.some(s => s[0] === cut), 'a camera cut, never a pan, between in and out');
assert(S.blows.every(([t]) => t > into && t < out) && ['fall', 'focus', 'resolve', 'charge', 'circle'].every(k => parts[k][0] > into && parts[k][1] < out), 'the whole fight is inside the portal');
assert.equal(S.tugs.length, 3); assert.equal(S.calm.length, 2); assert(S.tugs.every(t => t > out && t > parts.taken[0] && t < parts.taken[1]), 'three tugs felt outside, while she is being taken');
assert(parts.snap[0] >= parts.taken[1] && parts.emerge[0] > parts.snap[1] && parts.ruin[0] >= parts.emerge[1], 'then the cord breaks, then it comes through, then the world ends');
for (let t = 0; t <= S.end; t += 50) for (const [k, v] of Object.entries(P.at(t))) assert(Number.isFinite(v) && v >= 0 && v <= 1.3, `${k} at ${t}: ${v}`);
assert.equal(P.at(26500).down, 1); assert.equal(P.at(32600).down, 0); assert.deepEqual([into - 1, into, out - 1, out].map(t => P.at(t).inside), [0, 1, 1, 0]); assert.deepEqual([P.at(42000).held, P.at(43000).held], [1, 0]); assert.equal(P.at(S.end).stars, 1);

const kin = P.family({ body: 'female', hair: 'bob', colors: { skin: 'brown', hair: 'pink', eye: 'green' } });
for (const who of [kin.sister, kin.child]) assert.deepEqual([who.colors.skin, who.colors.hair, who.colors.eye], ['brown', 'pink', 'green'], 'family');
assert.equal(kin.child.hair, 'bob'); assert(P.family(null).sister.colors.skin, 'a premade or plain fighter works too');

const home = W.getMap(P.MAP); assert.equal(home.kind, 'town'); assert.equal(W.getMap(P.MAP), home); assert.deepEqual(home.warps, {}, 'no way in or out');
const town = W.getMap(A.map), solid = new Set(town.objs.filter(o => o.block && o.uid !== AVUniverseProgression.PORTAL.uid).map(o => `${o.x},${o.y}`));
for (let y = A.to[1]; y <= A.from[1]; y++) { assert(!W.BLOCKING.has(W.get(town, A.to[0], y)) && !solid.has(`${A.to[0]},${y}`), `the road is clear at ${y}`); assert(!town.warps[W.key(A.to[0], y)]); }
console.log('Prologue: one clear story, once per new game, and an open road into Willowmere.');
