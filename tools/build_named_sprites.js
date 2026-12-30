#!/usr/bin/env node
/*
 * Bake the named characters' sprites (tools/named_looks.js) into LPC sheets the game animates like any class sprite.
 *
 * Looks are composed by js/lpc_custom.js itself (the sprite builder's code, run on tools/node_canvas.js), so a baked
 * sheet is exactly what the builder would make. Two-fighter cards stand both looks in one frame; `wings` draws a pair
 * of wings behind the back; beasts with no builder body are drawn by tools/named_beasts.js in the same sheet layout.
 *
 * Output:
 *   assets/lpc/named/<universe>/<name>.png   one sheet per character (rows: idle, move, attack, cast, ko, gun; left, right)
 *   js/lpc_named_data.js                     NAMED_* records merged into AVLpcData.sheets, cd_<card> / key -> NAMED_* in AVLpcAlias
 *
 * Run:
 *   node tools/build_named_sprites.js              # build everything
 *   node tools/build_named_sprites.js --check      # exit non-zero if a look uses an unknown part or colour
 *   node tools/build_named_sprites.js --only=Ahri  # rebuild one sheet (the data file is still written whole)
 *
 * Godot: each PNG + record imports as SpriteFrames (clip_dir animations), the same as assets/lpc/*.png.
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.dirname(__dirname);
const NC = require('./node_canvas.js');
NC.install();
require(path.join(ROOT, 'js/lpc_kit_data.js'));
require(path.join(ROOT, 'js/lpc_custom.js'));
const KIT = globalThis.AVLpcKit, C = globalThis.AVLpcCustom;
const { universes } = require('./named_looks.js');
const BEASTS = require('./named_beasts.js');
const { decodePNG } = require(path.join(ROOT, 'pixelforge/cli.js'));

const args = process.argv.slice(2);
const CHECK = args.includes('--check');
const ONLY = (args.find(a => a.startsWith('--only=')) || '').slice(7);
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
const CLIPS = ['idle', 'move', 'attack', 'cast', 'ko', 'gun'];

/** Every part and colour a look names must exist in the kit (normalize() would quietly swap an unknown one). */
function problems(look, who) {
  const out = [];
  if (!KIT.bodies.some(b => b.id === look.body)) out.push(`${who}: body ${look.body}`);
  if (look.build && !KIT.builds.some(b => b.id === look.build)) out.push(`${who}: build ${look.build}`);
  if (look.height && !KIT.heights.some(b => b.id === look.height)) out.push(`${who}: height ${look.height}`);
  for (const p of C.PARTS.slice(1)) if (look[p] && !KIT.options[p].some(o => o.id === look[p])) out.push(`${who}: ${p}=${look[p]}`);
  if (look.grip && !(KIT.styles[look.weapon] || []).some(g => g.id === look.grip)) out.push(`${who}: grip ${look.grip} for ${look.weapon}`);
  const full = C.normalize(look);
  for (const [slot, name] of Object.entries(look.colors || {})) {
    const mat = slot === 'skin' ? 'body' : slot === 'eye' ? 'eye' : slot === 'hair' ? 'hair' : (KIT.materials[slot] || {})[full[slot]] || 'cloth';
    if (!(KIT.swatches[mat] || {})[name]) out.push(`${who}: ${slot}=${name} (no ${mat} swatch)`);
  }
  return out;
}

/** A sheet canvas and its record → per-clip frame lists, so sheets can be rebuilt frame by frame. */
function framesOf(canvas, record) {
  const out = {};
  for (const clip of CLIPS) {
    const c = record.clips[clip]; if (!c) continue;
    out[clip] = {};
    for (const dir of ['left', 'right']) {
      const { y, f, n } = c[dir], list = [];
      for (let i = 0; i < n; i++) { const fr = new NC.Canvas(f, f); fr.getContext().drawImage(canvas, i * f, y, f, f, 0, 0, f, f); list.push(fr); }
      out[clip][dir] = list;
    }
  }
  return out;
}
/** Frames back into one sheet: rows in clip order, left then right; returns { canvas, clips }. */
function pack(frames, meta) {
  const rows = [];
  for (const clip of CLIPS) if (frames[clip]) for (const dir of ['left', 'right']) rows.push({ clip, dir, list: frames[clip][dir] });
  const W = Math.max(...rows.map(r => r.list.length * r.list[0].width)), H = rows.reduce((a, r) => a + r.list[0].height, 0);
  const canvas = new NC.Canvas(W, H), g = canvas.getContext(), clips = {};
  let y = 0;
  for (const r of rows) {
    const f = r.list[0].width;
    r.list.forEach((fr, i) => g.drawImage(fr, i * f, y));
    clips[r.clip] = clips[r.clip] || { ...meta[r.clip] };
    clips[r.clip][r.dir] = { y, f, n: r.list.length, feet: (f - 64) / 2 + 62 };
    y += f;
  }
  return { canvas, clips };
}
const clipMeta = record => Object.fromEntries(Object.entries(record.clips).map(([k, c]) => [k, { fps: c.fps, loop: c.loop, anim: c.anim }]));

/** Grow a frame to `F` px, keeping its feet on the same line, moved `dx` px sideways. */
function regrid(fr, F, dx) { const out = new NC.Canvas(F, F), off = (F - fr.width) / 2; out.getContext().drawImage(fr, off + dx, off); return out; }

/** Two fighters in one frame: `a` in front and a little ahead, `b` beside and behind it. */
async function composePair(a, b, label) {
  const A = await C.compose(a, { label }), B = await C.compose(b, { label });
  const fa = framesOf(A.canvas, A.record), fb = framesOf(B.canvas, B.record), out = {};
  for (const clip of CLIPS) {
    if (!fa[clip]) continue;
    out[clip] = {};
    for (const dir of ['left', 'right']) {
      const la = fa[clip][dir], lb = (fb[clip] || fb.idle)[dir], loop = A.record.clips[clip].loop;
      const F = Math.max(la[0].width, lb[0].width) + 32, ahead = dir === 'right' ? 1 : -1;
      out[clip][dir] = la.map((fr, i) => {
        const j = loop ? i % lb.length : Math.min(lb.length - 1, Math.floor(i * lb.length / la.length));
        const c = regrid(lb[j], F, -11 * ahead), g = c.getContext();
        g.drawImage(regrid(fr, F, 6 * ahead), 0, 0);
        return c;
      });
    }
  }
  const { canvas, clips } = pack(out, clipMeta(A.record));
  return { canvas, record: { ...A.record, clips, pad: Math.max(A.record.pad, B.record.pad), label } };
}

/** Wings behind a look: a feathered wing from each shoulder blade, swept up and back, beating slowly; none when knocked out. */
const WING = { gold: ['#8a5a12', '#c08a26', '#e8bc4a', '#fbe08a'], silver: ['#5d6778', '#929db0', '#c8d0dc', '#f2f5f9'],
  black: ['#0e0c12', '#1f1b26', '#33303e', '#4c4858'], white: ['#9a9aa6', '#c6c6d0', '#e4e4ea', '#fbfbfd'] };
function addWings(canvas, record, colour) {
  const ramp = WING[colour] || WING.silver, frames = framesOf(canvas, record);
  for (const clip of CLIPS) {
    if (!frames[clip] || clip === 'ko') continue;
    for (const dir of ['left', 'right']) frames[clip][dir] = frames[clip][dir].map((fr, i) => {
      const f = fr.width, off = (f - 64) / 2, d = fr.data;
      // the shoulders: the solid run across the frame's shoulder rows
      let l = f, r = -1;
      for (let y = off + 33; y < off + 38; y++) for (let x = 0; x < f; x++) if (d[(y * f + x) * 4 + 3] > 128) { l = Math.min(l, x); r = Math.max(r, x); }
      if (r < 0) return fr;
      const b = dir === 'right' ? -1 : 1, sx = (l + r) / 2 + b * 2, sy = off + 36 - (record.rise || 0);
      const beat = clip === 'move' || clip === 'idle' ? Math.round(Math.sin(i / 4 * Math.PI) * 2) : clip === 'attack' || clip === 'cast' ? -3 : 0;
      const P = BEASTS.painter(f);
      const wing = (ox, oy, k, tone) => {
        const X = x => ox + b * x * k, Y = y => oy + y * k;
        const tipY = -24 + beat, pts = [[X(0), Y(-2)], [X(5), Y(-12 + beat / 2)], [X(14), Y(tipY)], [X(20), Y(tipY + 2)]];
        // the trailing edge: four feather tips back down towards the waist
        for (let q = 0; q < 4; q++) pts.push([X(19 - q * 4), Y(tipY + 9 + q * 7)], [X(16 - q * 4), Y(tipY + 6 + q * 7)]);
        pts.push([X(3), Y(8)]);
        P.poly(pts, ramp[Math.max(0, 1 + tone)]);
        P.poly([[X(1), Y(-2)], [X(6), Y(-11 + beat / 2)], [X(15), Y(tipY + 1)], [X(13), Y(tipY + 5)], [X(5), Y(-6)]], ramp[Math.max(0, 3 + tone)]);
        for (let q = 0; q < 3; q++) P.limb(X(4 + q), Y(-2 + q * 3), X(16 - q * 3), Y(tipY + 8 + q * 7), 1, ramp[Math.max(0, tone)]);
      };
      wing(sx + b * 1, sy - 2, 0.85, -1); // the far wing, a shade darker and higher
      wing(sx + b * 3, sy, 1, 0);
      P.outline();
      P.c.getContext().drawImage(fr, 0, 0);
      return P.c;
    });
  }
  const { canvas: out, clips } = pack(frames, clipMeta(record));
  return { canvas: out, record: { ...record, clips } };
}

async function build(entry, universe) {
  const label = entry.label || entry.card;
  if (entry.beast) return BEASTS.draw(entry.beast, label);
  if (entry.pair) return composePair(entry.pair[0], entry.pair[1], label);
  let { canvas, record } = await C.compose(entry.look, { label });
  if (entry.wings) ({ canvas, record } = addWings(canvas, record, entry.wings));
  return { canvas, record };
}

(async () => {
  const issues = [];
  for (const [u, list] of Object.entries(universes)) for (const e of list) {
    for (const [i, look] of (e.pair || [e.look]).entries()) if (look) issues.push(...problems(look, `${u} / ${e.card || e.key}${e.pair ? ' #' + (i + 1) : ''}`));
    if (e.beast && !BEASTS.designs.includes(e.beast)) issues.push(`${e.card}: no beast design ${e.beast}`);
  }
  if (issues.length) { console.error(issues.join('\n')); process.exit(1); }
  if (CHECK) { console.log('named looks ok'); return; }

  const sheets = {}, alias = {};
  for (const [u, list] of Object.entries(universes)) {
    const dir = path.join(ROOT, 'assets/lpc/named', slug(u));
    fs.mkdirSync(dir, { recursive: true });
    for (const e of list) {
      const name = e.card || e.label, id = `NAMED_${slug(u)}_${slug(name)}`, file = `assets/lpc/named/${slug(u)}/${slug(name)}.png`;
      let record;
      if (!ONLY || ONLY === name) {
        const built = await build(e, u);
        fs.writeFileSync(path.join(ROOT, file), built.canvas.toPNG());
        record = built.record;
      } else {
        // keep the sheet already built: read its record back from the data file
        record = require(path.join(ROOT, 'js/lpc_named_data.js')) && globalThis.AVLpcData.sheets[id];
        if (!record) throw new Error(`${name} has not been built yet: run without --only first`);
      }
      const cls = e.card ? (globalThis.AVVS || (require(path.join(ROOT, 'js/vs_data.js')), globalThis.AVVS)).cards.find(c => c.n === e.card && c.u === u)?.c : 'HERO';
      sheets[id] = { ...record, img: file, cls: cls || 'FIGHTER', label: name, universe: u };
      // the empty-handed aim row is the shoot motion, as in every baked LPC fighter sheet (AVAttackStyle.gunPose)
      if (sheets[id].clips.gun) sheets[id].clips = { ...sheets[id].clips, gun: { ...sheets[id].clips.gun, anim: 'shoot' } };
      alias[e.key || 'cd_' + e.card] = id;
      process.stdout.write('.');
    }
  }
  const json = JSON.stringify(sheets);
  fs.writeFileSync(path.join(ROOT, 'js/lpc_named_data.js'),
    `/* Generated by tools/build_named_sprites.js from tools/named_looks.js (sprite builder parts: LPC art, see assets/lpc/kit/CREDITS.csv). Do not edit by hand.\n` +
    ` * Named characters' card art, merged into AVLpcData.sheets with AVLpcAlias mapping cd_<card> (and map keys) to them. */\n` +
    `(function (root) {\n  const D = root.AVLpcData || (root.AVLpcData = { sheets: {}, byClass: {} });\n  Object.assign(D.sheets, ${json});\n` +
    `  Object.assign(root.AVLpcAlias || (root.AVLpcAlias = {}), ${JSON.stringify(alias)});\n})(typeof window !== 'undefined' ? window : globalThis);\n`);
  // every sheet's picture must be as wide as its widest row (icons size the background from it)
  for (const [id, s] of Object.entries(sheets)) {
    const png = decodePNG(fs.readFileSync(path.join(ROOT, s.img)));
    const wide = Math.max(...Object.values(s.clips).flatMap(c => [c.left.f * c.left.n, c.right.f * c.right.n]));
    if (png.w !== wide) throw new Error(`${id}: picture ${png.w}px wide, rows ${wide}px`);
  }
  console.log(`\n${Object.keys(sheets).length} named sprites`);
})().catch(e => { console.error(e); process.exit(1); });
