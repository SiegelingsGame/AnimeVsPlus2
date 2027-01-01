/* Things to mine and the caves they are in (keys ore_* and cv_*), as part lists like js/area_props.js: units are tiles, y is up, the foot
 * stands at 0, 0, 0. js/world3d.js draws every copy of a prop with one mesh (AVCaveProps.has), and js/world_landmarks.js draws the 2D
 * picture from the same list. Parts marked glow keep their colour in the dark, so ore can be told apart at a glance.
 * 'rock' is a faceted stone: [radius, width, height, depth]. Godot: one scene per prop in a MultiMesh; glow = an emissive material. */
(function (root) {
  'use strict';
  const { box, cyl, cone, bar, ring, range } = root.AVAreaProps.tools;
  const rock = (r, c, x, y, z, [w, h, d] = [1, 1, 1], o) => ['rock', [r, w, h, d], c, x, y, z, o || {}];
  const G = { glow: 1 }, WOOD = '#7a5233', PALE = '#a8794a', DARK = '#4a3220', IRON = '#565c6b';

  // ---- ore. Each kind has its own rock colour, ore colour and shape of ore, so they differ even for someone who can't see the colours apart.
  const lump = (a, b) => [rock(0.46, a, 0, 0.3, 0, [1.05, 0.95, 0.85], { ry: 0.4 }), rock(0.3, b, -0.36, 0.17, 0.08, [1, 0.85, 1], { ry: 1.1 }), rock(0.27, b, 0.37, 0.15, 0.1, [1, 0.8, 1], { ry: 2 })];
  const spots = [[-0.17, 0.46, 0.33, 0.12], [0.14, 0.31, 0.4, 0.13], [0.24, 0.55, 0.24, 0.1], [-0.4, 0.22, 0.33, 0.09], [0.42, 0.2, 0.33, 0.08], [-0.02, 0.69, 0.14, 0.11], [-0.08, 0.17, 0.43, 0.08]];
  const nuggets = (c, c2) => spots.map(([x, y, z, r], i) => rock(r, i % 3 ? c : c2, x, y, z, [1.1, 0.85, 0.7], { ry: i, rz: i * 0.7, ...G }));
  const shard = (x, z, h, r, c, rz, rx = 0.1) => [cyl(r, r * 1.05, h * 0.68, c, x - Math.sin(rz) * h * 0.34, 0.2 + h * 0.34, z, { rz, rx, ...G }, 6), cone(r, h * 0.32, 6, '#ffffff', x - Math.sin(rz) * h * 0.84, 0.2 + h * 0.84 * Math.cos(rz), z + rx * h * 0.5, { rz, rx, ...G })];
  const ORES = {
    ore_copper: [1.3, [...lump('#8a8078', '#766c66'), ...nuggets('#e8772e', '#3fc49a')]],            // orange lumps, some gone green
    ore_iron: [1.3, [...lump('#6d7078', '#5b5e67'), ...range(3, i => [box(0.6 - i * 0.12, 0.075, 0.06, '#d9402f', -0.02 + i * 0.03, 0.24 + i * 0.17, 0.42 - i * 0.09, { rz: 0.28, rx: -0.2, ...G })]), rock(0.09, '#ff8a6b', -0.38, 0.24, 0.32, [1, 1, 0.7], G), rock(0.08, '#ff8a6b', 0.41, 0.2, 0.32, [1, 1, 0.7], G)]], // red bands
    ore_gold: [1.3, [...lump('#5d5470', '#4d455e'), ...nuggets('#ffd23d', '#fff0a0')]],               // yellow nuggets in dark stone
    ore_crystal: [1.4, [...lump('#5a6480', '#4b546e'), ...shard(0, 0.16, 1.05, 0.13, '#5fd8ff', 0.05), ...shard(-0.24, 0.2, 0.72, 0.1, '#8fe6ff', 0.42), ...shard(0.25, 0.2, 0.8, 0.105, '#4bc0f5', -0.38), ...shard(0.08, 0.34, 0.45, 0.075, '#b8f1ff', -0.15, 0.3)]], // tall blue shards
    ore_diamond: [1.4, [...lump('#33324a', '#28273c'), ...[[0, 0.62, 0.3, 0.2], [-0.3, 0.36, 0.34, 0.13], [0.3, 0.38, 0.34, 0.14]].flatMap(([x, y, z, r]) => [cone(r, r * 1.5, 4, '#e9fbff', x, y - r * 0.55, z, { rx: Math.PI, ...G }), cone(r, r * 0.7, 4, '#ffffff', x, y + r * 0.55, z, G)])]], // white cut stones
  };

  const lift = (dy, parts) => parts.map(p => (p[0] === 'rock' || p[0] === 'box' || p[0] === 'cyl' || p[0] === 'cone' || p[0] === 'ring' ? [p[0], p[1], p[2], p[3], p[4] + dy, p[5], p[6]] : p));

  // ---- the way in. Stands on the door's tile, open to the south; the rock takes one tile on each side and two behind.
  const mouth = ([a, b, c], cap, ore) => [6, [
    rock(1.15, b, 0, 0.85, -1.35, [1.45, 1.1, 0.85], { ry: 0.3 }), rock(0.95, a, -1.22, 0.62, -0.42, [0.82, 1.15, 0.95], { ry: 0.5 }), rock(0.95, a, 1.22, 0.62, -0.42, [0.82, 1.1, 0.95], { ry: 2.2 }),
    rock(0.92, c, 0.05, 1.86, -0.62, [1.35, 0.6, 0.9], { ry: 0.9 }), rock(0.5, b, -1.72, 0.25, 0.12, [1, 0.85, 1], { ry: 1.7 }), rock(0.46, c, 1.7, 0.22, 0.16, [1, 0.85, 1], { ry: 0.2 }), rock(0.62, c, -0.85, 1.5, -0.62, [1, 0.85, 1], { ry: 1.2 }), rock(0.6, b, 0.95, 1.45, -0.62, [1, 0.85, 1], { ry: 0.6 }),
    ...(cap ? [rock(0.8, cap, 0.05, 2.17, -0.68, [1.3, 0.38, 0.85], { ry: 0.9 }), rock(0.5, cap, -1.2, 1.5, -0.5, [1.05, 0.34, 1], { ry: 0.5 }), rock(0.5, cap, 1.22, 1.46, -0.5, [1.05, 0.34, 1], { ry: 2.2 })] : []),
    box(1.12, 1.5, 0.5, '#07050c', 0, 0.75, -0.2, G), box(0.62, 0.72, 0.02, '#2b1a14', 0, 0.36, 0.06, G),                     // the dark, and a little lamplight far in
    box(0.17, 1.62, 0.2, WOOD, -0.62, 0.81, 0.14, { rz: -0.03 }), box(0.17, 1.62, 0.2, WOOD, 0.62, 0.81, 0.14, { rz: 0.03 }), box(1.62, 0.2, 0.24, PALE, 0, 1.66, 0.16), box(0.1, 0.42, 0.1, DARK, -0.44, 1.46, 0.18, { rz: -0.8 }), box(0.1, 0.42, 0.1, DARK, 0.44, 1.46, 0.18, { rz: 0.8 }),
    ...lift(0.46, [cyl(0.27, 0.27, 0.07, '#fff1d6', 0, 1.92, 0.3, { rx: Math.PI / 2 }, 12), bar(-0.13, 1.8, 0.12, 2.04, 0.05, DARK, 0.35), bar(0.13, 1.8, -0.12, 2.04, 0.05, DARK, 0.35), bar(-0.2, 1.95, -0.03, 2.08, 0.045, IRON, 0.37), bar(0.2, 1.95, 0.03, 2.08, 0.045, IRON, 0.37)]), // the miners' sign with its crossed picks, over the name board
    box(0.03, 0.16, 0.03, IRON, 0.36, 1.5, 0.3), box(0.17, 0.22, 0.17, '#ffd56a', 0.36, 1.32, 0.3, G), box(0.21, 0.04, 0.21, DARK, 0.36, 1.45, 0.3),
    ...[-0.24, 0.24].map(x => box(0.05, 0.05, 1.3, IRON, x, 0.07, 0.62)), ...range(4, i => [box(0.74, 0.04, 0.12, DARK, 0, 0.03, 0.2 + i * 0.32)]),
    ...[[-1.35, 0.95, 0.34, 0.15], [-1.0, 0.55, 0.42, 0.13], [-1.72, 0.45, 0.52, 0.12], [1.3, 0.85, 0.36, 0.15], [1.05, 0.42, 0.42, 0.12], [1.7, 0.4, 0.52, 0.12], [-0.72, 1.98, 0.02, 0.12], [0.85, 1.85, 0.02, 0.13]].map(([x, y, z, r], i) => rock(r, ore[i % ore.length], x, y, z, [1, 1, 0.7], { ry: i, rz: i, ...G })),
  ]];
  // Caves that are not mines. Same ground as a mine's mouth (AVWorldCaves.FOOT) and the same doorway; the name board hangs at BOARD.
  const VIOLET = '#c77dff', LAVA = '#ee5f1c', ICE = '#6fc4e8';
  const hill = ([a, b, c], cap) => [
    rock(1.15, b, 0, 0.85, -1.35, [1.45, 1.1, 0.85], { ry: 0.3 }), rock(0.95, a, -1.3, 0.62, -0.45, [0.8, 1.15, 0.95], { ry: 0.5 }), rock(0.95, a, 1.3, 0.62, -0.45, [0.8, 1.1, 0.95], { ry: 2.2 }),
    rock(0.92, c, 0.05, 1.9, -0.68, [1.4, 0.62, 0.9], { ry: 0.9 }), rock(0.5, b, -1.75, 0.25, 0.1, [1, 0.85, 1], { ry: 1.7 }), rock(0.46, c, 1.75, 0.22, 0.12, [1, 0.85, 1], { ry: 0.2 }),
    ...(cap ? [rock(0.86, cap, 0.05, 2.2, -0.72, [1.35, 0.4, 0.85], { ry: 0.9 }), rock(0.52, cap, -1.3, 1.52, -0.52, [1.05, 0.36, 1], { ry: 0.5 }), rock(0.52, cap, 1.3, 1.48, -0.52, [1.05, 0.36, 1], { ry: 2.2 })] : []),
  ];
  const hole = (light, w = 1.12, h = 1.5) => [box(w, h, 0.5, '#07050c', 0, h / 2, -0.2, G), box(w * 0.56, h * 0.48, 0.02, light, 0, h * 0.24, 0.06, G)];
  const arch = (c, c2, z = 0.12) => [...[-1, 1].flatMap(s => range(3, i => [box(0.32, 0.36, 0.34, i % 2 ? c : c2, s * 0.72, 0.18 + i * 0.37, z)])), ...range(7, i => { const t = Math.PI * i / 6; return [box(0.34, 0.3, 0.34, i % 2 ? c2 : c, Math.cos(t) * 0.72, 1.1 + Math.sin(t) * 0.52, z, { rz: t - Math.PI / 2 })]; })];
  const lamp = (x, y, z, c) => [box(0.17, 0.22, 0.17, c, x, y, z, G), box(0.22, 0.05, 0.22, DARK, x, y + 0.13, z)];
  const fire = (x, y, z, c, k = 1) => [cyl(0.17 * k, 0.1 * k, 0.14 * k, IRON, x, y, z), cone(0.13 * k, 0.36 * k, 6, c, x, y + 0.24 * k, z, G), cone(0.06 * k, 0.2 * k, 5, '#fff6d8', x, y + 0.18 * k, z + 0.07 * k, G)];
  const LOOKS = {
    // a road that goes under the hill: a dressed stone arch with a lamp on each side
    tunnel: [6, [...hill(['#8d8478', '#7b7268', '#9a9184'], '#6f9c4b'), ...hole('#3a2a1c', 1.16, 1.5), ...arch('#b9b2a4', '#a59d8f'), ...[-1.08, 1.08].flatMap(x => [box(0.09, 0.09, 0.4, IRON, x, 1.42, 0.3), ...lamp(x, 1.24, 0.46, '#ffd56a')]),
      ...range(4, i => [box(0.9 + i % 2 * 0.12, 0.05, 0.26, i % 2 ? '#a59d8f' : '#b9b2a4', 0, 0.03, 0.35 + i * 0.3)])]],
    // a den under a mound of earth, held together by roots; something looks out
    den: [6, [...hill(['#7a5f45', '#6a513b', '#87694c'], '#6f9c4b'), ...hole('#1d120c', 1.1, 1.3), ...[-0.16, 0.16].map(x => box(0.09, 0.07, 0.03, '#ffe27a', x - 0.1, 0.62, 0.09, G)),
      ...[[-0.95, 0, -0.62, 1.2, 0.2], [0.95, 0, 0.62, 1.25, 0.2], [-0.62, 1.2, 0.1, 1.62, 0.19], [0.62, 1.25, 0, 1.6, 0.18], [-1.3, 0.05, -0.85, 1.0, 0.12], [1.35, 0.02, 0.9, 0.95, 0.13], [-0.3, 1.52, -0.42, 1.0, 0.07], [0.34, 1.5, 0.42, 1.08, 0.06]].map(([x0, y0, x1, y1, t], i) => bar(x0, y0, x1, y1, t, i % 2 ? '#5d4027' : '#6f4d30', 0.2)),
      cyl(0.3, 0.42, 0.6, '#6f4d30', 0.75, 2.45, -0.7), cyl(0.27, 0.27, 0.03, '#c79a63', 0.75, 2.76, -0.7), rock(0.42, '#5f8f3f', -0.75, 2.4, -0.65, [1.2, 0.8, 1]), rock(0.3, '#7fb04e', -1.6, 1.1, 0, [1.2, 0.7, 1]), ...[[-1.2, 0.18, 0.5], [1.3, 0.16, 0.52]].flatMap(([x, y, z]) => [cyl(0.05, 0.06, 0.22, '#f0e4cc', x, y, z), cyl(0.05, 0.17, 0.12, '#c94f3f', x, y + 0.15, z)])]],
    // a house for the dead: steps, columns, a gable with a pale face, and violet fire
    crypt: [6, [rock(1.15, '#4a4157', 0, 0.7, -1.4, [1.55, 0.95, 0.8], { ry: 0.3 }), box(3.1, 1.86, 1.5, '#5d5570', 0, 0.93, -0.72), box(3.4, 0.16, 1.9, '#77708c', 0, 1.62, -0.6), box(3.3, 0.14, 1.7, '#4a4459', 0, 0.07, -0.55), ...hole('#33204a', 1.06, 1.42),
      ...[-1.32, -0.72, 0.72, 1.32].flatMap(x => [box(0.36, 0.14, 0.36, '#77708c', x, 0.2, 0.22), cyl(0.12, 0.14, 1.2, '#8f88a6', x, 0.86, 0.22, {}, 8), box(0.34, 0.12, 0.34, '#77708c', x, 1.5, 0.22)]),
      ...range(6, i => [box(3.3 - i * 0.56, 0.13, 1.5, i % 2 ? '#6b6480' : '#5d5570', 0, 2.2 + i * 0.12, -0.6)]), rock(0.2, '#e9e2d2', 0, 2.42, 0.2, [1, 1.05, 0.7]), ...[-0.07, 0.07].map(x => box(0.07, 0.08, 0.04, '#1a1222', x, 2.44, 0.34)),
      ...[-1.02, 1.02].flatMap(x => fire(x, 0.5, 0.62, VIOLET)), ...[-1.02, 1.02].map(x => cyl(0.06, 0.12, 0.44, IRON, x, 0.22, 0.62)), ...range(2, i => [box(1.5 + i * 0.3, 0.07, 0.3, i ? '#5d5570' : '#6b6480', 0, 0.1 - i * 0.05, 0.42 + i * 0.26)])]],
    // a grave mound of turf with standing stones, their marks still lit
    barrow: [6, [...hill(['#6f7a58', '#5f6a4c', '#7c8862'], '#8a9a62'), ...hole('#1f2a33', 1.02, 1.36), rock(0.42, '#8b8996', -0.74, 0.72, 0.1, [0.72, 1.85, 0.7], { ry: 0.3 }), rock(0.42, '#7d7b88', 0.74, 0.72, 0.1, [0.72, 1.85, 0.7], { ry: 1.4 }), box(2.0, 0.36, 0.5, '#8b8996', 0, 1.52, 0.06, { rz: 0.02 }),
      ...[[-1.62, 0.55, 0.42, -0.08], [1.62, 0.5, 0.45, 0.1], [-2.1, 0.32, 0.1, 0.12], [2.1, 0.36, 0.05, -0.1]].flatMap(([x, h, z, rz], i) => [box(0.34, h * 2, 0.24, i % 2 ? '#7d7b88' : '#918f9c', x, h, z, { rz }), box(0.05, h * 0.8, 0.02, '#8fd8ff', x, h * 1.1, z + 0.13, { rz, ...G }), box(0.17, 0.05, 0.02, '#8fd8ff', x, h * 1.25, z + 0.13, { rz: rz + 0.5, ...G })])]],
    // black pillars of basalt, and lava coming down between them
    volcano: [6, [...hill(['#3d3540', '#322b36', '#483f4c'], null), ...hole('#b8401c', 1.12, 1.5), box(0.34, 0.5, 0.02, '#ff8a30', 0, 0.26, 0.08, G),
      ...[[-0.78, 1.5], [-1.08, 1.95], [-1.38, 1.3], [0.78, 1.55], [1.08, 1.8], [1.4, 1.15], [-1.7, 0.75], [1.72, 0.7]].map(([x, h], i) => cyl(0.2, 0.2, h, i % 2 ? '#4b4350' : '#5a515f', x, h / 2, 0.05 + i % 3 * 0.09, {}, 6)), box(1.9, 0.26, 0.46, '#5a515f', 0, 1.62, 0.02),
      cone(1.0, 0.8, 7, '#322b36', 0, 2.62, -0.9), rock(0.42, LAVA, 0, 2.92, -0.9, [1, 0.5, 1], G), ...[[-0.5, 2.5, -0.95, 2.05], [0.55, 2.55, 0.9, 2.0], [-1.24, 1.2, -1.24, 0.1], [1.25, 1.1, 1.25, 0.1]].map(([x0, y0, x1, y1], i) => bar(x0, y0, x1, y1, 0.13, i % 2 ? '#f08a24' : LAVA, i < 2 ? -0.12 : 0.34, G)),
      ...[[-1.24, 0.56], [1.25, 0.6]].map(([x, z]) => cyl(0.3, 0.34, 0.05, LAVA, x, 0.03, z, G, 9))]],
    // a tomb gate cut in sandstone, with the sun over the door
    vault: [6, [rock(1.15, '#b98450', 0, 0.8, -1.4, [1.6, 1.1, 0.8], { ry: 0.3 }), box(1.9, 2.0, 1.0, '#d9aa6c', 0, 1.0, -0.62), ...[-1.22, 1.22].flatMap(x => [cyl(0.4, 0.58, 2.35, '#e3b87a', x, 1.17, -0.3, { ry: Math.PI / 4 }, 4), box(0.86, 0.16, 0.86, '#c98f4e', x, 2.4, -0.3), box(0.7, 0.13, 0.03, '#2f7f98', x, 1.55, 0.09), box(0.74, 0.07, 0.03, '#b8432f', x, 1.4, 0.11), box(0.1, 0.5, 0.03, '#2f7f98', x, 0.85, 0.17), rock(0.1, '#ffd23d', x, 1.18, 0.16, [1, 1, 0.5], G)]),
      box(2.3, 0.3, 0.7, '#c98f4e', 0, 2.24, -0.35), box(1.5, 0.12, 0.6, '#e3b87a', 0, 1.62, -0.1), ...hole('#4a2f12', 1.06, 1.52), cyl(0.27, 0.27, 0.08, '#ffd23d', 0, 2.62, -0.02, { rx: Math.PI / 2, ...G }, 14), ...[-1, 1].flatMap(s => range(3, i => [box(0.62 - i * 0.12, 0.1, 0.05, i % 2 ? '#2f7f98' : '#e0a83a', s * (0.56 - i * 0.05), 2.7 - i * 0.11, -0.04, { rz: s * 0.14 })])),
      ...range(3, i => [box(1.7 + i * 0.3, 0.07, 0.3, i % 2 ? '#c98f4e' : '#e3b87a', 0, 0.12 - i * 0.04, 0.3 + i * 0.28)]), ...[-1.5, 1.5].flatMap(x => [cyl(0.05, 0.09, 0.5, DARK, x, 0.25, 0.62), ...fire(x, 0.55, 0.62, '#ffb347', 0.9)])]],
    // an arch of ice under a drift of snow
    ice: [6, [...hill(['#8fb2cf', '#7a9dbd', '#a5c4dc'], '#f4faff'), ...hole('#2f6f9c', 1.1, 1.46), ...[[-0.8, 0.1, 1.5, 0.2, 0.05], [0.8, 0.1, 1.6, 0.2, -0.05], [-1.14, 0.3, 1.15, 0.16, 0.18], [1.14, 0.3, 1.05, 0.16, -0.2], [-1.6, 0.35, 0.7, 0.13, 0.3], [1.6, 0.35, 0.8, 0.13, -0.28]].flatMap(([x, z, h, r, rz], i) => [cyl(r, r * 1.1, h, i % 2 ? ICE : '#8fd6f0', x, h / 2, z, { rz, ...G }, 6), cone(r, r * 2, 6, '#c8eefa', x - Math.sin(rz) * (h / 2 + r), h + r * 0.7, z, { rz, ...G })]),
      box(1.7, 0.26, 0.4, '#c4e6f6', 0, 1.62, 0.06), ...range(6, i => [cone(0.05, 0.22 + i % 3 * 0.1, 5, '#e6f8ff', -0.45 + i * 0.18, 1.4 - i % 3 * 0.05, 0.22, { rx: Math.PI, ...G })]), rock(0.32, '#f4faff', -1.5, 0.12, 0.5, [1.4, 0.5, 1]), rock(0.36, '#f4faff', 1.55, 0.12, 0.48, [1.4, 0.5, 1])]],
    // a sea cave: worn pale rock, shells and coral, and a pool of light inside
    grotto: [6, [...hill(['#d8c39c', '#c4ad86', '#e6d4b0'], null), ...hole('#2f9fae', 1.16, 1.42), ...arch('#e6d4b0', '#cbb58d'), box(1.0, 0.03, 0.9, '#6fd3dc', 0, 0.02, 0.5, G),
      ...[[-1.25, 0, '#e8756a'], [1.3, 0.02, '#f0a04a'], [1.66, 0.08, '#e8756a']].flatMap(([x, z, c]) => [bar(x, 0, x, 0.62, 0.1, c, 0.5 + z), bar(x, 0.3, x - 0.24, 0.6, 0.08, c, 0.5 + z), bar(x, 0.36, x + 0.22, 0.72, 0.08, c, 0.5 + z)]),
      ...[[-0.95, 1.95, 0.2], [0.98, 1.92, 0.2]].map(([x, y, z]) => cone(0.24, 0.12, 9, '#f6b8c0', x, y, z, { rx: Math.PI / 2 })), rock(0.13, '#fff4fb', -1.7, 0.42, 0.42, [1, 1, 1], G), cyl(0.3, 0.16, 0.12, '#f6b8c0', -1.7, 0.28, 0.4, {}, 9), rock(0.5, '#4f9b7a', -1.35, 1.35, -0.3, [1, 0.3, 0.9]), rock(0.42, '#4f9b7a', 1.35, 1.32, -0.3, [1, 0.3, 0.9])]],
  };
  const BOARD = { y: 1.94, z: 0.44, w: 2.3, h: 0.34 }; // where a cave's name hangs, from its door: over the opening on every look
  const PLACES = {
    cv_mouth: mouth(['#8d8478', '#7b7268', '#9a9184'], '#6f9c4b', ['#e8772e', '#5fd8ff']), cv_mouth_sand: mouth(['#cf9b62', '#b98450', '#e0b179'], null, ['#ffd23d', '#e8772e']),
    cv_mouth_snow: mouth(['#7f8da3', '#6d7a90', '#93a1b6'], '#f2f8ff', ['#5fd8ff', '#ffffff']), cv_mouth_dark: mouth(['#5a5068', '#4a4157', '#6b6079'], null, ['#c77dff', '#ffd23d']),
    // ---- inside
    cv_cart: [1.7, [box(0.95, 0.42, 0.62, IRON, 0, 0.45, 0), box(1.03, 0.07, 0.7, '#3d424e', 0, 0.67, 0), ...[[-0.3, 0.33], [0.3, 0.33], [-0.3, -0.33], [0.3, -0.33]].map(([x, z]) => cyl(0.15, 0.15, 0.07, '#2c2f38', x, 0.17, z, { rx: Math.PI / 2 }, 10)), ...range(5, i => [rock(0.17, i % 2 ? '#e8772e' : '#ffd23d', -0.32 + i * 0.16, 0.74, (i % 2 - 0.5) * 0.2, [1, 0.9, 1], { ry: i, ...G })])]],
    cv_rail: [1, [...[-0.24, 0.24].map(z => box(1.02, 0.05, 0.05, IRON, 0, 0.07, z)), ...range(3, i => [box(0.12, 0.04, 0.74, DARK, -0.33 + i * 0.33, 0.03, 0)])]],
    cv_spike: [1.2, [cone(0.26, 1.15, 6, '#6d6472', 0, 0.56, 0), cone(0.18, 0.7, 5, '#5b5360', -0.28, 0.34, 0.1), cone(0.15, 0.5, 5, '#7a7080', 0.27, 0.25, 0.12)]],
    cv_lamp: [1.2, [box(0.1, 1.35, 0.1, WOOD, 0, 0.67, 0), box(0.45, 0.08, 0.08, WOOD, 0.16, 1.3, 0), box(0.2, 0.26, 0.2, '#ffd56a', 0.32, 1.08, 0, G), box(0.25, 0.05, 0.25, DARK, 0.32, 1.23, 0), rock(0.17, '#5b5360', -0.08, 0.08, 0.05)]],
    cv_crates: [1.3, [box(0.55, 0.48, 0.5, PALE, -0.18, 0.24, 0), box(0.58, 0.06, 0.53, WOOD, -0.18, 0.44, 0), box(0.4, 0.34, 0.4, '#8d6440', 0.32, 0.17, 0.12), bar(0.1, 0.1, 0.52, 0.95, 0.05, WOOD, 0.36), ring(0.17, 0.035, IRON, 0.52, 0.93, 0.36, { rz: 0.4 })]],
  };
  const MODELS = { ...ORES, ...PLACES, ...Object.fromEntries(Object.entries(LOOKS).map(([look, model]) => [`cv_${look}`, model])) };
  root.AVAreaProps.add(MODELS);
  /** The entrance of a cave: its own look (`look` in the cave tables), or a mine's mouth in the rock of the ground it stands on (AVWorld biome keys). */
  const mouthFor = (biome, look) => LOOKS[look] ? `cv_${look}` : (['ember', 'coast'].includes(biome) ? 'cv_mouth_sand' : biome === 'frost' ? 'cv_mouth_snow' : ['volcanic', 'crypt', 'abyss', 'rift', 'storm'].includes(biome) ? 'cv_mouth_dark' : 'cv_mouth');
  root.AVCaveProps = { MODELS, has: key => Object.hasOwn(MODELS, key), mouthFor, BOARD };
})(typeof window !== 'undefined' ? window : globalThis);
