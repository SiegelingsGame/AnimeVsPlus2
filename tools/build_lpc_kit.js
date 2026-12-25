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
 * LPC has no dual-wield art and no straw hat, so this build makes them: OFFHAND copies a weapon into the second hand
 * (and the matching forearm, exported as the `arms` layers), and STRAW repaints the kettle helm as a straw hat.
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
const DIRS = { left: 1, right: 3 };
const ATTACK_PRIORITY = ['slash_128', 'slash_oversize', 'thrust_oversize', 'slash_reverse_oversize', 'shoot', 'slash', 'thrust'];
const CUSTOM = (() => {
  const src = fs.readFileSync(path.join(LPC, 'sources/custom-animations.ts'), 'utf8');
  const body = src.slice(src.indexOf('{', src.indexOf('const customAnimations')), src.indexOf('\n};', src.indexOf('const customAnimations')) + 2);
  return Function('return (' + body + ')')();
})();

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
/* The second hand. LPC's side views only ever swing the near arm, so the far hand reuses that art behind the body:
 * half a stride out of step while walking, raised a little when standing, and `lag` frames late in the swing, so two blades fan out one after the other.
 * dx is towards the way the fighter faces; `arm` is the box (in the 64px cell, facing right) holding the forearm. */
const OFFHAND = { z: 6, idle: { from: 3, dx: 4, dy: -2 }, walk: { dx: 3, dy: -1 }, attack: { dx: 4, dy: -4, lag: 1 }, arm: { x0: 34, y0: 30, y1: 47 } };
function offFrame(motion, i, n) {
  if (motion.startsWith('walk')) return i === 0 ? { ...OFFHAND.idle } : { from: (i - 1 + (n - 1) / 2) % (n - 1) + 1, ...OFFHAND.walk };
  return { from: Math.max(0, i - OFFHAND.attack.lag), ...OFFHAND.attack };
}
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
    const panel = v >= 30 && h > 0.2 && h < 0.6 && q > (front ? 0.5 : 0.68) && q < (front ? 2 : 0.97);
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
/** Weave black squares into one frame of an open coat; the other squares keep the colour picker's ramp. */
function checker(buf, F) {
  for (let y = 0; y < F; y++) for (let x = 0; x < F; x++) {
    const i = (y * F + x) * 4, v = (buf[i] * 3 + buf[i + 1] * 6 + buf[i + 2]) / 10;
    if (buf[i + 3] === 255 && v > 40 && ((x >> 2) + (y >> 2)) % 2) { const c = 14 + Math.round(v / 9); buf[i] = c; buf[i + 1] = c + 2; buf[i + 2] = c + 6; }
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
  if (!w.items.length) { weaponMotion[w.id] = w.motion; weaponWalk[w.id] = 'walk'; continue; }
  const def = defs[itemOf(w.items[0]).base], anims = (def && def.json.animations) || [];
  weaponMotion[w.id] = ATTACK_PRIORITY.find(a => anims.includes(a)) || (anims.includes('spellcast') ? 'spellcast' : 'slash');
  // weapons with oversize walk art hold their pose in 128px walk frames (as tools/build_lpc.js clipsFor)
  weaponWalk[w.id] = anims.includes('walk_128') ? 'walk_128' : 'walk';
}
const MOTIONS = [...new Set(Object.values(weaponMotion))], WALKS = [...new Set(Object.values(weaponWalk))];
// Sheet groups: common (cast + ko), walk_<motion> (idle + move) and the attack motions.
const GROUPS = { common: { cast: { motion: 'spellcast' }, ko: { motion: 'hurt' } } };
for (const w of WALKS) GROUPS['walk_' + w] = { idle: { motion: w, only: [0] }, move: { motion: w } };
const layerPlan = []; // {body, part, option, k, z, def, files: {anim: rel} | custom, channels}
for (const body of KIT.bodies.map(b => b.id)) {
  for (const [part, options] of Object.entries(KIT.parts)) for (const opt of options) {
    const items = Array.isArray(opt.items) ? opt.items : opt.items[body] || [];
    let k = 0;
    for (const { ref, off } of [...items.map(ref => ({ ref })), ...(opt.offhand || []).map(ref => ({ ref, off: true }))]) {
      const { base, variant: chosen, material, dye } = itemOf(ref);
      const def = defs[base];
      if (!def) { problems.push(`${part}/${opt.id}: unknown definition ${base}`); continue; }
      const layers = Object.keys(def.json).filter(x => /^layer_\d+$/.test(x)).map(x => def.json[x]).filter(l => l[body]);
      if (!layers.length) problems.push(`${part}/${opt.id}: ${base} has no ${body} art`);
      for (const l of layers) {
        const entry = { body, part, option: opt.id, assetId: opt.assetId || opt.id, k: k++, z: l.zPos == null ? 100 : l.zPos, def, ref: base, off: !!off, art: (opt.art || {})[base], std: {}, custom: {}, channels: channelsFor(def, part) };
        if (material) entry.channels = [{ use: part, material, from: chosen || entry.art === 'cap' ? palettes(material).base : entry.channels[0].from }];
        if (dye) { entry.channels = entry.channels.map(c => ({ use: 'fixed', material: dye.mat, from: c.from, to: palettes(dye.mat).all[dye.name] })); if (!entry.channels.every(c => c.to)) problems.push(`${part}/${opt.id}: no colour ${dye.mat}.${dye.name}`); }
        if (off) entry.z = OFFHAND.z + (entry.z < 100 ? 0 : 0.2); // both halves of the second weapon go behind the body
        if ((opt.over || []).includes(base)) entry.z = 34; // over the legs, under the shirt's hem
        if (entry.art === 'straw') entry.channels = [{ use: part, material: 'cloth', from: palettes('cloth').base }]; // the ribbon
        if (chosen && !(def.json.variants || []).includes(chosen)) problems.push(`${part}/${opt.id}: ${base} has no variant ${chosen}`);
        const variant = chosen || (def.json.variants ? def.json.variants[0] : null);
        if (l.custom_animation) {
          // weapon art drawn only for one oversize motion
          const rel = resolveCustom(l[body], variant); if (rel) entry.custom[l.custom_animation] = rel;
        } else {
          const all = [...MOTIONS, ...WALKS];
          const anims = new Set(['walk', 'spellcast', 'hurt', ...all.filter(m => !CUSTOM[m]), ...all.filter(m => CUSTOM[m]).flatMap(m => CUSTOM[m].frames.flat().map(t => t.split('-')[0].split(',')[0]))]);
          for (const a of anims) { const rel = resolve(l[body], a, variant) || ({ backslash: 1, halfslash: 1 }[a] && resolve(l[body], 'slash', variant)); if (rel) entry.std[a] = rel; }
        }
        for (const rel of [...Object.values(entry.std), ...Object.values(entry.custom)]) {
          needed.add('spritesheets/' + rel);
          const c = creditFor(def, rel);
          if (!c) problems.push(`${rel}: no credit entry`);
          else if (!(c.licenses || []).some(x => SAFE.test(x))) problems.push(`${rel}: licence ${c.licenses.join('/')} not allowed`);
          else credits.set(rel, { def, credit: c });
        }
        layerPlan.push(entry);
      }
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
  if (CUSTOM[motion]) return CUSTOM[motion].frames[DIRS[dir]].map(t => { const [a, i] = t.split(','); return { anim: a.split('-')[0], index: +i }; });
  const any = load(bodyRef[body].std[motion]);
  return Array.from({ length: Math.floor(any.w / 64) }, (_, i) => ({ anim: motion, index: i }));
}
function compose(layer, motion, dir, only, arm) {
  const F = CUSTOM[motion] ? CUSTOM[motion].frameSize : 64;
  let cs = cells(motion, dir, layer.body);
  const off = layer.off || arm ? cs.map((_, i) => offFrame(motion, i, cs.length)) : null;
  let at = cs.map((_, i) => i);
  if (off) { at = off.map(o => o.from); cs = at.map(i => cs[i]); }
  if (only) { cs = only.map(i => cs[i]); at = only.map(i => at[i]); }
  let any = false;
  const frames = cs.map((cell, i) => {
    let buf = new Uint8ClampedArray(F * F * 4);
    if (layer.custom[motion]) { const src = load(layer.custom[motion]); blit(buf, F, src, at[i] * F, DIRS[dir] * F, F, F, 0, 0); any = true; }
    else if (!Object.keys(layer.custom).length) {
      const rel = layer.std[cell.anim];
      if (rel) { const src = load(rel), row = src.h <= 64 ? 0 : DIRS[dir], off = (F - 64) / 2, col = Math.min(cell.index, Math.floor(src.w / 64) - 1); blit(buf, F, src, col * 64, row * 64, 64, 64, off, off); any = true; }
    }
    if (layer.art === 'straw') strawHat(buf, F, layer.channels[0].from);
    if (layer.art === 'ninja') ninjaPlate(buf, F, dir, motion === 'hurt');
    if (layer.art === 'goggles') goggles(buf, F, dir, motion === 'hurt');
    if (layer.art === 'cap') cap(buf, F, dir, motion === 'hurt');
    if (layer.art === 'scythe' && any) {
      const whole = new Uint8ClampedArray(F * F * 4);
      for (const l of layerPlan) if (l.body === layer.body && l.part === layer.part && l.option === layer.option && l.custom[motion]) blit(whole, F, load(l.custom[motion]), at[i] * F, DIRS[dir] * F, F, F, 0, 0);
      scythe(buf, F, whole, dir, layer.z > 100);
    }
    if (layer.art === 'checker') checker(buf, F);
    if (arm) keepArm(buf, F, dir);
    if (off) { const o = off[only ? only[i] : i]; buf = shifted(buf, F, dir === 'right' ? o.dx : -o.dx, o.dy); }
    return buf;
  });
  return { F, frames, any };
}
function shifted(buf, F, dx, dy) { const out = new Uint8ClampedArray(buf.length); blit(out, F, { w: F, h: F, data: buf }, 0, 0, F, F, dx, dy); return out; }
/** Leave only the reaching forearm of a body or sleeve frame (OFFHAND.arm, mirrored when facing left). */
function keepArm(buf, F, dir) {
  const pad = (F - 64) / 2, a = OFFHAND.arm;
  for (let y = 0; y < F; y++) for (let x = 0; x < F; x++) {
    const cx = dir === 'right' ? x - pad : 63 - (x - pad), cy = y - pad;
    if (cx < a.x0 || cy < a.y0 || cy > a.y1) buf[(y * F + x) * 4 + 3] = 0;
  }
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
  const name = `${L.body}-${L.part}-${L.assetId}-${L.k}`, rec = { z: L.z, channels: L.channels, sheets: {} };
  // common + walk groups (weapons only for their own walk motion)
  for (const [group, clips] of Object.entries(GROUPS)) {
    if (L.off && group === 'common') continue; // casting and falling are drawn empty-handed
    if (L.part === 'weapon' && group.startsWith('walk_') && group !== 'walk_' + weaponWalk[L.option]) continue;
    const rows = [];
    for (const [clip, c] of Object.entries(clips)) for (const dir of ['left', 'right']) {
      const r = compose(L, c.motion, dir, c.only); rows.push({ ...r, clip, dir });
      ((layout[group] = layout[group] || {})[clip] = layout[group][clip] || {})[dir] = { n: r.frames.length, f: r.F };
    }
    if (!rows.some(r => r.any)) continue;
    const p = pack(rows), png = encodePNG(p.W, p.H, p.img);
    fs.writeFileSync(path.join(OUT, `${name}-${group}.png`), png); bytes += png.length; files++;
    rec.sheets[group] = `assets/lpc/kit/${name}-${group}.png`;
  }
  // attack clips: weapons only for their own motion; everything else for every weapon motion
  const motions = L.part === 'weapon' ? [weaponMotion[L.option]] : MOTIONS;
  for (const m of motions) {
    const rr = ['left', 'right'].map(dir => ({ ...compose(L, m, dir), dir }));
    layout.attack[m] = { left: { n: rr[0].frames.length, f: rr[0].F }, right: { n: rr[1].frames.length, f: rr[1].F } };
    if (!rr.some(r => r.any)) continue;
    const p = pack(rr), png = encodePNG(p.W, p.H, p.img);
    fs.writeFileSync(path.join(OUT, `${name}-${m}.png`), png); bytes += png.length; files++;
    rec.sheets[m] = `assets/lpc/kit/${name}-${m}.png`;
  }
  ((catalog[L.body] = catalog[L.body] || {})[L.part] = catalog[L.body][L.part] || {})[L.option] = (catalog[L.body][L.part][L.option] || []).concat([rec]);
}
// the second hand's forearm, for each skin and sleeve, in the swings of the dual weapons
const arms = {}, dualMotions = [...new Set(KIT.parts.weapon.filter(w => w.offhand).map(w => weaponMotion[w.id]))];
for (const L of layerPlan) {
  if (!(L.part === 'base' && L.z >= 10) && L.part !== 'hands' && !(L.part === 'torso' && /^torso\/(shirts|armour|torso_chainmail)/.test(L.def.file))) continue; // no skirts, belts or trims
  const rec = { z: OFFHAND.z + (L.part === 'base' ? 0.1 : L.part === 'torso' ? 0.11 + L.k / 100 : 0.17), channels: L.channels, sheets: {} };
  for (const m of dualMotions) {
    const rr = ['left', 'right'].map(dir => compose(L, m, dir, null, true)), p = pack(rr), png = encodePNG(p.W, p.H, p.img), f = `assets/lpc/kit/${L.body}-arm-${L.option}-${L.k}-${m}.png`;
    fs.writeFileSync(path.join(ROOT, f), png); bytes += png.length; files++;
    rec.sheets[m] = f;
  }
  const by = (arms[L.body] = arms[L.body] || {}); (by[L.option] = by[L.option] || []).push(rec);
}
const swatches = {};
for (const [m, names] of Object.entries(KIT.swatches)) { const P = palettes(m); swatches[m] = Object.fromEntries(names.map(n => [n, P.all[n]])); }
const options = Object.fromEntries(Object.entries(KIT.parts).map(([part, opts]) => [part, opts.map(o => ({ id: o.id, label: o.label, ...(o.fit && { fit: o.fit }), ...(o.style && { style: o.style }), ...(o.tint && { tint: o.tint }), ...(o.shield && { shield: o.shield }), ...(o.offhand && { dual: true }) }))]));
// which colour pickers each part offers (the material of its first recolourable layer)
const materials = {};
for (const L of layerPlan) for (const c of L.channels) if (c.use === L.part) materials[L.part] = materials[L.part] || {}, materials[L.part][L.option] = c.material;
const data = { bodies: KIT.bodies, options, materials, layout, motions: weaponMotion, walks: weaponWalk, swatches, presets: KIT.presets, defaults: KIT.defaults, layers: catalog, arms };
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
