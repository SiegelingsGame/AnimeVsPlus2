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
// roads go round what was built on them (bendRoads in js/world.js), and are still in one piece in front of it
{
  const road = (x, y) => m.tileRoad[y * m.w + x] > 0 || [K.ROAD, K.BRIDGE].includes(W.get(m, x, y)), under = (name, x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) assert(m.warps[key(x, y)] || !road(x, y), `${name}: a road runs under it at ${x},${y}`); };
  for (const p of m.places) { const r = p.size >= 1.25 ? 2 : 1; under(p.key, p.x - r, p.y - r, p.x + r, p.y); }
  for (const [id, d] of Object.entries(m.caveDoors)) for (const [a, b] of AVWorldCaves.FOOT) under(id, d.x + a, d.y + b, d.x + a, d.y + b);
  for (const v of m.villages) under(v.id, v.entry[0] - 2, v.entry[1] - 3, v.entry[0] + 2, v.entry[1] - 1);
  // a road that ran in at the back still reaches the ring: from each road tile around a place to the ring, on road or pavement only
  const way = (x, y) => (road(x, y) || W.get(m, x, y) === K.PLAZA) && open(x, y); let bends = 0;
  for (const p of m.places) {
    const [sx, sy] = m.pois[p.ri].stages[p.si], r = p.size >= 1.25 ? 2 : 1, stubs = []; for (let x = p.x - r; x <= p.x + r; x++) if (way(x, p.y - r - 1)) stubs.push([x, p.y - r - 1]);
    if (!stubs.length) continue; bends++;
    const seen = new Set([key(sx, sy)]), q = [[sx, sy]]; for (let i = 0; i < q.length; i++) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = q[i][0] + a, y = q[i][1] + b; if (!seen.has(key(x, y)) && Math.abs(x - sx) < 8 && Math.abs(y - sy) < 8 && way(x, y)) { seen.add(key(x, y)); q.push([x, y]); } }
    for (const [x, y] of stubs) assert(seen.has(key(x, y)), `${p.key}: the road behind it at ${x},${y} no longer reaches the ring`);
  }
  assert(bends >= 15, `only ${bends} roads bend round a place`);
  for (const o of m.objs) if (['ore', 'cactus'].includes(o.act) && !o.keep) assert(!road(o.x, o.y), `${o.act} ${o.uid} lies on a road`);
}
for (const [k, s] of Object.entries(AVSiteScenes.scenes)) if (k.startsWith('stage:')) assert(m.places.some(p => `stage:${p.ri}:${p.si}` === k) && s.reach, `${k}: an ambush has its place`);
console.log(`quest places OK: ${m.places.length} places, sizes ${Math.min(...m.places.map(p => p.size))} to ${Math.max(...m.places.map(p => p.size))}`);
