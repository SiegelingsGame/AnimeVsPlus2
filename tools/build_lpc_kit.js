#!/usr/bin/env node
/*
 * Export the custom sprite kit (tools/lpc_kit.js): every LPC part layer once, already arranged in the game's sheet
 * layout and left in LPC base colours, so the browser (js/lpc_custom.js) only has to stack and recolour them.
 *
 *   node tools/build_lpc_kit.js <lpc-checkout> --plan   # list the source PNGs needed (writes .lpc-kit-needed.txt)
 *   node tools/build_lpc_kit.js <lpc-checkout>          # write assets/lpc/kit/*.png, js/lpc_kit_data.js, credits
 *
 * <lpc-checkout> is a (sparse) clone of github.com/LiberatedPixelCup/Universal-LPC-Spritesheet-Character-Generator.
 * Same licence rule as tools/build_lpc.js: every source PNG needs a CC0 / OGA-BY / CC-BY credit or the build fails.
 * Layer resolution, recolour ramps and the oversize-animation frame tables mirror tools/build_lpc.js.
 *
 * Per part layer and body type it writes:
 *   <part>-<k>-common.png  rows: idle L/R (1 frame), move L/R (walk, 9), cast L/R (spellcast, 7), ko L/R (hurt, 6), 64px
 *   <part>-<k>-<motion>.png  the attack clip for each weapon motion (left/right rows, the motion's own frame size)
 * LPC has no dual-wield art and no straw hat, so this build makes them: DUAL plays a two-handed
 * combo from poses every layer has and draws a weapon in each hand, and STRAW repaints the kettle helm as a straw hat.
 * Godot: the same per-layer sheets can be stacked into an AnimatedSprite2D/SpriteFrames at runtime (or baked per save).
 */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.dirname(__dirname);
const { encodePNG, decodePNG } = require(path.join(ROOT, 'pixelforge/cli.js'));
const KIT = require('./lpc_kit.js');

const LPC = path.resolve(process.argv[2] || '');
const PLAN = process.argv.includes('--plan');
if (!fs.existsSync(path.join(LPC, 'sheet_definitions'))) { console.error('usage: node tools/build_lpc_kit.js <lpc-checkout> [--plan]'); process.exit(1); }
const SAFE = /^(CC0|OGA-BY[ -]\d(\.\d)?\+?|CC-BY( \d(\.\d)?\+?)?)$/;
const DIRS = { left: 1, right: 3 }, DIRS_ORDER = ['n', 'w', 's', 'e'];
const ATTACK_PRIORITY = ['slash_128', 'slash_oversize', 'thrust_oversize', 'slash_reverse_oversize', 'shoot', 'slash', 'thrust'];
const CUSTOM = (() => {
  const src = fs.readFileSync(path.join(LPC, 'sources/custom-animations.ts'), 'utf8');
  const body = src.slice(src.indexOf('{', src.indexOf('const customAnimations')), src.indexOf('\n};', src.indexOf('const customAnimations')) + 2);
  return Function('return (' + body + ')')();
})();

/* Two weapons, one in each hand. LPC only ever puts a weapon in the far hand, so the blades are cut out of the standing
 * pose and turned to fit both hands in every frame. The combo chains poses that every outfit, hat and hairstyle has art
 * for: the far blade cuts upwards, both blades go up, and the near blade comes down in front.
 * Per frame, facing right in 64px cells (facing left is the mirror image): [hand x, hand y, angle, length].
 * Angles are degrees from the way the fighter faces, clockwise (90 = down); length < 1 foreshortens. `from` = the angle a
 * strike swings from, drawn as a streak. */
const DUAL = {
  size: 128, z: { far: 9, near: 140 }, grip: [39.5, 46], // the far hand of the standing pose, where the source weapon is held
  walk: {
    far: [[39.5, 46, -28], [33, 47, -20], [34, 47, -22], [37, 47, -25], [39.3, 47, -28], [40.8, 46.7, -32], [38.3, 46.7, -28], [36.5, 47, -25], [34, 47, -22]],
    near: [[25, 48, 168], [31, 48, 160], [28.7, 47.7, 163], [22.3, 48, 168], [21.3, 48, 172], [19.2, 47.5, 176], [22, 48, 172], [23.7, 48, 168], [27, 48, 163]],
  },
  attack: [
    { cell: 'slash,1', far: [43.7, 48.3, 40], near: [25.3, 49, 168] },
    { cell: 'slash,2', far: [41.5, 46.3, 115, 0.75], near: [23.2, 48, 172] },
    { cell: 'slash,3', far: [49.3, 44.3, 45], near: [22.7, 47.5, 176] },
    { cell: 'slash,4', far: [52.5, 33.8, -12], near: [23.3, 47.5, 180], streak: ['far', 60] },
    { cell: 'slash,5', far: [50, 33, -55], near: [23.3, 47.5, 184], streak: ['far', 0] },
    { cell: 'spellcast,4', far: [42.3, 37.7, -60], near: [16, 36, 210] },
    { cell: 'spellcast,5', far: [42.3, 30.3, -78], near: [16.7, 28.7, 245] },
    { cell: 'shoot,5', far: [48.3, 33.7, -35], near: [35, 29.7, 292] },
    { cell: 'thrust,4', far: [44.7, 43.7, -30], near: [34.7, 43.7, 352], streak: ['near', 285] },
    { cell: 'thrust,5', far: [48.3, 44.3, -30], near: [36.7, 45.3, 390], streak: ['near', 340] },
    { cell: 'slash,0', far: [40, 45.5, -28], near: [25.8, 47.7, 168] },
  ],
};
/* The 'forward' grip: both weapons point ahead, and the attack is a cyclone. The arms go straight out to the sides with a
 * weapon pointing outward from each hand, and the body turns through its side, front and back art while the two weapons,
 * opposite each other, sweep a flat circle round it. `turn` = degrees turned from straight ahead (90 = towards the viewer);
 * hands are given per facing, for the far weapon (left hand) and the near one (right hand). */
const WHIRL = {
  size: 160, // wide enough for an arm and a long weapon on both sides
  walk: { far: DUAL.walk.far, near: DUAL.walk.near.map(([x, y]) => [x, y, -6]) },
  arm: 90, tilt: 0.38, trail: 130, centre: [32, 38],
  hands: { e: [[42.3, 37.7], [16.5, 36.5]], s: [[54, 34.5], [9.5, 34.5]], w: [[21.7, 37.7], [47.5, 36.5]], n: [[9.5, 35], [54, 35]] },
  attack: [
    { cell: 'thrust-e,4', far: [44.7, 43.7, -22], near: [34.7, 43.7, -4] },
    { cell: 'spellcast-e,4', far: [42.3, 37.7, -12], near: [16.5, 36.5, 168] },
    ...[['e', 25], ['s', 60], ['s', 90], ['s', 125], ['w', 205], ['n', 240], ['n', 270], ['n', 315]].map(([d, turn]) => ({ cell: `spellcast-${d},4`, facing: d, turn })),
    { cell: 'spellcast-e,4', far: [42.3, 37.7, -4], near: [16.5, 36.5, 176] },
  ],
};
const COMBOS = { dual: DUAL, whirl: WHIRL };
const FLIP = { e: 'w', w: 'e', n: 'n', s: 's' };
CUSTOM.whirl = { frameSize: WHIRL.size, turns: true, frames: DIRS_ORDER.map(d => WHIRL.attack.map(f => (d === 'w' ? f.cell.replace(/-(.)/, (_, x) => '-' + FLIP[x]) : f.cell))) };
CUSTOM.dual = { frameSize: DUAL.size, frames: DIRS_ORDER.map(d => DUAL.attack.map(f => f.cell.replace(',', `-${d},`))) };

// ── definitions + palettes (as tools/build_lpc.js) ──────────────────────
const defs = {};
(function walk(d) {
  for (const f of fs.readdirSync(d)) {
    const p = path.join(d, f);
    if (fs.statSync(p).isDirectory()) walk(p);
    else if (f.endsWith('.json') && !f.startsWith('meta_')) defs[f.replace(/\.json$/, '')] = { file: path.relative(path.join(LPC, 'sheet_definitions'), p).split(path.sep).join('/'), json: JSON.parse(fs.readFileSync(p, 'utf8')) };
  }
})(path.join(LPC, 'sheet_definitions'));
function palettes(material) {
  const dir = path.join(LPC, 'palette_definitions', material);
  const meta = JSON.parse(fs.readFileSync(path.join(dir, `meta_${material}.json`), 'utf8'));
  const all = {};
  for (const f of fs.readdirSync(dir)) if (!f.startsWith('meta_')) Object.assign(all, JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
  return { base: all[meta.base], all };
}
const fileList = new Set((fs.existsSync(path.join(LPC, '.lpc-files.txt')) ? fs.readFileSync(path.join(LPC, '.lpc-files.txt'), 'utf8') : '').split('\n').filter(Boolean));
const exists = rel => fileList.size ? fileList.has('spritesheets/' + rel) : fs.existsSync(path.join(LPC, 'spritesheets', rel));
function creditFor(def, rel) {
  const credits = def.json.credits || [];
  let p = rel.replace(/\.png$/, '');
  while (p) {
    const hit = credits.find(c => c.file === p || c.file + '.png' === p || p.startsWith(c.file + '/'));
    if (hit) return hit;
    p = p.includes('/') ? p.slice(0, p.lastIndexOf('/')) : '';
  }
  return null;
}
// Candidate file layouts used across the LPC tree (as tools/build_lpc.js); weapons keep their first colour variant.
function resolve(base, anim, variant) { const b = base.replace(/\/$/, ''); return [variant && `${b}/${anim}/${variant}.png`, variant && `${b}/${variant}/${anim}.png`, `${b}/${anim}.png`].filter(Boolean).find(exists) || null; }
function resolveCustom(base, variant) { const b = base.replace(/\/$/, ''); return [variant && `${b}/${variant}.png`, `${b}.png`].filter(Boolean).find(exists) || null; }
// Item shorthand from tools/lpc_kit.js: 'definition', ':variant', ':white@material', ':@material' or ':>material.colour'.
function itemOf(ref) {
  const [base, rest = ''] = ref.split(':');
  if (rest[0] === '>') { const [mat, name] = rest.slice(1).split('.'); return { base, dye: { mat, name } }; }
  const [variant, material] = rest.split('@');
  return { base, variant: variant || null, material: material || null };
}
// Recolour channels: which look colour drives each of the item's palette ramps (base ramp -> chosen ramp at runtime).
function channelsFor(def, part) {
  const r = def.json.recolors; if (!r) return [];
  const recs = r.material ? [['color_1', r]] : Object.entries(r).filter(([, v]) => v && v.material);
  return recs.map(([slot, rec]) => {
    const P = palettes(rec.material), from = rec.base ? P.all[rec.base.split('.').pop()] : P.base;
    const use = rec.material === 'body' ? 'skin' : rec.material === 'eye' ? 'eye' : rec.material === 'hair' ? 'hair' : slot === 'color_1' ? part : null;
    return use && from ? { use, material: rec.material, from } : null;
  }).filter(Boolean);
}

// ── art made here ───────────────────────────────────────────────────────
/** Scale a sprite up 2x keeping hard pixel edges (Scale2x), so it can be turned to any angle without breaking up. */
function scale2x({ w, h, px }) {
  const out = new Uint32Array(w * h * 4), at = (x, y) => px[Math.max(0, Math.min(h - 1, y)) * w + Math.max(0, Math.min(w - 1, x))];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const e = at(x, y), b = at(x, y - 1), d = at(x - 1, y), f = at(x + 1, y), g = at(x, y + 1), o = (y * 2 * w + x) * 2, split = b !== g && d !== f;
    out[o] = split && d === b ? d : e; out[o + 1] = split && b === f ? f : e;
    out[o + w * 2] = split && d === g ? d : e; out[o + w * 2 + 1] = split && g === f ? f : e;
  }
  return { w: w * 2, h: h * 2, px: out };
}
/** Cut a weapon out of its standing pose: an 8x sprite, its angle, its reach from the grip and its brightest colour. */
const blades = new Map();
function bladeOf(layer) {
  if (layer.great) return layer.great;
  if (layer.carry) return heldBlade(layer);
  const art = layer.art === 'axe' ? (buf, S) => axe(buf, S, buf.slice(), 'right', [DUAL.grip[0] + (S - 64) / 2, DUAL.grip[1] + (S - 64) / 2]) : null;
  return bladeFrom(layer.blade.map(b => b.rel).join('|') + (art ? ':axe' : ''), layer.blade, DUAL.grip, art);
}
/** Cut a weapon out of `srcs` ([{ rel, F, col? }], the right-facing frame `col` of each) held at `grip` (64px cell). */
function bladeFrom(id, srcs, grip, repaint) {
  if (blades.has(id)) return blades.get(id);
  const S = DUAL.size, buf = new Uint8ClampedArray(S * S * 4), pad = (S - 64) / 2;
  for (const { rel, F, col = 0 } of srcs) { const src = load(rel), off = (S - F) / 2, rows = src.h / F >= 4 ? DIRS.right : 0; blit(buf, S, src, col * F, rows * F, F, F, off, off); }
  if (repaint) repaint(buf, S);
  const gx = grip[0] + pad, gy = grip[1] + pad;
  let reach = 0, angle = 0, bright = [0, 0, 0];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = (y * S + x) * 4; if (buf[i + 3] < 200) { buf[i + 3] = 0; continue; }
    const d = Math.hypot(x + 0.5 - gx, y + 0.5 - gy); if (d > reach) { reach = d; angle = Math.atan2(y + 0.5 - gy, x + 0.5 - gx); }
    if (d > 8 && buf[i] + buf[i + 1] + buf[i + 2] > bright[0] + bright[1] + bright[2]) bright = [buf[i], buf[i + 1], buf[i + 2]];
  }
  let big = { w: S, h: S, px: new Uint32Array(S * S) };
  for (let i = 0; i < S * S; i++) big.px[i] = buf[i * 4 + 3] ? ((buf[i * 4] << 16) | (buf[i * 4 + 1] << 8) | buf[i * 4 + 2]) + 1 : 0;
  for (let i = 0; i < 3; i++) big = scale2x(big);
  const b = { big, gx, gy, reach, angle, bright }; blades.set(id, b); return b;
}
/**
 * A single weapon for its second way to fight: all its own layers' standing pose (walk 0) put together, held where the
 * two-weapon blades are. A weapon LPC only draws attacking (club, wand) is cut from its attack's first frame, held where it
 * touches the body there. Repainted weapons (spear, trident) are repainted first.
 */
function heldBlade(layer) {
  const own = layer.carryFrom, id = 'held:' + layer.body + ':' + layer.option;
  if (blades.has(id)) return blades.get(id);
  let art;
  if (layer.art === 'scythe') art = (buf, S) => scythe(buf, S, buf.slice(), 'right', true);
  if (POLEARMS.includes(layer.art) && layer.art !== 'scythe') art = (buf, S) => polearm(buf, S, buf.slice(), 'right', true, layer.art);
  if (layer.art === 'axe') art = (buf, S) => axe(buf, S, buf.slice(), 'right', [grip[0] + (S - 64) / 2, grip[1] + (S - 64) / 2]);
  let srcs = own.flatMap(l => (l.std.walk ? [{ rel: l.std.walk, F: 64 }] : l.custom.walk_128 ? [{ rel: l.custom.walk_128, F: 128 }] : []));
  let grip = DUAL.grip;
  if (!srcs.length) {
    const m = weaponMotion[layer.option], F = CUSTOM[m] ? CUSTOM[m].frameSize : 64, c = CUSTOM[m] ? CUSTOM[m].frames[DIRS.right][0].split(',') : [m, '0'];
    srcs = own.flatMap(l => (l.custom[m] ? [{ rel: l.custom[m], F }] : l.std[m] ? [{ rel: l.std[m], F: 64 }] : []));
    // the fist: weapon pixels on or next to the body's own, in that frame
    const body = cellArt(layerPlan.find(l => l.body === layer.body && l.part === 'base'), c[0].split('-')[0], +c[1]), W = new Uint8ClampedArray(64 * 64 * 4);
    for (const s of srcs) { const src = load(s.rel), off = (64 - s.F) / 2, rows = src.h / s.F >= 4 ? DIRS.right : 0; blit(W, 64, src, 0, rows * s.F, s.F, s.F, off, off); }
    let sx = 0, sy = 0, n = 0;
    for (let y = 1; y < 63; y++) for (let x = 1; x < 63; x++) if (W[(y * 64 + x) * 4 + 3] && [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => body[((y + b) * 64 + x + a) * 4 + 3])) { sx += x; sy += y; n++; }
    if (n) grip = [sx / n, sy / n];
  }
  const b = bladeFrom(id, srcs, grip, art); blades.set(id, b); return b;
}
/** Draw a hand's weapon (and the streak of its strike) for one frame, facing right. */
function drawBlade(buf, F, layer, [hx, hy, deg, len = 1], streakFrom) {
  const b = bladeOf(layer), pad = (F - 64) / 2, cx = hx + pad, cy = hy + pad, rad = deg * Math.PI / 180, ca = Math.cos(rad), sa = Math.sin(rad), cb = Math.cos(b.angle), sb = Math.sin(b.angle);
  for (let y = 0; y < F; y++) for (let x = 0; x < F; x++) {
    const dx = x + 0.5 - cx, dy = y + 0.5 - cy, d = Math.hypot(dx, dy), i = (y * F + x) * 4;
    if (streakFrom != null && d > b.reach * 0.45 && d < b.reach) {
      // how far along the swing this pixel is: 0 where it began, 1 at the blade; the streak narrows and fades backwards
      const total = deg - streakFrom, turn = ((Math.atan2(dy, dx) * 180 / Math.PI - streakFrom) * Math.sign(total) % 360 + 360) % 360 / Math.abs(total);
      if (turn <= 1 && d > b.reach * (1 - 0.5 * turn)) buf.set([...b.bright, Math.round(60 + 130 * turn)], i);
    }
    if (layer.hand === 'near' && d < 2.6) continue; // the fingers close over the grip
    // back into the standing pose: along the weapon and across it, then to the 8x sprite
    const along = (dx * ca + dy * sa) / len, across = -dx * sa + dy * ca;
    const sx = Math.floor((b.gx + along * cb - across * sb) * 8), sy = Math.floor((b.gy + along * sb + across * cb) * 8);
    const c = sx >= 0 && sy >= 0 && sx < b.big.w && sy < b.big.h ? b.big.px[sy * b.big.w + sx] : 0;
    if (c) buf.set([(c - 1) >> 16, ((c - 1) >> 8) & 255, (c - 1) & 255, 255], i);
  }
}
/*
 * The three big swords (owner, 2027-01-01): Lunarion's greatsword, Cora's burning oak sword and York's blood sword. LPC's largest
 * blade is its longsword, so these are drawn here, whole, pointing right: `paint(u, v, t)` gives the colour (or null) of the point
 * `u` along the blade from the fist and `v` across it, in flame / tendril phase `t` (0..1, three to a cycle). They are turned to the far
 * hand's angle in every frame, as the two-weapon blades are. `glow` is the streak a swing leaves.
 * Godot: baked frames like any other weapon; the flames and tendrils could become a small particle scene on the weapon node.
 */
const GREAT_PHASES = 3, CARRY = -27; // how much higher than an ordinary sword a big one is carried
const GREAT = {
  greatsword: { reach: 39, glow: '#63f0a0', paint(u, v) {
    const a = Math.abs(v);
    if (Math.hypot(u + 7, v) < 1.9) return '#d9a93c';
    if (u > -6 && u < 3 && a < 1.3) return Math.floor(u + 20) % 2 ? '#2a2333' : '#4a3d5c';
    if (Math.hypot(u - 4.3, v) < 1.7) return a < 0.8 ? '#c8ffe0' : '#2fd07c';
    if (u >= 3 && u < 5.8 - a * 0.15 && a < 7) return a > 5.6 ? '#f6d77a' : u < 4 ? '#8a6420' : '#d9a93c';
    const half = u < 31 ? 3.9 : 3.9 * (39 - u) / 8; if (u < 5 || u > 39 || a > half) return null;
    if (u > 8 && u < 30 && a < 0.8) return Math.floor(u / 3) % 2 ? '#63f0a0' : '#2fa866'; // the serpent runes his spells leave through
    return a > half - 1 ? (v < 0 ? '#e8eef6' : '#a9b4c4') : a > 1.8 ? '#6b7688' : '#414a5a';
  } },
  oakblade: { reach: 40, glow: '#ff9a2e', paint(u, v, t) {
    const a = Math.abs(v), T = t * Math.PI * 2;
    if (Math.hypot(u + 6.5, v) < 1.8) return '#6b4021';
    if (u > -6 && u < 3.5 && a < 1.5) return Math.floor(u + 20) % 3 ? '#5a3820' : '#4f9440'; // a vine wound round the grip
    if (u >= 3 && u < 5.6 && a < 6) return a > 4.4 ? '#4f9440' : '#4a2c16';
    const half = u < 12 ? 3.6 + (u - 5) * 0.2 : u < 32 ? 5 : 5 * Math.sqrt(Math.max(0, (39 - u) / 7));
    if (u >= 5 && u <= 39 && a <= half) {
      if (a > half - 1) return u > 16 ? (v < 0 ? '#ffb13b' : '#d8581c') : '#4a2c16'; // the burning edge
      const crack = Math.abs(Math.sin(u * 0.62 + v * 0.9)) < 0.17 && u > 13; if (crack) return '#ffce4a';
      const grain = Math.sin(v * 2.4 + Math.sin(u * 0.28) * 1.6); return grain > 0.45 ? '#b07a42' : grain > -0.5 ? '#8a5730' : '#673c1d';
    }
    // flames off the back of the blade and round its tip, licking backwards
    const out = a - Math.max(0, half), lick = (v < 0 ? 4.4 : 1.8) * (0.45 + 0.55 * Math.sin(u * 0.85 + T) * Math.sin(u * 0.33 - T * 2));
    if (u > 12 && u < 39 && out > 0 && out < lick) return out < lick * 0.35 ? '#ffe36b' : out < lick * 0.7 ? '#ff9a2e' : '#e2431e';
    const tip = Math.hypot(u - 38.5, v); if (u >= 38 && tip < 2.6 + Math.sin(T + v)) return tip < 1.3 ? '#ffe36b' : tip < 2.1 ? '#ff9a2e' : '#e2431e';
    return null;
  } },
  bloodblade: { reach: 36, glow: '#ff3148', paint(u, v, t) {
    const a = Math.abs(v), T = t * Math.PI * 2;
    if (Math.hypot(u + 6, v) < 1.6) return '#ff4a5e';
    if (u > -5.5 && u < 3 && a < 1.2) return Math.floor(u + 20) % 2 ? '#2a0710' : '#55101f';
    if (u >= 3 && u < 5.4 && a < 4.6 - (u - 3) * 0.6) return a > 3 ? '#ff4a5e' : '#7d0d20';
    const saw = (u * 0.5 + (v < 0 ? 0.5 : 0)) % 1, half = (u < 28 ? 2.6 + saw * 1.1 : 3 * (35 - u) / 7); // a ragged edge
    if (u >= 5 && u <= 35 && a <= half) return a < 0.7 ? '#ff6b78' : a > half - 0.9 ? '#e01931' : '#a30d22';
    // tendrils: off the blade, curling back towards the hand, and round the fist
    for (const [u0, side, len, curl] of [[9, -1, 9, -5], [15, 1, 10, -6], [21, -1, 10, -7], [27, 1, 8, -6], [3.5, 1, 9, -13], [3.5, -1, 8, -11]]) for (let s = 0; s <= 1; s += 0.04) {
      const x = u0 + curl * s + Math.sin(s * 7 + T + u0) * 1.5 * s, y = side * (2.4 + len * 0.62 * Math.sin(s * 2.1)); if (Math.hypot(u - x, v - y) < 0.95 - s * 0.35) return s > 0.7 ? '#ff4a5e' : s > 0.35 ? '#c81530' : '#8a0c1f';
    }
    return null;
  } },
};
function greatBlade(kind, phase) {
  const id = `great:${kind}:${phase}`; if (blades.has(id)) return blades.get(id);
  const S = DUAL.size, gx = 40, gy = S / 2, G = GREAT[kind], at = new Uint32Array(S * S), num = h => parseInt(h.slice(1), 16) + 1;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const c = G.paint(x + 0.5 - gx, y + 0.5 - gy, phase / GREAT_PHASES); if (c) at[y * S + x] = num(c); }
  // an ink outline, as LPC's own weapons have
  const ink = num(kind === 'bloodblade' ? '#2a050c' : '#1d131e'), px = at.slice();
  for (let y = 1; y < S - 1; y++) for (let x = 1; x < S - 1; x++) if (!at[y * S + x] && [1, -1, S, -S].some(d => at[y * S + x + d])) px[y * S + x] = ink;
  let big = { w: S, h: S, px }; for (let i = 0; i < 3; i++) big = scale2x(big);
  const b = { big, gx, gy, reach: G.reach, angle: 0, bright: [1, 3, 5].map(i => parseInt(G.glow.slice(i, i + 2), 16)) }; blades.set(id, b); return b;
}
/** One frame of a big sword, facing right, held in the far hand. Casting and falling are drawn empty-handed, as every LPC sword is. */
function greatArt(layer, motion, cell, k, F) {
  const buf = new Uint8ClampedArray(F * F * 4); let pose = null, streak = null;
  if (motion === 'walk' || motion === 'walk_128') { const [x, y, a] = DUAL.walk.far[k]; pose = [x, y, a + CARRY]; }
  else if (motion === 'twirl') { const H = HOLD.twirl; pose = [...DUAL.attack[k].far.slice(0, 2), H.angles[k], H.len[k]]; streak = H.streak[k] ?? null; }
  else if (cell.anim === 'slash') { const step = DUAL.attack.find(s => s.cell === `slash,${cell.index}`); pose = step.far; streak = step.streak ? step.streak[1] : null; }
  if (!pose) return { buf, any: false };
  drawBlade(buf, F, { ...layer, great: greatBlade(layer.drawn, k % GREAT_PHASES) }, pose, streak);
  const pad = (F - 64) / 2; // the fist closes over the grip
  for (let y = 0; y < F; y++) for (let x = 0; x < F; x++) if (Math.hypot(x + 0.5 - pad - pose[0], y + 0.5 - pad - pose[1]) < 2.4) buf[(y * F + x) * 4 + 3] = 0;
  return { buf, any: true };
}
// Body anchors in the existing LPC side poses. The first point is the front hand.
const POLEARMS = ['spear', 'trident', 'scythe', 'coraltrident'];
const THRUST_GRIPS = [
  [[39, 46], [25, 48]], [[40, 46], [27, 48]], [[42, 46], [26, 47]], [[41, 45], [24, 45]],
  [[46, 45], [32, 46]], [[51, 45], [36, 46]], [[49, 45], [34, 46]], [[41, 45], [24, 45]],
];
function polearmHands(motion, cell, frame) {
  if (motion === 'walk' || motion === 'walk_128') return [DUAL.walk.far[frame], DUAL.walk.near[frame]];
  if (motion === 'twirl') return [DUAL.attack[frame].far, DUAL.attack[frame].near];
  if (cell.anim === 'thrust') return THRUST_GRIPS[cell.index];
  const pose = DUAL.attack.find(step => step.cell === `slash,${cell.index}`);
  return [pose.far, pose.near];
}

/** Draw a single shaft through the two existing fists. Leave both grips above the shaft in the sprite stack. */
function drawHeldPolearm(buf, F, layer, [far, near]) {
  const [fx, fy] = far, [nx, ny] = near, dx = fx - nx, dy = fy - ny;
  const span = Math.hypot(dx, dy), ux = dx / span, uy = dy / span;
  const pad = (F - 64) / 2;
  drawBlade(buf, F, layer, [fx, fy, Math.atan2(dy, dx) * 180 / Math.PI, layer.art === 'scythe' ? 1 : 1.65]);
  for (let y = 0; y < F; y++) for (let x = 0; x < F; x++) {
    const rx = x + 0.5 - pad - fx, ry = y + 0.5 - pad - fy;
    const along = rx * ux + ry * uy, across = Math.abs(ry * ux - rx * uy), i = (y * F + x) * 4;
    if (along <= 3 && along >= -span - 6 && across < 1.6) {
      buf.set(layer.art === 'coraltrident' ? across > 0.9 ? [8, 7, 15, 255] : [62, 72, 98, 255] : across > 0.9 ? [43, 26, 18, 255] : [123, 77, 43, 255], i);
    }
    if (Math.hypot(rx, ry) < 2.4 || Math.hypot(rx + dx, ry + dy) < 2.4) buf[i + 3] = 0;
  }
}
/**
 * One frame of the cyclone, facing right. Both weapons and their trails lie on a flat circle round the body, seen from
 * slightly above; what is on the viewer's side goes on the near layer (over the body), the rest on the far layer (behind it).
 */
function drawSpin(buf, F, layer, step) {
  const pad = (F - 64) / 2, rad = d => d * Math.PI / 180, isNear = layer.hand === 'near', cx = WHIRL.centre[0] + pad, cy = WHIRL.centre[1] + pad;
  const pair = ['far', 'near'].map((h, i) => ({ l: layerPlan.find(l => l.body === layer.body && l.option === layer.option && l.hand === h), at: WHIRL.hands[step.facing][i], turn: step.turn + (i ? 1 : -1) * WHIRL.arm }));
  for (const { l, turn } of pair) {
    const b = bladeOf(l), R = Math.min(F / 2 - 1, b.reach + 22);
    for (let y = 0; y < F; y++) for (let x = 0; x < F; x++) {
      const dx = x + 0.5 - cx, dy = (y + 0.5 - cy) / WHIRL.tilt, r = Math.hypot(dx, dy); if ((dy >= 0) !== isNear || r > R) continue;
      const lag = ((turn - Math.atan2(dy, dx) * 180 / Math.PI) % 360 + 360) % 360, k = 1 - lag / WHIRL.trail; // 1 at the blade, 0 where the trail ends
      if (k > 0 && r > R * (1 - 0.34 * k)) buf.set([...b.bright, Math.round(50 + 130 * k)], (y * F + x) * 4);
    }
  }
  for (const { l, at, turn } of pair) {
    const c = Math.cos(rad(turn)), s = Math.sin(rad(turn)) * WHIRL.tilt; if ((s >= -1e-9) !== isNear) continue;
    drawBlade(buf, F, { ...l, hand: layer.hand }, [...at, Math.atan2(s, c) * 180 / Math.PI, Math.hypot(c, s)]);
  }
}
function mirrored(buf, F) { const out = new Uint8ClampedArray(buf.length); for (let y = 0; y < F; y++) for (let x = 0; x < F; x++) { const i = (y * F + x) * 4; out.set(buf.subarray(i, i + 4), (y * F + F - 1 - x) * 4); } return out; }
/** Rivet a steel plate to the front of one frame of the wide headband: the forehead end from the side, the middle from the front. */
function ninjaPlate(buf, F, dir, front) {
  const steel = ['#2b2838', '#726B7E', '#a7a3b4', '#dfe3ea'].map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));
  const on = (x, y) => x >= 0 && y >= 0 && x < F && y < F && buf[(y * F + x) * 4 + 3] === 255;
  let l = F, r = -1;
  for (let y = 0; y < F; y++) for (let x = 0; x < F; x++) if (on(x, y)) { l = Math.min(l, x); r = Math.max(r, x); }
  if (r < 0) return;
  const mid = (l + r) >> 1, [a, b] = front ? [mid - 4, mid + 5] : dir === 'right' ? [r - 7, r] : [l, l + 7];
  for (let x = a; x <= b; x++) {
    const ys = []; for (let y = 0; y < F; y++) if (on(x, y)) ys.push(y);
    ys.forEach((y, k) => {
      const edge = x === a || x === b || k === 0 || k === ys.length - 1, mark = k === ys.length >> 1 && Math.abs(x - (a + b) / 2) < 2;
      const c = steel[edge ? 0 : mark ? 1 : k === 1 ? 3 : 2], i = (y * F + x) * 4;
      buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2];
    });
  }
}
/** Turn one frame of the wide headband into goggles: a dark frame and blue glass (one lens from the side, two from the front). */
function goggles(buf, F, dir, front) {
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), rim = rgb('#2b2838'), glass = ['#3f9fd8', '#8fdcf5', '#e4fbff'].map(rgb);
  const on = (x, y) => buf[(y * F + x) * 4 + 3] === 255;
  let l = F, r = -1;
  for (let y = 0; y < F; y++) for (let x = 0; x < F; x++) if (on(x, y)) { l = Math.min(l, x); r = Math.max(r, x); }
  if (r < 0) return;
  const mid = (l + r) >> 1, lenses = front ? [[mid - 6, mid], [mid + 1, mid + 7]] : dir === 'right' ? [[r - 7, r]] : [[l, l + 7]];
  for (const [a, b] of lenses) for (let x = a; x <= b; x++) {
    const ys = []; for (let y = 0; y < F; y++) if (on(x, y)) ys.push(y);
    ys.forEach((y, k) => { buf.set(x === a || x === b || k === 0 || k === ys.length - 1 ? rim : glass[k === 1 ? 2 : k === 2 ? 1 : 0], (y * F + x) * 4); });
  }
}
/** Turn one frame of the pointed helm (a dome with a peak) into a cloth cap with a pale front panel. */
function cap(buf, F, dir, front) {
  const cloth = palettes('cloth').base.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))), pale = [[222, 222, 217], [240, 240, 235]];
  const lum = i => (buf[i] * 3 + buf[i + 1] * 6 + buf[i + 2]) / 10, src = buf.slice();
  let l = F, r = -1, t = F, b = -1;
  for (let y = 0; y < F; y++) for (let x = 0; x < F; x++) if (buf[(y * F + x) * 4 + 3] === 255) { l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); }
  for (let y = 0; y < F; y++) for (let x = 0; x < F; x++) {
    const i = (y * F + x) * 4; if (buf[i + 3] !== 255) continue;
    const v = lum(i), q = front ? 1 - Math.abs((x - l) / (r - l) - 0.5) * 2 : dir === 'right' ? (x - l) / (r - l) : (r - x) / (r - l), h = (y - t) / (b - t);
    const panel = dir !== 'back' && v >= 30 && h > 0.2 && h < 0.6 && q > (front ? 0.5 : 0.68) && q < (front ? 2 : 0.97);
    src.set(panel ? pale[v > 110 ? 1 : 0] : cloth[v < 30 ? 0 : h > 0.75 ? 2 : v < 85 ? 3 : 4], i); // no steel shine left on it
  }
  buf.set(src);
}
/**
 * Turn one frame of a sword into a scythe: the blade becomes a wooden shaft and a crescent is drawn at its far end. The
 * sword is split over a layer in front of the body and one behind, so the shaft is measured on both (`whole`).
 */
function scythe(buf, F, whole, dir, front) {
  const wood = ['#2b1a12', '#5a3820', '#8a5a34'].map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))), steel = ['#1d131e', '#8f97a8', '#e6ecf4'].map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));
  for (let i = 0; i < buf.length; i += 4) if (buf[i + 3]) { const v = (buf[i] * 3 + buf[i + 1] * 6 + buf[i + 2]) / 10; buf.set(wood[v < 50 ? 0 : v < 130 ? 1 : 2], i); }
  if (!front) return;
  const pts = []; for (let y = 0; y < F; y++) for (let x = 0; x < F; x++) if (whole[(y * F + x) * 4 + 3] > 200) pts.push([x, y]);
  if (pts.length < 8) return;
  // the two ends of the shaft: the pair of points furthest apart; the head sits on the one further from the body
  const far = p => pts.reduce((m, q) => (Math.hypot(q[0] - p[0], q[1] - p[1]) > Math.hypot(m[0] - p[0], m[1] - p[1]) ? q : m));
  const a = far(pts[0]), b = far(a), c = F / 2, away = p => Math.hypot(p[0] - c, p[1] - c - 6);
  const [tip, butt] = away(a) > away(b) ? [a, b] : [b, a], len = Math.hypot(tip[0] - butt[0], tip[1] - butt[1]);
  const ux = (tip[0] - butt[0]) / len, uy = (tip[1] - butt[1]) / len, s = dir === 'right' ? 1 : -1, nx = -uy * s, ny = ux * s; // n: the cutting side
  const put = (x, y, col, soft) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= F || y >= F) return; const i = (y * F + x) * 4; if (soft && buf[i + 3]) return; buf.set([...col, 255], i); };
  const R = 17, blade = [];
  for (let t = 0; t <= 1; t += 0.02) for (let w = 0, W = 5 * (1 - t) ** 0.8; w <= W; w += 0.5) blade.push([tip[0] + nx * R * t - ux * (9 * t * t + w), tip[1] + ny * R * t - uy * (9 * t * t + w), w > W - 1.6]);
  for (const [x, y] of blade) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) put(x + dx, y + dy, steel[0], true);
  for (const [x, y, edge] of blade) put(x, y, steel[edge ? 2 : 1]);
}
/** LPC's feathered wings (drawn white) in the cloth ramp, so they take the cape colour, with the long feathers' ends turning red. */
const WING_TIPS = ['#300000', '#870000', '#a40712', '#cb0000', '#e21414', '#f1583a'];
function wings(buf, F, ramp) {
  const white = ['#1d1d21', '#484e57', '#8b9498', '#b8bbbc', '#d8dcdc', '#ffffff'].map(h => parseInt(h.slice(1), 16)); let top = F, low = 0;
  for (let y = 0; y < F; y++) for (let x = 0; x < F; x++) if (buf[(y * F + x) * 4 + 3]) { top = Math.min(top, y); low = Math.max(low, y); }
  for (let y = top; y <= low; y++) for (let x = 0; x < F; x++) {
    const i = (y * F + x) * 4; if (!buf[i + 3]) continue;
    const k = Math.max(0, white.indexOf((buf[i] << 16) | (buf[i + 1] << 8) | buf[i + 2])), d = (y - top) / (low - top || 1);
    const red = k > 0 && (d > 0.62 || (d > 0.48 && (x + y) % 2)); // a dithered edge between the two
    buf.set(rgbOf(red ? WING_TIPS[k] : ramp[Math.min(k, ramp.length - 1)]), i);
  }
}
/** A crest of coral branches (Velnos) grown out of cropped hair: a fan of knobbed spikes from the brow over the crown, in the hair colour. */
function coral(buf, F, ramp, sgn) {
  let x0 = F, x1 = -1, y0 = F; for (let y = 0; y < F; y++) for (let x = 0; x < F; x++) if (buf[(y * F + x) * 4 + 3]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); }
  if (x1 < 0) return;
  const cx = (x0 + x1 + 1) / 2, cy = y0 + 8, at = new Map();
  const put = (x, y, c) => { x = Math.floor(x); y = Math.floor(y); if (x < 0 || y < 0 || x >= F || y >= F) return; const k = y * F + x; if (!at.has(k) || at.get(k) > c) at.set(k, c); };
  const spike = (x, y, a, len, w) => { const ux = Math.cos(a), uy = Math.sin(a); for (let t = 0; t <= len; t += 0.4) for (let v = -w; v <= w; v += 0.4) if (Math.abs(v) <= w * (1 - t / len * 0.75)) put(x + ux * t - uy * v, y + uy * t + ux * v, t > len - 1.6 ? 5 : v < -w * 0.35 ? 4 : v > w * 0.3 ? 2 : 3); };
  // angles for a head facing right: the crest leans back a little; the longest stands over the crown
  for (const [deg, len] of [[-176, 12], [-155, 15], [-134, 17], [-112, 19], [-90, 20], [-68, 18], [-47, 14]]) {
    const a = (sgn ? deg : deg + 12) * Math.PI / 180, ux = Math.cos(a) * (sgn || 1), uy = Math.sin(a), A = Math.atan2(uy, ux);
    spike(cx + ux * 5, cy + uy * 5, A, len - 5, 2.2); if (len > 15) spike(cx + ux * (len - 7), cy + uy * (len - 7), A - 0.8 * (sgn || 1), 4, 0.9);
  }
  for (const [k, c] of at) buf.set([...rgbOf(ramp[c]), 255], k * 4);
  for (const k of at.keys()) for (const d of [1, -1, F, -F]) { const i = (k + d) * 4; if (i >= 0 && i < buf.length && !buf[i + 3]) buf.set([...rgbOf(ramp[0]), 255], i); }
}
/** Weave black squares into one frame of an open coat; the other squares keep the colour picker's ramp. */
function checker(buf, F) {
  for (let y = 0; y < F; y++) for (let x = 0; x < F; x++) {
    const i = (y * F + x) * 4, v = (buf[i] * 3 + buf[i + 1] * 6 + buf[i + 2]) / 10;
    if (buf[i + 3] === 255 && v > 40 && ((x >> 2) + (y >> 2)) % 2) { const c = 14 + Math.round(v / 9); buf[i] = c; buf[i + 1] = c + 2; buf[i + 2] = c + 6; }
  }
}
/**
 * Faces LPC has no openly licensed art for, painted over one frame of a human head in the skin and eye base ramps, so the
 * player's colours still apply. Everything is placed from the head's own box and eyes, because the head moves in every frame.
 */
/*
 * A pistol, which LPC lacks. Drawn facing right with its grip (`at`) in the fist; the slingshot it stands in for says
 * where the fist is in every frame (where its art touches the body). Shooting: in the fist, its barrel tipped per frame
 * (PISTOL_AIM, degrees up). Walking, casting and anything else: holstered on the hip, barrel down. Twin pistols also
 * tuck a second one into the front of the belt. The battle draws its own pistols for GUN moves (js/attack_styles.js).
 */
const PISTOL = { rows: ['.KKKKKKKKK.', 'KLLLLLLLLLK', 'KMMMMMMMMMK', 'KBBKDKKKKK.', 'KBBK.K.....', 'KBBK.......', '.KK........'], at: [2, 4],
  col: { K: '#231b20', L: '#a4adb8', M: '#5d6570', D: '#3a3f48', B: '#7a4e2a' } };
const PISTOL_AIM = [-40, -40, -30, -20, 10, 15, 15, 10, 5, 0, 0, 0, 0];
function drawPistol(buf, F, x0, y0, deg, flip) {
  const r = deg * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
  for (let uy = -12; uy <= 12; uy++) for (let ux = -12; ux <= 12; ux++) {
    // screen offset -> pistol pixel (rotated back; y grows downward, a positive angle tips the barrel up)
    const vx = flip ? -ux : ux, sx = Math.round(vx * c - uy * s + PISTOL.at[0]), sy = Math.round(vx * s + uy * c + PISTOL.at[1]);
    const ch = (PISTOL.rows[sy] || '')[sx];
    if (!ch || ch === '.') continue;
    const tx = x0 + ux, ty = y0 + uy; if (tx < 0 || ty < 0 || tx >= F || ty >= F) continue;
    const [R, G, B] = rgbOf(PISTOL.col[ch]), i = (ty * F + tx) * 4; buf[i] = R; buf[i + 1] = G; buf[i + 2] = B; buf[i + 3] = 255;
  }
}
/** Repaint one frame of the slingshot as a pistol. `sling` = the slingshot's own frame, `bodyA` the body's alpha in the frame. */
function pistolArt(buf, F, sling, bodyA, dir, anim, index, twin) {
  buf.fill(0);
  const flip = dir === 'left', A = (x, y) => x >= 0 && y >= 0 && x < F && y < F && bodyA[y * F + x];
  if (anim === 'hurt') return;
  let gx = 0, gy = 0, n = 0;
  for (let y = 0; y < F; y++) for (let x = 0; x < F; x++) if (sling[(y * F + x) * 4 + 3]) {
    let touch = false; for (let dy = -1; dy <= 1 && !touch; dy++) for (let dx = -1; dx <= 1; dx++) if (A(x + dx, y + dy)) { touch = true; break; }
    if (touch) { gx += x; gy += y; n++; }
  }
  // the hips: the body's width a little above the belt
  const off = (F - 64) / 2, hipY = off + 44, xs = []; for (let x = 0; x < F; x++) if (A(x, hipY)) xs.push(x);
  const mid = xs.length ? Math.round((xs[0] + xs[xs.length - 1]) / 2) : F / 2, front = xs.length ? (flip ? xs[0] : xs[xs.length - 1]) : F / 2;
  if (anim === 'shoot' && n) drawPistol(buf, F, Math.round(gx / n), Math.round(gy / n), PISTOL_AIM[index] ?? 0, flip);
  else drawPistol(buf, F, mid + (flip ? 1 : -1), hipY - 3, -90, flip);
  if (twin) drawPistol(buf, F, front + (flip ? 2 : -2), hipY - 3, -90, !flip);
}
/*
 * Pistol attacks (owner: hold the arm out and fire with recoil; twin pistols hold both arms out, a gun in each hand,
 * firing in turn). LPC has no such pose, so each frame is built from poses every outfit has, facing right in 64px cells
 * (facing left is the mirror image):
 *   far arm   the bow's aim (shoot 9: the far arm straight out at the shoulder), cut off at the standing torso's front
 *             and pasted onto the frame's base pose, moved by [dx, dy] for recoil;
 *   near arm  (twin) shoot 9's near arm, which points back, is lifted off and the back it hid is drawn again from the
 *             row under it; a copy of the far arm, lower and further back,
 *             goes over the chest in its place, its sleeve carried back to the shoulder (`shift`, `shoulder`).
 * Only the layers that draw arms (ARM_PARTS) are cut; hair, hats and capes stay as the base pose has them. The gun
 * layer draws the pistols in the fists (angle in degrees, positive tips the barrel up) and a muzzle flash on a shot.
 * Frames: { base } 'walk' (standing) or 'shoot' (shoot 9, the archer's stance); holster: guns on the hip, no arm work.
 * Godot: these are ordinary baked attack rows; the shot frame is `fire` (the battle's release point).
 */
const GUNPLAY = {
  arm: ['shoot', 9], parts: ['base', 'torso', 'hands'], band: [24, 42], near: { rows: [32, 41], pivot: 29, shift: [-6, 4], shoulder: 31 },
  // twin pistols stand in the archer's stance, whose head is the standing head one pixel back; these parts come standing
  still: { parts: ['head', 'hair', 'headwear', 'cape'], shift: [-1, 0] },
  shoot_pistol: {
    fire: [7],
    frames: [
      { holster: 1 },
      { base: 'walk', far: [0, 3], gun: [-34] },
      { base: 'walk', far: [0, 1], gun: [-10] },
      { base: 'walk', far: [0, 0], gun: [0] },
      { base: 'walk', far: [0, 0], gun: [0] },
      { base: 'walk', far: [0, 0], gun: [0] },
      { base: 'walk', far: [0, 0], gun: [0] },
      { base: 'walk', far: [-2, -1], gun: [18], flash: 'far' },
      { base: 'walk', far: [-1, -1], gun: [9] },
      { base: 'walk', far: [0, 0], gun: [2] },
      { base: 'walk', far: [0, 2], gun: [-24] },
    ],
  },
  shoot_twin: {
    fire: [3, 5, 7, 9],
    frames: [
      { holster: 1 },
      { base: 'shoot', far: [0, 2], near: [0, 2], gun: [-30, -30] },
      { base: 'shoot', far: [0, 0], near: [0, 0], gun: [0, 0] },
      { base: 'shoot', far: [-2, -1], near: [0, 0], gun: [18, 0], flash: 'far' },
      { base: 'shoot', far: [-1, 0], near: [0, 0], gun: [6, 0] },
      { base: 'shoot', far: [0, 0], near: [-2, -1], gun: [0, 18], flash: 'near' },
      { base: 'shoot', far: [0, 0], near: [-1, 0], gun: [0, 6] },
      { base: 'shoot', far: [-2, -1], near: [0, 0], gun: [18, 0], flash: 'far' },
      { base: 'shoot', far: [-1, 0], near: [0, 0], gun: [6, 0] },
      { base: 'shoot', far: [0, 0], near: [-2, -1], gun: [0, 18], flash: 'near' },
      { base: 'shoot', far: [0, 0], near: [-1, 0], gun: [0, 6] },
      { base: 'shoot', far: [0, 2], near: [0, 2], gun: [-26, -26] },
    ],
  },
};
for (const m of ['shoot_pistol', 'shoot_twin']) CUSTOM[m] = { frameSize: 64, gunplay: true, frames: DIRS_ORDER.map(() => GUNPLAY[m].frames.map(f => (f.holster || f.base === 'walk' ? 'walk,0' : GUNPLAY.arm.join(',')))) };
/*
 * Bare fists (owner: the first attack is a boxing combo, the second way a kung fu kicking fighter). LPC has no punches or
 * kicks, so both are built from poses every outfit has, like the pistol attacks (facing right, 64px cells):
 *   box   jab with the far arm (the bow-aim arm pasted on the standing pose, as GUNPLAY), a cross with the near arm (the
 *         twin pistols' near arm, the far arm pulled out of sight), then an uppercut (the slash's rising swing).
 *         Frames: { cell } a plain LPC cell, { base, far, near } as GUNPLAY, `farHide` leaves the far arm out.
 *   kick  the front leg of a walking stride swung up round the hip (every layer below the hip turns the same way, so
 *         trousers and boots go with it): a front kick, then a jumping high kick. `lift` degrees from hanging, `lean`
 *         moves the body above the hips back, `rise` lifts the whole figure.
 * Godot: ordinary baked attack rows; `hits` are the frames a blow lands.
 */
const FIGHT = {
  box: {
    hits: [2, 5, 9],
    frames: [
      { cell: 'thrust,1' },
      { base: 'walk', far: [-2, 1] },
      { base: 'walk', far: [0, 0] },
      { cell: 'thrust,1' },
      { base: 'shoot', farHide: 1, near: [1, 1] },
      { base: 'shoot', farHide: 1, near: [5, 0] },
      { cell: 'thrust,1' },
      { cell: 'slash,3' },
      { cell: 'slash,4' },
      { cell: 'slash,5' },
      { cell: 'thrust,1' },
    ],
  },
};
const KICK = {
  hits: [3, 8],
  hip: 46, // the row the legs turn round (hips at 47 in the 64px frame)
  guard: ['thrust', 1], // the body above the hips: fists up
  strides: [5, 6, 7], // walk frames to start from (in 1-3 the trousers leave the hips bare)
  frames: [
    { lift: 0 }, { lift: 35 }, { lift: 75, lean: -1 }, { lift: 95, lean: -2 }, { lift: 55 },
    { lift: 25 }, { lift: 50, rise: 1 }, { lift: 105, lean: -2, rise: 3 }, { lift: 120, lean: -3, rise: 3 }, { lift: 70, rise: 1 }, { lift: 0 },
  ],
};
CUSTOM.box = { frameSize: 64, fight: true, frames: DIRS_ORDER.map(() => FIGHT.box.frames.map(f => f.cell || (f.base === 'walk' ? 'walk,0' : GUNPLAY.arm.join(',')))) };
CUSTOM.kick = { frameSize: 64, fight: true, frames: DIRS_ORDER.map(() => KICK.frames.map((_, i) => (i % 2 ? 'walk,0' : 'thrust,1'))) };
/*
 * The second way to hold a single weapon (tools/lpc_kit.js `styles`): the body moves as in the two-weapon combo (its sheets are
 * shared), and the weapon, cut out of its standing pose, is drawn in the far hand at these angles (degrees from the way the
 * fighter faces, clockwise; `from` = where the streak of the swing starts):
 *   reverse  blade pointing back along the forearm, as a ninja holds it: backhand cuts on the same arm path;
 *   twirl    spun in the hand a quarter turn a frame, ending in a thrust.
 * Hand positions are DUAL's far hand. Godot: baked attack rows, the body's frames are the 'dual' ones.
 */
const HOLD = {
  reverse: { angles: DUAL.attack.map(f => f.far[2] + 180), len: DUAL.attack.map(f => f.far[3] || 1), streak: { 3: 240, 4: 180, 8: 140 }, walk: DUAL.walk.far.map(([x, y, a]) => [x, y, a + 180]) },
  twirl: { angles: [-90, 0, 90, 180, 270, 360, 450, 540, 630, 720, 692], len: DUAL.attack.map(() => 1), streak: { 1: -90, 2: 0, 3: 90, 4: 180, 5: 270, 6: 0, 7: 90, 8: 180, 9: 630 } },
};
for (const m of Object.keys(HOLD)) CUSTOM[m] = CUSTOM.dual;
/* Sword & pistol: the sword is DUAL's far blade, and a pistol is drawn in the near hand at these angles (degrees up), with a
 * muzzle flash on `fire`; it hangs pointing down while the sword works. */
const GUNSWORD = { pistol: [-75, -75, -75, -75, -75, 85, 85, 12, 4, 14, -75], walk: -75, fire: [8] };
CUSTOM.gunsword = CUSTOM.dual;
COMBOS.gunsword = DUAL;

/** One frame of a fighting move ('box') for one layer, facing right: a plain cell, or arms cut and pasted as gunFrame does. */
function fightFrame(layer, motion, k) {
  const P = FIGHT[motion].frames[k];
  if (P.cell) { const [a, i] = P.cell.split(','); return { buf: cellArt(layer, a, +i) || new Uint8ClampedArray(64 * 64 * 4), any: !!layer.std[a] }; }
  return gunFrame(layer, motion, k, P);
}
/** Per body: the stride frame a kick starts from (feet furthest apart), the hip pivot and the line between the legs. */
const kickBodies = new Map();
function kickBody(body) {
  if (kickBodies.has(body)) return kickBodies.get(body);
  const base = layerPlan.find(l => l.body === body && l.part === 'base'), A = (b, x, y) => b[(y * 64 + x) * 4 + 3] > 0;
  let best = null;
  for (const i of KICK.strides) {
    const b = cellArt(base, 'walk', i); let sole = 63; while (sole > 0 && ![...Array(64).keys()].some(x => A(b, x, sole))) sole--;
    const row = y => { const xs = []; for (let x = 0; x < 64; x++) if (A(b, x, y)) xs.push(x); return xs; };
    const xs = row(sole - 2); if (!xs.length) continue;
    let gap = 0, at = 0; for (let j = 1; j < xs.length; j++) if (xs[j] - xs[j - 1] > gap) { gap = xs[j] - xs[j - 1]; at = (xs[j] + xs[j - 1]) / 2; }
    if (!best || gap > best.gap) best = { i, gap, at, sole };
  }
  const b = cellArt(base, 'walk', best.i), hipXs = []; for (let x = 0; x < 64; x++) if (A(b, x, KICK.hip)) hipXs.push(x);
  const px = (hipXs[0] + hipXs[hipXs.length - 1]) / 2;
  // the guard's body is moved so its hips sit on the stride's
  const mid = (img, y) => { const xs = []; for (let x = 0; x < 64; x++) if (A(img, x, y)) xs.push(x); return xs.length ? (xs[0] + xs[xs.length - 1]) / 2 : 32; };
  const guard = cellArt(base, ...KICK.guard), shift = Math.round(mid(b, KICK.hip - 1) - mid(guard, KICK.hip - 1));
  // standing, the legs are side by side: the gap between them low on the shins is where the near one starts
  const st = cellArt(base, 'walk', 0); let foot = 63; while (foot > 0 && ![...Array(64).keys()].some(x => A(st, x, foot))) foot--;
  const gaps = [];
  for (let y = foot - 8; y <= foot - 3; y++) { const xs = []; for (let x = 0; x < 64; x++) if (A(st, x, y)) xs.push(x); for (let j = 1; j < xs.length; j++) if (xs[j] - xs[j - 1] > 1) gaps.push((xs[j] + xs[j - 1]) / 2); }
  const split = gaps.length ? gaps.sort((p, q) => p - q)[gaps.length >> 1] : px;
  const g = { frame: best.i, shift, split, pivot: [px + 0.5, KICK.hip], line: y => px + (best.at - px) * (y - KICK.hip) / (best.sole - 2 - KICK.hip) };
  kickBodies.set(body, g); return g;
}
/** One frame of the kick for one layer, facing right: the front leg turned up round the hip. */
function kickFrame(layer, k) {
  const P = KICK.frames[k], g = kickBody(layer.body), F = 64;
  const src = cellArt(layer, 'walk', g.frame);
  if (!src) return { buf: new Uint8ClampedArray(F * F * 4), any: false };
  const front = (x, y) => y > KICK.hip && x + 0.5 > g.line(y), guard = cellArt(layer, ...KICK.guard), top = y => guard && y <= KICK.hip;
  const out = new Uint8ClampedArray(F * F * 4), lean = P.lean || 0, rise = P.rise || 0;
  // once the leg is up, the other one stands straight under the body: the standing pose's far leg, the near one left out
  const stand = P.lift >= 20 ? cellArt(layer, 'walk', 0) || src : src;
  // the support leg and everything above the hips, the body leaning back above them
  for (let y = 0; y < F; y++) for (let x = 0; x < F; x++) {
    const up = top(y), from = up ? guard : stand, i = (y * F + x) * 4; if (!from[i + 3] || (!up && (stand === src ? front(x, y) : y > KICK.hip + 2 && x > g.split))) continue;
    const dx = (up ? g.shift : 0) + (y < KICK.hip - 2 ? Math.round(lean * (KICK.hip - 2 - y) / 14) : 0), tx = x + dx, ty = y - rise;
    if (tx >= 0 && ty >= 0 && tx < F && ty < F) out.set(from.subarray(i, i + 4), (ty * F + tx) * 4);
  }
  // the kicking leg: an 8x copy turned round the hip, so it stays a clean pixel line
  let big = { w: F, h: F, px: new Uint32Array(F * F) };
  for (let y = 0; y < F; y++) for (let x = 0; x < F; x++) { const i = (y * F + x) * 4; if (src[i + 3] && front(x, y)) big.px[y * F + x] = ((src[i] << 16) | (src[i + 1] << 8) | src[i + 2]) + 1; }
  for (let i = 0; i < 3; i++) big = scale2x(big);
  const r = -P.lift * Math.PI / 180, c = Math.cos(r), s = Math.sin(r), [cx, cy] = g.pivot;
  for (let y = 0; y < F; y++) for (let x = 0; x < F; x++) {
    const dx = x + 0.5 - cx, dy = y + 0.5 + rise - cy, sx = cx + dx * c + dy * s, sy = cy - dx * s + dy * c; // turned back by -lift
    const bx = Math.floor(sx * 8), by = Math.floor(sy * 8);
    if (bx < 0 || by < 0 || bx >= big.w || by >= big.h) continue;
    const v = big.px[by * big.w + bx]; if (v) out.set([(v - 1) >> 16, ((v - 1) >> 8) & 255, (v - 1) & 255, 255], (y * F + x) * 4);
  }
  return { buf: out, any: true };
}

/*
 * Spear and trident (owner: polearms with their own animations). The gnarled staff is repainted in every frame: its wood stays,
 * its knotted head goes, and a steel head is drawn on its far end (the end further up and forward), in front of the body.
 */
function polearm(buf, F, whole, dir, front, kind) {
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const coral = kind === 'coraltrident'; // Velnos's: a black haft, violet-black prongs and a coral spike between them
  const wood = (coral ? ['#08070f', '#232a3c', '#46526c'] : ['#2b1a12', '#5a3820', '#8a5a34']).map(rgb), steel = (coral ? ['#0d0a1c', '#33236e', '#ff8a3a', '#b48cff'] : ['#1d131e', '#6d7a92', '#c3cfdc', '#f4f8fc']).map(rgb);
  const pts = []; for (let y = 0; y < F; y++) for (let x = 0; x < F; x++) if (whole[(y * F + x) * 4 + 3] > 200) pts.push([x, y]);
  const mine = buf.slice(); buf.fill(0);
  if (pts.length < 8) return;
  const far = p => pts.reduce((m, q) => (Math.hypot(q[0] - p[0], q[1] - p[1]) > Math.hypot(m[0] - p[0], m[1] - p[1]) ? q : m));
  const a = far(pts[0]), b = far(a), sgn = dir === 'left' ? -1 : 1, score = p => -p[1] + sgn * p[0] * 0.8;
  const [tip, butt] = score(a) > score(b) ? [a, b] : [b, a], len = Math.hypot(tip[0] - butt[0], tip[1] - butt[1]);
  const ux = (tip[0] - butt[0]) / len, uy = (tip[1] - butt[1]) / len, nx = -uy, ny = ux;
  // a straight shaft from end to end in place of the gnarled one, each pixel kept by the layer whose staff was nearest
  // there (so the hand still closes over it where the staff went behind the fingers); the head starts 5px from the end
  const owner = (x, y) => { let best = 9, mineHit = false; for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= F || Y >= F || whole[(Y * F + X) * 4 + 3] <= 200) continue; const d = dx * dx + dy * dy; if (d < best) { best = d; mineHit = mine[(Y * F + X) * 4 + 3] > 0; } } return mineHit; };
  const shaft = len - 5;
  for (let y = 0; y < F; y++) for (let x = 0; x < F; x++) {
    const rx = x + 0.5 - butt[0] - 0.5, ry = y + 0.5 - butt[1] - 0.5, t = rx * ux + ry * uy, d = Math.abs(rx * nx + ry * ny);
    if (t < -0.5 || t > shaft || d > 1.6 || !owner(x, y)) continue;
    buf.set([...(d > 1 ? wood[0] : d > 0.45 ? wood[1] : wood[2]), 255], (y * F + x) * 4);
  }
  if (!front) return;
  const put = (x, y, col) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < F && y < F) buf.set([...col, 255], (y * F + x) * 4); };
  const line = (x0, y0, ux_, uy_, n, col) => { for (let t = 0; t <= n; t += 0.5) put(x0 + ux_ * t, y0 + uy_ * t, col); };
  const bx = butt[0] + ux * shaft, by = butt[1] + uy * shaft; // the top of the shaft: the head starts here
  if (coral) {
    // the outer prongs bow out and hook back; the middle one is coral at its root and dark at its point
    const at = (u, w, col) => put(bx + ux * u + nx * w, by + uy * u + ny * w, col);
    for (const ink of [true, false]) {
      for (const s of [-1, 1]) for (let t = 0; t <= 1; t += 0.03) { const u = 1 + t * 11, w = s * (1 + 4.6 * Math.sin(Math.min(1, t * 1.5) * Math.PI / 2) - (t > 0.7 ? (t - 0.7) * 4 : 0)); if (ink) { at(u, w - 0.9, steel[0]); at(u, w + 0.9, steel[0]); } else at(u, w, steel[t > 0.82 ? 3 : 1]); }
      for (const s of [-1, 1]) at(8.5, s * 6.6, steel[ink ? 0 : 3]);
      for (let u = 1; u <= 15; u += 0.5) { if (ink) { at(u, -1, steel[0]); at(u, 1, steel[0]); } else { at(u, 0, steel[u > 9 ? 3 : 2]); if (u > 2 && u < 6) { at(u, 1, rgb('#d8481c')); at(u, -1, rgb('#ffb45e')); } } }
    }
  } else if (kind === 'trident') {
    // a crossbar and three prongs, the middle one longest, each with a barb
    for (let w = -4; w <= 4; w += 0.5) { put(bx + nx * w, by + ny * w, steel[0]); put(bx + nx * w + ux, by + ny * w + uy, steel[Math.abs(w) > 3.5 ? 0 : 1]); }
    for (const w of [-4, 0, 4]) {
      const n = w ? 7 : 10, x0 = bx + nx * w + ux * 2, y0 = by + ny * w + uy * 2;
      line(x0 - nx * 0.5, y0 - ny * 0.5, ux, uy, n - 1, steel[0]); line(x0, y0, ux, uy, n - 1, steel[w ? 1 : 2]);
      put(x0 + ux * n, y0 + uy * n, steel[3]); put(x0 + ux * (n - 2) - nx * Math.sign(w || 1), y0 + uy * (n - 2) - ny * Math.sign(w || 1), steel[0]);
    }
  } else {
    // a leaf-shaped steel head, light along its spine, on a dark socket
    for (let t = 0; t <= 11; t += 0.5) {
      const half = t < 4 ? 0.8 + t * 0.55 : (11 - t) * 0.42;
      for (let w = -half - 0.6; w <= half + 0.6; w += 0.5) put(bx + ux * (t + 1) + nx * w, by + uy * (t + 1) + ny * w, steel[Math.abs(w) > half ? 0 : Math.abs(w) < 0.6 ? 3 : t > 7 ? 2 : 1]);
    }
    for (const w of [-1.5, -1, 0, 1, 1.5]) { put(bx + nx * w, by + ny * w, steel[0]); put(bx + ux + nx * w, by + uy + ny * w, w ? steel[0] : steel[1]); }
  }
}

/*
 * Axe and twin axes (owner: an Axe and a Twin axes weapon). LPC's war axe is share-alike only and its wood axe has no attack,
 * so the mace is repainted in every frame: its spiked head (the cluster of its dark steel) goes, its handle turns to wood,
 * and an axe head is drawn where the mace head was, its edge on the side the fighter faces (forward; down when the handle
 * lies flat). `whole` = every layer of the mace in this frame (the head can be on the layer behind the body or in front);
 * only the layer that holds most of the head draws the new one.
 */
const AXE_STEEL = ['#1d131e', '#4f5868', '#8d98aa', '#c9d3df', '#f4f8fc'].map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));
const AXE_WOOD = ['#2b1a12', '#5a3820', '#8a5a34'].map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));
function maceHead(whole, F, grip, bodyA) {
  const core = (x, y) => { if (x < 0 || y < 0 || x >= F || y >= F) return false; const i = (y * F + x) * 4; return whole[i + 3] > 200 && whole[i] + whole[i + 1] + whole[i + 2] < 330 && whole[i] + whole[i + 1] + whole[i + 2] > 60; };
  // the largest 8-connected cluster of the head's dark steel (the handle and the outline are lighter or black); only its
  // thick part counts, so a swing's streak in the same greys is left out
  const thick = (x, y) => { if (!core(x, y)) return false; let n = 0; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) n += core(x + dx, y + dy); return n >= 11; };
  const seen = new Uint8Array(F * F); let best = [];
  for (let y = 0; y < F; y++) for (let x = 0; x < F; x++) {
    if (seen[y * F + x] || !thick(x, y)) continue;
    const group = [], stack = [[x, y]]; seen[y * F + x] = 1;
    while (stack.length) {
      const [a, b] = stack.pop(); group.push([a, b]);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = a + dx, Y = b + dy; if (X >= 0 && Y >= 0 && X < F && Y < F && !seen[Y * F + X] && thick(X, Y)) { seen[Y * F + X] = 1; stack.push([X, Y]); } }
    }
    if (group.length > best.length) best = group;
  }
  if (best.length < 4) return null;
  const cx = best.reduce((s, p) => s + p[0], 0) / best.length + 0.5, cy = best.reduce((s, p) => s + p[1], 0) / best.length + 0.5;
  // the whole head: its dark steel near that thick middle, then the spikes and outline round it
  best = [];
  for (let y = Math.max(0, Math.floor(cy - 7)); y < Math.min(F, cy + 7); y++) for (let x = Math.max(0, Math.floor(cx - 7)); x < Math.min(F, cx + 7); x++) if (core(x, y) && Math.hypot(x + 0.5 - cx, y + 0.5 - cy) < 6) best.push([x, y]);
  const r = Math.max(...best.map(([x, y]) => Math.hypot(x + 0.5 - cx, y + 0.5 - cy))) + 2.2;
  // the grip: the far end of the mace's own handle (its pixels joined to the head); with none in sight, the fist (the body
  // pixel nearest the head), or the given point
  let [gx, gy] = grip || [F / 2, F / 2 + 6], end = 0;
  const joined = new Uint8Array(F * F), stack = best.map(([x, y]) => [x, y]);
  for (const [x, y] of best) joined[y * F + x] = 1;
  while (stack.length) {
    const [a, b] = stack.pop();
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const X = a + dx, Y = b + dy; if (X < 0 || Y < 0 || X >= F || Y >= F || joined[Y * F + X] || whole[(Y * F + X) * 4 + 3] <= 200 || (core(X, Y) && Math.hypot(X + 0.5 - cx, Y + 0.5 - cy) > r)) continue; // not into a streak
      const d = Math.hypot(X + 0.5 - cx, Y + 0.5 - cy); if (d > r + 8) continue;
      joined[Y * F + X] = 1; stack.push([X, Y]);
      if (d > end) { end = d; if (d > r + 1) { gx = X + 0.5; gy = Y + 0.5; } }
    }
  }
  const nearBody = (x, y) => { for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const X = Math.floor(x) + dx, Y = Math.floor(y) + dy; if (X >= 0 && Y >= 0 && X < F && Y < F && bodyA[Y * F + X]) return true; } return false; };
  // a handle end away from the body is a streak's edge: take the fist then
  if (bodyA && (end <= r + 1 || !nearBody(gx, gy))) { let best2 = Infinity; for (let y = 0; y < F; y++) for (let x = 0; x < F; x++) if (bodyA[y * F + x]) { const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy); if (d < best2) { best2 = d; gx = x + 0.5; gy = y + 0.5; } } }
  const g = Math.hypot(gx - cx, gy - cy);
  if (g < 3) return { cx, cy, r, core: best, ux: 0, uy: -1, reach: 6 }; // the head over the body (a wind-up): held upright
  return { cx, cy, r, core: best, ux: (cx - gx) / g, uy: (cy - gy) / g, reach: g }; // u: from the grip towards the head
}
function axe(buf, F, whole, dir, grip, bodyA) {
  const h = maceHead(whole, F, grip, bodyA); if (!h) return;
  const mineCore = h.core.filter(([x, y]) => buf[(y * F + x) * 4 + 3] > 200).length, owns = mineCore * 2 > h.core.length;
  const { cx, cy, r, ux, uy, reach } = h;
  // the handle to wood; the rest of the mace (its head, and the streak of its swing, in the head's greys) goes
  for (let y = 0; y < F; y++) for (let x = 0; x < F; x++) {
    const i = (y * F + x) * 4; if (!buf[i + 3]) continue;
    const rx = x + 0.5 - cx, ry = y + 0.5 - cy, along = rx * ux + ry * uy, across = Math.abs(rx * uy - ry * ux);
    const onHandle = along < 0 && along > -reach - 3 && across < 2.2;
    if (Math.hypot(rx, ry) < r || !onHandle) { buf[i + 3] = 0; continue; } // the head, its spike tips and the mace's streak
    if (onHandle) { const v = (buf[i] * 3 + buf[i + 1] * 6 + buf[i + 2]) / 10; buf.set(AXE_WOOD[v < 50 ? 0 : v < 160 ? 1 : 2], i); }
  }
  if (!owns) return;
  // the edge's side: forward for the way the fighter faces, down when the handle lies flat
  const fwd = dir === 'left' ? -1 : dir === 'right' ? 1 : 0;
  let nx = -uy, ny = ux;
  if (fwd && Math.abs(nx) > 0.35 ? Math.sign(nx) !== fwd : ny < 0) { nx = -nx; ny = -ny; }
  // the head in handle space: u along the handle (0 at the head's centre), v towards the edge
  const shape = (u, v) => {
    if (v >= -2 && v <= 1.6 && Math.abs(u) <= 1.8) return v < -1.2 || Math.abs(u) > 1.1 ? 1 : 2; // the eye round the haft, its poll behind
    if (v > 1.6) {
      // a narrow neck flaring to a curved edge, its lower point hooked back like a beard
      const t = Math.min(1, (v - 1.6) / 5), du = u + t * 1.4, half = 1.5 + t * 2.6, edge = 6.8 - 0.11 * du * du;
      if (Math.abs(du) > half || v > edge) return 0;
      return v > edge - 0.9 ? 4 : v > edge - 1.8 ? 3 : Math.abs(du) > half - 0.7 ? 1 : 2;
    }
    if (Math.abs(v) < 0.8 && u > -reach + 1 && u < 3.2) return 5; // the haft, from the fist through the head to just above it
    return 0;
  };
  const art = new Int8Array(F * F);
  for (let y = 0; y < F; y++) for (let x = 0; x < F; x++) {
    const rx = x + 0.5 - cx, ry = y + 0.5 - cy; if (Math.abs(rx) > 11 || Math.abs(ry) > 11) continue;
    art[y * F + x] = shape(rx * ux + ry * uy, rx * nx + ry * ny);
  }
  for (let y = 0; y < F; y++) for (let x = 0; x < F; x++) {
    const k = art[y * F + x], i = (y * F + x) * 4;
    if (k) { buf.set([...(k === 5 ? AXE_WOOD[1] : AXE_STEEL[k]), 255], i); continue; }
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => x + a >= 0 && y + b >= 0 && x + a < F && y + b < F && art[(y + b) * F + x + a])) buf.set([...AXE_STEEL[0], 255], i);
  }
}

/*
 * The floating spell book (owner: a floating book the fighter conjures with). Drawn here in every clip, facing right: open,
 * hovering in front of the chest and bobbing as the fighter walks; casting lifts it and lights its pages; the attack pushes it
 * out at the target ('thrust'), or the fighter points and the book fires from in front of the hand ('shoot_pistol', the
 * second way). The cover uses the cloth base ramp, so it takes the weapon colour.
 */
const TOME = {
  open: ['...KKKK.KKKK...', '..KPPPPKPPPPK..', '.KPLLPPKPPLLPK.', 'KPPPPPPKPPPPPPK', 'KPLLLPPKPPLLLPK', 'KCPPPPPKPPPPPCK', 'KCCCCCCKCCCCCCK', '.KcCCCCcCCCCcK.', '..KKKKKKKKKKK..'],
  shut: ['.KKKKKKKKKK.', 'KCCCCCCCCCCK', 'KCcccccccccK', 'KCcGGGGGGcCK', 'KCcGcccGccCK', 'KCcGGGGGGcCK', 'KCcccccccccK', 'KCCCCCCCCCCK', '.KPPPPPPPPK.'],
  // a faint ring of light under the floating book
  halo: ['..wwwwwwwwwww..'],
  spark: ['..w..', '.wWw.', 'wWWWw', '.wWw.', '..w..'],
  col: { P: '#f4ecd2', L: '#9a8f7a', G: '#f2cf65', W: '#fffdf0', w: '#9ff3ff' }, // none of them in the cloth ramp, so they keep their colour
  walkBob: [0, 0, -1, -1, -1, 0, 0, 1, 1],
  thrust: [[0, 0], [-1, 0], [-2, 0], [-1, 0], [4, -1], [8, -1], [6, 0], [2, 0]], thrustGlow: [4, 5, 6],
  cast: [[0, 0], [0, -1], [0, -2], [1, -3], [1, -4], [1, -4], [1, -3]], castGlow: [3, 4, 5, 6],
};
function tomeArt(layer, motion, cell, k) {
  const F = 64, buf = new Uint8ClampedArray(F * F * 4), ramp = palettes('cloth').base.map(rgbOf), col = { ...Object.fromEntries(Object.entries(TOME.col).map(([c, h]) => [c, rgbOf(h)])), K: ramp[0], C: ramp[3], c: ramp[2] };
  const draw = (rows, x0, y0) => rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch === '.') return; const tx = x0 + x, ty = y0 + y; if (tx >= 0 && ty >= 0 && tx < F && ty < F) buf.set([...col[ch], 255], (ty * F + tx) * 4); }));
  const spark = (x, y) => draw(TOME.spark, x - 2, y - 2);
  // the body's front at chest height in the standing pose: the book hovers a little ahead of it
  const g = gunBody(layer.body), chest = 37, front = g.front[chest] + 4;
  let x = front, y = chest - 6, shut = false, glow = 0;
  if (motion === 'walk' || motion === 'walk_128') y += TOME.walkBob[k % 9];
  else if (motion === 'spellcast') { const [dx, dy] = TOME.cast[k] || [0, 0]; x += dx; y += dy - 2; glow = TOME.castGlow.includes(k) ? 1 + (k > 4) : 0; }
  else if (motion === 'hurt') { y += [0, 3, 8, 14, 18, 20][k] ?? 20; x -= k; shut = k >= 2; }
  else if (motion === 'thrust') { const [dx, dy] = TOME.thrust[k] || [0, 0]; x += dx; y += dy; glow = TOME.thrustGlow.includes(k) ? 1 + (k === 5) : 0; }
  else if (motion === 'shoot_pistol') {
    const P = GUNPLAY.shoot_pistol.frames[k], [fx, fy] = g.farFist;
    if (!P.holster && P.far) { x = fx - 9 + P.far[0]; y = fy - 15 + P.far[1]; /* over the pointing hand */ glow = GUNPLAY.shoot_pistol.fire.includes(k) ? 2 : k > 3 ? 1 : 0; }
  }
  if (!shut) draw(TOME.halo, x, y + 11);
  draw(shut ? TOME.shut : TOME.open, x, y);
  if (glow) { spark(x + 4, y - 2); if (glow > 1) { spark(x + 11, y - 4); spark(x + 16, y + 2); } }
  return { buf, any: true };
}
const FLASH = { rows: ['..y....', '.yYYy..', 'yYWWWYy', '.yYYy..', '..y....'], at: [-1, 2], col: { W: '#fffbe0', Y: '#ffd23f', y: '#ff8a1f' } };
/** Draw a small bitmap (rows of letters, `at` = its anchor pixel) turned by `deg` (positive tips it up), facing right or mirrored. */
function drawBits(buf, F, x0, y0, deg, flip, bits) {
  const r = deg * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
  for (let uy = -12; uy <= 12; uy++) for (let ux = -12; ux <= 12; ux++) {
    const vx = flip ? -ux : ux, sx = Math.round(vx * c - uy * s + bits.at[0]), sy = Math.round(vx * s + uy * c + bits.at[1]);
    const ch = (bits.rows[sy] || '')[sx];
    if (!ch || ch === '.') continue;
    const tx = x0 + ux, ty = y0 + uy; if (tx < 0 || ty < 0 || tx >= F || ty >= F) continue;
    const [R, G, B] = rgbOf(bits.col[ch]), i = (ty * F + tx) * 4; buf[i] = R; buf[i + 1] = G; buf[i + 2] = B; buf[i + 3] = 255;
  }
}
/** Where the barrel of a pistol drawn at (x0, y0) turned by `deg` ends, facing right. */
function muzzleOf(x0, y0, deg) {
  const r = deg * Math.PI / 180, dx = PISTOL.rows[0].length - 1 - PISTOL.at[0], dy = 1.5 - PISTOL.at[1];
  return [Math.round(x0 + dx * Math.cos(r) + dy * Math.sin(r)), Math.round(y0 - dx * Math.sin(r) + dy * Math.cos(r))];
}
/** A layer's right-facing 64px frame of a cell ([anim, index]), or null when the layer has no art for it. */
function cellArt(layer, anim, index) {
  const rel = layer.std[anim]; if (!rel) return null;
  const src = load(rel), buf = new Uint8ClampedArray(64 * 64 * 4), sy = src.h <= 64 ? 0 : DIRS.right;
  blit(buf, 64, src, Math.min(index, Math.floor(src.w / 64) - 1) * 64, sy * 64, 64, 64, 0, 0);
  return buf;
}
/** Per body: the standing torso's front edge per row, the bow-aim's far arm (pixels in front of it) and near arm, and the fists. */
const gunBodies = new Map();
function gunBody(body) {
  if (gunBodies.has(body)) return gunBodies.get(body);
  const base = layerPlan.find(l => l.body === body && l.part === 'base'), stand = cellArt(base, 'walk', 0), aim = cellArt(base, ...GUNPLAY.arm);
  const A = (b, x, y) => x >= 0 && y >= 0 && x < 64 && y < 64 && b[(y * 64 + x) * 4 + 3] > 0;
  const front = []; let last = 40;
  for (let y = 63; y >= 0; y--) { let m = -1; for (let x = 0; x < 64; x++) if (A(stand, x, y)) m = x; if (m >= 0) last = m; front[y] = last; }
  const far = [], near = [], [b0, b1] = GUNPLAY.band, N = GUNPLAY.near;
  // one straight cut a pixel inside the standing torso's front at shoulder height, so no shoulder is copied
  const cut = Math.max(...front.slice(b0, b0 + 16)) - 1;
  for (let y = b0; y <= b1; y++) for (let x = 0; x < 64; x++) if (A(aim, x, y)) {
    if (x > cut) far.push([x, y]);
    if (x <= N.pivot && y >= N.rows[0] && y <= N.rows[1]) near.push([x, y]);
  }
  const fist = pts => { const mx = Math.max(...pts.map(p => p[0])), ys = pts.filter(p => p[0] >= mx - 3).map(p => p[1]); return [mx - 2, Math.round(ys.reduce((a, b) => a + b, 0) / ys.length)]; };
  const key = (x, y) => y * 64 + x, zone = new Map();
  for (const [x, y] of near) for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) if (x + ox <= N.pivot && y + oy >= N.rows[0] && y + oy <= N.rows[1]) zone.set(key(x + ox, y + oy), [x + ox, y + oy]);
  let lo = 64; for (let x = 0; x < 64; x++) if (A(aim, x, N.rows[1] + 1)) { lo = x; break; }
  let top = N.rows[0]; while (top < N.rows[1] && !A(aim, N.pivot + 1, top)) top++;
  const nearZone = [...zone.values()], [sx, sy] = N.shift, root = Math.min(...far.map(p => p[0]));
  // the copied arm's footprint over the chest: the far arm moved, and its first column carried back to the shoulder
  const nearFwd = far.map(([x, y]) => [x + sx, y + sy]).concat(far.filter(p => p[0] === root).flatMap(([x, y]) => Array.from({ length: Math.max(0, root + sx - N.shoulder) }, (_, i) => [N.shoulder + i, y + sy])));
  const rows = far.map(p => p[1]), farFist = fist(far);
  const g = { front, cut, back: [lo, N.pivot], top, far, farRows: [Math.min(...rows) - 1, Math.max(...rows) + 1], root, near, nearZone, nearFwd, farFist, nearFist: [farFist[0] + sx, farFist[1] + sy] };
  gunBodies.set(body, g); return g;
}
/** The darkest colour in a frame (a layer's outline), or null for an empty one. */
function darkest(buf) {
  let best = null, sum = 1e9;
  for (let i = 0; i < buf.length; i += 4) if (buf[i + 3] === 255 && buf[i] + buf[i + 1] + buf[i + 2] < sum) { sum = buf[i] + buf[i + 1] + buf[i + 2]; best = buf.slice(i, i + 4); }
  return best;
}
/** One frame of a pistol attack for one layer, facing right. */
function gunFrame(layer, motion, k, P = GUNPLAY[motion].frames[k]) {
  const g = gunBody(layer.body), F = 64, twin = motion === 'shoot_twin';
  const set = (buf, x, y, px) => { if (x < 0 || y < 0 || x >= F || y >= F) return; buf.set(px, (y * F + x) * 4); };
  if (layer.art === 'pistol' || layer.art === 'twinpistol') {
    if (layer.z <= 100) return { buf: new Uint8ClampedArray(F * F * 4), any: false }; // the slingshot's back layer stays empty
    const buf = new Uint8ClampedArray(F * F * 4);
    if (P.holster) {
      const stand = cellArt(layerPlan.find(l => l.body === layer.body && l.part === 'base'), 'walk', 0), bodyA = new Uint8Array(F * F);
      for (let i = 0; i < F * F; i++) bodyA[i] = stand[i * 4 + 3] ? 1 : 0;
      pistolArt(buf, F, new Uint8ClampedArray(F * F * 4), bodyA, 'right', 'walk', 0, twin);
      return { buf, any: true };
    }
    const guns = [['far', g.farFist, P.far]].concat(twin ? [['near', g.nearFist, P.near]] : []);
    guns.forEach(([hand, [fx, fy], [dx, dy]], i) => {
      const deg = P.gun[i], x = fx + dx, y = fy + dy;
      drawPistol(buf, F, x, y, deg, false);
      if (P.flash === hand) { const [mx, my] = muzzleOf(x, y, deg); drawBits(buf, F, mx, my, 0, false, FLASH); } // upright: a turned 5px flash breaks up
    });
    return { buf, any: true };
  }
  const still = !P.holster && P.base !== 'walk' && GUNPLAY.still.parts.includes(layer.part);
  const base = P.holster || P.base === 'walk' || still ? ['walk', 0] : GUNPLAY.arm, raw = cellArt(layer, ...base);
  if (!raw) return { buf: new Uint8ClampedArray(F * F * 4), any: false };
  let buf = raw;
  if (still) { // the standing head, hair and cape, moved to where the stance has them (complete where the bow arm hid them)
    const [sx, sy] = GUNPLAY.still.shift; buf = new Uint8ClampedArray(F * F * 4);
    for (let y = 0; y < F; y++) for (let x = 0; x < F; x++) { const i = (y * F + x) * 4; if (raw[i + 3]) set(buf, x + sx, y + sy, raw.subarray(i, i + 4)); }
  }
  if (P.holster || !GUNPLAY.parts.includes(layer.part)) return { buf, any: true };
  const aim = cellArt(layer, ...GUNPLAY.arm);
  if (!aim) return { buf, any: true };
  const px = (b, x, y) => b.slice((y * F + x) * 4, (y * F + x) * 4 + 4), clear = [0, 0, 0, 0];
  // the far arm: everything in front of the standing torso, in the arm's rows, from the bow-aim frame
  const [r0, r1] = g.farRows, [fdx, fdy] = P.far || [0, 0];
  for (let y = r0; y <= r1; y++) for (let x = g.cut + 1; x < F; x++) { set(buf, x, y, clear); set(buf, x + fdx, y + fdy, clear); }
  if (!P.farHide) for (let y = r0; y <= r1; y++) for (let x = g.cut + 1; x < F; x++) { const p = px(aim, x, y); if (p[3]) set(buf, x + fdx, y + fdy, p); }
  if (P.near) {
    // the near arm: lifted off where it points back, and a copy of the far arm (from the bow-aim frame) over the chest
    const N = GUNPLAY.near, [ndx, ndy] = [P.near[0] + N.shift[0], P.near[1] + N.shift[1]], [r0, r1] = g.farRows;
    for (const [x, y] of g.nearZone) set(buf, x, y, clear);
    // the bow arm hid the back; it is drawn again by carrying the back below it up to the shoulder, with an outline on top
    const [lo, hi] = g.back, ink = darkest(buf);
    for (let x = lo; x <= N.pivot; x++) {
      const p = px(buf, x, N.rows[1] + 1); if (!p[3]) continue;
      for (let y = g.top; y <= N.rows[1]; y++) if (!px(buf, x, y)[3]) set(buf, x, y, p);
      if (ink && !px(buf, x, g.top - 1)[3]) set(buf, x, g.top - 1, ink);
    }
    // the chest under the arm is cleared first, so a sleeveless top does not cover it
    for (const [x, y] of g.nearFwd) set(buf, x + P.near[0], y + P.near[1], clear);
    for (let y = r0; y <= r1; y++) {
      for (let x = g.cut + 1; x < F; x++) { const p = px(aim, x, y); if (p[3]) set(buf, x + ndx, y + ndy, p); }
      const p = px(aim, g.root, y); if (p[3]) for (let x = N.shoulder; x < g.root + N.shift[0]; x++) set(buf, x + P.near[0], y + ndy, p);
    }
  }
  return { buf, any: true };
}
const FACES = ['tidy', 'young', 'zombie', 'android', 'robot'];
const rgbOf = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
function face(kind, buf, F, dir, front, skin, iris) {
  const S = skin.map(rgbOf), I = iris.map(rgbOf), at = (x, y) => (y * F + x) * 4, src = buf.slice();
  const solid = (x, y) => x >= 0 && y >= 0 && x < F && y < F && src[at(x, y) + 3] === 255;
  const is = (x, y, c) => solid(x, y) && src[at(x, y)] === c[0] && src[at(x, y) + 1] === c[1] && src[at(x, y) + 2] === c[2];
  const put = (x, y, c) => { if (x >= 0 && y >= 0 && x < F && y < F) { const i = at(x, y), k = typeof c === 'string' ? rgbOf(c) : c; buf[i] = k[0]; buf[i + 1] = k[1]; buf[i + 2] = k[2]; buf[i + 3] = 255; } };
  let l = F, r = -1, t = F, b = -1; const eyes = [];
  for (let y = 0; y < F; y++) for (let x = 0; x < F; x++) if (solid(x, y)) { l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); if (I.some(c => is(x, y, c))) eyes.push([x, y]); }
  if (r < 0) return;
  const seen = eyes.length > 0, ey = seen ? Math.min(...eyes.map(e => e[1])) : 0, eb = seen ? Math.max(...eyes.map(e => e[1])) : 0, mid = (l + r) / 2, side = !front && dir !== 'back';
  const fx = (n, wide = r - l) => (dir === 'left' && side ? l + n : l + wide - n); // n pixels in from the front of the face
  // the source has a stray dot beside the head in some frames
  if (kind === 'tidy') for (let y = 0; y < F; y++) for (let x = 0; x < F; x++) if (solid(x, y) && ![[-1, 0], [1, 0], [0, -1], [0, 1]].some(([a, c]) => solid(x + a, y + c))) buf[at(x, y) + 3] = 0;
  if (kind === 'young') { // big eyes and pink cheeks
    if (!seen) return;
    for (const [x, y] of eyes) if (y === ey) for (const u of [1, 2]) for (let k = 0; k < 4; k++) buf[at(x, y - u) + k] = src[at(x, y) + k];
    for (let x = l; x <= r; x++) if (solid(x, ey) && src[at(x, ey)] > 235 && src[at(x, ey) + 2] > 235) { put(x, ey - 1, [255, 255, 255]); put(x, ey - 2, [255, 255, 255]); }
    for (const x of front ? [Math.round(mid) - 5, Math.round(mid) - 4, Math.round(mid) + 4, Math.round(mid) + 5] : [fx(4), fx(5)]) if (solid(x, eb + 1)) put(x, eb + 1, '#f08a86');
  }
  if (kind === 'zombie') { // sunken eyes, one of them blind, a torn cheek and bare teeth
    const wound = (x, y) => { [[0, 0], [1, 0], [2, 1], [1, 1], [0, 1]].forEach(([a, c], i) => { if (solid(x + a, y + c)) put(x + a, y + c, i === 3 ? '#d0606a' : '#7d2233'); }); };
    if (dir !== 'back') wound(front ? l + 3 : fx(8), t + 5); else wound(l + 6, t + 7);
    if (!seen) return;
    for (const [x, y] of eyes) for (const [a, c] of [[-1, 0], [1, 0], [0, -1], [0, 1], [0, 0]]) if (solid(x + a, y + c)) put(x + a, y + c, a || c ? S[1] : '#160c18');
    const left = eyes.filter(([x]) => !front || x < mid), right = front ? eyes.filter(([x]) => x > mid) : [];
    for (const [set, c] of [[left, '#eaf6a8'], [right, '#d8483a']]) if (set.length) { const e = set[set.length >> 1]; put(e[0], e[1], c); }
    const my = Math.min(b - 2, eb + 3);
    for (let k = -3; k <= 3; k++) { const x = front ? Math.round(mid) + k : fx(3 + k + 1); if (solid(x, my)) { put(x, my, k % 2 ? '#e9e0bd' : '#2a1018'); if (solid(x, my + 1)) put(x, my + 1, '#2a1018'); } }
  }
  if (kind === 'android') { // half the face is steel, with a red lens
    const M = ['#1b2230', '#465066', '#6d7a92', '#98a6ba', '#c3cfdc', '#eef4f8'];
    for (let y = t; y <= b; y++) for (let x = l; x <= r; x++) {
      const k = S.findIndex(c => is(x, y, c)); if (k < 0) continue;
      const edge = Math.round(mid) - 1, back = dir === 'left' && side ? x - l : r - x, plate = front ? x < edge : dir === 'back' ? x > mid : y < b - 3 && back > 1 && back < 12 && y > t + 4;
      if (plate) put(x, y, M[k]);
      if (plate && (front ? x === edge - 1 : back === 11 || y === t + 5)) put(x, y, M[1]);
    }
    if (!seen) return;
    const lens = eyes.filter(([x]) => !front || x < mid), cx = Math.round(lens.reduce((a, e) => a + e[0], 0) / (lens.length || 1));
    if (lens.length) { for (let y = ey - 1; y <= eb + 1; y++) for (let x = cx - 2; x <= cx + 1; x++) if (solid(x, y)) put(x, y, '#160c18'); for (let y = ey; y <= eb; y++) for (let x = cx - 1; x <= cx; x++) put(x, y, y === ey ? '#ffb09a' : '#ff3b30'); }
  }
  if (kind === 'robot') { // a steel box with a visor, a grille, ear bolts and an antenna
    for (let y = t; y <= b; y++) for (let x = l; x <= r; x++) buf[at(x, y) + 3] = 0;
    const T = t + 1, w = r - l, h = b - T;
    for (let y = T; y <= b; y++) for (let x = l; x <= r; x++) {
      const dx = Math.min(x - l, r - x), dy = Math.min(y - T, b - y); if (dx + dy < 2) continue;
      put(x, y, !dx || !dy || dx + dy === 2 ? S[0] : y === T + 1 || (x === l + 1 && y < T + h * 0.6) ? S[5] : y >= b - 2 || x >= r - 1 ? S[2] : x >= r - 3 ? S[3] : S[4]);
    }
    if (!seen && !front) { for (const y of [T + 6, T + 9, T + 12]) for (let x = l + 4; x <= r - 4; x++) put(x, y, S[1]); }
    const m = Math.round(mid);
    for (let y = T - 2; y < T; y++) put(m, y, S[1]);
    for (const [x, y, c] of [[0, -4, '#ff7a5c'], [1, -4, '#d8322c'], [0, -3, '#d8322c'], [1, -3, '#9c1c22']]) put(m + x, T + y, c);
    if (!seen) return;
    for (let x = l + 2; x <= r - 2; x++) put(x, ey - 3, S[2]); // the seam of the brow plate
    const v0 = front ? l + 2 : dir === 'left' ? l + 1 : l + Math.round(w * 0.45), v1 = front ? r - 2 : dir === 'left' ? l + Math.round(w * 0.55) : r - 1;
    for (let y = ey - 1; y <= eb + 1; y++) for (let x = v0; x <= v1; x++) put(x, y, '#0e1420');
    for (const x of front ? [m - 5, m - 4, m + 4, m + 5] : dir === 'left' ? [v0 + 2, v0 + 3] : [v1 - 3, v1 - 2]) for (let y = ey; y <= eb; y++) put(x, y, y === ey ? I[2] : I[1]);
    for (let y = eb + 3; y <= Math.min(b - 1, eb + 5); y++) for (let x = front ? m - 4 : dir === 'left' ? l + 2 : r - 7; x <= (front ? m + 4 : dir === 'left' ? l + 7 : r - 2); x++) put(x, y, (x - l) % 2 ? S[1] : S[4]);
    for (const x of front ? [l - 1, r + 1] : [dir === 'left' ? r - 5 : l + 4]) for (let y = ey - 1; y <= eb + 1; y++) { put(x, y, S[2]); if (!front) { put(x + 1, y, S[1]); put(x - 1, y, S[5]); } }
  }
}
/** Repaint one frame of the kettle helm: straw crown and brim, and a ribbon (cloth base ramp) where they meet. */
const STRAW = ['#3a2412', '#8a5a1e', '#b98230', '#dba845', '#f0ca68', '#fbe59a'];
function strawHat(buf, F, ribbon) {
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), straw = STRAW.map(rgb), band = ribbon.map(rgb);
  const at = (x, y) => (y * F + x) * 4, lum = i => (buf[i] * 3 + buf[i + 1] * 6 + buf[i + 2]) / 10;
  const solid = i => buf[i + 3] === 255, line = i => lum(i) < 30, brown = i => solid(i) && !line(i) && buf[i] > buf[i + 2] * 1.35;
  const src = buf.slice(), low = new Map();
  for (let x = 0; x < F; x++) for (let y = 0; y < F; y++) if (brown(at(x, y))) low.set(x, y);
  // the helm's ribs hide the crown in some columns: carry the ribbon across them
  const xs = [...low.keys()];
  if (xs.length) for (let x = Math.min(...xs), last = low.get(x); x <= Math.max(...xs); x++) { if (low.has(x)) last = low.get(x); else low.set(x, last); }
  for (let y = 0; y < F; y++) for (let x = 0; x < F; x++) {
    const i = at(x, y); if (!solid(i)) continue;
    const l = lum(i), y0 = low.get(x), isBrown = brown(i);
    let c;
    if (line(i)) c = straw[0];
    else if (y0 != null && y <= y0 && y > y0 - 3) c = band[y === y0 ? 2 : y === y0 - 1 ? 3 : 4];
    // the crown was dark leather and the ribs bright steel: lift one and hold back the other, so it reads as woven straw
    else if (isBrown) c = straw[(x + y) % 3 ? 3 : 4];
    else c = straw[l < 85 ? 2 : l < 120 ? 3 : l < 200 ? 4 : 5];
    src[i] = c[0]; src[i + 1] = c[1]; src[i + 2] = c[2];
  }
  buf.set(src);
}

// ── plan: every layer of every option for both bodies ───────────────────
const problems = [], needed = new Set(), credits = new Map();
const weaponMotion = {}, weaponWalk = {};
for (const w of KIT.parts.weapon) {
  if (w.offhand) { weaponMotion[w.id] = gripsOf(w)[0].motion; weaponWalk[w.id] = 'walk_128'; continue; }
  if (!w.items.length) { weaponMotion[w.id] = w.motion; weaponWalk[w.id] = w.walk || 'walk'; continue; }
  if (w.motion) { weaponMotion[w.id] = w.motion; weaponWalk[w.id] = 'walk'; continue; } // a pose built here (GUNPLAY)
  const def = defs[itemOf(w.items[0]).base], anims = (def && def.json.animations) || [];
  weaponMotion[w.id] = ATTACK_PRIORITY.find(a => anims.includes(a)) || (anims.includes('spellcast') ? 'spellcast' : 'slash');
  // weapons with oversize walk art hold their pose in 128px walk frames (as tools/build_lpc.js clipsFor)
  weaponWalk[w.id] = POLEARMS.includes(w.id) || anims.includes('walk_128') ? 'walk_128' : 'walk';
}
/** How a two-weapon set can be held: the grips it names, or every grip not kept for one weapon. */
function gripsOf(w) { return w.grips ? w.grips.map(id => KIT.grips.find(g => g.id === id)) : KIT.grips.filter(g => !g.only); }
/** A single weapon's second way to fight: { id, label, motion?, body?, order?, fps, fire? }, or null. */
function altOf(w) {
  if (!w.alt) return null;
  const a = typeof w.alt === 'string' ? { style: w.alt } : w.alt, st = KIT.styles[a.style];
  return { id: a.style, ...st, ...(a.order && { order: a.order }), ...(a.fire != null && { fire: a.fire }) };
}
// the ways each weapon fights, as the builder offers them (the first is the weapon's own)
const STYLES = {};
for (const w of KIT.parts.weapon) {
  if (w.offhand) { STYLES[w.id] = gripsOf(w).map(g => ({ ...g, only: undefined })); continue; }
  const alt = altOf(w);
  STYLES[w.id] = [{ id: 'main', label: w.main || 'Standard', motion: weaponMotion[w.id] }].concat(alt ? [{ ...alt, motion: alt.motion || weaponMotion[w.id], ...(alt.motion === 'reverse' && { walk: true }) }] : []);
}
// attacks every body layer needs sheets for; a style with a `body` borrows that motion's sheets instead
const BORROWED = new Set([...KIT.grips, ...Object.values(KIT.styles)].filter(s => s.body).map(s => s.motion));
const MOTIONS = [...new Set([...Object.values(weaponMotion), ...Object.values(STYLES).flat().map(s => s.motion)])].filter(m => !BORROWED.has(m)), WALKS = [...new Set(Object.values(weaponWalk))];
// Sheet groups: common (cast + ko), walk_<motion> (idle + move) and the attack motions.
const GROUPS = { common: { cast: { motion: 'spellcast' }, ko: { motion: 'hurt' } } };
for (const w of WALKS) GROUPS['walk_' + w] = { idle: { motion: w, only: [0] }, move: { motion: w } };
/** Note a source PNG as used: it needs a credit under an allowed licence. */
function credited(def, rel) {
  needed.add('spritesheets/' + rel);
  const c = creditFor(def, rel);
  if (!c) problems.push(`${rel}: no credit entry`);
  else if (!(c.licenses || []).some(x => SAFE.test(x))) problems.push(`${rel}: licence ${c.licenses.join('/')} not allowed`);
  else credits.set(rel, { def, credit: c });
}
const layerPlan = []; // {body, part, option, k, z, def, files: {anim: rel} | custom, channels}
for (const body of KIT.bodies.map(b => b.id)) {
  for (const [part, options] of Object.entries(KIT.parts)) for (const opt of options) {
    const items = Array.isArray(opt.items) ? opt.items : opt.items[body] || [];
    let k = 0;
    if (opt.offhand) {
      for (const [hand, ref] of [['far', items[0]], ['near', opt.offhand[0]]]) {
        const { base, variant } = itemOf(ref), def = defs[base];
        if (!def) { problems.push(`${part}/${opt.id}: unknown definition ${base}`); continue; }
        const v = variant || def.json.variants[0], blade = [];
        for (const l of Object.keys(def.json).filter(x => /^layer_\d+$/.test(x)).map(x => def.json[x])) {
          if (!l[body] || (l.custom_animation && l.custom_animation !== 'walk_128')) continue;
          const rel = l.custom_animation ? resolveCustom(l[body], v) : resolve(l[body], 'walk', v);
          if (rel) { blade.push({ rel, F: l.custom_animation ? 128 : 64 }); credited(def, rel); }
        }
        if (!blade.length) problems.push(`${part}/${opt.id}: ${base} has no standing pose`);
        layerPlan.push({ body, part, option: opt.id, assetId: opt.id, k: k++, z: DUAL.z[hand], def, hand, blade, std: {}, custom: {}, channels: [], gun: hand === 'near' && opt.offhandArt === 'pistol', ...((opt.art || {})[base] && { art: opt.art[base] }) });
      }
      continue;
    }
    if (opt.drawn) { // art made here only (the spell book): one layer in front of the body, its cover in the cloth ramp
      layerPlan.push({ body, part, option: opt.id, assetId: opt.id, k: k++, z: 141, drawn: opt.drawn, std: {}, custom: {}, channels: GREAT[opt.drawn] ? [] : [{ use: part, material: 'cloth', from: palettes('cloth').base }] });
      continue;
    }
    const first = layerPlan.length;
    for (const ref of items) {
      const { base, variant: chosen, material, dye } = itemOf(ref);
      const def = defs[base];
      if (!def) { problems.push(`${part}/${opt.id}: unknown definition ${base}`); continue; }
      const layers = Object.keys(def.json).filter(x => /^layer_\d+$/.test(x)).map(x => def.json[x]).filter(l => l[body]);
      if (!layers.length) problems.push(`${part}/${opt.id}: ${base} has no ${body} art`);
      for (const l of layers) {
        const entry = { body, part, option: opt.id, assetId: opt.assetId || opt.id, k: k++, z: l.zPos == null ? 100 : l.zPos, def, ref: base, art: (opt.art || {})[base], std: {}, custom: {}, channels: channelsFor(def, part) };
        if (material) entry.channels = [{ use: part, material, from: chosen || entry.art === 'cap' ? palettes(material).base : entry.channels[0].from }];
        if (dye) { entry.channels = entry.channels.map(c => ({ use: 'fixed', material: dye.mat, from: c.from, to: palettes(dye.mat).all[dye.name] })); if (!entry.channels.every(c => c.to)) problems.push(`${part}/${opt.id}: no colour ${dye.mat}.${dye.name}`); }
        if ((opt.over || []).includes(base)) entry.z = 34; // over the legs, under the shirt's hem
        if (entry.art === 'wings') entry.channels = [{ use: part, material: 'cloth', from: palettes('cloth').base }];
        if (entry.art === 'straw') entry.channels = [{ use: part, material: 'cloth', from: palettes('cloth').base }]; // the ribbon
        if (chosen && !(def.json.variants || []).includes(chosen)) problems.push(`${part}/${opt.id}: ${base} has no variant ${chosen}`);
        const variant = chosen || (def.json.variants ? def.json.variants[0] : null);
        if (l.custom_animation) {
          // weapon art drawn only for one oversize motion
          const rel = resolveCustom(l[body], variant); if (rel) entry.custom[l.custom_animation] = rel;
        } else {
          const all = [...MOTIONS, ...WALKS];
          const anims = new Set(['walk', 'spellcast', 'hurt', GUNPLAY.arm[0], ...all.filter(m => !CUSTOM[m]), ...all.filter(m => CUSTOM[m]).flatMap(m => CUSTOM[m].frames.flat().map(t => t.split('-')[0].split(',')[0]))]);
          for (const a of anims) { const rel = resolve(l[body], a, variant) || ({ backslash: 1, halfslash: 1 }[a] && resolve(l[body], 'slash', variant)); if (rel) entry.std[a] = rel; }
        }
        for (const rel of [...Object.values(entry.std), ...Object.values(entry.custom)]) credited(def, rel);
        layerPlan.push(entry);
      }
    }
    // a second way drawn here (reverse grip, twirl): the weapon's own layers make the blade; the front one carries it
    const alt = part === 'weapon' && altOf(opt);
    if (alt && HOLD[alt.motion]) {
      const own = layerPlan.slice(first).filter(l => !l.ref.startsWith('shield_'));
      own.forEach(l => { l.own = true; });
      const carrier = own.reduce((m, l) => (l.z > m.z ? l : m));
      carrier.carry = alt.motion; carrier.carryFrom = own;
    }
  }
}
if (PLAN) {
  console.log(`${layerPlan.length} layers, motions: ${MOTIONS.join(', ')}; ${needed.size} PNGs needed`);
  fs.writeFileSync(path.join(LPC, '.lpc-kit-needed.txt'), [...needed].join('\n') + '\n');
  if (problems.length) { console.log('\nPROBLEMS:\n' + [...new Set(problems)].join('\n')); process.exitCode = 1; }
  return;
}
if (problems.length) { console.error([...new Set(problems)].join('\n')); process.exit(1); }

// ── compose one layer's clip (as composeClip in tools/build_lpc.js, for a single layer) ──
const cache = new Map();
const load = rel => { if (!cache.has(rel)) cache.set(rel, decodePNG(fs.readFileSync(path.join(LPC, 'spritesheets', rel)))); return cache.get(rel); };
function blit(dst, D, src, sx, sy, sw, sh, dx, dy) {
  for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) {
    const ix = sx + x, iy = sy + y;
    if (ix < 0 || iy < 0 || ix >= src.w || iy >= src.h) continue;
    const s = (iy * src.w + ix) * 4, a = src.data[s + 3];
    if (!a || (src.data[s] === 255 && src.data[s + 1] === 44 && src.data[s + 2] === 230)) continue;
    const tx = dx + x, ty = dy + y; if (tx < 0 || ty < 0 || tx >= D || ty >= D) continue;
    const d = (ty * D + tx) * 4; dst[d] = src.data[s]; dst[d + 1] = src.data[s + 1]; dst[d + 2] = src.data[s + 2]; dst[d + 3] = a;
  }
}
// Frame count per motion and direction comes from the body art (every look has a body), so all layers line up.
const bodyRef = Object.fromEntries(KIT.bodies.map(b => [b.id, layerPlan.find(l => l.body === b.id && l.part === 'head')]));
function cells(motion, dir, body) {
  if (CUSTOM[motion]) return CUSTOM[motion].frames[DIRS[dir]].map(t => { const [a, i] = t.split(','); return { anim: a.split('-')[0], index: +i, row: CUSTOM[motion].turns ? DIRS_ORDER.indexOf(a.split('-')[1]) : null }; });
  const any = load(bodyRef[body].std[motion]);
  return Array.from({ length: Math.floor(any.w / 64) }, (_, i) => ({ anim: motion, index: i }));
}
function compose(layer, motion, dir, only, grip) {
  const F = CUSTOM[motion] ? CUSTOM[motion].frameSize : 64;
  let cs = cells(motion, dir, layer.body);
  let at = cs.map((_, i) => i);
  if (only) { cs = only.map(i => cs[i]); at = only.map(i => at[i]); }
  let any = false;
  const frames = cs.map((cell, i) => {
    const built = GREAT[layer.drawn] ? greatArt(layer, motion, cell, at[i], F) : layer.drawn ? tomeArt(layer, motion, cell, at[i])
      : layer.hand ? null
        : FIGHT[motion] ? fightFrame(layer, motion, at[i]) : motion === 'kick' ? kickFrame(layer, at[i]) : GUNPLAY[motion] ? gunFrame(layer, motion, at[i]) : null;
    if (built && built.any && layer.art === 'wings') wings(built.buf, F, layer.channels[0].from);
    if (built && built.any && layer.art === 'coral') coral(built.buf, F, layer.channels[0].from, 1);
    if (built) { any = any || built.any; return dir === 'right' ? built.buf : mirrored(built.buf, F); }
    const buf = new Uint8ClampedArray(F * F * 4);
    const polearmHold = POLEARMS.includes(layer.art) &&
      (motion === 'walk' || motion === 'walk_128' || motion === weaponMotion[layer.option] || motion === 'twirl');
    if (polearmHold) {
      if (!layer.carry) return buf;
      drawHeldPolearm(buf, F, layer, polearmHands(motion, cell, at[i]));
      any = true;
      return dir === 'right' ? buf : mirrored(buf, F);
    }
    // a single weapon held another way: the front layer draws the whole weapon in the far hand, its other layers stay empty
    if (layer.own && (HOLD[motion] || grip)) {
      if (layer.carry !== (HOLD[motion] ? motion : grip)) return buf;
      const H = HOLD[layer.carry], n = at[i], pose = HOLD[motion] ? [...DUAL.attack[n].far.slice(0, 2), H.angles[n], H.len[n]] : H.walk[n];
      any = true; drawBlade(buf, F, layer, pose, HOLD[motion] ? H.streak[n] ?? null : null);
      return dir === 'right' ? buf : mirrored(buf, F);
    }
    // The source shield has no art for some cast and shoot poses borrowed by these attacks.
    // Carry the shield with the near fist throughout, keeping its body-relative layers.
    if (HOLD[motion] && layer.ref?.startsWith('shield_') && layer.std.walk) {
      const heater = layer.option === 'knight' && layer.std.slash;
      const src = load(heater || layer.std.walk), pad = (F - 64) / 2;
      // The heater is edge-on while walking. Use its raised guard during the swing.
      const [x, y] = DUAL.attack[at[i]].near, [guardX, guardY] = heater ? DUAL.attack[0].near : DUAL.walk.near[0];
      blit(buf, F, src, heater ? 64 : 0, DIRS[dir] * 64, 64, 64,
        pad + Math.round((x - guardX) * (dir === 'right' ? 1 : -1)), pad + Math.round(y - guardY));
      any = true;
      return buf;
    }
    const row = cell.row == null ? DIRS[dir] : cell.row, face_ = cell.row == null ? dir : ['back', 'left', 'front', 'right'][row], front = motion === 'hurt' || face_ === 'front';
    if (layer.hand) {
      const set = COMBOS[motion] || (grip === 'forward' ? WHIRL : DUAL), step = COMBOS[motion] ? set.attack[at[i]] : null;
      if (step && step.facing) { any = true; drawSpin(buf, F, layer, step); return dir === 'right' ? buf : mirrored(buf, F); }
      const pose = step ? step[layer.hand] : motion === 'walk_128' && set.walk[layer.hand][at[i]];
      if (!pose) return buf;
      any = true;
      if (layer.gun) { // Sword & pistol: the pistol in the near hand, a flash on the shot
        const pad = (F - 64) / 2, x = Math.round(pose[0] + pad), y = Math.round(pose[1] + pad), deg = step ? GUNSWORD.pistol[at[i]] : GUNSWORD.walk;
        drawPistol(buf, F, x, y, deg, false);
        if (step && GUNSWORD.fire.includes(at[i])) { const [mx, my] = muzzleOf(x, y, deg); drawBits(buf, F, mx, my, 0, false, FLASH); }
        return dir === 'right' ? buf : mirrored(buf, F);
      }
      drawBlade(buf, F, layer, pose, step && step.streak && step.streak[0] === layer.hand ? step.streak[1] : null);
      return dir === 'right' ? buf : mirrored(buf, F);
    }
    if (layer.custom[motion]) { const src = load(layer.custom[motion]); blit(buf, F, src, at[i] * F, DIRS[dir] * F, F, F, 0, 0); any = true; }
    else if (!Object.keys(layer.custom).length) {
      const rel = layer.std[cell.anim];
      if (rel) { const src = load(rel), sy = src.h <= 64 ? 0 : row, off = (F - 64) / 2, col = Math.min(cell.index, Math.floor(src.w / 64) - 1); blit(buf, F, src, col * 64, sy * 64, 64, 64, off, off); any = true; }
    }
    if (layer.art === 'straw') strawHat(buf, F, layer.channels[0].from);
    if (layer.art === 'ninja' && face_ !== 'back') ninjaPlate(buf, F, face_, front);
    if (layer.art === 'goggles' && face_ !== 'back') goggles(buf, F, face_, front);
    if (layer.art === 'cap') cap(buf, F, face_, front);
    if (layer.art === 'scythe' && any) {
      const whole = new Uint8ClampedArray(F * F * 4);
      for (const l of layerPlan) if (l.body === layer.body && l.part === layer.part && l.option === layer.option && l.custom[motion]) blit(whole, F, load(l.custom[motion]), at[i] * F, DIRS[dir] * F, F, F, 0, 0);
      scythe(buf, F, whole, dir, layer.z > 100);
    }
    if (POLEARMS.includes(layer.art) && layer.art !== 'scythe' && any) {
      const whole = new Uint8ClampedArray(F * F * 4);
      for (const l of layerPlan) {
        if (l.body !== layer.body || l.part !== layer.part || l.option !== layer.option) continue;
        if (l.custom[motion]) blit(whole, F, load(l.custom[motion]), at[i] * F, DIRS[dir] * F, F, F, 0, 0);
        else if (!Object.keys(l.custom).length && l.std[cell.anim]) { const src = load(l.std[cell.anim]), sy = src.h <= 64 ? 0 : row, off = (F - 64) / 2; blit(whole, F, src, Math.min(cell.index, Math.floor(src.w / 64) - 1) * 64, sy * 64, 64, 64, off, off); }
      }
      polearm(buf, F, whole, face_ === 'front' || face_ === 'back' ? 'right' : face_, layer.z > 100, layer.art);
    }
    if (layer.art === 'axe' && any) {
      const whole = new Uint8ClampedArray(F * F * 4);
      for (const l of layerPlan) {
        if (l.body !== layer.body || l.part !== layer.part || l.option !== layer.option || l.ref !== layer.ref) continue;
        if (l.custom[motion]) blit(whole, F, load(l.custom[motion]), at[i] * F, DIRS[dir] * F, F, F, 0, 0);
        else if (!Object.keys(l.custom).length) { const rel = l.std[cell.anim]; if (rel) { const src = load(rel), sy = src.h <= 64 ? 0 : row, off = (F - 64) / 2; blit(whole, F, src, Math.min(cell.index, Math.floor(src.w / 64) - 1) * 64, sy * 64, 64, 64, off, off); } }
      }
      const body = layerPlan.find(l => l.body === layer.body && l.part === 'base'), rel = body && body.std[cell.anim], bodyA = new Uint8Array(F * F);
      if (rel) { const tmp = new Uint8ClampedArray(F * F * 4), src = load(rel), sy = src.h <= 64 ? 0 : row, off = (F - 64) / 2; blit(tmp, F, src, Math.min(cell.index, Math.floor(src.w / 64) - 1) * 64, sy * 64, 64, 64, off, off); for (let k = 0; k < F * F; k++) bodyA[k] = tmp[k * 4 + 3] ? 1 : 0; }
      axe(buf, F, whole, face_, null, rel ? bodyA : null);
    }
    if (layer.art === 'wings') wings(buf, F, layer.channels[0].from);
    if (layer.art === 'coral') coral(buf, F, layer.channels[0].from, face_ === 'right' ? 1 : face_ === 'left' ? -1 : 0);
    if (layer.art === 'checker') checker(buf, F);
    if ((layer.art === 'pistol' || layer.art === 'twinpistol') && any) {
      // only the slingshot's front layer becomes the pistol; its back layer (the far hand) is left empty
      if (layer.z <= 100) { buf.fill(0); any = false; }
      else {
        const sling = buf.slice(), body = layerPlan.find(l => l.body === layer.body && l.part === 'base'), rel = body && body.std[cell.anim], bodyA = new Uint8Array(F * F);
        if (rel) { const tmp = new Uint8ClampedArray(F * F * 4), src = load(rel), sy = src.h <= 64 ? 0 : row, off = (F - 64) / 2; blit(tmp, F, src, Math.min(cell.index, Math.floor(src.w / 64) - 1) * 64, sy * 64, 64, 64, off, off); for (let k = 0; k < F * F; k++) bodyA[k] = tmp[k * 4 + 3] ? 1 : 0; }
        pistolArt(buf, F, sling, bodyA, face_, cell.anim, cell.index, layer.art === 'twinpistol');
      }
    }
    if (FACES.includes(layer.art) && any) face(layer.art, buf, F, face_, front, layer.channels[0].from, palettes('eye').base);
    return buf;
  });
  return { F, frames, any };
}
function pack(rows) {
  const W = Math.max(...rows.map(r => r.F * r.frames.length)), H = rows.reduce((a, r) => a + r.F, 0), img = new Uint8ClampedArray(W * H * 4);
  let y = 0;
  for (const r of rows) { r.frames.forEach((fr, i) => { for (let yy = 0; yy < r.F; yy++) img.set(fr.subarray(yy * r.F * 4, (yy + 1) * r.F * 4), ((y + yy) * W + i * r.F) * 4); }); y += r.F; }
  return { W, H, img };
}

// ── write ───────────────────────────────────────────────────────────────
const OUT = path.join(ROOT, 'assets/lpc/kit');
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const layout = { attack: {} };
const catalog = {};
let bytes = 0, files = 0;
for (const L of layerPlan) {
  const name = `${L.body}-${L.part}-${L.assetId}-${L.k}`, rec = { z: L.z, channels: L.channels, sheets: {}, ...(L.own && { own: true }) };
  const opt = L.part === 'weapon' ? KIT.parts.weapon.find(o => o.id === L.option) : null, alt = opt && altOf(opt);
  const write = (file, rows) => { const p = pack(rows), png = encodePNG(p.W, p.H, p.img); fs.writeFileSync(path.join(ROOT, file), png); bytes += png.length; files++; return file; };
  // common + walk groups (weapons only for their own walk motion)
  for (const [group, clips] of Object.entries(GROUPS)) {
    if (L.hand && group === 'common') continue; // casting and falling are drawn empty-handed
    if (L.part === 'weapon' && group.startsWith('walk_') && group !== 'walk_' + weaponWalk[L.option]) continue;
    // the reverse grip walks with the blade held back (drawn by its front layer; the builder hides the weapon's other layers)
    if (L.carry === 'reverse' && group.startsWith('walk_')) {
      const rr = Object.values(clips).flatMap(c => ['left', 'right'].map(dir => compose(L, c.motion, dir, c.only, 'reverse')));
      rec.sheets[`${group}_reverse`] = write(`assets/lpc/kit/${name}-${group}_reverse.png`, rr);
    }
    const rows = [];
    for (const [clip, c] of Object.entries(clips)) for (const dir of ['left', 'right']) {
      const r = compose(L, c.motion, dir, c.only); rows.push({ ...r, clip, dir });
      ((layout[group] = layout[group] || {})[clip] = layout[group][clip] || {})[dir] = { n: r.frames.length, f: r.F };
    }
    if (!rows.some(r => r.any)) continue;
    rec.sheets[group] = write(`assets/lpc/kit/${name}-${group}.png`, rows);
    // the same walk with the weapons held the other way; the body's art is shared
    if (L.hand) for (const grip of gripsOf(opt).filter(g => g.motion === 'whirl').map(g => g.id)) {
      rec.sheets[`${group}_${grip}`] = write(`assets/lpc/kit/${name}-${group}_${grip}.png`, Object.values(clips).flatMap(c => ['left', 'right'].map(dir => compose(L, c.motion, dir, c.only, grip))));
    }
  }
  // attack clips: weapons only for their own motions; everything else for every motion the body draws
  const motions = L.hand ? gripsOf(opt).map(g => g.motion) : L.part === 'weapon' ? [...new Set([weaponMotion[L.option], ...(alt && alt.motion ? [alt.motion] : [])])] : MOTIONS;
  for (const m of motions) {
    const rr = ['left', 'right'].map(dir => ({ ...compose(L, m, dir), dir }));
    layout.attack[m] = { left: { n: rr[0].frames.length, f: rr[0].F }, right: { n: rr[1].frames.length, f: rr[1].F } };
    if (!rr.some(r => r.any)) continue;
    rec.sheets[m] = write(`assets/lpc/kit/${name}-${m}.png`, rr);
  }
  ((catalog[L.body] = catalog[L.body] || {})[L.part] = catalog[L.body][L.part] || {})[L.option] = (catalog[L.body][L.part][L.option] || []).concat([rec]);
}
const swatches = {};
for (const [m, names] of Object.entries(KIT.swatches)) { const P = palettes(m); swatches[m] = Object.fromEntries(names.map(n => [n, P.all[n] || KIT.extra[m][n]])); }
const options = Object.fromEntries(Object.entries(KIT.parts).map(([part, opts]) => [part, opts.map(o => ({ id: o.id, label: o.label, ...(o.skin && { skin: o.skin }), ...(o.fit && { fit: o.fit }), ...(o.style && { style: o.style }), ...(o.tint && { tint: o.tint }), ...(o.shield && { shield: o.shield }), ...(o.offhand && { dual: true }), ...(o.guns && { guns: o.guns }) }))]));
// which colour pickers each part offers (the material of its first recolourable layer)
const materials = {};
for (const L of layerPlan) for (const c of L.channels) if (c.use === L.part) materials[L.part] = materials[L.part] || {}, materials[L.part][L.option] = c.material;
const data = { bodies: KIT.bodies, builds: KIT.builds, heights: KIT.heights, options, materials, layout, motions: weaponMotion, walks: weaponWalk, swatches, grips: KIT.grips.filter(g => !g.only), styles: STYLES, pieces: KIT.pieces, defaults: KIT.defaults, layers: catalog };
fs.writeFileSync(path.join(ROOT, 'js/lpc_kit_data.js'), '/* Generated by tools/build_lpc_kit.js from tools/lpc_kit.js (LPC art, see assets/lpc/kit/CREDITS.csv). Do not edit by hand. */\n' +
  `(function (root) { root.AVLpcKit = ${JSON.stringify(data)}; })(typeof window !== 'undefined' ? window : globalThis);\n`);
const csv = ['file,definition,licence_used,all_licences,authors,urls'];
for (const [rel, l] of [...credits].sort()) {
  const used = l.credit.licenses.find(x => SAFE.test(x));
  csv.push([rel, l.def.file, used, l.credit.licenses.join(' / '), l.credit.authors.join(' / '), (l.credit.urls || []).join(' ')].map(v => `"${String(v).replace(/"/g, '""')}"`).join(','));
}
fs.writeFileSync(path.join(OUT, 'CREDITS.csv'), csv.join('\n') + '\n');
const authors = [...new Set([...credits.values()].flatMap(l => l.credit.authors))].sort((a, b) => a.localeCompare(b));
fs.writeFileSync(path.join(OUT, 'AUTHORS.txt'), authors.join('\n') + '\n');
console.log(`${layerPlan.length} layers -> ${files} sheets, ${(bytes / 1024).toFixed(0)} KB; motions ${MOTIONS.join(', ')}; ${credits.size} source PNGs credited`);
