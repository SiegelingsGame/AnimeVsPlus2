/* Ruins along the roads of the open world, as plain parts: [shape, size, colour, x, y, z, turn]. Pure data, no drawing: js/world3d.js bakes them.
 * A ruin stands on its building's own tiles: x 0..w from the left, z 0..d with the front at d. Godot: one scene per kind, the stone colour an exported property. */
(function (root) {
  'use strict';
  const G = { glow: 1 }, range = (n, f) => Array.from({ length: n }, (_, i) => f(i)).flat();
  const box = (w, h, d, c, x, y, z, o) => ['box', [w, h, d], c, x, y, z, o || {}], cyl = (a, b, h, c, x, y, z, o, n) => ['cyl', [a, b, h, n], c, x, y, z, o || {}], rock = (r, c, x, y, z, k = [1, 1, 1], o) => ['rock', [r, ...k], c, x, y, z, o || {}];
  // Stone by land: wall, shade, light, what grows on it, and the light left inside.
  const STONE = { sand: ['#c99a62', '#a97c4a', '#e3ba82', '#8f9a4e', '#ffc46a'], moss: ['#8f8c86', '#74716d', '#aba79e', '#5f9a45', '#ffd98a'], ash: ['#5d5662', '#48424e', '#77707e', '#8a4a34', '#ff8a4a'], dark: ['#716a86', '#59526c', '#8d86a3', '#5f7a66', '#b48aff'] };
  /** A wall that has lost its top: courses of stone from a to b along x or z, `tops` tiles high at each step. */
  const wall = ([c, c2, c3], along, from, at, tops, t = 0.34) => tops.flatMap((h, i) => { const step = 0.5, p = from + (i + 0.5) * step; return range(Math.max(1, Math.round(h / 0.36)), k => { const long = step + (k % 2 ? 0.02 : -0.02), paint = [c, c2, c, c3][(i * 3 + k * 5) % 4], y = k * 0.36 + 0.18; return h > 0.1 ? [along === 'x' ? box(long, 0.35, t, paint, p, y, at) : box(t, 0.35, long, paint, at, y, p)] : []; }); });
  const column = ([c, c2, c3], x, z, h, whole) => [box(0.6, 0.16, 0.6, c2, x, 0.08, z), ...range(Math.ceil(h / 0.46), i => [cyl(0.19, 0.2, 0.44, i % 2 ? c : c3, x + (i % 3 - 1) * 0.012, 0.38 + i * 0.46, z, { ry: i }, 9)]), ...(whole ? [box(0.54, 0.16, 0.54, c3, x, 0.24 + Math.ceil(h / 0.46) * 0.46, z)] : [])];
  const fallen = ([c, , c3], x, z, n, turn) => range(n, i => [cyl(0.19, 0.19, 0.42, i % 2 ? c : c3, x + Math.cos(turn) * i * 0.47, 0.19, z - Math.sin(turn) * i * 0.47, { rz: Math.PI / 2, ry: turn }, 9)]);
  const heap = ([c, c2, c3], x, z, k = 1) => [[0, 0, 0.3], [0.34, 0.12, 0.2], [-0.32, 0.1, 0.22], [0.08, 0.32, 0.18], [-0.12, -0.28, 0.16]].map(([dx, dz, r], i) => rock(r * k, [c, c2, c3][i % 3], x + dx * k, r * k * 0.6, z + dz * k, [1.1, 0.8, 1], { ry: i * 1.3 }));
  const ivy = (green, x, z, h) => range(5, i => [rock(0.13 + (i % 3) * 0.03, green, x + Math.sin(i * 2.1) * 0.14, h - i * h / 5.5, z, [1.1, 1, 0.5], { ry: i })]);
  const floor = ([c, c2], w, d) => [box(w - 0.3, 0.06, d - 0.5, c2, w / 2, 0.03, d / 2), ...range(9, i => [box(0.62, 0.03, 0.5, c, 0.7 + (i % 3) * (w - 1.4) / 2 + (i % 2) * 0.12, 0.07, 0.75 + Math.floor(i / 3) * (d - 1.7) / 2, { ry: (i % 4 - 1.5) * 0.05 })])];
  const RUINS = {
    // four walls of a home, a hearth that still stands, and its roof beams on the floor
    house: (S, w, d) => [...floor(S, w, d), ...wall(S, 'x', 0.1, 0.4, [1.9, 1.6, 1.15, 0.8, 1.1, 1.5, 1.85, 2.2]), ...wall(S, 'z', 0.4, 0.2, [1.8, 1.3, 0.9, 0.5]), ...wall(S, 'z', 0.4, w - 0.2, [2.1, 1.9, 1.3, 0.8]), ...wall(S, 'x', 0.1, d - 0.4, [0.75, 0.4]), ...wall(S, 'x', w - 1.1, d - 0.4, [0.4, 0.8]),
      box(0.8, 2.5, 0.5, S[1], w - 1.0, 1.25, 0.62), box(0.94, 0.14, 0.64, S[2], w - 1.0, 2.1, 0.62), box(0.46, 0.46, 0.06, '#1a1418', w - 1.0, 0.3, 0.89), ...[[1.2, 1.3, 0.42, 0.5], [1.75, 1.5, -0.36, 0.3], [2.3, 1.2, 0.12, 0.46]].map(([x, z, ry, rz]) => box(1.9, 0.14, 0.14, '#5b412c', x, 0.45, z, { ry, rz })), ...heap(S, w - 0.9, d - 0.95, 0.8), ...heap(S, 0.8, 1.1, 0.7), ...ivy(S[3], 0.24, d - 1.3, 0.9), ...ivy(S[3], 1.0, 0.62, 1.4)],
    // a hall whose roof came down: two rows of columns, few of them whole, and the end wall with its tall window
    hall: (S, w, d) => [...floor(S, w, d), ...wall(S, 'x', 0.25, 0.4, [1.5, 2.2, 2.6, 0.7, 0.7, 0.7, 2.6, 2.9, 2.0]), ...wall(S, 'z', 0.4, 0.3, [1.4, 0.9, 0.5]), ...wall(S, 'z', 0.4, w - 0.3, [1.7, 1.2, 0.6, 0.4]), ...[-1, 1].map(s => box(0.95, 0.24, 0.36, S[2], w / 2 + s * 0.38, 2.86, 0.4, { rz: -s * 0.62 })),
      ...column(S, 0.75, 1.75, 2.2, true), ...column(S, w - 0.75, 1.75, 1.3), ...column(S, 0.75, d - 0.55, 0.9), ...column(S, w - 0.75, d - 0.55, 2.2, true), ...fallen(S, 1.6, d - 0.75, 4, 0.18), box(1.5, 0.2, 0.44, S[2], 2.4, 0.42, 1.6, { ry: 0.5, rz: 0.22 }), ...heap(S, 3.3, 1.5, 0.95), ...heap(S, 1.7, 1.1, 0.7), ...ivy(S[3], 1.2, 0.62, 2.0), ...ivy(S[3], w - 0.75, d - 0.32, 1.5)],
    // the archive: a broken front of columns under half a gable, and a way in that is still lit
    archive: (S, w, d) => { const door = 2.5; return [box(w - 0.3, 1.9, d - 1.3, S[1], w / 2, 0.95, (d - 1.3) / 2 + 0.2), ...wall(S, 'x', 0.25, d - 1.05, [1.6, 2.1, 2.3, 2.3, 2.3, 2.3, 2.3, 1.9, 1.3]), ...wall(S, 'z', 0.3, 0.3, [1.2, 1.7, 2.1, 1.7, 1.3]), ...wall(S, 'z', 0.3, w - 0.3, [0.9, 1.3, 1.9, 2.1, 1.7]),
      box(1.0, 1.5, 0.3, '#0b0810', door, 0.75, d - 0.92, G), box(0.62, 0.84, 0.03, S[4], door, 0.46, d - 0.75, G), ...[-1, 1].map(s => box(0.22, 1.6, 0.34, S[2], door + s * 0.6, 0.8, d - 0.82)), box(1.6, 0.26, 0.42, S[2], door, 1.7, d - 0.82), box(0.34, 0.34, 0.06, S[4], door, 2.06, d - 0.86, { rz: 0.785, ...G }),
      ...column(S, 0.7, d - 0.4, 2.2, true), ...column(S, 1.55, d - 0.4, 2.2, true), ...column(S, w - 1.55, d - 0.4, 1.75), ...column(S, w - 0.7, d - 0.4, 0.85), box(2.0, 0.24, 0.6, S[0], 1.2, 2.72, d - 0.45), ...range(4, i => [box(1.7 - i * 0.4, 0.2, 0.5, i % 2 ? S[0] : S[2], 1.32 + i * 0.12, 2.94 + i * 0.19, d - 0.5)]),
      ...range(2, i => [box(1.5 + i * 0.4, 0.09, 0.3, S[i ? 1 : 2], door, 0.13 - i * 0.06, d - 0.5 + i * 0.26)]), ...fallen(S, w - 1.3, d - 0.02, 2, 0.3), ...heap(S, w - 0.6, d - 1.0, 0.75), ...ivy(S[3], 0.5, d - 0.84, 1.9), ...ivy(S[3], w - 1.0, d - 0.84, 1.5)]; },
  };
  const has = b => !!(b.ruin && RUINS[b.ruin]);
  /** The parts of a ruined building { ruin, stone, w, d }. */
  const ruin = b => RUINS[b.ruin](STONE[b.stone] || STONE.moss, b.w, b.d);
  const api = { STONE, RUINS, has, ruin, HEIGHT: 2.3 }; if (typeof module !== 'undefined') module.exports = api; root.AVRoadProps = api;
})(typeof window !== 'undefined' ? window : globalThis);
