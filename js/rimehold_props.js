/* Rimehold's own things (keys rh_*), in the format of js/area_props.js and built the way js/willow_props.js builds Willowmere's:
 * one part list each, solid in the 3D view, drawn from the front as the 2D picture. js/town_layouts.js places them.
 * Godot: one scene per prop in a MultiMesh or merged by the importer. */
(function (root) {
  'use strict';
  const { box, cyl, ball, cone, bar, ring, range } = root.AVAreaProps.tools;
  const WOOD = '#7a5233', PALE = '#b98a58', DARK = '#4a3020', SNOW = '#f6fbff', SNOW2 = '#dbe9f6', ICE = '#a9dcf0', ICE2 = '#d6f1fb', ROCK = '#8492a4', ROCK2 = '#6f7d90', FIR = '#2f6350', FIR2 = '#3f7a5e',
    RED = '#b8402f', BLUE = '#33628f', YOLK = '#e9b03c', CREAM = '#f7ecd6', WOOL = '#e8e0d2', ROPE = '#dcc490', IRON = '#39414f', LIT = '#ffd98a';
  const cord = [0, 1]; // red trail cord: tied at knee height
  /** A fir with snow on every tier. */
  const fir = (x, z, k) => [cyl(0.08 * k, 0.11 * k, 0.4 * k, DARK, x, 0.2 * k, z), ...range(4, i => { const r = (0.62 - i * 0.13) * k, y = (0.62 + i * 0.44) * k; return [cone(r, 0.62 * k, 8, i % 2 ? FIR2 : FIR, x, y, z), cone(r * 0.74, 0.44 * k, 8, SNOW, x, y + 0.12 * k, z)]; })];
  /** Split logs stacked with their ends to the street. */
  const logs = (x, z, n, rows, k = 1) => range(rows, r => range(n - r, i => { const X = x + (i - (n - r - 1) / 2) * 0.2 * k, y = (0.1 + r * 0.175) * k; return [cyl(0.1 * k, 0.1 * k, 0.5 * k, i % 2 ? WOOD : '#6a4529', X, y, z, { rx: Math.PI / 2 }, 7), cyl(0.075 * k, 0.075 * k, 0.51 * k, '#e2b981', X, y, z, { rx: Math.PI / 2 }, 7)]; }));
  /** A market stall under a pitched roof with a hand of snow on it, and a lamp. */
  const stall = (a, b, goods) => [
    ...[-0.66, 0.66].flatMap(x => [box(0.1, 1.55, 0.1, DARK, x, 0.77, -0.34), box(0.1, 1.55, 0.1, DARK, x, 0.77, 0.4)]),
    box(1.42, 0.09, 0.64, PALE, 0, 0.6, 0.06), box(1.36, 0.52, 0.05, a, 0, 0.3, 0.36), ...range(6, i => [box(0.12, 0.12, 0.02, b, -0.55 + i * 0.22, 0.34, 0.39, { rz: Math.PI / 4 })]),
    ...[[-1, a], [1, a]].flatMap(([s, c]) => [box(1.72, 0.06, 0.66, c, 0, 1.68, 0.03 + s * 0.27, { rx: s * 0.6 }), box(1.68, 0.1, 0.56, SNOW, 0, 1.76, 0.03 + s * 0.25, { rx: s * 0.6 })]),
    ...range(7, i => [cone(0.03, 0.12 + (i * 5 % 3) * 0.05, 5, ICE2, -0.72 + i * 0.24, 1.4, 0.58, { rx: Math.PI })]), box(0.13, 0.17, 0.13, LIT, 0.52, 1.3, 0.46, { glow: 0.9 }), box(0.17, 0.04, 0.17, IRON, 0.52, 1.41, 0.46),
    ...goods];
  const fish = (x, y, z, k = 1, c = '#8fb0c8') => [cyl(0.055 * k, 0.03 * k, 0.3 * k, c, x, y, z, {}, 7), cone(0.055 * k, 0.1 * k, 6, '#dbe8f0', x, y + 0.19 * k, z), cone(0.075 * k, 0.1 * k, 4, c, x, y - 0.18 * k, z)];
  const barrel = (x, z, k = 1, top = SNOW) => [cyl(0.2 * k, 0.17 * k, 0.24 * k, WOOD, x, 0.12 * k, z), cyl(0.17 * k, 0.2 * k, 0.24 * k, WOOD, x, 0.36 * k, z), cyl(0.205 * k, 0.205 * k, 0.05 * k, IRON, x, 0.24 * k, z), cyl(0.17 * k, 0.17 * k, 0.05 * k, top, x, 0.49 * k, z)];
  const sled = (c, x = 0, z = 0) => [...[0.24, -0.24].flatMap(s => [bar(x - 0.62, 0.05, x + 0.5, 0.05, 0.06, DARK, z + s), bar(x + 0.5, 0.05, x + 0.7, 0.3, 0.06, DARK, z + s), ...[-0.4, 0.05, 0.42].map(q => box(0.06, 0.2, 0.06, WOOD, x + q, 0.16, z + s))]), ...range(3, i => [box(1.1, 0.05, 0.17, c, x - 0.08, 0.28, z + (i - 1) * 0.2)])];
  const drift = (x, z, k = 1) => [ball(0.34 * k, SNOW, x - 0.2 * k, 0.1 * k, z), ball(0.4 * k, SNOW2, x + 0.18 * k, 0.08 * k, z - 0.04), ball(0.24 * k, SNOW, x + 0.02, 0.26 * k, z)];

  /** A log lodge at a third of its size, for the way the town looks from the open road. x, z: its middle. */
  const lodge = (x, z, w, d, h, { wall, wall2, door, trim = CREAM, tower, smoke, k = 1 }) => {
    const rise = d * 0.95, over = 0.17, run = d / 2 + over, slope = Math.hypot(run, rise), turn = Math.atan2(rise, run), front = z + d / 2, out = [box(w + 0.08, 0.14, d + 0.08, ROCK, x, 0.07, z), box(w, h, d, wall, x, h / 2, z)];
    for (let i = 1; i < Math.round(h / 0.17); i++) out.push(box(w + 0.02, 0.03, d + 0.02, wall2, x, i * 0.17, z));
    for (let i = 0; i < 6; i++) out.push(box(w - 0.02, rise / 6 + 0.01, d * (1 - (i + 0.5) / 6), wall, x, h + rise * (i + 0.5) / 6, z));
    for (const s of [-1, 1]) out.push(box(w + over * 2, 0.07, slope + 0.05, DARK, x, h + rise / 2 + 0.02, z + s * run / 2, { rx: s * turn }), box(w + over * 2 - 0.06, 0.13, slope * 0.84, SNOW, x, h + rise * 0.58 + 0.07, z + s * run * 0.42, { rx: s * turn }));
    out.push(cyl(0.11, 0.11, w + over * 2 - 0.04, SNOW, x, h + rise + 0.05, z, { rz: Math.PI / 2 }, 7));
    for (const e of [-1, 1]) out.push(box(0.05, 0.5, 0.06, DARK, x + e * (w / 2 + over), h + rise + 0.12, z + 0.1, { rx: 0.6 }), box(0.05, 0.5, 0.06, DARK, x + e * (w / 2 + over), h + rise + 0.12, z - 0.1, { rx: -0.6 }));
    out.push(box(0.4, 0.62, 0.05, trim, x, 0.31, front + 0.01), box(0.3, 0.55, 0.06, door, x, 0.29, front + 0.02));
    for (const s of [-1, 1]) out.push(box(0.42, 0.06, 0.3, SNOW, x + s * 0.15, 0.82, front + 0.13, { rz: -s * 0.7 }));
    for (const q of w > 2.2 ? [-0.37, -0.21, 0.21, 0.37] : [-0.33, 0.33]) out.push(box(0.27, 0.31, 0.04, trim, x + q * w, h * 0.55, front + 0.01), box(0.2, 0.24, 0.05, LIT, x + q * w, h * 0.55, front + 0.015, { glow: 0.5 }), box(0.02, 0.24, 0.06, wall2, x + q * w, h * 0.55, front + 0.016));
    for (let i = 0; i < w / 0.3; i++) out.push(cone(0.022, 0.1 + (i * 7 % 3) * 0.04, 4, ICE2, x - w / 2 + 0.1 + i * 0.3, h - 0.14, front + over, { rx: Math.PI }));
    if (smoke) out.push(box(0.24, 0.6, 0.24, ROCK, x + w * 0.28, h + rise, z - 0.1), box(0.3, 0.07, 0.3, SNOW, x + w * 0.28, h + rise + 0.32, z - 0.1));
    if (tower) out.push(cyl(0.4, 0.44, h + 0.7, wall, x - w * 0.36, (h + 0.7) / 2, z + 0.15, {}, 10), cone(0.56, 0.9, 10, tower, x - w * 0.36, h + 1.12, z + 0.15), cone(0.4, 0.66, 10, SNOW, x - w * 0.36, h + 1.3, z + 0.15), box(0.2, 0.28, 0.05, LIT, x - w * 0.36, h + 0.3, z + 0.57, { glow: 0.5 }));
    return out;
  };

  root.AVAreaProps.add({
    // the gate over the snow road: two carved posts, a crossed gable and a lamp that is never let go out
    rh_town_gate: [4, [
      ...[-1.36, 1.36].flatMap(x => [box(0.5, 0.4, 0.5, ROCK, x, 0.2, 0), box(0.3, 2.2, 0.3, WOOD, x, 1.1, 0), ...[0.7, 1.2, 1.7].map(y => box(0.34, 0.08, 0.34, y === 1.2 ? YOLK : RED, x, y, 0)), box(0.52, 0.12, 0.52, SNOW, x, 0.44, 0)]),
      box(3.1, 0.18, 0.24, DARK, 0, 1.96, 0), ...[-1, 1].flatMap(s => [box(1.95, 0.14, 0.34, WOOD, s * 0.78, 2.4, 0, { rz: -s * 0.42 }), box(1.75, 0.12, 0.42, SNOW, s * 0.82, 2.5, 0, { rz: -s * 0.42 }), box(0.5, 0.12, 0.12, RED, s * 0.17, 2.92, 0.02, { rz: s * 0.95 })]),
      box(0.03, 0.2, 0.03, IRON, 0, 1.8, 0), box(0.24, 0.28, 0.24, LIT, 0, 1.6, 0, { glow: 1 }), box(0.3, 0.06, 0.3, IRON, 0, 1.77, 0), ...range(8, i => [cone(0.035, 0.16 + (i * 5 % 3) * 0.06, 5, ICE2, -1.1 + i * 0.31, 1.78, 0.1, { rx: Math.PI })])]],
    // Rimehold from the world road: its lodges climb behind the gate, and Per's boat house beside them. Origin: the gate.
    rh_town: [15, [
      ...lodge(-4.5, -1.9, 2.5, 1.3, 1.2, { wall: '#b98046', wall2: '#96632f', door: BLUE, smoke: true }),
      ...lodge(-2.25, -1.55, 1.5, 1.05, 0.9, { wall: '#a8402f', wall2: '#86301f', door: '#2d4a3f' }),
      ...lodge(-3.3, -3.6, 2.3, 1.3, 1.6, { wall: '#4d7a63', wall2: '#3a614d', door: YOLK, smoke: true }),
      ...lodge(-0.4, -3.4, 2.3, 1.35, 1.35, { wall: '#5b7da0', wall2: '#476684', door: '#5a3f8f', tower: '#6b54a0' }),
      ...lodge(0.45, -1.75, 1.6, 1.0, 0.9, { wall: '#d8a24a', wall2: '#b58335', door: RED, smoke: true }),
      ...fir(-6.1, -1.7, 1.0), ...fir(-5.7, -3.4, 1.25), ...fir(-1.75, -2.9, 0.9), ...fir(1.55, -2.9, 1.15), ...fir(2.1, -1.7, 0.8), ...logs(-1.5, -0.55, 4, 3, 0.7), ...drift(1.9, -0.7, 0.7), ...drift(-5.9, -0.8, 0.9)]],
    // ---- round the hearth
    rh_stall_wool: [1.8, stall(BLUE, CREAM, [...range(5, i => [ball(0.11, [WOOL, RED, '#5b7fa8', YOLK, FIR2][i], -0.5 + i * 0.2, 0.74, 0.12)]), ...range(4, i => [box(0.17, 0.32, 0.05, [RED, WOOL, FIR2, YOLK][i], -0.45 + i * 0.3, 1.18, -0.26), box(0.12, 0.09, 0.14, [RED, WOOL, FIR2, YOLK][i], -0.42 + i * 0.3, 1.02, -0.22)])])],
    rh_stall_broth: [1.8, stall(RED, CREAM, [cyl(0.23, 0.2, 0.3, IRON, -0.32, 0.8, 0.05, {}, 12), cyl(0.2, 0.2, 0.03, '#e08a3a', -0.32, 0.95, 0.05, {}, 12), bar(-0.3, 0.95, -0.08, 1.22, 0.035, PALE, 0.05), ...range(4, i => [cyl(0.1, 0.06, 0.08, CREAM, 0.08 + (i % 2) * 0.26, 0.69, 0.18 - Math.floor(i / 2) * 0.24)]), ball(0.1, '#c98a4a', 0.55, 0.72, 0.0)])],
    rh_stall_fish: [1.8, stall(FIR, CREAM, [...range(5, i => [box(0.12, 0.07, 0.42, '#8fb0c8', -0.5 + i * 0.2, 0.69, 0.08, { ry: 0.25 }), box(0.09, 0.03, 0.34, '#dbe8f0', -0.5 + i * 0.2, 0.74, 0.08, { ry: 0.25 })]), ...range(4, i => fish(-0.45 + i * 0.3, 1.14, -0.24))])],
    rh_stall_carve: [1.8, stall(YOLK, DARK, [...range(3, i => [cyl(0.05, 0.09, 0.24, [PALE, WOOD, '#d9b07a'][i], -0.46 + i * 0.3, 0.76, 0.1), ball(0.07, [PALE, WOOD, '#d9b07a'][i], -0.46 + i * 0.3, 0.92, 0.1)]), box(0.3, 0.08, 0.1, RED, 0.45, 0.76, 0.1), box(0.08, 0.16, 0.08, RED, 0.6, 0.85, 0.1), ...[0.36, 0.54].map(x => box(0.04, 0.08, 0.08, RED, x, 0.68, 0.1)), ring(0.14, 0.03, PALE, -0.3, 1.18, -0.24), ring(0.14, 0.03, WOOD, 0.12, 1.18, -0.24)])],
    rh_bench: [1.4, [cyl(0.2, 0.2, 1.15, WOOD, 0, 0.3, 0, { rz: Math.PI / 2 }, 9), box(1.1, 0.06, 0.34, PALE, 0, 0.47, 0), ...[-0.4, 0.4].map(x => box(0.14, 0.24, 0.4, DARK, x, 0.12, 0)), box(0.55, 0.06, 0.42, WOOL, -0.18, 0.52, 0.01), box(0.26, 0.05, 0.43, RED, 0.34, 0.51, 0.01)]],
    rh_logs: [1.3, [...logs(0, 0, 5, 4), box(0.62, 0.08, 0.5, SNOW, 0, 0.76, 0), box(0.95, 0.05, 0.44, SNOW2, 0, 0.7, -0.03)]],
    rh_barrels: [1.2, [...barrel(-0.22, -0.06, 1.1), ...barrel(0.24, 0, 0.95, '#c98a4a'), ...barrel(0.0, 0.26, 0.7)]],
    rh_board: [1.5, [...[-0.5, 0.5].map(x => box(0.12, 1.4, 0.12, WOOD, x, 0.7, 0)), box(1.0, 0.72, 0.06, PALE, 0, 0.88, 0), box(1.3, 0.09, 0.36, SNOW, 0, 1.46, 0.04), ...[[-0.32, 1.02, CREAM, 0.06], [0.02, 0.98, '#ffe3cf', -0.05], [0.33, 1.03, CREAM, 0.03], [-0.18, 0.72, CREAM, -0.08], [0.22, 0.72, '#dcecff', 0.07]].flatMap(([x, y, c, rz]) => [box(0.24, 0.24, 0.02, c, x, y, 0.045, { rz }), box(0.15, 0.02, 0.02, DARK, x, y + 0.04, 0.055, { rz }), box(0.15, 0.02, 0.02, DARK, x, y - 0.02, 0.055, { rz }), ball(0.02, RED, x, y + 0.1, 0.06)])]],
    rh_icelamp: [1, [...range(3, i => [cyl(0.3 - i * 0.05, 0.32 - i * 0.05, 0.2, i % 2 ? ICE : ICE2, 0, 0.1 + i * 0.2, 0, {}, 8)]), ball(0.14, LIT, 0, 0.68, 0, { glow: 1 }), cone(0.12, 0.2, 7, '#ff9a3c', 0, 0.82, 0, { glow: 1 })]],
    // ---- trees, stones and snow
    rh_pine: [2, fir(0, 0, 1.25)],
    rh_pines: [2.4, [...fir(-0.18, -0.1, 1.45), ...fir(0.34, 0.2, 0.85), ...drift(-0.2, 0.3, 0.55)]],
    rh_drift: [1.3, [...drift(0, 0, 1.05), ...drift(0.12, 0.2, 0.6), ...range(2, i => [bar(0.02 + i * 0.1, 0.2, -0.06 + i * 0.24, 0.48, 0.022, WOOD, 0.05), ball(0.035, RED, -0.06 + i * 0.24, 0.49, 0.05), ball(0.03, RED, 0.0 + i * 0.16, 0.38, 0.07)])]],
    rh_rock: [1.2, [ball(0.33, ROCK, -0.08, 0.17, 0), ball(0.25, ROCK2, 0.25, 0.13, 0.08), ball(0.26, SNOW, -0.08, 0.31, -0.02), ball(0.18, SNOW, 0.25, 0.23, 0.05)]],
    rh_tuft: [0.8, [...range(7, i => [box(0.03, 0.18 + (i % 3) * 0.07, 0.03, ['#c9b98a', '#a99a70', '#8f8a66'][i % 3], Math.cos(i * 2.4) * (0.04 + i * 0.02), 0.1, Math.sin(i * 2.4) * (0.04 + i * 0.02), { rz: Math.cos(i * 2.4) * -0.4 })]), ball(0.11, SNOW, 0.1, 0.02, 0.1)]],
    rh_berries: [0.8, [ball(0.17, SNOW, 0, 0.05, 0), ...range(6, i => [box(0.02, 0.2, 0.02, WOOD, -0.18 + i * 0.07, 0.13, (i % 3 - 1) * 0.07, { rz: (i - 2.5) * -0.12 }), ball(0.035, RED, -0.21 + i * 0.085, 0.25 + (i % 2) * 0.05, (i % 3 - 1) * 0.07)])]],
    // ---- what people make and mind
    rh_sled: [1.6, [...sled(RED), bar(-0.62, 0.3, -0.62, 0.72, 0.05, WOOD, 0.2), bar(-0.62, 0.3, -0.62, 0.72, 0.05, WOOD, -0.2), box(0.06, 0.06, 0.5, WOOD, -0.62, 0.72, 0), bar(0.6, 0.3, 0.85, 0.12, 0.025, ROPE)]],
    rh_bend: [1.9, [box(1.4, 0.12, 0.5, WOOD, 0, 0.62, -0.05), ...[-0.55, 0.55].flatMap(x => [bar(x, 0, x + 0.08, 0.6, 0.08, DARK, 0.14), bar(x, 0, x - 0.08, 0.6, 0.08, DARK, -0.24)]), ...[0.12, -0.18].flatMap(z => [bar(-0.6, 0.72, 0.4, 0.72, 0.06, '#e2b981', z), bar(0.4, 0.72, 0.62, 0.86, 0.06, '#e2b981', z), bar(0.62, 0.86, 0.68, 1.1, 0.06, '#e2b981', z)]), box(0.12, 0.2, 0.08, IRON, 0.1, 0.78, 0.0), ...range(5, i => [box(0.1, 0.02, 0.05, '#e9c797', -0.4 + i * 0.2, 0.02, 0.32 + (i % 2) * 0.1, { ry: i })])]],
    rh_skis: [1.3, [box(1.0, 0.08, 0.08, WOOD, 0, 0.75, -0.05), ...[-0.45, 0.45].map(x => box(0.08, 0.78, 0.08, DARK, x, 0.39, -0.05)), ...range(3, i => [box(0.09, 1.5, 0.03, [RED, YOLK, BLUE][i], -0.28 + i * 0.28, 0.76, 0.05, { rx: -0.1 }), box(0.09, 0.16, 0.03, [RED, YOLK, BLUE][i], -0.28 + i * 0.28, 1.56, 0.02, { rx: 0.45 })]), ...drift(0, 0.16, 0.5)]],
    rh_snowman: [1.4, [ball(0.4, SNOW, 0, 0.32, 0), ball(0.3, SNOW, 0, 0.82, 0), ball(0.21, '#ffffff', 0, 1.22, 0), cone(0.045, 0.24, 6, '#ec7a2a', 0.02, 1.22, 0.3, { rx: Math.PI / 2 }), ...[-0.08, 0.08].flatMap(x => [ball(0.03, '#1f2430', x, 1.28, 0.19), box(0.11, 0.035, 0.03, DARK, x, 1.36, 0.18, { rz: x * 3 })]), ring(0.2, 0.06, RED, 0, 1.04, 0, { rx: Math.PI / 2 }), box(0.11, 0.42, 0.05, RED, 0.16, 0.84, 0.27), box(0.11, 0.06, 0.055, YOLK, 0.16, 0.68, 0.28), bar(-0.26, 0.9, -0.62, 1.12, 0.035, WOOD), bar(0.26, 0.9, 0.62, 1.16, 0.035, WOOD), ...[0.94, 0.8, 0.66].map(y => ball(0.03, '#1f2430', -0.02, y, 0.3)), cyl(0.24, 0.24, 0.03, IRON, 0, 1.4, 0), cyl(0.15, 0.16, 0.2, IRON, 0, 1.5, 0)]],
    rh_fort: [2.6, [...range(2, r => range(7 - r, i => [box(0.32, 0.26, 0.34, (i + r) % 2 ? SNOW : SNOW2, (i - (6 - r) / 2) * 0.35, 0.13 + r * 0.27, 0)])), ...[-1.05, 1.05].map(x => box(0.3, 0.26, 0.6, SNOW, x, 0.13, 0.3)), cyl(0.02, 0.02, 0.9, WOOD, 0.7, 0.9, 0), box(0.32, 0.2, 0.02, RED, 0.87, 1.24, 0), ...range(5, i => [ball(0.08, '#ffffff', -0.6 + (i % 3) * 0.15, 0.08 + Math.floor(i / 3) * 0.13, 0.4)])]],
    rh_goat: [1.5, [box(0.62, 0.36, 0.32, CREAM, -0.05, 0.5, 0), ball(0.2, '#fffaf0', -0.3, 0.5, 0), ball(0.19, '#fffaf0', 0.2, 0.52, 0), ...[[-0.28, 0.1], [-0.28, -0.1], [0.2, 0.1], [0.2, -0.1]].flatMap(([x, z]) => [box(0.08, 0.34, 0.08, WOOL, x, 0.2, z), box(0.085, 0.07, 0.085, DARK, x, 0.035, z)]), cyl(0.08, 0.12, 0.28, CREAM, 0.33, 0.72, 0, { rz: -0.5 }), box(0.27, 0.15, 0.16, CREAM, 0.48, 0.87, 0), box(0.06, 0.16, 0.05, '#fffaf0', 0.55, 0.74, 0), ball(0.022, '#2a1a10', 0.5, 0.9, 0.085), ...[0.06, -0.06].flatMap(z => [bar(0.4, 0.93, 0.28, 1.14, 0.045, '#8a7560', z), bar(0.28, 1.14, 0.14, 1.12, 0.035, '#8a7560', z)]), box(0.2, 0.12, 0.36, RED, 0.27, 0.62, 0), cyl(0.04, 0.06, 0.09, YOLK, 0.38, 0.53, 0.14), box(0.1, 0.14, 0.05, CREAM, -0.42, 0.66, 0, { rz: 0.5 }), ...range(6, i => [box(0.3, 0.03, 0.04, i % 2 ? '#e0c26a' : '#cba94e', 0.45 + (i % 3) * 0.06, 0.03 + i * 0.015, 0.22 + (i % 2) * 0.08, { ry: i })])]],
    rh_cords: [1.8, [...[-0.62, 0, 0.62].flatMap(x => [cyl(0.05, 0.06, 1.0, WOOD, x, 0.5, 0), ball(0.08, SNOW, x, 1.02, 0), cyl(0.075, 0.075, 0.07, RED, x, 0.52, 0)]), ...cord.flatMap(i => [bar(-0.62 + i * 0.62, 0.54, -0.31 + i * 0.62, 0.42, 0.04, RED), bar(-0.31 + i * 0.62, 0.42, i * 0.62, 0.54, 0.04, RED), box(0.04, 0.18, 0.02, RED, -0.31 + i * 0.62, 0.33, 0)])]],
    // ---- the lake
    rh_icehole: [1.5, [cyl(0.46, 0.5, 0.07, ICE2, 0, 0.035, 0, {}, 14), cyl(0.32, 0.32, 0.02, '#17405e', 0, 0.075, 0, {}, 14), ...range(4, i => [box(0.2, 0.12, 0.16, i % 2 ? ICE : ICE2, Math.cos(i * 1.3 + 2.4) * 0.56, 0.06, Math.sin(i * 1.3 + 2.4) * 0.46, { ry: i })]), bar(0.62, 0.5, -0.04, 0.84, 0.035, WOOD), box(0.015, 0.7, 0.015, CREAM, -0.04, 0.46, 0), ball(0.045, RED, -0.04, 0.13, 0), cyl(0.17, 0.15, 0.05, PALE, 0.62, 0.36, 0.1), ...[-0.1, 0.1].map(x => bar(0.62 + x, 0.34, 0.62 + x * 1.5, 0, 0.04, WOOD, 0.1)), cyl(0.1, 0.08, 0.16, IRON, 0.36, 0.08, 0.32)]],
    rh_rack: [1.8, [...[-0.7, 0.7].flatMap(x => [bar(x - 0.16, 0, x, 1.35, 0.08, WOOD), bar(x + 0.16, 0, x, 1.35, 0.08, WOOD)]), box(1.65, 0.07, 0.07, WOOD, 0, 1.3, 0), box(1.5, 0.05, 0.05, WOOD, 0, 0.78, 0), box(1.6, 0.05, 0.12, SNOW, 0, 1.36, 0), ...range(5, i => fish(-0.5 + i * 0.25, 1.05, 0.03, 1.1)), ...range(4, i => fish(-0.38 + i * 0.25, 0.54, 0.03, 1.0, '#a3bccd'))]],
    rh_boat: [2.2, [...range(3, r => [...[-1, 1].map(s => box(1.25 + r * 0.16, 0.13, 0.05, r === 2 ? CREAM : BLUE, 0, 0.14 + r * 0.12, s * (0.2 + r * 0.06), { rx: s * 0.4 }))]), box(1.2, 0.05, 0.4, WOOD, 0, 0.1, 0), ...[-1, 1].map(s => bar(s * 0.6, 0.1, s * 0.92, 0.56, 0.1, WOOD)), ...[-0.3, 0.25].map(x => box(0.14, 0.04, 0.58, PALE, x, 0.36, 0)), ...drift(0.0, 0, 0.55), bar(-0.5, 0.46, 0.5, 0.52, 0.05, PALE, 0.24)]],
    rh_lamp: [1.2, [...drift(0, 0.05, 0.5), cyl(0.05, 0.06, 1.3, WOOD, 0, 0.65, 0), bar(0, 1.26, 0.34, 1.3, 0.06, WOOD), box(0.2, 0.24, 0.2, LIT, 0.34, 1.06, 0, { glow: 1 }), box(0.26, 0.05, 0.26, IRON, 0.34, 1.21, 0), box(0.26, 0.04, 0.26, IRON, 0.34, 0.93, 0), box(0.02, 0.1, 0.02, IRON, 0.34, 1.26, 0), box(0.06, 0.26, 0.03, RED, -0.05, 0.92, 0.06, { rz: 0.2 }), cyl(0.09, 0.07, 0.08, CREAM, -0.28, 0.24, 0.22)]],
    rh_icefish: [1.7, [box(1.0, 0.3, 0.6, SNOW2, 0, 0.15, 0), ball(0.32, ICE, -0.05, 0.72, 0), ball(0.24, ICE2, 0.24, 0.8, 0), ball(0.23, ICE2, -0.3, 0.7, 0), cone(0.28, 0.42, 4, ICE, -0.62, 0.76, 0, { rz: -Math.PI / 2 }), cone(0.15, 0.32, 4, ICE2, -0.02, 1.1, 0, { rz: 0.3 }), ball(0.04, BLUE, 0.36, 0.86, 0.17), ...range(3, i => [ball(0.05, ICE2, 0.55 + i * 0.05, 0.95 + i * 0.16, 0.05)])]],
    rh_blocks: [1.5, [...range(3, i => [box(0.42, 0.34, 0.44, i % 2 ? ICE : ICE2, -0.44 + i * 0.44, 0.17, 0)]), ...range(2, i => [box(0.42, 0.34, 0.44, i % 2 ? ICE2 : ICE, -0.22 + i * 0.44, 0.52, -0.02)]), bar(0.62, 0.02, 0.34, 0.95, 0.045, WOOD, 0.3), box(0.03, 0.4, 0.14, IRON, 0.52, 0.3, 0.3, { rz: 0.28 })]],
  });
})(typeof window !== 'undefined' ? window : globalThis);
