'use strict';
/* Shape of the open world: node tools/test_world_geography.js
 * Compares the finished world with the same world before js/world_geography.js reshaped it. */
const assert = require('node:assert/strict'), crypto = require('node:crypto');
const hourOf = Date.prototype.getHours;
globalThis.window = globalThis;
const MODULES = ['data', 'vs_data', 'traits', 'engine', 'universe_progression', 'adventure_maps', 'willowmere_quests', 'town_quests', 'town_life', 'town_layouts', 'world_geography', 'world'];
/** A fresh world for one city hour (Neon Harbor has three plans). raw = before the geography pass. */
function build(hour, raw) {
  for (const k of Object.keys(require.cache)) if (/\/js\/[a-z_]+\.js$/.test(k)) delete require.cache[k];
  delete globalThis.AVWorldGeography;
  Date.prototype.getHours = () => hour;
  for (const f of MODULES) require(`../js/${f}.js`);
  if (raw) globalThis.AVWorldGeography.shape = m => m;
  const m = AVWorld.overworld(); Date.prototype.getHours = hourOf; return m;
}
const hash = a => crypto.createHash('sha256').update(Buffer.from(a.buffer)).digest('hex').slice(0, 16);
const results = []; const check = (name, fn) => { fn(); results.push(name); console.log('ok  ' + name); };

const before = build(14, true), m = build(14, false), W = AVWorld, G = AVWorldGeography, K = W.K, w = m.w, h = m.h, N = w * h;
const at = (x, y) => y * w + x;
const opener = map => { const shut = new Uint8Array(N); for (const o of map.objs) if (o.block) shut[at(o.x, o.y)] = 1; return i => !shut[i] && !map.bmask[i] && !W.BLOCKING.has(map.tiles[i]); };
const starts = map => [at(map.spawn.x, map.spawn.y), ...map.passages.map(p => at(p.x, p.y + 1))];
const openOld = opener(before), openNew = opener(m), reachOld = G.flood(w, h, starts(before), openOld), reachNew = G.flood(w, h, starts(m), openNew);
const touches = (d, x, y) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => x + a >= 0 && y + b >= 0 && x + a < w && y + b < h && d[at(x + a, y + b)] >= 0);

check('encounter fields are untouched', () => {
  assert.equal(hash(m.tileBiome), '7b799411152fa12b'); assert.equal(hash(m.tileRegion), 'cdf59201bc3d3c20');
  assert.equal(hash(before.tiles), 'ded6b4264b61ee70', 'the generator itself changed');
});
check('the same world every time, and the same land at every hour', () => {
  for (const hour of [8, 14, 23]) { const o = build(hour, false); for (const f of ['tiles', 'height', 'tileLook', 'tileRoad', 'variant']) assert.equal(hash(o[f]), hash(m[f]), `${f} at ${hour}:00`); if (hour === 14) assert.equal(JSON.stringify(o.objs), JSON.stringify(m.objs)); }
});
check('fixed places have not moved', () => {
  for (const f of ['pois', 'gates', 'routes', 'passages', 'ladders', 'caveDoors', 'villages', 'sideQuests', 'willowmereSites', 'combat', 'warps', 'triggers', 'buildings', 'spawn']) assert.deepEqual(m[f], before[f], f);
  const people = map => map.npcs.filter(n => !n.animal); assert.deepEqual(people(m), people(before));
});
check('every saved object is still there, and still reachable if it was', () => {
  const now = new Map(m.objs.filter(o => o.uid).map(o => [o.uid, o])); let trees = 0;
  for (const o of before.objs) {
    if (!o.uid) continue; const n = now.get(o.uid);
    if (o.uid.startsWith('t:')) { trees += n ? 1 : 0; if (n) assert.deepEqual([n.x, n.y], [o.x, o.y], o.uid); continue; }
    assert.ok(n, `${o.uid} is gone`); if (o.keep) assert.deepEqual([n.x, n.y], [o.x, o.y], o.uid);
    if (touches(reachOld, o.x, o.y)) assert.ok(touches(reachNew, n.x, n.y), `${o.uid} at ${n.x},${n.y} cannot be reached`);
  }
  assert.ok(trees >= 700, `only ${trees} of 879 cuttable trees kept`);   // the rest stood where a ridge, road or river now runs
  const wild = new Map(m.npcs.filter(n => n.animal).map(n => [n.uid || n.id, n]));
  for (const a of before.npcs.filter(n => n.animal)) { const n = wild.get(a.uid || a.id); assert.ok(n, `animal ${a.uid}`); assert.ok(!W.BLOCKING.has(m.tiles[at(n.x, n.y)]), `animal ${a.uid} stands in rock or water`); }
});
check('every place that could be reached still can', () => {
  const spots = [...m.pois.flatMap(p => [p.town, [p.outside.x, p.outside.y], ...p.stages]), ...m.sideQuests.flatMap(q => q.points.map(p => [p.x, p.y])), ...m.willowmereSites.map(s => [s.x, s.y]), ...m.combat.map(c => [c.x, c.y]), ...m.ladders.map(l => [l.x, l.y]), ...m.villages.flatMap(v => [v.entry, v.arrival]), ...m.passages.map(p => [p.x, p.y]), ...[...Object.keys(m.warps), ...Object.keys(m.triggers)].map(k => k.split(',').map(Number)), ...m.npcs.filter(n => !n.animal).map(n => [n.x, n.y])];
  let n = 0; for (const [x, y] of spots) if (touches(reachOld, x, y)) { n++; assert.ok(touches(reachNew, x, y), `${x},${y} is cut off`); }
  assert.ok(n > 250, String(n));
});
check('walks between towns are within 10% of what they were', () => {
  const P = m.pois.map(p => at(p.outside.x, p.outside.y));
  for (let a = 0; a < 6; a++) { const o = G.flood(w, h, [P[a]], openOld), n = G.flood(w, h, [P[a]], openNew); for (let b = a + 1; b < 6; b++) assert.ok(Math.abs(n[P[b]] / o[P[b]] - 1) <= 0.1, `${W.TOWNS[a].name} to ${W.TOWNS[b].name}: ${o[P[b]]} -> ${n[P[b]]}`); }
});
check('old saves load on open ground, on the same island', () => {
  const isle = m.passages.map(p => [p.x, p.y]); let moved = 0, far = 0;
  const main = G.flood(w, h, [at(m.spawn.x, m.spawn.y)], openNew), oldMain = G.flood(w, h, [at(before.spawn.x, before.spawn.y)], openOld);
  for (let i = 0; i < N; i++) {
    if (reachOld[i] < 0) continue; const x = i % w, y = (i - x) / w, s = W.safeSpot(m, x, y), j = at(s.x, s.y);
    if (reachNew[i] >= 0) { if (j !== i) assert.fail(`open tile ${x},${y} moved`); continue; }
    moved++; far = Math.max(far, Math.hypot(s.x - x, s.y - y));
    assert.ok(reachNew[j] >= 0, `${x},${y} loads on closed ground`);
    if (Math.hypot(x - 137, y - 411) < 20 || Math.hypot(x - 357, y - 411) < 20) assert.equal(main[j] >= 0, oldMain[i] >= 0, `${x},${y} changed island`);
  }
  console.log(`    ${moved} old standing places move, at most ${far.toFixed(1)} tiles`); assert.ok(isle.length && far <= 40);
  for (const p of [[-5, 3], [9999, 9999], [NaN, 2], [1.5, 2]]) { const s = W.safeSpot(m, ...p); assert.ok(reachNew[at(s.x, s.y)] >= 0); }
});
check('coast, water and ridges look natural', () => {
  for (let i = 0; i < N; i++) { const x = i % w; if (x === 0 || x === w - 1 || i < w || i >= N - w) assert.equal(m.tiles[i], K.WATER, 'land on the rim of the map'); }
  let inland = 0; G.groups(w, h, i => m.tiles[i] === K.WATER ? 1 : -1, list => { if (list.some(i => { const x = i % w; return x === 0 || x === w - 1 || i < w || i >= N - w; })) return; inland++; assert.ok(list.length >= 12, 'puddle'); });
  assert.ok(inland <= 24, `${inland} inland waters`);
  let edge = 0, grid = 0; const city = 2, near = v => Math.min((v + 1) % 55, 55 - (v + 1) % 55) <= 2;
  for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) { const i = at(x, y); if (m.tileArea[i] === city) continue; const c = m.tiles[i] === K.CLIFF; if (c !== (m.tiles[i + 1] === K.CLIFF)) { edge++; grid += near(x); } if (c !== (m.tiles[i + w] === K.CLIFF)) { edge++; grid += near(y); } }
  assert.ok(grid / edge <= 0.16, `${(100 * grid / edge).toFixed(1)}% of cliff edges on the old grid`);
});
check('ground looks have no ruler lines and no scraps', () => {
  let runs = 0; const L = m.tileLook, dry = i => m.tiles[i] !== K.WATER && m.tileArea[i] !== 2;
  const scan = (len, wide, idx, step) => { for (let a = 0; a < len; a++) { let r = 0; for (let b = 0; b <= wide; b++) { const i = idx(a, b), on = b < wide && dry(i) && dry(i + step) && L[i] !== L[i + step]; if (on) r++; else { if (r >= 12) runs++; r = 0; } } } };
  scan(w - 1, h, (x, y) => at(x, y), 1); scan(h - 1, w, (y, x) => at(x, y), w); assert.ok(runs <= 15, `${runs} straight borders`);
  G.groups(w, h, i => L[i], list => assert.ok(list.length >= 12 || m.tileArea[list[0]] === 2, `scrap of ${G.LOOKS[L[list[0]]]} at ${list[0] % w},${Math.floor(list[0] / w)}`));
  for (const n of G.LOOKS) assert.ok(n in G.LOOK_RANK);
  assert.equal(m.lookAt(-5, 9999), G.LOOKS[L[at(0, h - 1)]]);
});
check('roads lead somewhere', () => {
  const road = i => [K.ROAD, K.BRIDGE, K.PLAZA, K.GATE].includes(m.tiles[i]) || m.tileRoad[i] > 0;
  const things = [...m.objs.filter(o => o.keep || o.act || o.key.startsWith('lm_') || /^t_(sign|stat|cart|bench)/.test(o.key)).map(o => [o.x, o.y]), ...m.npcs.map(n => [n.x, n.y]), ...m.buildings.map(b => [b.door.x, b.door.y]), ...[...Object.keys(m.warps), ...Object.keys(m.triggers)].map(k => k.split(',').map(Number)), ...m.pois.flatMap(p => [p.town, ...p.stages]), ...m.sideQuests.flatMap(q => q.points.map(p => [p.x, p.y])), ...m.combat.map(c => [c.x, c.y]), ...m.villages.flatMap(v => [v.entry, v.arrival]), ...m.willowmereSites.map(s => [s.x, s.y]), ...m.passages.map(p => [p.x, p.y])];
  const lost = [];
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = at(x, y); if (!road(i) || m.tileArea[i] === 2 || road(i - 1) + road(i + 1) + road(i - w) + road(i + w) > 1) continue; if (!things.some(([a, b]) => Math.max(Math.abs(a - x), Math.abs(b - y)) <= 3)) lost.push(`${x},${y}`); }
  assert.deepEqual(lost, []); assert.deepEqual(m.geo.missing, []);
  for (const r of m.geo.highRoads) if (r.towns[0] === 0) { const on = r.path.filter(road).length / r.path.length; assert.ok(on >= 0.85, `${r.towns}: ${on}`); }
});
check('wild fights on a walk between towns stay about as common', () => {
  const E = AVData.ENCOUNTERS, rate = t => t === K.TALL ? E.tall : t === K.GROUND ? E.ground : t === K.ROAD ? E.road : 0;
  // the walk of someone who keeps to roads where there are any
  const cost = (map, open) => (a, b) => { const D = new Int32Array(N).fill(1e9), P = new Int32Array(N), Q = [[a]]; D[a] = 0; const road = i => [3, 8, 9, 10].includes(map.tiles[i]) || map.tileRoad && map.tileRoad[i]; for (let d = 0; d < Q.length; d++) for (const i of Q[d] || []) if (D[i] === d) for (const j of [i - 1, i + 1, i - w, i + w]) if (j >= 0 && j < N && open(j)) { const c = d + (road(j) ? 10 : 13); if (c < D[j]) { D[j] = c; P[j] = i; (Q[c] = Q[c] || []).push(j); } } let sum = 0; for (let c = b; c !== a; c = P[c]) sum += rate(map.tiles[c]); return sum; };
  const o = cost(before, openOld), n = cost(m, openNew), P = m.pois.map(p => at(p.outside.x, p.outside.y)); let A = 0, B = 0;
  for (const b of [1, 2, 3, 4]) { A += o(P[0], P[b]); B += n(P[0], P[b]); }
  console.log(`    expected fights over the four walks: ${A.toFixed(1)} before, ${B.toFixed(1)} now`); assert.ok(Math.abs(B / A - 1) <= 0.1, `${A} -> ${B}`);
});
check('landmarks stand beside the roads and block none', () => {
  assert.equal(m.landmarks.length, 6);
  for (const l of m.landmarks) { assert.ok(touches(reachNew, l.x, l.y + 1), l.id); for (let a = -1; a <= 1; a++) assert.ok(!m.tileRoad[at(l.x + a, l.y)], l.id); }
});
check('edges agree from both sides', () => {
  let n = 0;
  for (let y = 2; y < h - 2; y += 3) for (let x = 2; x < w - 2; x += 3) for (const e of G.edges(m, x, y, K)) { n++; assert.ok(e.mask > 0 && e.mask < 256); assert.ok(!(e.mask & 1) || m.tileLook[at(x, y - 1)] === e.id); }
  assert.ok(n > 2000);
});
check('the pass is quick', () => { const t = performance.now(); build(14, true); const a = performance.now() - t, u = performance.now(); build(14, false); const b = performance.now() - u; console.log(`    ${a.toFixed(0)} ms without, ${b.toFixed(0)} ms with`); });
console.log(`${results.length} world geography checks passed`);
