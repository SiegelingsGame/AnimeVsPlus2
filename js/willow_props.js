/* Willowmere's own things (keys wm_*), in the format of js/area_props.js: one part list each, built solid in the 3D view and drawn
 * from the front as the 2D picture. js/world.js `town(0)` places them. js/world3d.js bakes all of them into one mesh, so a few
 * hundred small parts cost one draw call. Godot: one scene per prop in a MultiMesh or merged by the importer. */
(function (root) {
  'use strict';
  const { box, cyl, ball, cone, bar, ring, range } = root.AVAreaProps.tools;
  const WOOD = '#7a5233', PALE = '#b98a58', DARK = '#4a3220', IRON = '#4b4f5c', STONE = '#a39a8c', STONE2 = '#8b8376', SOIL = '#6a4730', LEAF = '#5f9a41', LEAF2 = '#7fb655', DEEP = '#467a35',
    RED = '#d8503f', CREAM = '#fff1d6', TEAL = '#3f8f96', YOLK = '#f2c14a', PINK = '#ee86a6', VIOLET = '#9a78d2', ROPE = '#d8bd88', STRAW = '#dcb75c', WATER = '#5aa9d6';
  const bloom = [RED, YOLK, PINK, '#fff6e8', VIOLET], flower = (x, z, i, h = 0.34) => [box(0.03, h, 0.03, DEEP, x, h / 2, z), ball(0.075, bloom[i % 5], x, h + 0.03, z), ball(0.035, i % 5 === 1 ? '#8a4a1e' : YOLK, x, h + 0.06, z + 0.05)];
  const crate = (x, y, z, w, h, d) => [box(w, h, d, PALE, x, y + h / 2, z), box(w + 0.03, 0.05, d + 0.03, WOOD, x, y + 0.05, z), box(w + 0.03, 0.05, d + 0.03, WOOD, x, y + h - 0.03, z)];
  const heap = (x, y, z, r, c, c2) => range(7, i => [ball(r, i % 3 ? c : c2, x + (i % 3 - 1) * r * 1.7, y + (i > 4 ? r * 1.2 : 0), z + (Math.floor(i / 3) - 0.7) * r * 1.5)]);
  const stall = (a, b, goods) => [
    ...[-0.62, 0.62].flatMap(x => [box(0.08, 1.75, 0.08, WOOD, x, 0.88, -0.32), box(0.08, 1.45, 0.08, WOOD, x, 0.72, 0.34)]),
    box(1.36, 0.1, 0.62, PALE, 0, 0.62, 0.08), box(1.3, 0.5, 0.06, WOOD, 0, 0.33, 0.34), ...range(5, i => [box(0.03, 0.5, 0.02, DARK, -0.52 + i * 0.26, 0.33, 0.38)]),
    ...range(6, i => [box(0.25, 0.05, 0.95, i % 2 ? a : b, -0.625 + i * 0.25, 1.62, 0.04, { rx: 0.34 }), box(0.25, 0.17, 0.03, i % 2 ? a : b, -0.625 + i * 0.25, 1.4, 0.49)]),
    ...goods];
  const row = (n, f) => range(n, i => f(-0.38 + i * 0.76 / (n - 1), i));

  /** A town house at a third of its size, for the way the town looks from the open road. x, z: its middle. */
  const cottage = (x, z, w, d, h, { wall, roof, ridge, door, beam = '#6d4a2e', shutters, chimney }) => {
    const rise = d * 0.62, over = 0.14, run = d / 2 + over, slope = Math.hypot(run, rise), turn = Math.atan2(rise, run), front = z + d / 2, out = [];
    out.push(box(w + 0.08, 0.14, d + 0.08, STONE2, x, 0.07, z), box(w, h, d, wall, x, h / 2, z));
    for (let i = 0; i < 5; i++) out.push(box(w - 0.02, rise / 5 + 0.01, d * (1 - (i + 0.5) / 5), wall, x, h + rise * (i + 0.5) / 5, z));
    for (const s of [-1, 1]) out.push(box(w + over * 2, 0.09, slope + 0.06, s > 0 ? roof : ridge, x, h + rise / 2 + 0.04, z + s * run / 2, { rx: s * turn }));
    for (let i = 1; i < 4; i++) out.push(box(w + over * 2 + 0.02, 0.03, 0.05, ridge, x, h + rise * (1 - i / 4) + 0.1, z + run * i / 4, { rx: turn })); // courses of tiles
    out.push(box(w + over * 2 + 0.06, 0.1, 0.14, ridge, x, h + rise + 0.05, z));
    for (const k of [-1, 1]) out.push(box(0.08, h, 0.05, beam, x + k * (w / 2 - 0.04), h / 2, front)); out.push(box(w, 0.07, 0.05, beam, x, h - 0.05, front));
    out.push(box(0.4, 0.66, 0.05, '#f0e4cb', x, 0.33, front + 0.01), box(0.3, 0.58, 0.06, door, x, 0.31, front + 0.02), ball(0.03, '#f4cf6a', x + 0.09, 0.3, front + 0.06), box(0.5, 0.07, 0.2, '#c6bcaa', x, 0.035, front + 0.1));
    out.push(box(0.56, 0.05, 0.24, roof, x, 0.76, front + 0.1, { rx: 0.4 }));
    for (const k of w > 2.2 ? [-0.36, -0.2, 0.2, 0.36] : [-0.32, 0.32]) { const X = x + k * w; out.push(box(0.27, 0.32, 0.04, '#f0e4cb', X, h * 0.55, front + 0.01), box(0.2, 0.25, 0.05, '#ffdf96', X, h * 0.55, front + 0.015), box(0.02, 0.25, 0.06, beam, X, h * 0.55, front + 0.015)); if (shutters) for (const q of [-1, 1]) out.push(box(0.08, 0.3, 0.05, shutters, X + q * 0.17, h * 0.55, front + 0.01)); }
    if (chimney) out.push(box(0.24, 0.62, 0.24, '#958a7c', x + w * 0.28, h + rise + 0.05, z - 0.1), box(0.3, 0.06, 0.3, '#7a7065', x + w * 0.28, h + rise + 0.38, z - 0.1));
    return out;
  };
  const at = (parts, x, z, k) => parts.map(([shape, dims, c, px, py, pz, o]) => [shape, Array.isArray(dims) ? dims.map((v, i) => (shape === 'box' || i < (shape === 'cyl' ? 3 : 2)) ? v * k : v) : dims * k, c, x + px * k, py * k, z + pz * k, o]);
  const lamp = (x, z) => [box(0.06, 1.05, 0.06, '#2c2622', x, 0.52, z), box(0.17, 0.2, 0.17, '#ffe08a', x, 1.13, z), cone(0.16, 0.12, 4, '#2c2622', x, 1.29, z, { ry: 0.785 })];

  /** A rope of flags `span` tiles long, between two lamps. */
  const flags = span => range(span * 4, i => { const at = k => 2.35 - 0.42 * 4 * k * (1 - k), a = i / span / 4, b = (i + 1) / span / 4; return [bar((a - 0.5) * span, at(a), (b - 0.5) * span, at(b), 0.022, ROPE), cone(0.12, 0.26, 3, [RED, YOLK, TEAL, CREAM, PINK][i % 5], ((a + b) / 2 - 0.5) * span, at((a + b) / 2) - 0.14, 0, { rx: Math.PI })]; });
  root.AVAreaProps.add({
    // the gate over the road, wide enough for a cart. Its own model, so it can turn see-through while the party stands behind it
    wm_town_gate: [4, [
      ...[-1.3, 1.3].flatMap(x => [box(0.4, 0.36, 0.4, STONE, x, 0.18, 0), box(0.22, 2.2, 0.22, WOOD, x, 1.1, 0), box(0.3, 0.08, 0.3, DARK, x, 2.14, 0), box(0.07, 0.5, 0.07, WOOD, x * 0.8, 1.86, 0, { rz: x > 0 ? 0.785 : -0.785 }), box(0.24, 0.7, 0.03, x > 0 ? TEAL : RED, x, 1.35, 0.13), box(0.24, 0.07, 0.04, YOLK, x, 1.04, 0.13)]),
      box(3.1, 0.16, 0.18, WOOD, 0, 2.24, 0), box(3.3, 0.07, 0.42, '#b8503f', 0, 2.46, 0.17, { rx: 0.5 }), box(3.3, 0.07, 0.42, '#9c3d33', 0, 2.46, -0.17, { rx: -0.5 })]],
    // Willowmere from the world road: its gate, and the inn, guild, Arcana, shop and houses that stand behind it. Origin: the gate.
    wm_town: [15, [
      ...cottage(-5.3, -1.5, 2.5, 1.5, 1.2, { wall: '#f3e6c8', roof: '#b8503f', ridge: '#9c3d33', door: '#3f7a4d', shutters: '#3f7a4d', chimney: true }),
      ...cottage(-2.55, -1.0, 1.7, 1.2, 0.9, { wall: '#f2e4c0', roof: '#c9a254', ridge: '#b48c42', door: '#2f7f86', shutters: '#2f7f86', chimney: true }),
      ...cottage(-4.7, 1.3, 2.5, 1.3, 1.15, { wall: '#dcd6cc', roof: '#3f5f96', ridge: '#334f80', door: '#7b4a26', shutters: '#33507f' }),
      ...cottage(-2.75, 3.1, 1.6, 1.15, 1.0, { wall: '#e9e0ea', roof: '#6b54a0', ridge: '#574388', door: '#5a3f8f' }),
      cyl(0.46, 0.5, 1.7, '#e9e0ea', -3.95, 0.85, 3.2, {}, 12), cyl(0.5, 0.5, 0.08, '#4f3f63', -3.95, 1.65, 3.2, {}, 12), cone(0.66, 1.05, 12, '#574388', -3.95, 2.2, 3.2), ball(0.08, '#f4cf6a', -3.95, 2.76, 3.2), box(0.2, 0.32, 0.05, '#d9c4ff', -3.95, 1.1, 3.68),
      ...cottage(2.5, -1.45, 1.9, 1.2, 1.05, { wall: '#f0e0c4', roof: '#3f8088', ridge: '#326a74', door: '#b0533a', chimney: true }),
      ...range(7, i => [box(0.26, 0.04, 0.34, i % 2 ? CREAM : '#e8604c', 1.72 + i * 0.26, 0.86, -0.68, { rx: 0.45 })]),
      ...lamp(-1.75, 0.35), ...lamp(1.75, 0.35),
      // a low wall beside the gate, hedges and flowers along the way in
      ...range(8, i => [box(0.27, 0.3 + (i % 2) * 0.03, 0.22, i % 2 ? STONE : STONE2, 1.62 + i * 0.27, 0.16, -0.36)]), box(2.2, 0.06, 0.28, '#b8afa0', 2.56, 0.35, -0.36),
      ...range(5, i => at([ball(0.36, LEAF, 0, 0.3, 0), ball(0.27, LEAF2, 0.27, 0.25, 0.08), ball(0.25, DEEP, -0.25, 0.24, 0.02), ball(0.05, PINK, 0.1, 0.5, 0.26), ball(0.05, CREAM, -0.14, 0.42, 0.3)], ...[[-1.75, 1.6], [-1.8, 2.6], [-6.5, 0.2], [-1.75, 0.95], [-6.4, 2.0]][i], 0.75)),
      ...range(9, i => flower(-3.35 + i * 0.2, -0.14 + (i % 2) * 0.12, i, 0.2)), ...range(6, i => flower(1.75 + i * 0.3, -0.06, i + 2, 0.18))]],
    // ---- the green
    wm_willow: [4, [cyl(0.24, 0.4, 1.5, '#7b5a3a', 0, 0.75, 0, {}, 8), cyl(0.14, 0.22, 1.1, '#7b5a3a', 0.2, 1.75, 0, { rz: -0.35 }, 7), cyl(0.13, 0.2, 1.1, '#6e5034', -0.24, 1.75, 0.05, { rz: 0.4 }, 7), ...range(5, i => [box(0.5, 0.12, 0.16, '#6e5034', Math.cos(i * 1.26) * 0.36, 0.05, Math.sin(i * 1.26) * 0.36, { ry: -i * 1.26 })]),
      ball(0.95, '#7fae4e', 0, 2.75, 0), ball(0.75, '#8dbd58', 0.72, 2.5, 0.12), ball(0.75, '#74a447', -0.75, 2.5, 0), ball(0.7, '#86b653', 0.05, 2.5, 0.6), ball(0.65, '#6b9b42', 0, 2.55, -0.65),
      ...range(26, i => { const a = i * 0.2417 * 2, r = 1.18 + (i % 3) * 0.12, h = 1.0 + (i * 7 % 5) * 0.17; return [box(0.13, h, 0.13, ['#86b653', '#9ac765', '#74a447'][i % 3], Math.cos(a) * r, 2.4 - h / 2, Math.sin(a) * r)]; })]],
    wm_well: [1.7, [cyl(0.52, 0.58, 0.58, STONE, 0, 0.29, 0, {}, 12), ...range(12, i => [box(0.24, 0.12, 0.16, i % 2 ? STONE2 : '#b8afa0', Math.cos(i * 0.5236) * 0.49, 0.62, Math.sin(i * 0.5236) * 0.49, { ry: Math.PI / 2 - i * 0.5236 })]), cyl(0.4, 0.4, 0.03, WATER, 0, 0.6, 0, {}, 12),
      ...[-0.56, 0.56].flatMap(x => [box(0.1, 1.5, 0.1, WOOD, x, 0.85, 0)]), box(1.3, 0.08, 0.08, DARK, 0, 1.32, 0), box(1.5, 0.07, 0.6, '#b8503f', 0, 1.72, 0.24, { rx: 0.6 }), box(1.5, 0.07, 0.6, '#9c3d33', 0, 1.72, -0.24, { rx: -0.6 }), box(0.025, 0.42, 0.025, ROPE, 0.08, 1.1, 0), cyl(0.13, 0.1, 0.2, PALE, 0.08, 0.86, 0),
      cyl(0.13, 0.1, 0.2, PALE, 0.72, 0.1, 0.4), cyl(0.1, 0.1, 0.02, WATER, 0.72, 0.19, 0.4)]],
    wm_bench: [1.3, [...range(3, i => [box(1.0, 0.05, 0.12, i % 2 ? PALE : '#a97a4a', 0, 0.36, -0.1 + i * 0.14)]), box(1.0, 0.1, 0.04, PALE, 0, 0.56, -0.2), box(1.0, 0.1, 0.04, '#a97a4a', 0, 0.72, -0.23), ...[-0.42, 0.42].flatMap(x => [box(0.06, 0.36, 0.36, IRON, x, 0.18, 0.03), box(0.05, 0.5, 0.05, IRON, x, 0.56, -0.24)])]],
    // ---- outside the doors
    wm_table: [1.4, [cyl(0.42, 0.42, 0.06, PALE, 0, 0.56, 0, {}, 12), cyl(0.07, 0.1, 0.54, WOOD, 0, 0.28, 0), ...[[-0.52, 0.1], [0.52, 0.14]].flatMap(([x, z]) => [cyl(0.15, 0.13, 0.32, WOOD, x, 0.16, z), cyl(0.16, 0.16, 0.05, '#a97a4a', x, 0.33, z)]), cyl(0.07, 0.07, 0.15, '#d9a64a', -0.15, 0.66, 0.1), cyl(0.075, 0.075, 0.04, CREAM, -0.15, 0.75, 0.1), cyl(0.07, 0.07, 0.15, '#d9a64a', 0.17, 0.66, 0.05), cyl(0.075, 0.075, 0.04, CREAM, 0.17, 0.75, 0.05), box(0.2, 0.06, 0.12, '#c98a4a', 0, 0.62, -0.18)]],
    wm_wood: [1.2, [...range(3, r => range(5 - r, i => [cyl(0.1, 0.1, 0.7, (i + r) % 2 ? '#8d6440' : '#a0744c', -0.4 + r * 0.1 + i * 0.2, 0.1 + r * 0.175, 0, { rx: Math.PI / 2 }, 8), cyl(0.075, 0.075, 0.02, '#e0bd88', -0.4 + r * 0.1 + i * 0.2, 0.1 + r * 0.175, 0.36, { rx: Math.PI / 2 }, 8)])), box(0.05, 0.62, 0.5, DARK, -0.54, 0.31, 0), box(0.05, 0.62, 0.5, DARK, 0.54, 0.31, 0)]],
    wm_crates: [1.2, [...crate(-0.2, 0, -0.05, 0.56, 0.4, 0.5), ...crate(0.32, 0, 0.12, 0.42, 0.28, 0.42), ...heap(-0.2, 0.42, -0.05, 0.085, RED, '#e9764f'), ...heap(0.32, 0.3, 0.12, 0.07, LEAF2, YOLK)]],
    wm_dummy: [1.2, [cyl(0.24, 0.3, 0.1, STONE2, 0, 0.05, 0), box(0.09, 1.3, 0.09, WOOD, 0, 0.65, 0), cyl(0.2, 0.17, 0.5, STRAW, 0, 0.85, 0), cyl(0.21, 0.21, 0.05, RED, 0, 0.95, 0), cyl(0.2, 0.2, 0.05, '#a57f38', 0, 0.72, 0), box(0.95, 0.08, 0.08, WOOD, 0, 0.98, 0), ball(0.16, STRAW, 0, 1.27, 0), box(0.33, 0.05, 0.3, RED, 0, 1.31, 0), cyl(0.05, 0.05, 0.14, STRAW, -0.45, 0.98, 0, { rz: Math.PI / 2 }), cyl(0.05, 0.05, 0.14, STRAW, 0.45, 0.98, 0, { rz: Math.PI / 2 })]],
    wm_rack: [1.2, [box(0.08, 0.85, 0.08, DARK, -0.44, 0.42, 0), box(0.08, 0.85, 0.08, DARK, 0.44, 0.42, 0), box(1.0, 0.07, 0.1, WOOD, 0, 0.72, 0), box(1.0, 0.07, 0.1, WOOD, 0, 0.26, 0), ...range(4, i => { const x = -0.3 + i * 0.2; return i % 2 ? [box(0.05, 1.05, 0.04, PALE, x, 0.55, 0.08), box(0.05, 0.22, 0.05, RED, x, 0.18, 0.08)] : [box(0.06, 0.75, 0.03, '#cfd6e2', x, 0.68, 0.08), box(0.2, 0.05, 0.06, YOLK, x, 0.33, 0.08), box(0.05, 0.2, 0.05, DARK, x, 0.22, 0.08)]; })]],
    wm_board: [1.4, [box(0.09, 1.35, 0.09, WOOD, -0.5, 0.67, 0), box(0.09, 1.35, 0.09, WOOD, 0.5, 0.67, 0), box(1.0, 0.72, 0.06, '#a97a4a', 0, 0.86, 0), box(1.25, 0.06, 0.3, '#334f80', 0, 1.42, 0.12, { rx: 0.5 }), box(1.25, 0.06, 0.3, '#3f5f96', 0, 1.42, -0.12, { rx: -0.5 }),
      ...[[-0.32, 1.0, CREAM, 0.06], [0.02, 0.97, '#f7e2a8', -0.05], [0.33, 1.02, CREAM, 0.03], [-0.2, 0.7, '#ffd9cf', -0.08], [0.2, 0.7, CREAM, 0.07]].flatMap(([x, y, c, rz], i) => [box(0.24, 0.24, 0.02, c, x, y, 0.045, { rz }), box(0.15, 0.02, 0.02, DARK, x, y + 0.04, 0.055, { rz }), box(0.15, 0.02, 0.02, DARK, x, y - 0.02, 0.055, { rz }), ball(0.025, i % 2 ? TEAL : RED, x, y + 0.1, 0.065)])]],
    wm_laundry: [2.4, [box(0.08, 1.35, 0.08, WOOD, -0.92, 0.67, 0), box(0.08, 1.35, 0.08, WOOD, 0.92, 0.67, 0), box(0.4, 0.06, 0.06, WOOD, -0.92, 1.3, 0, { ry: Math.PI / 2 }), box(0.4, 0.06, 0.06, WOOD, 0.92, 1.3, 0, { ry: Math.PI / 2 }), bar(-0.92, 1.3, 0, 1.22, 0.025, ROPE), bar(0, 1.22, 0.92, 1.3, 0.025, ROPE),
      box(0.42, 0.55, 0.025, CREAM, -0.6, 0.97, 0), box(0.42, 0.06, 0.03, TEAL, -0.6, 0.78, 0), box(0.3, 0.4, 0.025, RED, -0.13, 1.01, 0), box(0.46, 0.13, 0.025, RED, -0.13, 1.14, 0), box(0.12, 0.42, 0.025, '#5b7fb8', 0.2, 1.0, 0), box(0.12, 0.42, 0.025, '#5b7fb8', 0.34, 1.0, 0), box(0.26, 0.08, 0.03, '#46659a', 0.27, 1.19, 0), box(0.3, 0.5, 0.025, YOLK, 0.66, 1.02, 0),
      cyl(0.24, 0.19, 0.22, PALE, 0.1, 0.11, 0.3), ball(0.15, CREAM, 0.05, 0.22, 0.3), ball(0.1, PINK, 0.18, 0.23, 0.3)]],
    wm_hive: [1, [box(0.5, 0.08, 0.5, WOOD, 0, 0.22, 0), ...[-0.18, 0.18].map(x => box(0.07, 0.2, 0.4, DARK, x, 0.1, 0)), ...range(4, i => [cyl(0.25 - i * 0.055, 0.27 - i * 0.045, 0.14, i % 2 ? '#e5bd58' : '#d3a743', 0, 0.33 + i * 0.13, 0, {}, 12)]), box(0.12, 0.07, 0.04, DARK, 0, 0.32, 0.26), ...[[-0.3, 0.8, 0.2], [0.32, 0.62, 0.25], [0.2, 1.0, 0]].map(([x, y, z]) => ball(0.03, YOLK, x, y, z))]],
    // ---- flowers and hedges
    wm_bed: [1.1, [box(0.94, 0.16, 0.5, STONE, 0, 0.08, 0), box(0.82, 0.05, 0.38, SOIL, 0, 0.16, 0), ...range(9, i => flower(-0.34 + i * 0.085, (i % 3 - 1) * 0.12, i * 2, 0.3 + (i % 4) * 0.045)), ...range(5, i => [ball(0.1, i % 2 ? LEAF : LEAF2, -0.34 + i * 0.17, 0.2, (i % 2 ? 0.1 : -0.08))])]],
    wm_flowers: [0.9, [...range(5, i => flower(-0.28 + i * 0.14, (i * 5 % 3 - 1) * 0.16, i, 0.16 + (i % 3) * 0.04)), ...range(4, i => [box(0.03, 0.14, 0.03, LEAF2, -0.25 + i * 0.16, 0.07, (i % 2 ? -0.18 : 0.2), { rz: i % 2 ? 0.3 : -0.3 })])]],
    wm_grass: [0.8, range(11, i => [box(0.035, 0.14 + (i % 4) * 0.045, 0.035, ['#6aa544', '#86bd58', '#568f39'][i % 3], Math.cos(i * 2.4) * (0.05 + i * 0.022), 0.09, Math.sin(i * 2.4) * (0.05 + i * 0.02), { rz: Math.cos(i * 2.4) * -0.4, rx: Math.sin(i * 2.4) * 0.4 })])],
    wm_bush: [1.2, [ball(0.36, LEAF, 0, 0.3, 0), ball(0.27, LEAF2, 0.27, 0.25, 0.08), ball(0.27, DEEP, -0.27, 0.24, 0.02), ball(0.2, LEAF2, -0.05, 0.52, 0.08), ...range(6, i => [ball(0.045, i % 2 ? '#fff6e8' : PINK, -0.32 + i * 0.13, 0.32 + (i % 3) * 0.1, 0.3 - (i % 2) * 0.03)])]],
    // ---- the lower town
    wm_stall: [1.6, stall(RED, CREAM, [...heap(-0.42, 0.74, 0.1, 0.075, '#f3ead6', '#c874b0'), ...heap(-0.02, 0.74, 0.1, 0.075, '#d99a4a', '#c47f35'), ball(0.2, '#e8842f', 0.42, 0.82, 0.08), box(0.05, 0.09, 0.05, DEEP, 0.42, 1.04, 0.08)])],
    wm_stall_cloth: [1.6, stall('#4a74b8', CREAM, [...range(4, i => [cyl(0.085, 0.085, 0.46, [RED, YOLK, TEAL, VIOLET][i], -0.48 + i * 0.19, 0.76, 0.08, { rx: Math.PI / 2 })]), box(0.36, 0.03, 0.4, '#fff6e8', 0.44, 0.69, 0.1), box(0.3, 0.32, 0.03, PINK, -0.35, 1.2, -0.26), box(0.3, 0.32, 0.03, TEAL, 0.1, 1.2, -0.26)])],
    wm_parcels: [1.2, [box(0.46, 0.32, 0.4, '#c69a63', -0.2, 0.16, 0), box(0.07, 0.33, 0.41, RED, -0.2, 0.165, 0), box(0.47, 0.33, 0.06, RED, -0.2, 0.165, 0), box(0.34, 0.24, 0.32, '#dab67e', 0.28, 0.12, 0.08), box(0.05, 0.25, 0.33, TEAL, 0.28, 0.125, 0.08), box(0.3, 0.2, 0.28, '#b98a58', -0.16, 0.42, 0), box(0.31, 0.21, 0.05, YOLK, -0.16, 0.42, 0), ball(0.05, YOLK, -0.16, 0.55, 0), ball(0.05, RED, 0.28, 0.27, 0.08)]],
    wm_cart: [1.9, [box(1.2, 0.08, 0.7, PALE, -0.05, 0.46, 0), box(1.2, 0.26, 0.06, WOOD, -0.05, 0.62, 0.34), box(1.2, 0.26, 0.06, WOOD, -0.05, 0.62, -0.34), box(0.06, 0.26, 0.7, WOOD, -0.65, 0.62, 0), ...[0.42, -0.42].flatMap(z => [ring(0.3, 0.045, DARK, -0.1, 0.32, z), box(0.55, 0.045, 0.03, WOOD, -0.1, 0.32, z), box(0.045, 0.55, 0.03, WOOD, -0.1, 0.32, z), cyl(0.06, 0.06, 0.08, IRON, -0.1, 0.32, z, { rx: Math.PI / 2 })]),
      box(0.6, 0.06, 0.05, WOOD, 0.75, 0.4, 0.25, { rz: -0.25 }), box(0.6, 0.06, 0.05, WOOD, 0.75, 0.4, -0.25, { rz: -0.25 }), ball(0.26, STRAW, -0.35, 0.72, 0), ball(0.28, '#cda649', 0.05, 0.75, 0.02), ball(0.22, STRAW, 0.35, 0.68, 0), box(0.4, 0.1, 0.03, TEAL, -0.05, 0.62, 0.385)]],
    wm_cabbage: [1, [box(0.98, 0.1, 0.94, SOIL, 0, 0.05, 0), ...range(4, i => { const x = i % 2 ? 0.24 : -0.24, z = i > 1 ? 0.24 : -0.2; return [ball(0.17, DEEP, x, 0.16, z), ball(0.12, '#a9d27a', x, 0.24, z)]; })]],
    wm_turnip: [1, [box(0.98, 0.1, 0.94, SOIL, 0, 0.05, 0), ...range(2, r => [box(0.96, 0.05, 0.2, '#7f583c', 0, 0.12, -0.22 + r * 0.44), ...row(4, (x, i) => [ball(0.075, i % 2 ? '#f3ead6' : '#d487b8', x, 0.17, -0.22 + r * 0.44), box(0.035, 0.2, 0.03, LEAF2, x - 0.03, 0.31, -0.22 + r * 0.44, { rz: 0.3 }), box(0.035, 0.22, 0.03, LEAF, x + 0.03, 0.31, -0.22 + r * 0.44, { rz: -0.3 })])])]],
    wm_scarecrow: [1.4, [box(0.98, 0.1, 0.94, SOIL, 0, 0.05, 0), box(0.07, 1.25, 0.07, WOOD, 0, 0.65, 0), box(1.05, 0.07, 0.07, WOOD, 0, 0.95, 0), box(0.4, 0.5, 0.2, '#5b7fb8', 0, 0.82, 0), box(0.28, 0.16, 0.14, '#5b7fb8', -0.33, 0.95, 0), box(0.28, 0.16, 0.14, '#5b7fb8', 0.33, 0.95, 0), box(0.12, 0.12, 0.02, RED, 0.08, 0.74, 0.11), ball(0.17, '#ead7a4', 0, 1.24, 0), box(0.04, 0.04, 0.02, DARK, -0.06, 1.27, 0.16), box(0.04, 0.04, 0.02, DARK, 0.06, 1.27, 0.16), cyl(0.3, 0.32, 0.04, STRAW, 0, 1.36, 0), cone(0.18, 0.24, 8, '#cda649', 0, 1.48, 0), ...[-0.52, 0.52].map(x => box(0.1, 0.12, 0.08, STRAW, x, 0.95, 0))]],
    // two sagging lines of flags between the lamps, high enough to walk under
    wm_bunting_4: [4.4, flags(4)], wm_bunting_5: [5.4, flags(5)],
  });
  const town = root.AVAreaProps.MODELS.wm_town[1]; town.push(...at(root.AVAreaProps.MODELS.wm_willow[1], -6.0, 3.7, 0.62)); // the willow the town is named after
})(typeof window !== 'undefined' ? window : globalThis);
