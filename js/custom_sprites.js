/* ANIME VS+ — sprites drawn in code: NPC variants and animated monsters (presentation only).
 *
 * NPC variants   'npc_guard~Holt' is the npc_guard atlas sprite re-dressed from a seed (the NPC's name): clothes
 *                recoloured, hair recoloured, a skin tone, and one small accessory (glasses, headband, scarf, hat
 *                band, beard, flower, earring). Every named NPC gets its own look from one base sprite, so towns
 *                stop repeating "the same guard three times" and new NPCs need no art: give them a name.
 * Monsters       'mon_<species>_<variant>' — eight species drawn pixel by pixel (slime, bat, ghost, shroomling,
 *                floating eye, golem, wisp, beetle), each in element colour variants, with idle / walk / attack /
 *                hurt animations. They register in the same animation tables as the animated Pokémon
 *                (AVSprites.pokemonAnimations), so every renderer that animates those animates these.
 *
 * Renderers ask AVCustom.source(key) for a 16x16 canvas before falling back to the atlas (META.frames).
 * Godot: monsters export as SpriteFrames (one animation per state/direction); NPC variants as palette-swap shaders.
 */
(function (root) {
  'use strict';
  const META = root.AVSprites;
  const canvases = new Map();          // key -> 16x16 canvas (variants and monster frames)
  const waiters = [];
  let ready = false;

  // The atlas, for re-dressing NPCs (monsters need nothing).
  const SHEET = new Image();
  SHEET.onload = () => { ready = true; for (const key of [...canvases.keys()]) if (key.includes('~')) paintVariant(key); waiters.splice(0).forEach(f => { try { f(); } catch (e) { /* ignore */ } }); };
  window.AVSprites.load(SHEET);

  // ── helpers ──────────────────────────────────────────────────────────────
  function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { let t = seed >>> 0; return () => { t += 0x6D2B79F5; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; }
  function rgb2hsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
    if (mx === mn) return [0, 0, l];
    const d = mx - mn, s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [h * 60, s, l];
  }
  function hsl2rgb(h, s, l) {
    h = ((h % 360) + 360) % 360 / 360;
    if (!s) { const v = Math.round(l * 255); return [v, v, v]; }
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
    const f = t => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
    return [f(h + 1 / 3), f(h), f(h - 1 / 3)].map(v => Math.round(v * 255));
  }
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  function makeCanvas(size = 16) { const c = document.createElement('canvas'); c.width = c.height = size; return c; }

  // ── NPC variants ─────────────────────────────────────────────────────────
  // People only: animals keep their own look.
  const ANIMALS = new Set(['npc_cat', 'npc_dog', 'npc_chicken', 'npc_sheep', 'npc_cow', 'npc_horse']);
  const HAIR = [[42, 36, 32], [107, 68, 38], [216, 176, 80], [176, 64, 42], [224, 224, 228], [58, 90, 168], [216, 112, 160], [70, 130, 80]];
  const CLOTH_SHIFT = [0, 35, 80, 140, 190, 230, 280, 320];
  const SKIN = [-0.16, -0.08, 0, 0.05];
  const ACCENTS = ['#e8c040', '#d84a4a', '#4ab0e8', '#58c878', '#c070e0', '#f0f0f0', '#202028'];
  const ACCESSORIES = ['none', 'glasses', 'headband', 'scarf', 'band', 'beard', 'flower', 'earring', 'none', 'scarf'];

  /** The variant key for an NPC: people get re-dressed from their name; animals and unknown keys are unchanged. */
  function npcVariant(key, seed) {
    if (!key || !META.frames[key] || ANIMALS.has(key) || !key.startsWith('npc_') || !seed) return key;
    return key + '~' + String(seed).replace(/~/g, '');
  }
  /** The look a variant key gets (for the gallery and for debugging). */
  function variantLook(key) {
    const [base, seed] = key.split('~'), r = rng(hash(base + '|' + seed));
    return {
      cloth: CLOTH_SHIFT[Math.floor(r() * CLOTH_SHIFT.length)], clothSat: 0.85 + r() * 0.35,
      hair: HAIR[Math.floor(r() * HAIR.length)], skin: SKIN[Math.floor(r() * SKIN.length)],
      accessory: ACCESSORIES[Math.floor(r() * ACCESSORIES.length)], accent: ACCENTS[Math.floor(r() * ACCENTS.length)]
    };
  }
  function paintVariant(key) {
    const c = canvases.get(key) || makeCanvas(); canvases.set(key, c);
    const base = key.split('~')[0], f = META.frames[base]; if (!f || !ready) return c;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.clearRect(0, 0, 16, 16); g.drawImage(SHEET, f[0], f[1], 16, 16, 0, 0, 16, 16);
    const img = g.getImageData(0, 0, 16, 16), d = img.data, look = variantLook(key);
    // the figure's bounds: the head is the top ~40% of it
    let top = 16, bottom = -1, left = 16, right = -1;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (d[(y * 16 + x) * 4 + 3] > 40) { top = Math.min(top, y); bottom = Math.max(bottom, y); left = Math.min(left, x); right = Math.max(right, x); }
    if (bottom < 0) return c;
    const headEnd = top + Math.max(3, Math.round((bottom - top + 1) * 0.42));
    // skin: warm, mid-to-light tones (wide on purpose: a blue face is worse than an orange shirt left unrecoloured)
    const skinLike = (h, s, l) => (h <= 50 || h >= 345) && s >= 0.12 && s <= 0.92 && l >= 0.36 && l <= 0.93;
    for (let i = 0; i < 256; i++) {
      const o = i * 4; if (d[o + 3] < 40) continue;
      const y = Math.floor(i / 16), [h, s, l] = rgb2hsl(d[o], d[o + 1], d[o + 2]);
      if (l < 0.13) continue; // outline
      let out;
      if (skinLike(h, s, l)) out = hsl2rgb(h + look.skin * 20, s, Math.max(0.15, Math.min(0.92, l + look.skin)));
      else if (y < headEnd) {
        // hair / headwear: the new hair colour at the pixel's own lightness
        const [hh, hs, hl] = rgb2hsl(...look.hair);
        out = hsl2rgb(hh, hs, Math.max(0.08, Math.min(0.95, hl + (l - 0.45) * 0.8)));
      } else if (s < 0.08) out = [d[o], d[o + 1], d[o + 2]]; // greys (armour, buckles) stay
      else out = hsl2rgb(h + look.cloth, Math.min(1, s * look.clothSat), l);
      d[o] = out[0]; d[o + 1] = out[1]; d[o + 2] = out[2];
    }
    g.putImageData(img, 0, 0);
    // one small accessory, placed from the head's bounds
    const cx = Math.round((left + right) / 2), eye = top + Math.round((headEnd - top) * 0.6), [ar, ag, ab] = hex(look.accent);
    const put = (x, y, col) => { if (x < 0 || y < 0 || x > 15 || y > 15) return; g.fillStyle = col; g.fillRect(x, y, 1, 1); };
    const acc = `rgb(${ar},${ag},${ab})`;
    switch (look.accessory) {
      case 'glasses': put(cx - 2, eye, '#1a1a22'); put(cx - 1, eye, '#9fdcff'); put(cx + 1, eye, '#9fdcff'); put(cx + 2, eye, '#1a1a22'); put(cx, eye, '#1a1a22'); break;
      case 'headband': for (let x = cx - 3; x <= cx + 3; x++) if (d[((top + 2) * 16 + x) * 4 + 3] > 40) put(x, top + 2, acc); break;
      case 'band': for (let x = cx - 3; x <= cx + 3; x++) if (d[((top + 1) * 16 + x) * 4 + 3] > 40) put(x, top + 1, acc); break;
      case 'scarf': for (let x = cx - 3; x <= cx + 3; x++) if (d[(headEnd * 16 + x) * 4 + 3] > 40) put(x, headEnd, acc); put(cx + 2, headEnd + 1, acc); break;
      case 'beard': put(cx - 1, eye + 2, '#e8e8e8'); put(cx, eye + 2, '#e8e8e8'); put(cx + 1, eye + 2, '#e8e8e8'); put(cx, eye + 3, '#d0d0d0'); break;
      case 'flower': put(cx + 3, top + 1, acc); put(cx + 4, top + 1, '#ffffff'); put(cx + 3, top, '#ffffff'); break;
      case 'earring': put(cx + 3, eye + 1, '#ffd34a'); break;
    }
    return c;
  }

  // ── monsters ─────────────────────────────────────────────────────────────
  // Palettes: [body, dark, light, eye, accent]
  const PAL = {
    green: ['#58c060', '#2f7a3a', '#9ae89a', '#102010', '#e8f070'], blue: ['#4a9ce8', '#245aa0', '#a8dcff', '#0a1430', '#ffffff'],
    red: ['#e85a3a', '#9a2a1a', '#ffb08a', '#2a0a06', '#ffe070'], purple: ['#9a6ae0', '#5a3a9a', '#d4b8ff', '#1a0a30', '#ff8ae8'],
    ice: ['#bfe8ff', '#6aa8d8', '#ffffff', '#1a3a5a', '#7fe0ff'], gold: ['#e8c040', '#9a7a1a', '#fff0a0', '#2a1a06', '#ffffff'],
    grey: ['#9aa0a8', '#5a6068', '#d0d6de', '#ff5a3a', '#ffa03a'], dark: ['#4a3a5a', '#24182e', '#7a6a8a', '#ff4a6a', '#c58cff'],
    brown: ['#a07040', '#6a4420', '#d0a070', '#1a0e06', '#e8d070'], white: ['#e8eef4', '#a8b0bc', '#ffffff', '#3a2a5a', '#9fe0ff'],
    pink: ['#f08ab0', '#b04a78', '#ffc8dc', '#30101e', '#ffffff'], teal: ['#3ac8b0', '#1a7a6a', '#a0f0e0', '#062a24', '#ffe070']
  };
  // species -> { variants, frames per state, draw(g, state, i, n, P) }
  const SPECIES = {};
  const px = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };

  SPECIES.slime = { variants: ['green', 'blue', 'red', 'purple'], frames: { idle: 4, walk: 4, attack: 4, hurt: 2 }, draw(g, st, i, n, P) {
    // a rounded dome that breathes (idle), hops (walk), lunges out (attack) or flattens (hurt)
    let w = 12, h = 8, lift = 0, eyesX = 0;
    if (st === 'idle') { h = [8, 7, 8, 9][i]; w = [12, 13, 12, 11][i]; }
    if (st === 'walk') { lift = [0, 2, 3, 1][i]; h = [7, 9, 9, 8][i]; w = [13, 11, 11, 12][i]; }
    if (st === 'attack') { w = [11, 13, 15, 12][i]; h = [9, 7, 6, 8][i]; eyesX = [0, 1, 2, 1][i]; }
    if (st === 'hurt') { w = 14; h = 5; }
    const y0 = 15 - h - lift;
    // each row is narrower toward the top: a dome, not a box
    for (let r = 0; r < h; r++) {
      const t = r / Math.max(1, h - 1), inset = Math.round((1 - Math.sqrt(Math.min(1, t * 1.9))) * w * 0.38);
      const rw = w - inset * 2, x0 = 8 - Math.floor(w / 2) + inset;
      px(g, x0, y0 + r, rw, 1, P[1]);
      if (r > 0 && r < h - 1 && rw > 2) px(g, x0 + 1, y0 + r, rw - 2, 1, P[0]);
    }
    const xl = 8 - Math.floor(w / 2);
    px(g, xl + Math.round(w * 0.25), y0 + 2, 2, 1, P[2]); px(g, xl + Math.round(w * 0.25), y0 + 3, 1, 1, P[2]);
    const ey = y0 + Math.max(2, Math.floor(h / 2));
    if (st === 'hurt') { px(g, 6, ey, 1, 1, P[3]); px(g, 7, ey + 1, 1, 1, P[3]); px(g, 10, ey, 1, 1, P[3]); px(g, 9, ey + 1, 1, 1, P[3]); }
    else { px(g, 6 + eyesX, ey, 1, 2, P[3]); px(g, 9 + eyesX, ey, 1, 2, P[3]); }
    if (lift) px(g, 5, 15, 6, 1, 'rgba(0,0,0,0.25)');
  } };

  SPECIES.bat = { variants: ['purple', 'dark', 'red'], frames: { idle: 4, walk: 4, attack: 4, hurt: 2 }, draw(g, st, i, n, P) {
    // wings beat on every state; the attack is a dive
    const bob = st === 'idle' || st === 'walk' ? [0, 1, 2, 1][i] : 0, dive = st === 'attack' ? [0, 1, 3, 1][i] : 0;
    const cy = 6 + bob + dive, wing = st === 'hurt' ? 3 : [0, 1, 2, 1][i];
    px(g, 6, cy, 4, 4, P[1]); px(g, 6, cy + 1, 4, 2, P[0]); px(g, 6, cy - 1, 1, 1, P[1]); px(g, 9, cy - 1, 1, 1, P[1]);
    px(g, 7, cy + 1, 1, 1, P[4]); px(g, 8, cy + 1, 1, 1, P[4]);
    const wy = [cy - 2, cy, cy + 2, cy + 3][wing];
    for (const side of [-1, 1]) {
      const bx = side < 0 ? 5 : 10;
      px(g, bx, cy + 1, 1, 1, P[1]);
      for (let k = 1; k <= 4; k++) { const x = side < 0 ? bx - k : bx + k, y = Math.round(cy + 1 + (wy - cy - 1) * k / 4); px(g, x, y, 1, 2, k % 2 ? P[1] : P[0]); }
    }
    if (st === 'hurt') { px(g, 7, cy + 1, 1, 1, '#ffffff'); px(g, 8, cy + 1, 1, 1, '#ffffff'); }
  } };

  SPECIES.ghost = { variants: ['white', 'purple', 'teal'], frames: { idle: 4, walk: 4, attack: 4, hurt: 2 }, draw(g, st, i, n, P) {
    // a sheet that floats, its hem rippling; it lunges with a wide mouth; hurt flickers
    const bob = [0, 1, 2, 1][i % 4], y0 = 2 + bob + (st === 'attack' ? [0, -1, -1, 0][i] : 0), wide = st === 'attack' ? [0, 1, 2, 1][i] : 0;
    if (st === 'hurt' && i === 1) g.globalAlpha = 0.45;
    px(g, 5 - wide, y0 + 1, 6 + wide * 2, 9, P[1]); px(g, 6 - wide, y0, 4 + wide * 2, 1, P[1]);
    px(g, 6 - wide, y0 + 1, 4 + wide * 2, 8, P[0]); px(g, 5 - wide + 1, y0 + 3, 1, 5, P[0]); px(g, 10 + wide - 1, y0 + 3, 1, 5, P[0]);
    px(g, 7, y0 + 1, 2, 1, P[2]);
    for (let x = 5 - wide; x < 11 + wide; x++) { const r = (x + i) % 3; px(g, x, y0 + 10, 1, r === 0 ? 2 : 1, P[r === 0 ? 1 : 0]); }
    px(g, 6, y0 + 4, 1, 2, P[3]); px(g, 9, y0 + 4, 1, 2, P[3]);
    if (st === 'attack' && i > 0) px(g, 7, y0 + 7, 2, wide + 1, P[3]); else px(g, 7, y0 + 7, 2, 1, P[1]);
    g.globalAlpha = 1;
  } };

  SPECIES.shroom = { variants: ['red', 'blue', 'purple', 'brown'], frames: { idle: 4, walk: 4, attack: 4, hurt: 2 }, draw(g, st, i, n, P) {
    // a spotted cap on a little stem with feet; it headbutts
    const bob = st === 'idle' ? [0, 0, 1, 0][i] : 0, lean = st === 'attack' ? [0, 1, 2, 1][i] : 0, squash = st === 'hurt' ? 2 : 0;
    const capY = 3 + bob + squash, x0 = 3 + lean;
    px(g, x0 + 2, capY, 6, 1, P[1]); px(g, x0 + 1, capY + 1, 8, 3, P[1]); px(g, x0, capY + 3, 10, 2 - Math.min(1, squash), P[1]);
    px(g, x0 + 2, capY + 1, 6, 2, P[0]); px(g, x0 + 1, capY + 3, 8, 1, P[0]);
    px(g, x0 + 3, capY + 1, 2, 1, '#ffffff'); px(g, x0 + 6, capY + 2, 1, 1, '#ffffff'); px(g, x0 + 2, capY + 3, 1, 1, '#ffffff');
    const sy = capY + 5;
    px(g, 6, sy, 4, 15 - sy - 1, '#e8dcc0'); px(g, 6, sy, 1, 15 - sy - 1, '#c8b890');
    px(g, 7, sy + 1, 1, 1, P[3]); px(g, 9, sy + 1, 1, 1, P[3]);
    const step = st === 'walk' ? [0, 1, 0, -1][i] : 0;
    px(g, 5 + step, 14, 2, 1, '#8a6a40'); px(g, 9 - step, 14, 2, 1, '#8a6a40');
  } };

  SPECIES.eye = { variants: ['red', 'purple', 'gold'], frames: { idle: 6, walk: 4, attack: 4, hurt: 2 }, draw(g, st, i, n, P) {
    // a round floating eyeball trailing little nerve tendrils: the iris looks around, it blinks, it widens to fire
    const bob = [0, 1, 1, 0, -1, -1][i % 6], cx = 7.5, cy = 7 + bob, R = 5;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const d2 = (x - cx) ** 2 + (y - cy) ** 2;
      if (d2 <= R * R) px(g, x, y, 1, 1, d2 > (R - 1.1) ** 2 ? P[1] : '#f4f0ec');
    }
    px(g, 5, cy - 3, 2, 1, '#ffffff');
    // tendrils swaying under it
    const sway = [0, 1, 0, -1][i % 4];
    px(g, 6 + sway, cy + 5, 1, 2, P[1]); px(g, 9 - sway, cy + 5, 1, 2, P[1]); px(g, 7, cy + 5, 2, 1, P[1]);
    if (st === 'idle' && i === 3) { px(g, 3, cy, 10, 1, P[1]); px(g, 4, cy - 1, 8, 1, P[1]); }
    else if (st === 'hurt') { px(g, 3, cy, 10, 1, P[1]); px(g, 5, cy - 1, 2, 1, P[1]); px(g, 9, cy + 1, 2, 1, P[1]); }
    else {
      const look = st === 'idle' ? [0, 1, 1, 0, -1, -1][i] : st === 'attack' ? 1 : [0, 1, 0, -1][i];
      const size = st === 'attack' ? [3, 4, 5, 4][i] : 3, x0 = Math.round(cx - size / 2 + look), y0 = Math.round(cy - size / 2);
      px(g, x0, y0, size, size, P[0]); px(g, x0 + 1, y0, size - 2, 1, P[0]); px(g, Math.round(cx + look - 0.5), Math.round(cy - 0.5), 1, 1, P[3]);
      if (st === 'attack' && i === 2) { px(g, x0 + size, y0 + 1, 3, 1, P[4]); px(g, x0 + size + 3, y0 + 1, 2, 1, P[0]); }
    }
  } };

  SPECIES.golem = { variants: ['grey', 'brown', 'ice'], frames: { idle: 4, walk: 4, attack: 4, hurt: 2 }, draw(g, st, i, n, P) {
    // stacked stone with a glowing core; it slams an arm down
    const pulse = st === 'idle' ? [0, 1, 1, 0][i] : 0, slam = st === 'attack' ? [0, -2, -3, 2][i] : 0, step = st === 'walk' ? [0, 1, 0, -1][i] : 0;
    px(g, 4, 3, 8, 5, P[1]); px(g, 5, 3, 6, 4, P[0]); px(g, 6, 4, 1, 1, P[3]); px(g, 9, 4, 1, 1, P[3]);
    px(g, 3, 8, 10, 5, P[1]); px(g, 4, 8, 8, 4, P[0]); px(g, 5, 9, 2, 1, P[2]);
    px(g, 7, 9, 2, 2, pulse ? P[4] : P[3]);
    px(g, 1, 8 + Math.min(0, slam) + (slam > 0 ? slam : 0), 2, 5, P[1]); px(g, 13, 8 + Math.min(0, slam) + (slam > 0 ? slam : 0), 2, 5, P[1]);
    px(g, 4 + step, 13, 3, 2, P[1]); px(g, 9 - step, 13, 3, 2, P[1]);
    if (st === 'hurt') { px(g, 6, 5, 4, 1, P[1]); px(g, 7, 10, 2, 1, P[1]); }
  } };

  SPECIES.wisp = { variants: ['red', 'blue', 'green', 'purple'], frames: { idle: 4, walk: 4, attack: 4, hurt: 2 }, draw(g, st, i, n, P) {
    // a living flame: the tip flickers, it flares up to strike
    const flare = st === 'attack' ? [0, 1, 2, 1][i] : 0, bob = [0, 1, 0, -1][i % 4], base = 13 + bob;
    const tips = [[8, 2], [7, 3], [9, 2], [8, 3]][i % 4];
    px(g, 5 - flare, base - 6, 6 + flare * 2, 6, P[1]); px(g, 6 - flare, base - 8 - flare, 4 + flare * 2, 3, P[1]);
    px(g, tips[0] - 1, tips[1] - flare, 2, base - 8 - tips[1] + flare, P[1]);
    px(g, 6, base - 6, 4, 5, P[0]); px(g, 7, base - 8 - flare, 2, 3, P[0]); px(g, 7, base - 4, 2, 2, P[2]);
    if (st === 'hurt') { px(g, 6, base - 5, 1, 1, '#ffffff'); px(g, 9, base - 5, 1, 1, '#ffffff'); }
    else { px(g, 6, base - 5, 1, 2, P[3]); px(g, 9, base - 5, 1, 2, P[3]); }
    if (i % 2) px(g, 4 - flare, base - 9, 1, 1, P[4]); else px(g, 11 + flare, base - 7, 1, 1, P[4]);
  } };

  SPECIES.beetle = { variants: ['teal', 'gold', 'red', 'dark'], frames: { idle: 4, walk: 4, attack: 4, hurt: 2 }, draw(g, st, i, n, P) {
    // a shelled beetle on skittering legs; it rams with its horn
    const ram = st === 'attack' ? [0, 1, 3, 1][i] : 0, legs = st === 'walk' || st === 'idle' ? i % 2 : 0;
    const x0 = 3 + ram;
    px(g, x0, 7, 9, 6, P[1]); px(g, x0 + 1, 6, 7, 1, P[1]); px(g, x0 + 1, 7, 7, 5, P[0]); px(g, x0 + 5, 7, 1, 5, P[1]);
    px(g, x0 + 2, 8, 2, 1, P[2]); px(g, x0 + 6, 8, 1, 1, P[2]);
    px(g, x0 + 9, 9, 3, 3, P[1]); px(g, x0 + 10, 10, 1, 1, P[3]); px(g, x0 + 11, 7, 1, 2, P[4]); px(g, x0 + 12, 6, 1, 1, P[4]);
    for (let k = 0; k < 3; k++) { const lx = x0 + 1 + k * 3; px(g, lx + (legs ? 1 : 0), 13, 1, 2, P[1]); px(g, lx + (legs ? 0 : 1), 13, 1, 1, P[1]); }
    if (st === 'hurt') { px(g, x0 + 1, 12, 7, 1, P[3]); }
  } };

  const STATES = ['idle', 'walk', 'attack', 'hurt'];
  const DURATION = { idle: 180, walk: 120, attack: 110, hurt: 160 };
  /** Every monster key: mon_<species>_<variant>. */
  const MONSTERS = [];
  for (const [sp, S] of Object.entries(SPECIES)) for (const v of S.variants) MONSTERS.push(`mon_${sp}_${v}`);

  function paintMonster(key) {
    // frame keys: mon_<sp>_<v>|<state>|<facing>|<i>
    const [mon, st, facing, i] = key.split('|'), [, sp, v] = mon.split('_'), S = SPECIES[sp];
    const c = makeCanvas(), g = c.getContext('2d');
    if (facing === 'l') { g.translate(16, 0); g.scale(-1, 1); }
    S.draw(g, st, +i, S.frames[st], PAL[v]);
    canvases.set(key, c);
    return c;
  }
  // Register monsters like the animated Pokémon: frames in META.frames-free canvases, clips in pokemonAnimations.
  // AVSpriteAnim swaps the PMD rows (asking for 'left' plays the 'right' clip), so 'right' holds the left-facing frames.
  META.pokemonAnimations = META.pokemonAnimations || {};
  META.pokemonAnimationFor = META.pokemonAnimationFor || {};
  for (const mon of MONSTERS) {
    const sp = mon.split('_')[1], S = SPECIES[sp], actions = {};
    for (const st of STATES) {
      const n = S.frames[st], clip = f => ({ frames: Array.from({ length: n }, (_, i) => `${mon}|${st}|${f}|${i}`), durations: Array(n).fill(DURATION[st]) });
      actions[st] = { right: clip('l'), left: clip('r'), down: clip('r'), up: clip('r') };
    }
    META.pokemonAnimations[mon] = actions;
    META.pokemonAnimationFor[mon] = mon;
  }

  // ── species registered by other modules (js/animated_cast.js) and atlas keys standing in for them ──
  // A species draws one frame: draw(g, state, i, n, dir) with dir 'd' | 'u' | 'r' (left is mirrored here).
  const EXTRA = {}, ALIAS = {};
  function registerSpecies(id, spec) {
    EXTRA[id] = spec;
    const actions = {};
    for (const st of Object.keys(spec.frames)) {
      const n = spec.frames[st], dur = (spec.durations && spec.durations[st]) || Array(n).fill(DURATION[st] || 150);
      const clip = d => ({ frames: Array.from({ length: n }, (_, i) => `${id}|${st}|${d}|${i}`), durations: dur });
      // AVSpriteAnim plays the 'right' clip when asked for 'left' (PMD row order), so 'right' holds left-facing frames
      actions[st] = { right: clip('l'), left: clip('r'), down: clip(spec.sideOnly ? 'r' : 'd'), up: clip(spec.sideOnly ? 'l' : 'u') };
    }
    META.pokemonAnimations[id] = actions;
    META.pokemonAnimationFor[id] = id;
  }
  /** Draw an atlas key as an animated species everywhere (world, battles, icons) without touching saves or data. */
  function alias(key, id) { ALIAS[key] = id; META.pokemonAnimationFor[key] = id; }
  /** How many times larger than an ordinary foe a species stands (its spec's `bulk`), in the world and in battle. */
  const bulkOf = key => EXTRA[key]?.bulk || 1;
  /** A species' picture against its body: `quad` times larger, with `foot` of it empty below the feet. Shadows, shields and name plates follow the body, so only the drawing uses these. Godot: the sprite's scale and offset inside its scene. */
  const pictureOf = key => ({ quad: EXTRA[key]?.quad || 1, foot: EXTRA[key]?.foot || 0 });
  // Pixels are read back on a scratch canvas kept in memory (willReadFrequently). Reading a canvas the GPU draws
  // makes the browser finish every queued frame first: the 2D map froze each time an animal showed a new frame.
  // Godot: not needed; frames are baked into SpriteFrames once.
  // A fresh one each time, so every species draws on a context in its default state.
  function scratchCanvas(size) { const c = makeCanvas(size); return { c, g: c.getContext('2d', { willReadFrequently: true }) }; }
  function paintExtra(key) {
    const [id, st, d, i] = key.split('|'), S = EXTRA[id], size = S.size || 16;
    const c = makeCanvas(size);
    if (S.outline === false) {   // nothing to read back: draw straight into the canvas (the rift redraws it every step)
      const g = c.getContext('2d');
      if (d === 'l') { g.translate(size, 0); g.scale(-1, 1); }
      S.draw(g, st, +i, S.frames[st], d === 'l' ? 'r' : d);
    } else {
      const { c: w, g } = scratchCanvas(size);
      if (d === 'l') { g.translate(size, 0); g.scale(-1, 1); }
      S.draw(g, st, +i, S.frames[st], d === 'l' ? 'r' : d);
      outline(w, S.outline || '#1c1622');
      c.getContext('2d').drawImage(w, 0, 0);
    }
    canvases.set(key, c);
    return c;
  }
  /** A 1px dark outline around everything drawn (how the atlas sprites read at 16px). */
  function outline(c, color) {
    const N = c.width, g = c.getContext('2d', { willReadFrequently: true }), img = g.getImageData(0, 0, N, N), d = img.data, [r, gg, b] = hex(color);
    const solid = i => d[i * 4 + 3] > 60, add = [];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      if (solid(y * N + x)) continue;
      if ((x > 0 && solid(y * N + x - 1)) || (x < N - 1 && solid(y * N + x + 1)) || (y > 0 && solid((y - 1) * N + x)) || (y < N - 1 && solid((y + 1) * N + x))) add.push(y * N + x);
    }
    for (const i of add) { d[i * 4] = r; d[i * 4 + 1] = gg; d[i * 4 + 2] = b; d[i * 4 + 3] = 255; }
    g.putImageData(img, 0, 0);
  }
  /** Draw one of this module's monsters into `g` (other modules reuse the golem, eye and ghost with new palettes). */
  function drawMonster(sp, g, st, i, palette) { const S = SPECIES[sp]; S.draw(g, st, i, S.frames[st], Array.isArray(palette) ? palette : PAL[palette]); }

  // ── public ───────────────────────────────────────────────────────────────
  /** True for keys drawn here (NPC variants, monsters, registered species, aliased atlas keys and their frames). */
  function has(key) {
    if (!key) return false;
    if (ALIAS[key] || EXTRA[key]) return true;
    if (key.includes('|') && EXTRA[key.split('|')[0]]) return true;
    return key.includes('~') ? !!META.frames[key.split('~')[0]] : key.startsWith('mon_') && !!SPECIES[key.split('_')[1]];
  }
  /**
   * A 16x16 canvas for a custom key, or null for atlas keys. A monster's own key is its first idle frame.
   * NPC variants come back unpainted (blank) until the atlas loads; `whenReady` repaints dependants.
   */
  function source(key) {
    if (!has(key)) return null;
    if (canvases.has(key)) return canvases.get(key);
    // registered species and the atlas keys aliased to them: their first idle frame facing the viewer
    const sp = ALIAS[key] || (EXTRA[key] ? key : null);
    if (sp) return source(`${sp}|idle|${EXTRA[sp].sideOnly ? 'r' : 'd'}|0`);
    if (key.includes('|') && EXTRA[key.split('|')[0]]) return paintExtra(key);
    if (key.includes('~')) return paintVariant(key);
    return paintMonster(key.includes('|') ? key : `${key}|idle|r|0`);
  }
  /** The atlas key a custom key stands in for (the base NPC), so a renderer can draw something before it's ready. */
  function baseOf(key) { return key && key.includes('~') ? key.split('~')[0] : null; }
  function isReady() { return ready; }
  function whenReady(fn) { if (ready) fn(); else waiters.push(fn); }
  /** A data URL for HTML icons. */
  function dataUrl(key) { const c = source(key); return c ? c.toDataURL() : null; }
  function label(key) { if (!key || !key.startsWith('mon_')) return null; const [, sp, v] = key.split('_'); return `${v[0].toUpperCase() + v.slice(1)} ${({ shroom: 'Shroomling', eye: 'Floating Eye' })[sp] || sp[0].toUpperCase() + sp.slice(1)}`; }

  // js/animated_cast.js replaces npcVariant with its role variants (the palette re-dress stays for anything else)
  root.AVCustom = { has, source, baseOf, isReady, whenReady, dataUrl, npcVariant, variantLook, label, MONSTERS, SPECIES: Object.keys(SPECIES), ANIMALS,
    registerSpecies, alias, bulkOf, pictureOf, drawMonster, PAL, hash, rng, aliasOf: key => ALIAS[key] || null, species: id => EXTRA[id] || null };
})(window);
