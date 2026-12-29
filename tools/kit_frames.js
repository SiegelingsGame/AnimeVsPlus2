#!/usr/bin/env node
/*
 * Frame pictures of custom sprite looks, straight from the kit (no browser): every frame of one clip, facing left or right,
 * stacked and recoloured the way js/lpc_custom.js does it (average build and height), scaled up, one strip per row.
 *
 *   node tools/kit_frames.js out.png 'weapon=katana grip=reverse clip=attack' 'weapon=none clip=attack' ...
 *
 * Each argument is one row: part=option pairs over the default look, `grip=` a style id (see AVLpcKit.styles), `dir=left|right` (right by default), `clip=` one
 * of idle | move | attack | cast | ko, `colors.<slot>=` a swatch. `--scale=N` (4), `--cell=N` px per frame (96).
 */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.dirname(__dirname);
const { encodePNG, decodePNG } = require(path.join(ROOT, 'pixelforge/cli.js'));
require(path.join(ROOT, 'js/lpc_kit_data.js'));
const K = globalThis.AVLpcKit;
const args = process.argv.slice(2), out = args.shift();
const opt = (k, d) => +((args.find(a => a.startsWith(`--${k}=`)) || `--${k}=${d}`).split('=')[1]);
const scale = opt('scale', 4), crop = opt('cell', 96); // frames are cut to `cell` px round the figure
const rowsSpec = args.filter(a => !a.startsWith('--'));
const PARTS = ['base', 'head', 'hair', 'headwear', 'torso', 'cape', 'hands', 'legs', 'feet', 'weapon'];
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const imgs = new Map(), load = f => { if (!imgs.has(f)) imgs.set(f, decodePNG(fs.readFileSync(path.join(ROOT, f)))); return imgs.get(f); };
const optionOf = (part, id) => K.options[part].find(o => o.id === id) || {};

function lookOf(spec) {
  const look = JSON.parse(JSON.stringify(K.defaults)), extra = { clip: 'attack', dir: 'right' };
  for (const kv of spec.split(/\s+/).filter(Boolean)) {
    const [k, v] = kv.split('=');
    if (k.startsWith('colors.')) look.colors[k.slice(7)] = v; else if (k in extra) extra[k] = v; else look[k] = v;
  }
  return { look, ...extra };
}
/** The style a look attacks in, as js/lpc_custom.js styleOf picks it. */
const styleOf = look => { const list = (K.styles || {})[look.weapon] || []; return list.find(s => s.id === look.grip) || list[0] || null; };
function frames(look, clip, dir) {
  const st = styleOf(look), motion = st ? st.motion : K.motions[look.weapon], walk = 'walk_' + K.walks[look.weapon];
  const group = clip === 'idle' || clip === 'move' ? walk : clip === 'attack' ? motion : 'common';
  const layout = clip === 'attack' ? K.layout.attack[motion] : K.layout[group][clip];
  const { n, f } = layout[dir];
  // the selected facing row's y in its sheet: rows go clip by clip, left then right
  const clipsOf = group === walk ? ['idle', 'move'] : group === 'common' ? ['cast', 'ko'] : ['attack'];
  let y0 = 0; for (const c of clipsOf) { const L = c === 'attack' ? K.layout.attack[motion] : K.layout[group][c]; if (c === clip) { if (dir === 'right') y0 += L.left.f; break; } y0 += L.left.f + L.right.f; }
  const layers = [];
  const hw = (K.layers[look.body].headwear[look.headwear] || []), fit = optionOf('headwear', look.headwear).fit;
  for (const p of PARTS) {
    if (p === 'hair' && fit === 'cover') continue;
    for (const rec of (K.layers[look.body][p] || {})[p === 'base' ? 'body' : look[p]] || []) layers.push({ part: p, rec, z: p === 'hair' && hw.length ? Math.min(rec.z, hw[0].z) : rec.z });
  }
  layers.sort((a, b) => a.z - b.z);
  const order = clip === 'attack' && st && st.order ? st.order : [...Array(n).keys()];
  return order.map(k => {
    const buf = new Uint8ClampedArray(f * f * 4);
    for (const L of layers) {
      const own = L.rec.sheets[`${group}_${look.grip}`];
      if (!own && L.rec.own && st && st.walk && group === walk) continue; // the weapon is drawn whole by its front layer
      const src = own || L.rec.sheets[group] || (st && st.body && clip === 'attack' && L.part !== 'weapon' ? L.rec.sheets[st.body] : null);
      if (!src) continue;
      const img = load(src), map = new Map();
      for (const ch of L.rec.channels) {
        const name = ch.to ? null : ch.use === 'skin' ? look.colors.skin : ch.use === 'eye' ? look.colors.eye : ch.use === 'hair' ? look.colors.hair : look.colors[L.part];
        const to = ch.to || (K.swatches[ch.material] || {})[name]; if (!to) continue;
        ch.from.forEach((c, i) => map.set(hex(c).join(), hex(to[Math.min(i, to.length - 1)])));
      }
      for (let y = 0; y < f; y++) for (let x = 0; x < f; x++) {
        const sx = k * f + x, sy = y0 + y; if (sx >= img.w || sy >= img.h) continue;
        const s = (sy * img.w + sx) * 4; if (!img.data[s + 3]) continue;
        const c = map.get([img.data[s], img.data[s + 1], img.data[s + 2]].join()) || [img.data[s], img.data[s + 1], img.data[s + 2]];
        buf.set([...c, 255], (y * f + x) * 4);
      }
    }
    return { f, buf };
  });
}
// 3x5 digits for frame numbers
const DIGITS = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001001001001', '111101111101111', '111101111001111'];
const rows = rowsSpec.map(s => { const r = lookOf(s); return { ...r, cells: frames(r.look, r.clip, r.dir) }; });
const cell = crop, gap = 4;
const W = Math.max(...rows.map(r => r.cells.length)) * (cell + gap) * scale, H = rows.length * (cell + 10) * scale;
const img = new Uint8ClampedArray(W * H * 4);
for (let i = 0; i < W * H; i++) img.set([246, 241, 228, 255], i * 4);
rows.forEach((r, ri) => r.cells.forEach(({ f, buf }, ci) => {
  const ox = ci * (cell + gap) * scale, oy = ri * (cell + 10) * scale, pad = (cell - f) / 2;
  for (let y = 0; y < cell; y++) for (let x = 0; x < cell; x++) {
    const sx = x - pad, sy = y - pad, inside = sx >= 0 && sy >= 0 && sx < f && sy < f, s = inside ? (sy * f + sx) * 4 : -1;
    const c = inside && buf[s + 3] ? [buf[s], buf[s + 1], buf[s + 2]] : (x + y) % 16 < 8 ? [236, 230, 214] : [228, 222, 206];
    for (let yy = 0; yy < scale; yy++) for (let xx = 0; xx < scale; xx++) img.set([...c, 255], ((oy + y * scale + yy) * W + ox + x * scale + xx) * 4);
  }
  String(ci).split('').forEach((d, di) => { for (let k = 0; k < 15; k++) if (DIGITS[+d][k] === '1') for (let yy = 0; yy < scale; yy++) for (let xx = 0; xx < scale; xx++) img.set([30, 24, 32, 255], ((oy + (cell + 2 + Math.floor(k / 3)) * scale + yy) * W + ox + (2 + di * 4 + (k % 3)) * scale + xx) * 4); });
}));
fs.writeFileSync(out, encodePNG(W, H, img));
console.log(`${out}: ${rows.length} rows, ${W}x${H}`);
