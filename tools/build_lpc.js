#!/usr/bin/env node
/*
 * Compose LPC (Liberated Pixel Cup) character sheets for the 10 classes in tools/lpc_classes.js.
 *
 *   node tools/build_lpc.js <lpc-checkout> --plan        # resolve layers + licences, list the PNGs needed
 *   node tools/build_lpc.js <lpc-checkout>               # compose assets/lpc/*.png + js/lpc_data.js + credits
 *
 * <lpc-checkout> is a clone of github.com/LiberatedPixelCup/Universal-LPC-Spritesheet-Character-Generator.
 * Licence rule: every source PNG must have a credit offering CC0, OGA-BY or CC-BY (any version); a layer
 * that only offers CC-BY-SA / GPL fails the build instead of shipping. Credits are written to
 * assets/lpc/CREDITS.csv and summarised in assets/ATTRIBUTION.md.
 *
 * Output per class/weapon: one sheet holding the clips idle, move, attack, cast, ko and gun (the shoot motion without the
 * weapon, for drawn pistols) facing left and right.
 * Each weapon picks its own attack motion from the animations it supports (oversize swings first).
 * Godot: the sheet + js/lpc_data.js records import as SpriteFrames (one animation per clip/direction).
 */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.dirname(__dirname);
const { encodePNG, decodePNG } = require(path.join(ROOT, 'pixelforge/cli.js'));
// Base classes (hand-written loadouts) + the 30 subclasses (derived from tools/subclass_sprites.js)
// + the 90 Lv 4 specialities (subclass looks re-coloured for their Ultimate, with auras: tools/lpc_specialities.js).
const CLASSES = Object.assign({}, require('./lpc_classes.js'), require('./lpc_subclasses.js'), require('./lpc_specialities.js'));

const LPC = path.resolve(process.argv[2] || '');
const PLAN = process.argv.includes('--plan');
if (!fs.existsSync(path.join(LPC, 'sheet_definitions'))) { console.error('usage: node tools/build_lpc.js <lpc-checkout> [--plan]'); process.exit(1); }

const SAFE = /^(CC0|OGA-BY[ -]\d(\.\d)?\+?|CC-BY( \d(\.\d)?\+?)?)$/;
// Source rows are n, w, s, e; the battle view only needs side-on frames.
const DIRS = { left: 1, right: 3 }, DIR_LETTER = { left: 'w', right: 'e' };
// Attack motion per weapon: the first animation the weapon supports, oversize swings first.
const ATTACK_PRIORITY = ['slash_128', 'slash_oversize', 'thrust_oversize', 'slash_reverse_oversize', 'shoot', 'slash', 'thrust'];

// The generator's custom (oversize) animations: frame size + which body frame each cell shows.
const CUSTOM = (() => {
  const src = fs.readFileSync(path.join(LPC, 'sources/custom-animations.ts'), 'utf8');
  const body = src.slice(src.indexOf('{', src.indexOf('const customAnimations')), src.indexOf('\n};', src.indexOf('const customAnimations')) + 2);
  return Function('return (' + body + ')')();
})();

// ── sheet definitions + palettes ────────────────────────────────────────
const defs = {};
(function walk(d) {
  for (const f of fs.readdirSync(d)) {
    const p = path.join(d, f);
    if (fs.statSync(p).isDirectory()) walk(p);
    else if (f.endsWith('.json') && !f.startsWith('meta_')) defs[f.replace(/\.json$/, '')] = { file: path.relative(path.join(LPC, 'sheet_definitions'), p), json: JSON.parse(fs.readFileSync(p, 'utf8')) };
  }
})(path.join(LPC, 'sheet_definitions'));
const findDef = ref => defs[path.basename(ref).replace(/\.json$/, '')];
function palettes(material) {
  const dir = path.join(LPC, 'palette_definitions', material);
  const meta = JSON.parse(fs.readFileSync(path.join(dir, `meta_${material}.json`), 'utf8'));
  const all = {};
  for (const f of fs.readdirSync(dir)) if (!f.startsWith('meta_')) Object.assign(all, JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
  return { base: all[meta.base], all, baseName: meta.base };
}
// Every named colour ramp across all materials, for matching spec hex colours to LPC names.
const NAMED = {};
for (const m of fs.readdirSync(path.join(LPC, 'palette_definitions'))) {
  if (!fs.statSync(path.join(LPC, 'palette_definitions', m)).isDirectory()) continue;
  for (const [name, ramp] of Object.entries(palettes(m).all)) if (Array.isArray(ramp)) (NAMED[m] = NAMED[m] || {})[name] = ramp;
}
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
// Distance from a spec colour to a ramp: its closest step in the ramp's mid-to-light range (where base colours sit).
function rampDist(hex, ramp) {
  const c = rgb(hex);
  return Math.min(...ramp.slice(Math.floor(ramp.length / 3)).map(r => { const d = rgb(r); return (c[0] - d[0]) ** 2 * 0.3 + (c[1] - d[1]) ** 2 * 0.59 + (c[2] - d[2]) ** 2 * 0.11; }));
}
function nearestName(hex, names, material) {
  let best = null, bd = Infinity;
  for (const n of names) {
    const ramp = (material && NAMED[material] && NAMED[material][n]) || Object.values(NAMED).map(m => m[n]).find(Boolean);
    if (!ramp) continue;
    const d = rampDist(hex, ramp);
    if (d < bd) { bd = d; best = n; }
  }
  return best;
}
// Recolour = map the item's base ramp onto the chosen ramp; null when the variant is a separate PNG.
function recolorFor(def, variant) {
  const r = def.json.recolors;
  if (!r || !variant) return null;
  // either { material, base? } or { color_1: {...}, color_2: {...} }; only the primary colour is recoloured
  const rec = r.material ? r : r.color_1;
  if (!rec || !rec.material) return null;
  const P = palettes(rec.material);
  const from = rec.base ? P.all[rec.base.split('.').pop()] : P.base;
  if (!P.all[variant]) return { error: `no ${rec.material} colour "${variant}" (try ${Object.keys(P.all).slice(0, 14).join(', ')})` };
  if (!from) return { error: `unknown base ramp ${rec.base}` };
  return { from, to: P.all[variant], key: `${rec.material}:${variant}` };
}

const fileList = new Set((fs.existsSync(path.join(LPC, '.lpc-files.txt')) ? fs.readFileSync(path.join(LPC, '.lpc-files.txt'), 'utf8') : '').split('\n').filter(Boolean));
const exists = rel => fileList.size ? fileList.has('spritesheets/' + rel) : fs.existsSync(path.join(LPC, 'spritesheets', rel));

// Mirrors searchCredit in the generator: exact path, path.png, or the nearest ancestor folder.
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
// Candidate file layouts used across the LPC tree.
function resolve(base, anim, variant) {
  const b = base.replace(/\/$/, '');
  return [variant && `${b}/${anim}/${variant}.png`, variant && `${b}/${variant}/${anim}.png`, `${b}/${anim}.png`].filter(Boolean).find(exists) || null;
}
function resolveCustom(base, variant) {
  const b = base.replace(/\/$/, '');
  return [variant && `${b}/${variant}.png`, `${b}.png`].filter(Boolean).find(exists) || null;
}

/**
 * Layers for one clip. `motion` is a standard animation ('walk', 'hurt', 'spellcast', 'slash', ...) or a custom
 * one ('slash_128', ...). For custom motions, items that have art for that custom animation use it at its frame
 * size; everything else is drawn from the standard sheets the custom frames point to.
 */
function layersFor(items, bodyType, motion, problems) {
  const out = [];
  for (let [ref, wanted, opts] of items) {
    opts = opts || {};
    const def = findDef(ref);
    if (!def) { problems.push(`unknown definition ${ref}`); continue; }
    // spec hex colours pick the nearest named variant / palette ramp
    if (wanted && wanted[0] === '#') {
      const r = def.json.recolors, rec = r && (r.material ? r : r.color_1);
      wanted = def.json.variants ? nearestName(wanted, def.json.variants, null) : rec && rec.material ? nearestName(wanted, Object.keys(NAMED[rec.material] || {}), rec.material) : null;
    }
    const fileVariant = def.json.variants ? (wanted && def.json.variants.includes(wanted) ? wanted : def.json.variants[0]) : null;
    if (wanted && def.json.variants && !def.json.variants.includes(wanted)) problems.push(`${ref}: no variant "${wanted}" (has ${def.json.variants.slice(0, 12).join(', ')})`);
    const recolor = def.json.variants ? null : recolorFor(def, wanted);
    if (recolor && recolor.error) { problems.push(`${ref}: ${recolor.error}`); continue; }
    if (wanted && !def.json.variants && !recolor) problems.push(`${ref}: colour "${wanted}" ignored (item has no variants or palette)`);
    const layers = Object.keys(def.json).filter(k => /^layer_\d+$/.test(k)).map(k => def.json[k]).filter(l => l[bodyType]);
    const custom = layers.filter(l => l.custom_animation === motion);
    const pick = custom.length ? custom : layers.filter(l => !l.custom_animation);
    for (const l of pick) {
      const isCustom = !!l.custom_animation;
      const stdAnims = isCustom ? [] : CUSTOM[motion] ? [...new Set(CUSTOM[motion].frames.flat().map(t => t.split('-')[0]))] : [motion];
      // backslash/halfslash are newer LPC motions: pieces without that art reuse their slash frames so they don't vanish
      const FALLBACK = { backslash: 'slash', halfslash: 'slash' };
      const files = isCustom ? { [motion]: resolveCustom(l[bodyType], fileVariant) } : Object.fromEntries(stdAnims.map(a => [a, resolve(l[bodyType], a, fileVariant) || (FALLBACK[a] && resolve(l[bodyType], FALLBACK[a], fileVariant))]));
      if (!Object.values(files).some(Boolean)) continue;
      for (const rel of Object.values(files).filter(Boolean)) {
        const credit = creditFor(def, rel);
        if (!credit) problems.push(`${rel}: no credit entry`);
        else if (!(credit.licenses || []).some(x => SAFE.test(x))) problems.push(`${rel}: licence ${credit.licenses.join('/')} not allowed`);
      }
      out.push({ files, custom: isCustom, z: l.zPos == null ? 100 : l.zPos, frame: isCustom ? CUSTOM[motion].frameSize : 64, def, recolor, ref, tint: opts.tint || null });
    }
  }
  return out.sort((a, b) => a.z - b.z);
}

function loadout(cls, w) {
  const C = CLASSES[cls];
  return [['body/body.json', C.skin || null], [C.head, C.skin || null], ...C.outfit, ...w.layers];
}
function attackMotion(cls, w) {
  if (w.attack) return w.attack;
  if (!w.layers.length) return CLASSES[cls].attack;
  const def = findDef(w.layers[0][0]), anims = def.json.animations || [];
  return ATTACK_PRIORITY.find(a => anims.includes(a)) || CLASSES[cls].attack;
}
// Clips the game plays: idle = standing walk frame (every weapon supports walk), attack = the weapon's own
// motion, cast = spellcast for casters' staves (their attack is the staff thrust), ko = hurt.
function clipsFor(cls, w) {
  const att = attackMotion(cls, w), wdef = w.layers.length && findDef(w.layers[0][0]), anims = (wdef && wdef.json.animations) || [];
  const walk = anims.includes('walk_128') ? 'walk_128' : 'walk';
  return {
    idle: { motion: walk, fps: 2, loop: true, only: [0] },
    // walking frames for run-ups (charge / lunge movement in battle3d)
    move: { motion: walk, fps: 12, loop: true },
    attack: { motion: att, fps: /shoot/.test(att) ? 16 : 12 },
    // designed loadouts say how they cast; hand-written base classes cast with their staff or bare-handed
    cast: { motion: w.cast || (CLASSES[cls].attack === 'spellcast' ? att : 'spellcast'), fps: 10 },
    ko: { motion: 'hurt', fps: 8 },
    // the gun stance: the shoot motion with the weapon (and shield) left out, so a GUN move can put the weapon away and
    // aim a drawn pistol from empty hands (js/attack_styles.js gunPose); appended last, so the rows above keep their place
    gun: { motion: 'shoot', fps: 16, bare: true }
  };
}

// ── plan ────────────────────────────────────────────────────────────────
const plan = [], problems = [], needed = new Set();
for (const cls of Object.keys(CLASSES)) for (const w of CLASSES[cls].weapons) {
  const entry = { id: `${cls}_${w.id}`, cls, weapon: w.id, label: w.label, clips: {} };
  for (const [name, c] of Object.entries(clipsFor(cls, w))) {
    const p = [];
    entry.clips[name] = { ...c, aura: CLASSES[cls].aura || null, layers: layersFor(loadout(cls, c.bare ? { layers: [] } : w), CLASSES[cls].body, c.motion, p) };
    p.forEach(x => problems.push(`${entry.id}/${name}: ${x}`));
    entry.clips[name].layers.forEach(l => Object.values(l.files).filter(Boolean).forEach(f => needed.add('spritesheets/' + f)));
    // every item should show up in the attack clip, or the loadout silently loses a piece
    if (name === 'attack') for (const [ref, , opts] of loadout(cls, w)) if (!(opts && opts.optional) && !entry.clips[name].layers.some(l => l.ref === ref)) problems.push(`${entry.id}/attack: ${path.basename(ref)} has no art for ${c.motion}`);
  }
  plan.push(entry);
}
if (PLAN) {
  for (const e of plan) console.log(e.id.padEnd(22), Object.entries(e.clips).map(([n, c]) => `${n}:${c.motion}(${c.layers.length})`).join(' '));
  console.log(`\n${needed.size} PNGs needed`);
  fs.writeFileSync(path.join(LPC, '.lpc-needed.txt'), [...needed].join('\n') + '\n');
  if (problems.length) { console.log('\nPROBLEMS:\n' + [...new Set(problems)].join('\n')); process.exitCode = 1; }
  return;
}
if (problems.length) { console.error([...new Set(problems)].join('\n')); process.exit(1); }

// ── compose ─────────────────────────────────────────────────────────────
const imgCache = new Map();
function img(rel, recolor, tint) {
  const key = rel + (recolor ? '|' + recolor.key : '') + (tint ? `|${tint.hex}:${tint.amount}` : '');
  if (imgCache.has(key)) return imgCache.get(key);
  const src = decodePNG(fs.readFileSync(path.join(LPC, 'spritesheets', rel)));
  if (recolor) {
    const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
    const pairs = recolor.from.map((f, i) => [hex(f), hex(recolor.to[i] || recolor.to[recolor.to.length - 1])]);
    const d = src.data;
    for (let i = 0; i < d.length; i += 4) {
      if (!d[i + 3]) continue;
      // same ±1 tolerance as the generator's CPU recolor path
      const p = pairs.find(([s]) => Math.abs(d[i] - s[0]) <= 1 && Math.abs(d[i + 1] - s[1]) <= 1 && Math.abs(d[i + 2] - s[2]) <= 1);
      if (p) { d[i] = p[1][0]; d[i + 1] = p[1][1]; d[i + 2] = p[1][2]; }
    }
  }
  if (tint) {
    // elemental weapon tint: keep each pixel's lightness, pull its hue toward the tint colour
    const t = [1, 3, 5].map(i => parseInt(tint.hex.slice(i, i + 2), 16)), d = src.data;
    for (let i = 0; i < d.length; i += 4) {
      if (!d[i + 3]) continue;
      const lum = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255;
      for (let c = 0; c < 3; c++) d[i + c] = Math.round(d[i + c] * (1 - tint.amount) + Math.min(255, t[c] * lum * 1.6) * tint.amount);
    }
  }
  imgCache.set(key, src);
  return src;
}

// Speciality auras, drawn behind the character inside the 64px body box (feet ~y62, head top ~y14).
// Shapes: crown (spikes ringing the head), flares (flames rising beside the body), crescent (arc under the feet).
function auraPixels(aura, frame) {
  const c = [1, 3, 5].map(i => parseInt(aura.color.slice(i, i + 2), 16));
  const shade = k => c.map(v => Math.round(k < 1 ? v * k : v + (255 - v) * (k - 1)));
  const tones = [shade(0.55), shade(1), shade(1.45)], px = [];
  const put = (x, y, tone) => px.push([Math.round(x), Math.round(y), tones[tone]]);
  const flick = frame % 3;
  if (aura.shape === 'crown') {
    for (let k = 0; k < 7; k++) {
      const a = Math.PI * (k / 6), x = 32 + Math.cos(a) * 11, base = 13 + Math.sin(a) * 2, h = 3 + ((k + flick) % 3);
      for (let y = 0; y < h; y++) { put(x, base - y, y === h - 1 ? 2 : 1); if (y < h - 1) put(x + 1, base - y, 0); }
    }
    for (let x = 21; x <= 43; x++) put(x, 13 + Math.round(Math.sin(Math.PI * (x - 21) / 22) * 2), 0);
  } else if (aura.shape === 'flares') {
    for (const side of [-1, 1]) for (let y = 60; y > 20; y--) {
      const k = (60 - y) / 40, wob = Math.round(Math.sin(y * 0.45 + flick * 2 + (side > 0 ? 1.5 : 0)) * 1.5);
      const x = 32 + side * (13 - k * 3) + wob, w = Math.max(0, Math.round(2.5 * (1 - k)));
      if ((y + flick) % 7 === 0 && k > 0.6) continue;
      for (let i = -w; i <= w; i++) put(x + i, y, Math.abs(i) === w ? 0 : k > 0.7 ? 2 : 1);
    }
  } else {
    for (let x = 12; x <= 52; x++) {
      const t = (x - 32) / 20, y = 61 + Math.round(t * t * -3), thick = Math.round(2 * (1 - t * t)) + 1;
      for (let i = 0; i < thick; i++) put(x, y - i + 1, i === 0 ? 0 : (x + flick) % 4 === 0 ? 2 : 1);
    }
  }
  return px;
}
function blit(dst, D, src, sx, sy, sw, sh, dx, dy) {
  for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) {
    const ix = sx + x, iy = sy + y;
    if (ix < 0 || iy < 0 || ix >= src.w || iy >= src.h) continue;
    const s = (iy * src.w + ix) * 4, a = src.data[s + 3];
    if (!a) continue;
    // magenta #FF2CE6 is the generator's mask colour: never draw it
    if (src.data[s] === 255 && src.data[s + 1] === 44 && src.data[s + 2] === 230) continue;
    const tx = dx + x, ty = dy + y;
    if (tx < 0 || ty < 0 || tx >= D || ty >= D) continue;
    const d = (ty * D + tx) * 4, k = a / 255;
    for (let c = 0; c < 3; c++) dst[d + c] = src.data[s + c] * k + dst[d + c] * (1 - k);
    dst[d + 3] = Math.max(dst[d + 3], a);
  }
}
// The frame list for a clip+facing as [{anim, index}] cells (custom motions follow the generator's table).
function cellsFor(motion, dir) {
  if (CUSTOM[motion]) return CUSTOM[motion].frames[DIRS[dir]].map(t => { const [a, i] = t.split(','); return { anim: a.split('-')[0], index: +i }; });
  const any = img(firstStandard(motion));
  return Array.from({ length: Math.floor(any.w / 64) }, (_, i) => ({ anim: motion, index: i }));
}
let currentLayers = null;
function firstStandard(anim) { const l = currentLayers.find(x => !x.custom && x.files[anim]); return l.files[anim]; }
function composeClip(clip, dir) {
  currentLayers = clip.layers;
  const F = CUSTOM[clip.motion] ? CUSTOM[clip.motion].frameSize : 64;
  let cells = cellsFor(clip.motion, dir);
  if (clip.only) cells = clip.only.map(i => cells[i]);
  const frames = cells.map((cell, i) => {
    const buf = new Uint8ClampedArray(F * F * 4);
    if (clip.aura) {
      const off = (F - 64) / 2;
      for (const [x, y, rgb] of auraPixels(clip.aura, i)) {
        const tx = x + off, ty = y + off;
        if (tx < 0 || ty < 0 || tx >= F || ty >= F) continue;
        const d = (ty * F + tx) * 4; buf[d] = rgb[0]; buf[d + 1] = rgb[1]; buf[d + 2] = rgb[2]; buf[d + 3] = 255;
      }
    }
    for (const l of clip.layers) {
      if (l.custom) {
        const src = img(l.files[clip.motion], l.recolor, l.tint), col = clip.only ? clip.only[i] : i;
        blit(buf, F, src, col * F, DIRS[dir] * F, F, F, 0, 0);
      } else {
        const rel = l.files[cell.anim];
        if (!rel) continue;
        const src = img(rel, l.recolor, l.tint), row = src.h <= 64 ? 0 : DIRS[dir], off = (F - 64) / 2;
        // fallback art can have fewer frames than the motion: hold its last frame
        const col = Math.min(cell.index, Math.floor(src.w / 64) - 1);
        blit(buf, F, src, col * 64, row * 64, 64, 64, off, off);
      }
    }
    return buf;
  });
  return { F, frames };
}

fs.mkdirSync(path.join(ROOT, 'assets/lpc'), { recursive: true });
const records = {}, credits = new Map();
let bytes = 0;
for (const e of plan) {
  const clips = {};
  let maxF = 64;
  for (const [name, c] of Object.entries(e.clips)) {
    clips[name] = { left: composeClip(c, 'left'), right: composeClip(c, 'right'), fps: c.fps, loop: !!c.loop, anim: c.motion };
    maxF = Math.max(maxF, clips[name].left.F);
    c.layers.forEach(l => Object.values(l.files).filter(Boolean).forEach(rel => credits.set(rel, { def: l.def, credit: creditFor(l.def, rel) })));
  }
  // Pack: one row per clip+direction, cells of the clip's own frame size, left-aligned.
  const rowsSpec = [];
  for (const [name, c] of Object.entries(clips)) for (const dir of ['left', 'right']) rowsSpec.push({ name, dir, F: c[dir].F, frames: c[dir].frames });
  const W = Math.max(...rowsSpec.map(r => r.F * r.frames.length)), H = rowsSpec.reduce((a, r) => a + r.F, 0);
  const sheet = new Uint8ClampedArray(W * H * 4);
  const rec = { img: `assets/lpc/${e.id.toLowerCase()}.png`, cls: CLASSES[e.cls].cls || e.cls, weapon: e.weapon, label: e.label, move: CLASSES[e.cls].move || null, clips: {} };
  let y = 0;
  for (const r of rowsSpec) {
    r.frames.forEach((fr, i) => { for (let yy = 0; yy < r.F; yy++) sheet.set(fr.subarray(yy * r.F * 4, (yy + 1) * r.F * 4), ((y + yy) * W + i * r.F) * 4); });
    const c = clips[r.name];
    rec.clips[r.name] = rec.clips[r.name] || { fps: c.fps, loop: c.loop, anim: c.anim };
    // feet sit 2px above the bottom of the 64px body box, which is centred in larger frames
    rec.clips[r.name][r.dir] = { y, f: r.F, n: r.frames.length, feet: (r.F - 64) / 2 + 62 };
    y += r.F;
  }
  const png = encodePNG(W, H, sheet);
  fs.writeFileSync(path.join(ROOT, rec.img), png);
  bytes += png.length;
  records[e.id] = rec;
  console.log(e.id.padEnd(22), `${W}x${H}`, Object.entries(rec.clips).map(([n, c]) => `${n}:${c.left.n}@${c.left.f}`).join(' '));
}
const byClass = {};
for (const e of plan) (byClass[e.cls] = byClass[e.cls] || []).push(e.id);
fs.writeFileSync(path.join(ROOT, 'js/lpc_data.js'), '/* Generated by tools/build_lpc.js from tools/lpc_classes.js (LPC art, see assets/lpc/CREDITS.csv). Do not edit by hand. */\n' +
  `(function (root) { root.AVLpcData = ${JSON.stringify({ sheets: records, byClass })}; })(typeof window !== 'undefined' ? window : globalThis);\n`);
const csv = ['file,definition,licence_used,all_licences,authors,urls'];
for (const [rel, l] of [...credits].sort()) {
  const used = l.credit.licenses.find(x => SAFE.test(x));
  csv.push([rel, l.def.file, used, l.credit.licenses.join(' / '), l.credit.authors.join(' / '), (l.credit.urls || []).join(' ')].map(v => `"${String(v).replace(/"/g, '""')}"`).join(','));
}
fs.writeFileSync(path.join(ROOT, 'assets/lpc/CREDITS.csv'), csv.join('\n') + '\n');
const authors = [...new Set([...credits.values()].flatMap(l => l.credit.authors))].sort((a, b) => a.localeCompare(b));
fs.writeFileSync(path.join(ROOT, 'assets/lpc/AUTHORS.txt'), authors.join('\n') + '\n');
console.log(`\n${Object.keys(records).length} sheets, ${(bytes / 1024).toFixed(0)} KB, ${credits.size} source PNGs, ${authors.length} credited artists`);
