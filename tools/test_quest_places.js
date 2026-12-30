#!/usr/bin/env node
/* The story battles' places (js/quest_places.js, placed by js/world.js standSites): one built place each, no icons, and every battle ring can still be walked to. */
const assert = require('node:assert/strict');
globalThis.window = globalThis;
const W = require('./portal_tiles.js').load(['town_life', 'site_scenes']), D = AVData, K = W.K;
if (!globalThis.AVQuestPlaces) { require('../js/area_props.js'); require('../js/quest_places.js'); }
const m = W.overworld(), key = (x, y) => `${x},${y}`;

const stages = D.REGIONS.flatMap((r, ri) => r.stages.map((_, si) => `qp_${ri}_${si}`));
assert.deepEqual([...AVQuestPlaces.keys].sort(), [...stages].sort(), 'a model for every story battle');
assert.deepEqual(m.places.map(p => p.key).sort(), [...stages].sort(), 'every model stands in the world once');
for (const k of stages) assert(AVAreaProps.MODELS[k] || AVAreaProps.SPAN[k], `${k} is registered`);

const shut = new Set(m.objs.filter(o => o.block).map(o => key(o.x, o.y)));
const solid = new Set([K.WATER, K.CLIFF, K.FOREST, K.VOID, K.BLDG, K.WALL].filter(k => k != null)), open = (x, y) => x >= 0 && y >= 0 && x < m.w && y < m.h && !solid.has(W.get(m, x, y)) && !shut.has(key(x, y));
let closed = 0;
for (const p of m.places) {
  const [sx, sy] = m.pois[p.ri].stages[p.si];
  assert.equal(p.y, sy - 1, `${p.key} stands right behind its ring`); assert(Math.abs(p.x - sx) <= 1, `${p.key} is beside its ring at most one tile`);
  assert(p.size >= 1 && p.size <= 1.35, `${p.key} has a size`);
  const icon = m.objs.filter(o => o.site?.ri === p.ri && o.site?.si === p.si && o.block); assert(icon.length === 1 && icon[0].key === 'none', `${p.key}: the old icon is gone, and a tap still finds the place`);
  assert.equal(m.triggers[key(sx, sy)]?.type, 'stage', `${p.key}: the ring starts the battle`);
  const seen = new Set([key(sx, sy)]), q = [[sx, sy]];
  for (let i = 0; i < q.length && q.length < 3000; i++) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = q[i][0] + a, y = q[i][1] + b, k = key(x, y); if (!seen.has(k) && open(x, y)) { seen.add(k); q.push([x, y]); } }
  assert(q.length >= 3000, `${p.key}: the ring is open to the world`);
  for (const i of [-1, 0, 1]) if (!open(p.x + i, p.y)) closed++;
}
assert(closed >= m.places.length * 3 - 3, 'nobody walks through a place');
// quick move walks from Willowmere to every other town: its search (findPath in js/explore.js) must have room to spare
{
  const gone = [[0, -1], [0, 1], [-1, 0], [1, 0]], from = m.pois[0].outside, seen = new Set([key(from.x, from.y)]), q = [[from.x, from.y]], left = new Map(m.pois.slice(1).map((p, i) => [key(p.outside.x, p.outside.y), i + 1]));
  for (let i = 0; i < q.length && left.size; i++) { const [x, y] = q[i]; if (left.delete(key(x, y))) assert(i < D.WORLD_HUD.pathTiles * 0.75, `the way to town at ${x},${y} takes ${i} of ${D.WORLD_HUD.pathTiles} tiles`);
    for (const [a, b] of gone) { const X = x + a, Y = y + b, k = key(X, Y); if (seen.has(k) || !open(X, Y) || m.bmask[Y * m.w + X] || !left.has(k) && (m.warps[k] || m.triggers[k]?.type === 'stage')) continue; seen.add(k); q.push([X, Y]); } }
  assert.equal(left.size, 0, 'every town can be walked to from Willowmere without entering a battle or a door');
}
for (const [k, s] of Object.entries(AVSiteScenes.scenes)) if (k.startsWith('stage:')) assert(m.places.some(p => `stage:${p.ri}:${p.si}` === k) && s.reach, `${k}: an ambush has its place`);
console.log(`quest places OK: ${m.places.length} places, sizes ${Math.min(...m.places.map(p => p.size))} to ${Math.max(...m.places.map(p => p.size))}`);
