/* What js/secret_rooms.js hides behind and shows: furniture that opens (hs_*), and the stands its prizes are on (sr_*).
 * Part lists like js/cave_props.js, drawn the same way. hs_* stand against a wall: z 0 is the middle of the furniture, +z is the room.
 * Godot: one scene each; hs_light is an emissive material seen only by the first-person camera. */
(function (root) {
  'use strict';
  const { box, cyl, cone, ball, ring, range } = root.AVAreaProps.tools, G = { glow: 1 };
  const WOOD = '#8a5b38', DARK = '#4b2f20', PALE = '#b98552', STONE = '#8b8593', GOLD = '#ffd66b';
  const BOOKS = ['#a63d40', '#3f6c8f', '#d9a441', '#4f7d54', '#7a4f8c'];
  const shelf = goods => [2, [box(0.91, 1.7, 0.14, DARK, 0, 0.85, -0.2), ...[-0.42, 0.42].map(x => box(0.09, 1.7, 0.42, WOOD, x, 0.85, -0.04)), ...[0.14, 0.62, 1.09, 1.7].map(y => box(0.93, 0.08, 0.45, WOOD, 0, y, -0.04)), ...goods]];
  const MODELS = {
    hs_books: shelf([0.18, 0.66, 1.13].flatMap((y, r) => range(5, i => { const h = 0.24 + ((i * 7 + r * 5) % 5) * 0.03; return [box(0.1, h, 0.2, BOOKS[(i + r * 2) % 5], (i - 2) * 0.14, y + h / 2, 0.02)]; }))),
    hs_potions: shelf([0.18, 0.66, 1.13].flatMap((y, r) => range(4, i => [cyl(0.06, 0.08, 0.2, BOOKS[(i + r) % 5], (i - 1.5) * 0.18, y + 0.1, 0.02), cyl(0.03, 0.03, 0.08, PALE, (i - 1.5) * 0.18, y + 0.24, 0.02)]))),
    hs_wardrobe: [2.1, [box(0.95, 1.85, 0.44, WOOD, 0, 0.93, -0.04), box(1.02, 0.1, 0.52, DARK, 0, 1.86, -0.04), ...[-0.22, 0.22].map(x => box(0.4, 1.56, 0.05, PALE, x, 0.9, 0.19)), ...[-0.07, 0.07].map(x => ball(0.035, GOLD, x, 0.9, 0.23))]],
    hs_clock: [2.2, [box(0.6, 0.36, 0.42, DARK, 0, 0.18, -0.04), box(0.46, 1.1, 0.32, WOOD, 0, 0.9, -0.04), box(0.6, 0.52, 0.4, DARK, 0, 1.68, -0.04), cyl(0.2, 0.2, 0.04, '#f6ead0', 0, 1.68, 0.17, { rx: Math.PI / 2 }, 16), box(0.02, 0.15, 0.02, '#1c1418', 0, 1.74, 0.2), box(0.11, 0.02, 0.02, '#1c1418', 0.05, 1.68, 0.2), box(0.22, 0.7, 0.02, '#2a1a14', 0, 0.9, 0.13), ball(0.07, GOLD, 0, 0.68, 0.15)]],
    hs_hearth: [2.3, [...[-0.44, 0.44].map(x => box(0.22, 1.16, 0.55, STONE, x, 0.58, -0.02)), box(0.76, 1.05, 0.12, '#1a1218', 0, 0.55, -0.2), box(1.13, 0.22, 0.62, STONE, 0, 1.22, -0.02), box(0.68, 0.88, 0.36, '#777182', 0, 1.76, -0.14), box(1.1, 0.1, 0.55, '#6b6575', 0, 0.05, 0), ...[-0.2, 0, 0.19].map((x, i) => cone(0.11, 0.4 + (i % 2) * 0.16, 5, i % 2 ? '#8fd8ff' : '#4f9dff', x, 0.36, 0.05, G))]],
    hs_wall: [2, [box(1.0, 1.75, 0.1, '#6a5f78', 0, 0.875, 0), ...[[-0.2, 1.3, 0.55, 0.5], [0.05, 0.95, 0.5, -0.6], [-0.12, 0.6, 0.45, 0.4], [0.22, 1.35, 0.4, -0.35], [0.2, 0.45, 0.4, 0.7]].map(([x, y, h, rz]) => box(0.035, h, 0.02, '#1b1422', x, y, 0.055, { rz }))]],
    // the seams of light round something that opens, and the way in once it has
    hs_light: [2, [...[-0.53, 0.53].map(x => box(0.05, 1.8, 0.05, GOLD, x, 0.9, 0, G)), box(1.1, 0.05, 0.05, GOLD, 0, 1.82, 0, G), box(1.1, 0.03, 0.3, '#ffe9a8', 0, 0.02, 0.12, G)]],
    hs_way: [2, [box(0.94, 1.72, 0.02, '#0b0710', 0, 0.86, 0, G), box(0.5, 0.9, 0.02, '#4a2c14', 0, 0.45, 0.012, G), box(0.26, 0.5, 0.02, '#c98338', 0, 0.25, 0.02, G), ...[-0.5, 0.5].map(x => box(0.1, 1.8, 0.1, PALE, x, 0.9, 0.03)), box(1.1, 0.1, 0.1, PALE, 0, 1.79, 0.03)]],
    // the prizes
    sr_arm: [1.9, [cyl(0.34, 0.42, 0.42, STONE, 0, 0.21, 0, {}, 8), cyl(0.38, 0.38, 0.07, '#a9a3b2', 0, 0.45, 0, {}, 8), cone(0.13, 0.26, 4, '#d8f0ff', 0, 0.62, 0, { rx: Math.PI, ...G }), box(0.2, 0.62, 0.07, '#d8f0ff', 0, 1.04, 0, G), box(0.05, 0.62, 0.09, '#6fb8ea', 0, 1.04, 0, G), box(0.58, 0.12, 0.13, GOLD, 0, 1.39, 0, G), box(0.11, 0.28, 0.11, '#7b4bb0', 0, 1.58, 0), ball(0.09, GOLD, 0, 1.76, 0, G), ring(0.44, 0.025, GOLD, 0, 0.5, 0, { rx: Math.PI / 2, ...G })]],
    sr_summon: [1.8, [cyl(0.34, 0.42, 0.42, STONE, 0, 0.21, 0, {}, 8), cyl(0.38, 0.38, 0.07, '#a9a3b2', 0, 0.45, 0, {}, 8), ball(0.33, '#c58bff', 0, 0.98, 0, G), ball(0.2, '#f3e4ff', -0.07, 1.06, 0.18, G), ring(0.46, 0.03, '#8fe6ff', 0, 0.98, 0, { rx: 1.2, ...G }), ring(0.44, 0.025, '#8fe6ff', 0, 0.5, 0, { rx: Math.PI / 2, ...G })]],
  };
  root.AVAreaProps.add(MODELS); Object.assign(root.AVCaveProps.MODELS, MODELS);
})(typeof window !== 'undefined' ? window : globalThis);
