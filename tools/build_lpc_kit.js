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

// ── plan: every layer of every option for both bodies ───────────────────
const problems = [], needed = new Set(), credits = new Map();
const weaponMotion = {}, weaponWalk = {};
for (const w of KIT.parts.weapon) {
  const def = defs[w.items[0]], anims = (def && def.json.animations) || [];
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
    for (const base of items) {
      const def = defs[base];
      if (!def) { problems.push(`${part}/${opt.id}: unknown definition ${base}`); continue; }
      const layers = Object.keys(def.json).filter(x => /^layer_\d+$/.test(x)).map(x => def.json[x]).filter(l => l[body]);
      if (!layers.length) problems.push(`${part}/${opt.id}: ${base} has no ${body} art`);
      for (const l of layers) {
        const entry = { body, part, option: opt.id, assetId: opt.assetId || opt.id, k: k++, z: l.zPos == null ? 100 : l.zPos, def, ref: base, std: {}, custom: {}, channels: channelsFor(def, part) };
        const variant = def.json.variants ? def.json.variants[0] : null;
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
function compose(layer, motion, dir, only) {
  const F = CUSTOM[motion] ? CUSTOM[motion].frameSize : 64;
  let cs = cells(motion, dir, layer.body);
  if (only) cs = only.map(i => cs[i]);
  let any = false;
  const frames = cs.map((cell, i) => {
    const buf = new Uint8ClampedArray(F * F * 4);
    if (layer.custom[motion]) { const src = load(layer.custom[motion]); blit(buf, F, src, (only ? only[i] : i) * F, DIRS[dir] * F, F, F, 0, 0); any = true; }
    else if (!Object.keys(layer.custom).length) {
      const rel = layer.std[cell.anim];
      if (rel) { const src = load(rel), row = src.h <= 64 ? 0 : DIRS[dir], off = (F - 64) / 2, col = Math.min(cell.index, Math.floor(src.w / 64) - 1); blit(buf, F, src, col * 64, row * 64, 64, 64, off, off); any = true; }
    }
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
  const name = `${L.body}-${L.part}-${L.assetId}-${L.k}`, rec = { z: L.z, channels: L.channels.map(c => ({ use: c.use, material: c.material, from: c.from })), sheets: {} };
  // common + walk groups (weapons only for their own walk motion)
  for (const [group, clips] of Object.entries(GROUPS)) {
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
const swatches = {};
for (const [m, names] of Object.entries(KIT.swatches)) { const P = palettes(m); swatches[m] = Object.fromEntries(names.map(n => [n, P.all[n]])); }
const options = Object.fromEntries(Object.entries(KIT.parts).map(([part, opts]) => [part, opts.map(o => ({ id: o.id, label: o.label }))]));
// which colour pickers each part offers (the material of its first recolourable layer)
const materials = {};
for (const L of layerPlan) for (const c of L.channels) if (c.use === L.part) materials[L.part] = materials[L.part] || {}, materials[L.part][L.option] = c.material;
const data = { bodies: KIT.bodies, options, materials, layout, motions: weaponMotion, walks: weaponWalk, swatches, defaults: KIT.defaults, layers: catalog };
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
