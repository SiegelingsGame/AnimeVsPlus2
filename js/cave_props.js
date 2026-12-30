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

  // ---- the way in. Stands on the door's tile, open to the south; the rock takes one tile on each side and two behind.
  const mouth = ([a, b, c], cap, ore) => [6, [
    rock(1.15, b, 0, 0.85, -1.35, [1.45, 1.1, 0.85], { ry: 0.3 }), rock(0.95, a, -1.22, 0.62, -0.42, [0.82, 1.15, 0.95], { ry: 0.5 }), rock(0.95, a, 1.22, 0.62, -0.42, [0.82, 1.1, 0.95], { ry: 2.2 }),
    rock(0.92, c, 0.05, 1.86, -0.62, [1.35, 0.6, 0.9], { ry: 0.9 }), rock(0.5, b, -1.72, 0.25, 0.12, [1, 0.85, 1], { ry: 1.7 }), rock(0.46, c, 1.7, 0.22, 0.16, [1, 0.85, 1], { ry: 0.2 }), rock(0.62, c, -0.85, 1.5, -0.62, [1, 0.85, 1], { ry: 1.2 }), rock(0.6, b, 0.95, 1.45, -0.62, [1, 0.85, 1], { ry: 0.6 }),
    ...(cap ? [rock(0.8, cap, 0.05, 2.17, -0.68, [1.3, 0.38, 0.85], { ry: 0.9 }), rock(0.5, cap, -1.2, 1.5, -0.5, [1.05, 0.34, 1], { ry: 0.5 }), rock(0.5, cap, 1.22, 1.46, -0.5, [1.05, 0.34, 1], { ry: 2.2 })] : []),
    box(1.12, 1.5, 0.5, '#07050c', 0, 0.75, -0.2, G), box(0.62, 0.72, 0.02, '#2b1a14', 0, 0.36, 0.06, G),                     // the dark, and a little lamplight far in
    box(0.17, 1.62, 0.2, WOOD, -0.62, 0.81, 0.14, { rz: -0.03 }), box(0.17, 1.62, 0.2, WOOD, 0.62, 0.81, 0.14, { rz: 0.03 }), box(1.62, 0.2, 0.24, PALE, 0, 1.66, 0.16), box(0.1, 0.42, 0.1, DARK, -0.44, 1.46, 0.18, { rz: -0.8 }), box(0.1, 0.42, 0.1, DARK, 0.44, 1.46, 0.18, { rz: 0.8 }),
    cyl(0.27, 0.27, 0.07, '#fff1d6', 0, 1.92, 0.3, { rx: Math.PI / 2 }, 12), bar(-0.13, 1.8, 0.12, 2.04, 0.05, DARK, 0.35), bar(0.13, 1.8, -0.12, 2.04, 0.05, DARK, 0.35), bar(-0.2, 1.95, -0.03, 2.08, 0.045, IRON, 0.37), bar(0.2, 1.95, 0.03, 2.08, 0.045, IRON, 0.37), // crossed picks
    box(0.03, 0.16, 0.03, IRON, 0.36, 1.5, 0.3), box(0.17, 0.22, 0.17, '#ffd56a', 0.36, 1.32, 0.3, G), box(0.21, 0.04, 0.21, DARK, 0.36, 1.45, 0.3),
    ...[-0.24, 0.24].map(x => box(0.05, 0.05, 1.3, IRON, x, 0.07, 0.62)), ...range(4, i => [box(0.74, 0.04, 0.12, DARK, 0, 0.03, 0.2 + i * 0.32)]),
    ...[[-1.35, 0.95, 0.34, 0.15], [-1.0, 0.55, 0.42, 0.13], [-1.72, 0.45, 0.52, 0.12], [1.3, 0.85, 0.36, 0.15], [1.05, 0.42, 0.42, 0.12], [1.7, 0.4, 0.52, 0.12], [-0.72, 1.98, 0.02, 0.12], [0.85, 1.85, 0.02, 0.13]].map(([x, y, z, r], i) => rock(r, ore[i % ore.length], x, y, z, [1, 1, 0.7], { ry: i, rz: i, ...G })),
  ]];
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
  const MODELS = { ...ORES, ...PLACES };
  root.AVAreaProps.add(MODELS);
  /** The mouth that suits the ground a cave door stands on (AVWorld biome keys). */
  const mouthFor = biome => (['ember', 'coast'].includes(biome) ? 'cv_mouth_sand' : biome === 'frost' ? 'cv_mouth_snow' : ['volcanic', 'crypt', 'abyss', 'rift', 'storm'].includes(biome) ? 'cv_mouth_dark' : 'cv_mouth');
  root.AVCaveProps = { MODELS, has: key => Object.hasOwn(MODELS, key), mouthFor };
})(typeof window !== 'undefined' ? window : globalThis);
