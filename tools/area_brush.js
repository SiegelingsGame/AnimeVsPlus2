/* Design-time brushes for drawing expansion areas (tools/draw_areas.js). The game never loads this: it ships the finished
 * text maps in js/area_layouts.js, so nothing here can move a tile a player already knows.
 * One letter is one tile. See AVWorldAreas.LEGEND (js/world_areas.js) for what each letter means. */
'use strict';
const noise = seed => (x, y) => { let n = Math.imul(x + 101, 374761393) ^ Math.imul(y + 57, 668265263) ^ Math.imul(seed + 13, 1274126177); n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
function brush(w, h, base, seed) {
  const g = Array.from({ length: h }, () => Array(w).fill(base)), rnd = noise(seed);
  const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h, clear = (x, y) => x > 1 && y > 1 && x < w - 2 && y < h - 2;
  /** Soft noise, 0 to 1, about three tiles to a bump. */
  const soft = (x, y) => { const X = x / 3, Y = y / 3, i = Math.floor(X), j = Math.floor(Y), a = X - i, b = Y - j, m = (p, q, t) => p + (q - p) * t; return m(m(rnd(i, j), rnd(i + 1, j), a), m(rnd(i, j + 1), rnd(i + 1, j + 1), a), b); };
  const put = (ch, x, y, on) => { if (inside(x, y) && (!on || on.includes(g[y][x]))) g[y][x] = ch; };
  const B = {
    g, w, h,
    /** A rounded patch with a wandering edge. `rough` 0 is a clean ellipse. */
    blob(ch, cx, cy, rx, ry = rx, rough = 0.35, on) {
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (clear(x, y) && Math.hypot((x - cx) / (rx + 0.3), (y - cy) / (ry + 0.3)) < 1 + (soft(x, y) - 0.5) * 2 * rough) put(ch, x, y, on);
      return B;
    },
    /** A path through points. `wide` is its width in tiles, `wander` how far it drifts from the straight line. */
    path(ch, points, wide = 1, wander = 0, on) {
      for (let n = 1; n < points.length; n++) {
        const [ax, ay] = points[n - 1], [bx, by] = points[n], len = Math.max(Math.abs(bx - ax), Math.abs(by - ay)) * 2 || 1; let last = null;
        for (let k = 0; k <= len; k++) {
          const t = k / len, off = Math.sin(t * Math.PI) * (soft(k * 1.3 + n * 7, n * 5) - 0.5) * 2 * wander, across = Math.abs(bx - ax) > Math.abs(by - ay);
          const x = Math.round(ax + (bx - ax) * t + (across ? 0 : off)), y = Math.round(ay + (by - ay) * t + (across ? off : 0)), lo = -Math.floor((wide - 1) / 2);
          for (let j = lo; j < lo + wide; j++) for (let i = lo; i < lo + wide; i++) put(ch, x + i, y + j, on);
          if (last && last[0] !== x && last[1] !== y) put(ch, x, last[1], on); // no corner-only steps
          last = [x, y];
        }
      }
      return B;
    },
    rect(ch, x1, y1, x2, y2, on) { for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) put(ch, x, y, on); return B; },
    /** Loose tiles over some ground, in clumps. `share` is roughly the part covered. */
    scatter(ch, on, share, x1 = 0, y1 = 0, x2 = w - 1, y2 = h - 1) { for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) if (soft(x + 40, y + 90) * 0.8 + rnd(x, y) * 0.2 < share) put(ch, x, y, on); return B; },
    put(ch, ...tiles) { for (const [x, y] of tiles) put(ch, x, y); return B; },
    rows: () => g.map(r => r.join('')),
  };
  return B;
}
module.exports = { brush };
