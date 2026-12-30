#!/usr/bin/env node
/*
 * Contact sheet of the baked named sprites (js/lpc_named_data.js): per character its standing frame and a moment of its
 * attack, facing right, scaled up, with its name underneath. No browser needed.
 *
 *   node tools/named_preview.js out.png 'God Of War'            # one universe
 *   node tools/named_preview.js out.png 'League Of Legends' 0 24 # a slice of one (from, count)
 *   --scale=N (2), --cols=N (4)
 */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.dirname(__dirname);
const { encodePNG, decodePNG } = require(path.join(ROOT, 'pixelforge/cli.js'));
global.window = global;
require(path.join(ROOT, 'js/lpc_named_data.js'));
const args = process.argv.slice(2), opt = (k, d) => +((args.find(a => a.startsWith(`--${k}=`)) || `--${k}=${d}`).split('=')[1]);
const [out, universe, from = 0, count = 999] = args.filter(a => !a.startsWith('--'));
const S = opt('scale', 2), COLS = opt('cols', 4), CELL = 96, LABEL = 12;
const sheets = Object.entries(global.AVLpcData.sheets).filter(([id, s]) => id.startsWith('NAMED_') && (!universe || s.universe === universe)).slice(+from, +from + +count);

// 3x5 capitals and digits, enough for card names
const FONT = { A: '0105070505', B: '0605060506', C: '0304040403', D: '0605050506', E: '0704060407', F: '0704060404', G: '0304050503', H: '0505070505', I: '0702020207', J: '0101010506', K: '0505060505', L: '0404040407', M: '0507070505', N: '0607050505', O: '0205050502', P: '0605060404', Q: '0205050703', R: '0605060505', S: '0304020106', T: '0702020202', U: '0505050507', V: '0505050502', W: '0505070705', X: '0505020505', Y: '0505020202', Z: '0701020407', "'": '0202000000', '.': '0000000002' };
const imgs = new Map(), load = f => { if (!imgs.has(f)) imgs.set(f, decodePNG(fs.readFileSync(path.join(ROOT, f)))); return imgs.get(f); };
const W = COLS * 2 * CELL * S, rows = Math.ceil(sheets.length / COLS), H = rows * (CELL * S + LABEL * S), px = new Uint8ClampedArray(W * H * 4);
for (let i = 0; i < px.length; i += 4) { px[i] = 236; px[i + 1] = 228; px[i + 2] = 212; px[i + 3] = 255; } // paper
const blit = (img, sx, sy, f, dx, dy) => {
  // crop CELL px round the feet: the figure's middle, a little above its soles
  const cx = sx + f / 2 - CELL / 2, cy = sy + (f - 64) / 2 + 62 - CELL + 12;
  for (let y = 0; y < CELL; y++) for (let x = 0; x < CELL; x++) {
    const X = Math.round(cx + x), Y = Math.round(cy + y); if (X < sx || Y < sy || X >= sx + f || Y >= sy + f) continue;
    const s = (Y * img.w + X) * 4, a = img.data[s + 3] / 255; if (!a) continue;
    for (let q = 0; q < S; q++) for (let r = 0; r < S; r++) { const o = ((dy + y * S + q) * W + dx + x * S + r) * 4; for (let k = 0; k < 3; k++) px[o + k] = Math.round(img.data[s + k] * a + px[o + k] * (1 - a)); }
  }
};
const text = (str, x0, y0) => {
  let x = x0;
  for (const ch of str.toUpperCase()) {
    const g = FONT[ch]; if (!g) { x += 3 * S; continue; }
    for (let row = 0; row < 5; row++) { const bits = parseInt(g.slice(row * 2, row * 2 + 2), 16); for (let col = 0; col < 3; col++) if (bits & (4 >> col)) for (let q = 0; q < S; q++) for (let r = 0; r < S; r++) { const o = ((y0 + row * S + q) * W + x + col * S + r) * 4; px[o] = 40; px[o + 1] = 28; px[o + 2] = 36; } }
    x += 4 * S;
  }
};
sheets.forEach(([id, s], k) => {
  const img = load(s.img), cx = (k % COLS) * 2 * CELL * S, cy = Math.floor(k / COLS) * (CELL * S + LABEL * S);
  const idle = s.clips.idle.right, atk = s.clips.attack.right, a = Math.min(atk.n - 1, Math.floor(atk.n * 0.55));
  blit(img, 0, idle.y, idle.f, cx, cy);
  blit(img, a * atk.f, atk.y, atk.f, cx + CELL * S, cy);
  text(s.label, cx + 4 * S, cy + CELL * S + 3 * S);
});
fs.writeFileSync(out, encodePNG(W, H, px, 1, { rgba: true }));
console.log(`${sheets.length} sprites -> ${out} (${W}x${H})`);
