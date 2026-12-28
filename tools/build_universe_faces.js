#!/usr/bin/env node
/*
 * Bake the Select A Universe costume sprites for worlds without custom card sprites.
 *
 * Reads the main-character looks from tools/lpc_kit.js (`sets`) and stacks the already-exported LPC kit layers
 * (js/lpc_kit_data.js + assets/lpc/kit/*.png, CC0/OGA-BY/CC-BY credits in assets/lpc/kit/CREDITS.csv) using the exact
 * recolour and hat-trim rules of js/lpc_custom.js. Worlds that already have custom card/creature sprites (cd_*, pk_*,
 * sg_*) keep them; every other world with a costume in tools/lpc_kit.js gets a `uni_<slug>` LPC portrait sheet.
 *
 * Output:
 *   assets/lpc/universe_faces.png  — packed idle left/right frames (128px wide; 64px or 128px rows per look)
 *   js/lpc_universe_data.js        — merges UNI_<slug> records into AVLpcData.sheets and uni_<slug> into AVLpcAlias
 *
 * Run:
 *   node tools/build_universe_faces.js          # build sheet and metadata
 *   node tools/build_universe_faces.js --check  # exit non-zero if generated files are out of date
 *
 * Godot: assets/lpc/universe_faces.png imports directly as an AtlasTexture / SpriteFrames using the same uni_* keys.
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.dirname(__dirname);
const { decodePNG, encodePNG } = require(path.join(ROOT, 'pixelforge/cli.js'));

global.window = global;
for (const f of ['siegeling_data', 'data', 'vs_data', 'siegelings', 'lpc_kit_data']) {
  require(path.join(ROOT, 'js', f + '.js'));
}

const KIT = global.AVLpcKit;
const VS = global.AVVS;
const SETS = require(path.join(ROOT, 'tools/lpc_kit.js')).sets;
const ATLAS = new Set(Object.keys(JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/sprites.json'), 'utf8')).frames));
const CHECK = process.argv.includes('--check');

const PARTS = ['base', 'head', 'hair', 'headwear', 'torso', 'cape', 'hands', 'legs', 'feet', 'weapon'];
const SLUG_OVERRIDES = {
  'That Time I Got Reincarnated as a Slime': 'slime',
  'The Eminence in Shadow': 'eminence_in_shadow',
};

const slugOf = universe => SLUG_OVERRIDES[universe] || universe.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
const optionOf = (part, id) => KIT.options[part].find(o => o.id === id) || {};
const hexRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));

/** Whether a universe already has its own custom card/creature sprites in the atlas or Siegeling sheet. */
function hasCustomSprites(universe) {
  if (universe === 'Siegelings') return true;
  return VS.cards.some(c => c.u === universe && (ATLAS.has('cd_' + c.n) || (universe === 'Pokemon' && ATLAS.has('pk_' + c.n))));
}

function normalize(rawLook) {
  const d = KIT.defaults;
  const L = Object.assign({}, d, rawLook || {});
  const out = { colors: Object.assign({}, d.colors, (rawLook && rawLook.colors) || {}) };
  out.body = KIT.bodies.some(b => b.id === L.body) ? L.body : d.body;
  out.build = KIT.builds.some(b => b.id === L.build) ? L.build : d.build;
  out.height = KIT.heights.some(h => h.id === L.height) ? L.height : d.height;
  for (const p of PARTS.slice(1)) out[p] = KIT.options[p].some(o => o.id === L[p]) ? L[p] : d[p];
  out.grip = KIT.grips.some(g => g.id === L.grip) ? L.grip : KIT.grips[0].id;
  return out;
}

function rampFor(ch, part, look) {
  if (ch.to) return ch.to;
  const name = ch.use === 'skin' ? look.colors.skin : ch.use === 'eye' ? look.colors.eye : ch.use === 'hair' ? look.colors.hair : look.colors[part];
  const sw = KIT.swatches[ch.material];
  return (sw && sw[name]) || null;
}

function layersOf(look) {
  const out = [];
  const byPart = KIT.layers[look.body];
  const headwear = byPart.headwear[look.headwear] || [];
  const headwearZ = headwear.length ? headwear[0].z : Infinity;
  const fit = optionOf('headwear', look.headwear).fit;
  for (const p of PARTS) {
    if (p === 'hair' && fit === 'cover') continue;
    const opt = p === 'base' ? 'body' : look[p];
    for (const rec of (byPart[p] && byPart[p][opt]) || []) {
      const z = p === 'hair' ? Math.min(rec.z, headwearZ) : rec.z;
      out.push({ part: p, rec, z, trim: p === 'hair' && fit === 'hat' });
    }
  }
  return out.sort((a, b) => a.z - b.z);
}

const pngCache = new Map();
function readPng(rel) {
  if (!pngCache.has(rel)) pngCache.set(rel, decodePNG(fs.readFileSync(path.join(ROOT, rel))));
  return pngCache.get(rel);
}

function extractFrame(img, sx, sy, f) {
  const buf = new Uint8ClampedArray(f * f * 4);
  for (let y = 0; y < f; y++) {
    if (sy + y >= img.h) break;
    const srcRow = (sy + y) * img.w;
    const dstRow = y * f;
    for (let x = 0; x < f; x++) {
      if (sx + x >= img.w) break;
      const si = (srcRow + sx + x) * 4;
      const di = (dstRow + x) * 4;
      buf[di] = img.data[si];
      buf[di + 1] = img.data[si + 1];
      buf[di + 2] = img.data[si + 2];
      buf[di + 3] = img.data[si + 3];
    }
  }
  return buf;
}

function recolourFrame(data, maps) {
  if (!maps.length) return;
  const exact = new Map();
  const near = [];
  for (const { from, to } of maps) {
    from.forEach((f, i) => {
      const s = hexRgb(f);
      const t = hexRgb(to[Math.min(i, to.length - 1)]);
      exact.set((s[0] << 16) | (s[1] << 8) | s[2], t);
      near.push([s, t]);
    });
  }
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i + 3]) continue;
    let t = exact.get((data[i] << 16) | (data[i + 1] << 8) | data[i + 2]);
    if (!t) {
      for (const [s, tt] of near) {
        if (Math.abs(data[i] - s[0]) <= 1 && Math.abs(data[i + 1] - s[1]) <= 1 && Math.abs(data[i + 2] - s[2]) <= 1) {
          t = tt;
          break;
        }
      }
    }
    if (t) {
      data[i] = t[0];
      data[i + 1] = t[1];
      data[i + 2] = t[2];
    }
  }
}

function trimHairFrame(hair, hat, f) {
  const top = new Array(f).fill(-1);
  let l = -1, r = -1;
  for (let x = 0; x < f; x++) {
    for (let y = 0; y < f; y++) {
      if (hat[(y * f + x) * 4 + 3] > 200) {
        top[x] = y;
        if (l < 0) l = x;
        r = x;
        break;
      }
    }
  }
  if (l < 0) return;
  for (let x = 0; x < f; x++) {
    const cut = x < l ? top[l] : x > r ? top[r] : top[x];
    for (let y = 0; y < cut; y++) hair[(y * f + x) * 4 + 3] = 0;
  }
}

function blendOver(dst, src) {
  for (let i = 0; i < dst.length; i += 4) {
    const sa = src[i + 3];
    if (!sa) continue;
    if (sa === 255 || !dst[i + 3]) {
      dst[i] = src[i];
      dst[i + 1] = src[i + 1];
      dst[i + 2] = src[i + 2];
      dst[i + 3] = sa;
      continue;
    }
    const a = sa / 255;
    const da = dst[i + 3] / 255;
    const oa = a + da * (1 - a);
    dst[i] = Math.round((src[i] * a + dst[i] * da * (1 - a)) / oa);
    dst[i + 1] = Math.round((src[i + 1] * a + dst[i + 1] * da * (1 - a)) / oa);
    dst[i + 2] = Math.round((src[i + 2] * a + dst[i + 2] * da * (1 - a)) / oa);
    dst[i + 3] = Math.round(oa * 255);
  }
}

function composeIdle(rawLook) {
  const look = normalize(rawLook);
  const layers = layersOf(look);
  const walk = 'walk_' + KIT.walks[look.weapon];
  const f = KIT.layout[walk].idle.right.f;
  const hatLayer = layers.find(L => L.part === 'headwear' && L.rec === KIT.layers[look.body].headwear[look.headwear][0]);
  const frames = {};
  for (const [dir, rowIndex] of [['left', 0], ['right', 1]]) {
    const sy = rowIndex * f;
    let hat = null;
    if (hatLayer && layers.some(L => L.trim)) {
      const hSrc = hatLayer.rec.sheets[`${walk}_${look.grip}`] || hatLayer.rec.sheets[walk];
      if (hSrc) hat = extractFrame(readPng(hSrc), 0, sy, f);
    }
    const out = new Uint8ClampedArray(f * f * 4);
    for (const L of layers) {
      const srcPath = L.rec.sheets[`${walk}_${look.grip}`] || L.rec.sheets[walk];
      if (!srcPath) continue;
      const buf = extractFrame(readPng(srcPath), 0, sy, f);
      const maps = L.rec.channels.map(ch => ({ from: ch.from, to: rampFor(ch, L.part, look) })).filter(m => m.to);
      recolourFrame(buf, maps);
      if (L.trim && hat) trimHairFrame(buf, hat, f);
      blendOver(out, buf);
    }
    frames[dir] = out;
  }
  const held = optionOf('weapon', look.weapon);
  return { f, feet: (f - 64) / 2 + 62, weapon: held.style || look.weapon, frames };
}

const targets = SETS.filter(s => !hasCustomSprites(s.universe));
const composed = targets.map(s => ({ set: s, slug: slugOf(s.universe), ...composeIdle(s.look) }));
const W = Math.max(...composed.map(c => c.f));
const H = composed.reduce((sum, c) => sum + c.f * 2, 0);
const sheet = new Uint8ClampedArray(W * H * 4);

const records = {};
const alias = {};
let y = 0;
for (const item of composed) {
  const { set, slug, f, feet, weapon, frames } = item;
  const id = 'UNI_' + slug;
  const key = 'uni_' + slug;
  const leftY = y;
  const rightY = y + f;
  for (const [dir, rowY] of [['left', leftY], ['right', rightY]]) {
    const src = frames[dir];
    for (let py = 0; py < f; py++) {
      for (let px = 0; px < f; px++) {
        const si = (py * f + px) * 4;
        const di = ((rowY + py) * W + px) * 4;
        sheet[di] = src[si];
        sheet[di + 1] = src[si + 1];
        sheet[di + 2] = src[si + 2];
        sheet[di + 3] = src[si + 3];
      }
    }
  }
  records[id] = {
    img: 'assets/lpc/universe_faces.png',
    cls: 'HERO',
    weapon,
    label: set.label,
    move: null,
    clips: {
      idle: {
        fps: 2,
        loop: true,
        anim: 'idle',
        left: { y: leftY, f, n: 1, feet },
        right: { y: rightY, f, n: 1, feet },
      },
    },
  };
  alias[key] = id;
  y += f * 2;
}

const pngOut = encodePNG(W, H, sheet, 1, { rgba: true });
const jsOut =
  '/* Generated by tools/build_universe_faces.js from tools/lpc_kit.js + assets/lpc/kit/ (LPC art, see assets/lpc/kit/CREDITS.csv). Do not edit by hand.\n' +
  ' * Select A Universe main-character costumes for worlds without custom card sprites, merged into AVLpcData.sheets\n' +
  ' * with AVLpcAlias mapping uni_<slug> keys to them. */\n' +
  '(function (root) {\n' +
  '  const D = root.AVLpcData || (root.AVLpcData = { sheets: {}, byClass: {} });\n' +
  `  Object.assign(D.sheets, ${JSON.stringify(records)});\n` +
  `  root.AVLpcAlias = Object.assign(root.AVLpcAlias || {}, ${JSON.stringify(alias)});\n` +
  '})(typeof window !== \'undefined\' ? window : globalThis);\n';

const pngPath = path.join(ROOT, 'assets/lpc/universe_faces.png');
const jsPath = path.join(ROOT, 'js/lpc_universe_data.js');

if (CHECK) {
  const okPng = fs.existsSync(pngPath) && fs.readFileSync(pngPath).equals(pngOut);
  const okJs = fs.existsSync(jsPath) && fs.readFileSync(jsPath, 'utf8') === jsOut;
  if (!okPng || !okJs) {
    console.error('universe_faces outputs are out of date. Run: node tools/build_universe_faces.js');
    process.exit(1);
  }
  console.log(`universe_faces up to date (${composed.length} worlds, ${W}x${H}, ${(pngOut.length / 1024).toFixed(1)} KB).`);
  process.exit(0);
}

fs.writeFileSync(pngPath, pngOut);
fs.writeFileSync(jsPath, jsOut, 'utf8');
console.log(`Built ${composed.length} universe faces (${W}x${H}, ${(pngOut.length / 1024).toFixed(1)} KB):`);
for (const item of composed) {
  console.log(`  uni_${item.slug.padEnd(22)} ${item.set.universe.padEnd(40)} ${item.set.label} (${item.f}px)`);
}
