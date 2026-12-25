/* ANIME VS+ — what a portal looks like: a tear in space with stars behind it (presentation only).
 * It takes the place of the atlas picture `lm_portal`, so every portal in the game shows it, in 2D, 3D and as an icon.
 * The Universe Portal cinematic (js/portal_cinematic.js) builds its big rift from the same SIDES.
 * Godot: an AnimatedSprite2D / AnimatedSprite3D (unshaded) with FRAMES frames. */
(function (root) {
  'use strict';
  const SIZE = 48, WIDE = 32, TALL = 47, FRAMES = 8, STEP = 130, KEY = 'lm_portal';
  /** The ragged edge: how far it reaches left and right of the middle, bottom to top, as a part of the full width. */
  const SIDES = [[0.07, 0.15, 0.2, 0.36, 0.3, 0.47, 0.36, 0.5, 0.42, 0.27, 0.34, 0.17, 0.1], [0.09, 0.12, 0.3, 0.25, 0.42, 0.38, 0.5, 0.46, 0.33, 0.4, 0.24, 0.2, 0.06]];
  const reach = (side, u, frame) => { // u: 0 at the bottom, 1 at the top
    const list = SIDES[side], n = list.length, p = u * n - 0.5, i = Math.floor(p), at = i => i < 0 || i >= n ? 0 : list[i] * (1 + 0.07 * Math.sin(frame / FRAMES * Math.PI * 2 + i * 1.9 + side * 2));
    const k = p < 0 ? (p + 0.5) * 2 : p > n - 1 ? (p - n + 1) * 2 : p - i;
    return p < 0 ? at(0) * k : p > n - 1 ? at(n - 1) * (1 - k) : at(i) + (at(i + 1) - at(i)) * k;
  };
  const speck = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  function paint(g, frame) {
    const inside = (x, y) => { const u = 1 - (y - 0.5) / TALL; if (u <= 0 || u >= 1) return false; const d = x + 0.5 - SIZE / 2; return d < 0 ? -d < reach(0, u, frame) * WIDE : d < reach(1, u, frame) * WIDE; };
    const on = Array.from({ length: SIZE * SIZE }, (_, i) => inside(i % SIZE, Math.floor(i / SIZE))), solid = (x, y) => x >= 0 && y >= 0 && x < SIZE && y < SIZE && on[y * SIZE + x];
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
      if (!solid(x, y)) continue;
      let edge = 9; for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) if (!solid(x + dx, y + dy)) edge = Math.min(edge, Math.hypot(dx, dy));
      let c;
      if (edge < 1.5) c = '#8b46ff'; else if (edge < 2.3) c = '#c99bff'; else if (edge < 3.2) c = '#fff4ff';
      else {
        const cloud = Math.sin(x * 0.21 + y * 0.13) + Math.sin(y * 0.27 - x * 0.11 + 2) , star = speck(x, y);
        c = cloud > 1.25 ? '#5b1f7e' : cloud > 0.7 ? '#35145f' : cloud < -1.1 ? '#12306e' : cloud < -0.6 ? '#0f1c4a' : '#0a0424';
        if (star > 0.955 && (Math.floor(star * 9973) + frame) % FRAMES > 1) c = star > 0.985 ? '#ffffff' : star > 0.97 ? '#bfe0ff' : '#ffc9f2';
      }
      g.fillStyle = c; g.fillRect(x, y, 1, 1);
    }
  }
  const C = root.AVCustom;
  C.registerSpecies('rift_portal', { size: SIZE, frames: { idle: 1 }, sideOnly: true, outline: false, draw: g => paint(g, 0) });
  C.alias(KEY, 'rift_portal');
  let frames = null, shown = 0;
  /** Keep the picture moving: puts the frame for `now` into the canvas everybody draws from. True when it changed. */
  function tick(now) {
    const next = Math.floor(now / STEP) % FRAMES; if (next === shown) return false;
    frames ||= Array.from({ length: FRAMES }, (_, i) => { const c = document.createElement('canvas'); c.width = c.height = SIZE; paint(c.getContext('2d'), i); return c; });
    const g = C.source(KEY).getContext('2d'); g.clearRect(0, 0, SIZE, SIZE); g.drawImage(frames[next], 0, 0); shown = next; return true;
  }
  let url = null;
  /** The picture for a map pin, or null when `key` is not a portal. */
  const icon = key => key === KEY ? (url ||= C.dataUrl(KEY)) : null;
  root.AVRiftArt = { KEY, SIDES, WIDTH: WIDE / SIZE, HEIGHT: TALL / SIZE, tick, icon };
})(window);
