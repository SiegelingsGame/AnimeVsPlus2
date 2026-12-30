/* Finds the spots of js/world_caves.js: a door for every cave without one, and the ore in the open. Prints them; paste what is new.
 *   node tools/place_caves.js            Spots already in the file are kept: players' saves name them. */
'use strict';
const { load } = require('./portal_tiles.js'), C = (load(), globalThis.AVWorldCaves), W = globalThis.AVWorld, G = globalThis.AVWorldGeography, K = W.K;
const m = W.overworld(), w = m.w, h = m.h, at = (x, y) => y * w + x, solid = new Uint8Array(w * h), busy = [];
for (const o of m.objs) { if (o.block) solid[at(o.x, o.y)] = 1; if (o.act || o.keep || o.block && !o.tree) busy.push([o.x, o.y]); }
for (const n of m.npcs) if (!n.animal) busy.push([n.x, n.y]);
for (const k of [...Object.keys(m.warps), ...Object.keys(m.triggers)]) busy.push(k.split(',').map(Number));
for (const l of m.ladders) busy.push([l.x, l.y]);
for (const s of [...m.willowmereSites, ...m.sideQuests.flatMap(q => q.points), ...m.combat, ...m.routes, ...m.passages]) busy.push([s.x, s.y]);
const big = [...m.pois.flatMap(p => [p.town, ...p.stages]), ...m.villages.map(v => v.entry), ...(m.landmarks || []).map(l => [l.x, l.y]), ...Object.values(m.caveDoors).map(d => [d.x, d.y])];
const near = (list, x, y, d) => list.some(([a, b]) => Math.abs(a - x) <= d && Math.abs(b - y) <= d);
const reach = G.flood(w, h, [m.spawn, ...m.passages.map(p => ({ x: p.x, y: p.y + 1 }))].map(p => at(p.x, p.y)), i => !solid[i] && !m.bmask[i] && !W.BLOCKING.has(m.tiles[i]));
const plain = (x, y) => x > 3 && y > 3 && x < w - 4 && y < h - 4 && [K.GROUND, K.TALL].includes(m.tiles[at(x, y)]) && reach[at(x, y)] >= 0;
const roads = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (m.tiles[at(x, y)] === K.ROAD && reach[at(x, y)] >= 0) roads.push([x, y]);
const road = (x, y, most = 14) => { let best = most; for (const [a, b] of roads) { const d = Math.max(Math.abs(a - x), Math.abs(b - y)); if (d < best) best = d; } return best; };
const all = (x, y, x0, y0, x1, y1) => { for (let b = y0; b <= y1; b++) for (let a = x0; a <= x1; a++) if (!plain(x + a, y + b)) return false; return true; };
const jitter = (x, y) => ((x * 73856093 ^ y * 19349663) >>> 0) % 1000 / 1000;
const doors = {};
for (const [id, def] of Object.entries(C.CAVES)) if (def.area) {
  if (def.at) { doors[id] = def.at; continue; }
  let best = null, inArea = 0;
  for (let y = 4; y < h - 4; y++) for (let x = 4; x < w - 4; x++) {
    if (m.areaAt(x, y) !== def.area) continue; inArea++;
    if (!all(x, y, -2, -3, 2, 2) || near(busy, x, y - 1, 3) || near(big, x, y, 9) || near(Object.values(doors), x, y, 30)) continue;
    const r = road(x, y + 1), start = id === 'burrow_hollow' ? Math.hypot(x - m.pois[0].outside.x, y - m.pois[0].outside.y) * 0.3 : 0, score = Math.abs(r - 3) + start + jitter(x, y) * 2;
    if (!best || score < best[2]) best = [x, y, score];
  }
  if (!best) console.error('no room for', id, `(${inArea} tiles in ${def.area})`); else { doors[id] = [best[0], best[1]]; busy.push([best[0], best[1]]); }
}
console.log('const AT = { ' + Object.entries(doors).map(([id, [x, y]]) => `${id}: [${x}, ${y}]`).join(', ') + ' };');
if (Object.values(C.OUTCROPS).length) process.exit(0);
const ore = {}, spots = [], give = (kind, x, y) => { (ore[kind] ||= []).push([x, y]); spots.push([x, y]); };
const clear = (x, y) => all(x, y, -1, -1, 1, 1) && !near(busy, x, y, 1) && !near(spots, x, y, 2) && !near(Object.values(doors).map(([a, b]) => [a, b - 1]), x, y, 2) && !near(m.pois.map(p => p.town), x, y, 5);
const kindsAt = { ember: ['copper', 'gold', 'copper'], volcanic: ['gold', 'iron', 'iron'], frost: ['iron', 'crystal', 'iron'], highlands: ['iron', 'iron', 'gold'], coast: ['copper', 'copper', 'crystal'], marsh: ['iron', 'copper'], ruins: ['iron', 'gold'], crypt: ['iron', 'gold', 'iron'], abyss: ['iron', 'crystal'], rift: ['crystal', 'gold'] };
for (const [id, d] of [...Object.entries(doors), ...Object.entries(m.caveDoors).filter(([id]) => !doors[id]).map(([id, p]) => [id, [p.x, p.y]])]) {
  const kinds = Object.keys(C.CAVES[id]?.ore || {}); if (!kinds.length) kinds.push('iron', 'copper');
  const round = []; for (let y = -3; y <= 5; y++) for (let x = -7; x <= 7; x++) if (Math.abs(x) > 2) round.push([d[0] + x, d[1] + y, Math.hypot(x, y - 1) + jitter(d[0] + x, d[1] + y)]);
  let n = 0; for (const [x, y] of round.sort((a, b) => a[2] - b[2])) if (n < 2 && clear(x, y)) give(kinds[n++], x, y);
}
const STEP = 34; // one rock for about every 34 x 34 tiles of open country, by the road where there is one
for (let cy = 0; cy < h; cy += STEP) for (let cx = 0; cx < w; cx += STEP) {
  let best = null;
  for (let y = cy; y < cy + STEP; y++) for (let x = cx; x < cx + STEP; x++) {
    if (!plain(x, y) || near(spots, x, y, 9) || m.tileArea[at(x, y)] === W.CITY_AREA || !clear(x, y)) continue;
    const score = Math.abs(road(x, y, 9) - 3) + jitter(x, y) * 4; if (!best || score < best[2]) best = [x, y, score];
  }
  if (best) { const kinds = kindsAt[m.biomeAt(best[0], best[1])] || ['copper', 'copper', 'iron']; give(kinds[Math.floor(jitter(best[1], best[0]) * kinds.length)], best[0], best[1]); }
}
console.log('const OUTCROPS = {\n' + Object.entries(ore).map(([k, l]) => `    ${k}: ${JSON.stringify(l)},`).join('\n') + '\n  };');
console.error(Object.entries(ore).map(([k, l]) => `${k} ${l.length}`).join(', '), '· doors', Object.keys(doors).length);
