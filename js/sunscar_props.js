/* Sunscar's own things (keys ss_*), in the format of js/area_props.js and built the way js/willow_props.js builds Willowmere's:
 * one part list each, solid in the 3D view, drawn from the front as the 2D picture. js/town_layouts.js places them.
 * Godot: one scene per prop in a MultiMesh or merged by the importer. */
(function (root) {
  'use strict';
  const { box, cyl, ball, cone, bar, ring, range } = root.AVAreaProps.tools;
  const WOOD = '#6e4a30', PALE = '#b98a58', DARK = '#45301f', CLAY = '#c0683a', CLAY2 = '#a5552f', SAND = '#e6bd80', SAND2 = '#d3a565', ROCK = '#b98552', ROCK2 = '#a06f42',
    RED = '#cf5238', CREAM = '#fbe8c4', TEAL = '#2f8f98', TEAL2 = '#5fb8ba', INDIGO = '#3d56a8', YOLK = '#f2b63f', PINK = '#d8588f', LEAF = '#5f9a4a', LEAF2 = '#83b95c', SAGE = '#8f9f62', SAGE2 = '#a9b577', ROPE = '#e3cd9a', IRON = '#4b4f5c';
  const jar = (x, z, k, c, band) => [cyl(0.17 * k, 0.11 * k, 0.2 * k, c, x, 0.1 * k, z), cyl(0.13 * k, 0.18 * k, 0.2 * k, c, x, 0.3 * k, z), cyl(0.18 * k, 0.18 * k, 0.045 * k, band, x, 0.21 * k, z), cyl(0.09 * k, 0.07 * k, 0.09 * k, c, x, 0.44 * k, z), cyl(0.065 * k, 0.065 * k, 0.02 * k, '#3a2416', x, 0.49 * k, z)];
  const heap = (x, y, z, r, c, c2) => range(7, i => [ball(r, i % 3 ? c : c2, x + (i % 3 - 1) * r * 1.7, y + (i > 4 ? r * 1.2 : 0), z + (Math.floor(i / 3) - 0.7) * r * 1.5)]);
  /** A market stall under a striped cloth that sags between its poles. */
  const stall = (a, b, goods) => [
    ...[-0.66, 0.66].flatMap(x => [cyl(0.045, 0.05, 1.7, WOOD, x, 0.85, -0.34), cyl(0.045, 0.05, 1.42, WOOD, x, 0.71, 0.4)]),
    box(1.4, 0.09, 0.64, PALE, 0, 0.6, 0.06), box(1.36, 0.52, 0.05, b, 0, 0.3, 0.36), ...range(7, i => [cone(0.1, 0.18, 4, a, -0.57 + i * 0.19, 0.5, 0.385, { rx: Math.PI })]),
    ...range(8, i => { const sag = Math.abs(i - 3.5) * 0.035; return [box(0.19, 0.045, 1.02, i % 2 ? a : b, -0.665 + i * 0.19, 1.5 + sag, 0.04, { rx: 0.3 }), cone(0.09, 0.16, 4, i % 2 ? a : b, -0.665 + i * 0.19, 1.27 + sag, 0.53, { rx: Math.PI })]; }),
    ...goods];
  const palm = (x, z, h, lean, k = 1) => [
    ...range(6, i => [cyl(0.1 * k * (1 - i * 0.07), 0.13 * k * (1 - i * 0.07), h / 6 + 0.03, i % 2 ? '#9a6b40' : '#86592f', x + lean * (i / 6) ** 2, h * (i + 0.5) / 6, z, { rz: -lean * 0.28 * i / 6 }, 8)]),
    ...range(8, i => { const a = i * 0.785 + 0.3, X = x + lean, c = Math.cos(a), s = Math.sin(a); return [[0.28, 0.1, 0.24], [0.66, 0.02, 0.2], [0.98, -0.2, 0.15]].map(([r, y, w], j) => box(0.4 * k, 0.05, w * k, (i + j) % 2 ? LEAF : j ? LEAF2 : '#4d8440', X + c * r * k, h + y * k, z + s * r * k, { ry: -a, rz: [0.2, -0.25, -0.75][j] })); }),
    ...range(4, i => [ball(0.075 * k, i % 2 ? '#b5652f' : YOLK, x + lean + Math.cos(i * 1.6) * 0.15 * k, h - 0.12 * k, z + Math.sin(i * 1.6) * 0.15 * k)])];
  const camel = (x, z, coat, dark, cloth) => [ // lying down, legs folded, looking east
    ball(0.33, coat, x - 0.22, 0.34, z), ball(0.34, coat, x + 0.14, 0.34, z), ball(0.2, dark, x - 0.04, 0.68, z), box(0.62, 0.1, 0.5, cloth, x - 0.03, 0.62, z), box(0.5, 0.3, 0.04, cloth, x - 0.03, 0.45, z + 0.32), ...range(4, i => [box(0.06, 0.08, 0.05, YOLK, x - 0.22 + i * 0.13, 0.28, z + 0.33)]),
    cyl(0.09, 0.14, 0.4, coat, x + 0.5, 0.52, z, { rz: -0.75 }), cyl(0.08, 0.09, 0.34, coat, x + 0.66, 0.8, z, { rz: -0.1 }), box(0.32, 0.17, 0.18, coat, x + 0.77, 1.02, z), box(0.12, 0.12, 0.15, dark, x + 0.95, 0.98, z), ball(0.025, '#2a1a10', x + 0.8, 1.06, z + 0.1), box(0.05, 0.1, 0.03, dark, x + 0.65, 1.13, z + 0.07), box(0.05, 0.1, 0.03, dark, x + 0.65, 1.13, z - 0.07),
    ...[-0.3, 0.28].flatMap(q => [box(0.34, 0.11, 0.11, dark, x + q, 0.06, z + 0.27)]), bar(x - 0.52, 0.4, x - 0.64, 0.2, 0.035, dark, z), bar(x + 0.92, 0.92, x + 0.72, 0.9, 0.025, RED, z + 0.1)];

  /** A flat-roofed clay house at a third of its size, for the way the town looks from the open road. x, z: its middle. */
  const house = (x, z, w, d, h, { wall, shade, door, band = TEAL, dome, tower, cloth }) => {
    const front = z + d / 2, out = [box(w + 0.08, 0.12, d + 0.08, shade, x, 0.06, z), box(w, h, d, wall, x, h / 2, z), box(w + 0.02, 0.07, d + 0.02, band, x, h - 0.16, z)];
    out.push(box(w + 0.1, 0.12, 0.09, wall, x, h + 0.06, front - 0.02), box(w + 0.1, 0.12, 0.09, wall, x, h + 0.06, z - d / 2 + 0.02)); for (const s of [-1, 1]) out.push(box(0.09, 0.12, d, wall, x + s * w / 2, h + 0.06, z), box(0.18, 0.24, 0.18, wall, x + s * w / 2, h + 0.1, front - 0.03));
    for (let i = 0; i < Math.round(w / 0.28); i++) out.push(cyl(0.035, 0.035, 0.14, WOOD, x - w / 2 + 0.2 + i * 0.28, h - 0.3, front + 0.04, { rx: Math.PI / 2 }, 6));
    out.push(box(0.36, 0.56, 0.04, band, x, 0.28, front + 0.01), cyl(0.18, 0.18, 0.04, band, x, 0.56, front + 0.01, { rx: Math.PI / 2 }, 12), box(0.26, 0.54, 0.05, door, x, 0.27, front + 0.02), cyl(0.13, 0.13, 0.05, door, x, 0.54, front + 0.02, { rx: Math.PI / 2 }, 12));
    for (const k of w > 2 ? [-0.34, 0.34] : [-0.32, 0.32]) out.push(box(0.24, 0.3, 0.03, band, x + k * w, h * 0.5, front + 0.01), box(0.17, 0.23, 0.04, '#ffd58a', x + k * w, h * 0.5, front + 0.015));
    if (cloth) for (let i = 0; i < 6; i++) out.push(box(0.15, 0.03, 0.4, i % 2 ? CREAM : cloth, x - 0.375 + i * 0.15, 0.84, front + 0.17, { rx: 0.4 }));
    if (dome) out.push(cyl(dome, dome, 0.12, wall, x, h + 0.12, z, {}, 16), ball(dome * 0.96, band, x, h + 0.14, z), cyl(0.02, 0.02, 0.24, YOLK, x, h + 0.14 + dome * 0.96 + 0.08, z), ball(0.05, YOLK, x, h + 0.36 + dome * 0.96, z));
    if (tower) { const X = x + tower * w * 0.3; out.push(box(0.42, 1.0, 0.42, wall, X, h + 0.5, z - 0.1), box(0.5, 0.08, 0.5, shade, X, h + 1.02, z - 0.1)); for (const k of [-0.1, 0.1]) out.push(box(0.09, 0.5, 0.02, DARK, X + k, h + 0.66, z + 0.115)); }
    return out;
  };
  const cloths = (list, y, z) => list.map(([x, w, h, c]) => box(w, h, 0.025, c, x, y - h / 2, z));

  root.AVAreaProps.add({
    // the gate over the desert road: two clay towers and a beam hung with cloth
    ss_town_gate: [4, [
      ...[-1.36, 1.36].flatMap(x => [box(0.56, 2.1, 0.56, SAND, x, 1.05, 0), box(0.66, 0.16, 0.66, SAND2, x, 0.08, 0), box(0.6, 0.1, 0.6, TEAL, x, 1.72, 0), ...[-0.2, 0.2].flatMap(a => [box(0.17, 0.2, 0.17, SAND, x + a, 2.2, 0.2), box(0.17, 0.2, 0.17, SAND, x + a, 2.2, -0.2)]), box(0.16, 0.3, 0.03, DARK, x, 1.25, 0.285)]),
      box(2.4, 0.15, 0.2, WOOD, 0, 2.02, 0), box(2.3, 0.06, 0.1, DARK, 0, 1.76, 0), ...range(9, i => [cone(0.11, 0.2, 4, [RED, CREAM, TEAL2][i % 3], -0.92 + i * 0.23, 1.62, 0.02, { rx: Math.PI })])]],
    // Sunscar from the world road: its clay houses climb the slope behind the gate. Origin: the gate.
    ss_town: [15, [
      ...house(-4.6, -2.1, 2.5, 1.3, 1.25, { wall: '#f0dfc0', shade: '#d9c096', door: '#2f6f78', tower: -1, cloth: TEAL }),
      ...house(-2.35, -1.9, 1.6, 1.1, 0.95, { wall: '#e0a765', shade: '#c08a4e', door: '#7a4326', cloth: RED }),
      ...house(-3.6, -3.7, 2.1, 1.2, 1.7, { wall: '#d99a5c', shade: '#bb8046', door: '#7a4326', band: '#a5452f' }),
      ...house(-0.6, -3.6, 2.4, 1.4, 1.5, { wall: '#f3e6cb', shade: '#d9c096', door: '#3a4f9a', band: INDIGO, dome: 0.55 }),
      ...house(1.75, -3.3, 1.8, 1.2, 1.15, { wall: '#e0a765', shade: '#c08a4e', door: '#2f6f78', dome: 0.38 }),
      ...house(0.1, -1.85, 1.5, 0.9, 0.85, { wall: '#efd3a4', shade: '#d3ae78', door: '#a5452f', cloth: YOLK }),
      ...palm(-6.2, -1.7, 2.3, -0.3), ...palm(-5.9, -3.2, 2.7, 0.25), ...palm(1.7, -1.7, 1.9, 0.25), ...palm(-1.45, -2.7, 2.3, 0.15, 0.85),
      ...jar(-1.72, -0.5, 0.9, CLAY, CREAM), ...jar(1.78, -0.46, 0.9, CLAY2, TEAL2)]],
    // ---- the market ring
    ss_stall_dates: [1.7, stall(RED, CREAM, [...heap(-0.44, 0.71, 0.08, 0.075, '#8a4a24', '#a85f2c'), ...heap(-0.02, 0.71, 0.08, 0.075, '#9fb348', '#c5c95a'), cyl(0.17, 0.14, 0.12, PALE, 0.44, 0.7, 0.08), ...heap(0.44, 0.78, 0.09, 0.06, YOLK, '#e8842f')])],
    ss_stall_cloth: [1.7, stall(TEAL, CREAM, [...range(5, i => [cyl(0.08, 0.08, 0.5, [INDIGO, TEAL2, '#5b7fc8', CREAM, INDIGO][i], -0.52 + i * 0.17, 0.73, 0.08, { rx: Math.PI / 2 })]), box(0.36, 0.05, 0.42, INDIGO, 0.46, 0.67, 0.08), box(0.33, 0.05, 0.4, TEAL2, 0.46, 0.72, 0.08), ...cloths([[-0.4, 0.3, 0.5, INDIGO], [0, 0.3, 0.42, TEAL2], [0.4, 0.3, 0.5, '#5b7fc8']], 1.45, -0.28)])],
    ss_stall_pots: [1.7, stall(YOLK, CREAM, [...range(4, i => [cyl(0.11, 0.075, 0.16, [CLAY, TEAL, CLAY2, INDIGO][i], -0.48 + i * 0.32, 0.72, 0.16), cyl(0.12, 0.12, 0.03, [CREAM, YOLK, TEAL2, CREAM][i], -0.48 + i * 0.32, 0.8, 0.16), cyl(0.07, 0.1, 0.22, [TEAL2, CLAY, CREAM, CLAY2][i], -0.36 + i * 0.28, 0.75, -0.12)])])],
    ss_stall_spice: [1.7, stall(PINK, CREAM, range(6, i => { const x = -0.48 + (i % 3) * 0.48, z = i > 2 ? -0.1 : 0.2; return [cyl(0.15, 0.13, 0.1, PALE, x, 0.69, z), cone(0.135, 0.17, 12, ['#d8432f', '#e8a02c', '#7a9a3a', '#c86a1e', '#f0d060', '#8a4a8a'][i], x, 0.82, z)]; }))],
    ss_jars: [1.2, [...jar(-0.24, -0.08, 1.35, CLAY, CREAM), ...jar(0.22, -0.12, 1.1, CLAY2, TEAL2), ...jar(0.04, 0.24, 0.8, SAND2, RED)]],
    ss_sacks: [1.2, [ball(0.25, '#d9c08c', -0.2, 0.2, 0), ball(0.23, '#c9ad76', 0.24, 0.19, 0.05), ball(0.2, '#e3cd9c', 0.02, 0.44, 0), ...[[-0.2, 0.43, 0], [0.24, 0.4, 0.05]].map(([x, y, z]) => cyl(0.05, 0.08, 0.08, ROPE, x, y, z)), cyl(0.18, 0.14, 0.16, PALE, -0.02, 0.08, 0.32), ...heap(-0.02, 0.18, 0.32, 0.055, '#8a4a24', '#a85f2c')]],
    ss_rugs: [1.3, [...[[RED, 0.12, -0.14], [INDIGO, 0.12, 0.14], [TEAL, 0.33, 0]].flatMap(([c, y, z]) => [cyl(0.12, 0.12, 0.95, c, 0, y, z, { rz: Math.PI / 2 }), ...[-0.3, 0.3].map(x => cyl(0.125, 0.125, 0.07, YOLK, x, y, z, { rz: Math.PI / 2 }))]), box(0.9, 0.7, 0.03, RED, 0, 0.75, -0.28), box(0.7, 0.5, 0.035, '#8f2f24', 0, 0.75, -0.275), box(0.4, 0.26, 0.04, YOLK, 0, 0.75, -0.27), ...[-0.48, 0.48].map(x => cyl(0.035, 0.035, 1.2, WOOD, x, 0.6, -0.3)), box(1.05, 0.05, 0.05, WOOD, 0, 1.14, -0.3)]],
    ss_bench: [1.3, [box(1.1, 0.12, 0.42, SAND, 0, 0.36, 0), ...[-0.4, 0.4].map(x => box(0.2, 0.3, 0.36, SAND2, x, 0.15, 0)), box(0.4, 0.06, 0.38, TEAL, -0.22, 0.44, 0), box(0.4, 0.06, 0.38, RED, 0.22, 0.44, 0)]],
    // ---- gardens
    ss_palm: [2.4, [...palm(0, 0, 2.3, 0.28), ...range(6, i => [box(0.05, 0.22, 0.05, i % 2 ? LEAF2 : SAGE, Math.cos(i * 1.05) * 0.25, 0.1, Math.sin(i * 1.05) * 0.22, { rz: Math.cos(i * 1.05) * -0.5 })])]],
    ss_palms: [2.6, [...palm(-0.14, -0.1, 2.5, -0.4), ...palm(0.16, 0.12, 1.7, 0.38, 0.85), ball(0.16, ROCK, 0.05, 0.08, 0.3)]],
    ss_scrub: [1.2, [ball(0.3, SAGE, 0, 0.22, 0), ball(0.24, SAGE2, 0.27, 0.18, 0.08), ball(0.24, '#77884f', -0.27, 0.18, 0.02), ball(0.17, SAGE2, -0.04, 0.42, 0.06), ...range(6, i => [ball(0.04, i % 2 ? YOLK : PINK, -0.32 + i * 0.13, 0.26 + (i % 3) * 0.09, 0.27)])]],
    ss_cactus: [1.2, [cyl(0.15, 0.17, 0.95, '#5f8f4f', 0, 0.47, 0, {}, 9), ball(0.15, '#6fa05a', 0, 0.95, 0), bar(0.1, 0.42, 0.33, 0.46, 0.13, '#5f8f4f'), cyl(0.085, 0.085, 0.34, '#6fa05a', 0.34, 0.62, 0), ball(0.085, '#6fa05a', 0.34, 0.79, 0), bar(-0.1, 0.55, -0.3, 0.58, 0.12, '#5f8f4f'), cyl(0.075, 0.075, 0.24, '#6fa05a', -0.31, 0.7, 0), ball(0.075, PINK, -0.31, 0.84, 0), ball(0.07, PINK, 0.05, 1.09, 0.04), ball(0.15, ROCK, 0.24, 0.07, 0.2), ball(0.11, ROCK2, -0.22, 0.05, 0.22)]],
    ss_rock: [1.2, [ball(0.33, ROCK, -0.08, 0.17, 0), ball(0.25, '#c9985f', 0.25, 0.13, 0.08), ball(0.17, ROCK2, -0.33, 0.09, 0.2), ...range(3, i => [box(0.04, 0.2, 0.04, SAGE, 0.02 + i * 0.07, 0.12, 0.33, { rz: (i - 1) * -0.35 })])]],
    ss_reeds: [1.1, [...range(12, i => [box(0.04, 0.5 + (i % 4) * 0.12, 0.04, i % 3 ? LEAF : LEAF2, Math.cos(i * 2.4) * (0.1 + i * 0.025), 0.27, Math.sin(i * 2.4) * (0.08 + i * 0.022), { rz: Math.cos(i * 2.4) * -0.2 })]), ...range(4, i => [cyl(0.045, 0.045, 0.2, '#7a4a26', -0.2 + i * 0.14, 0.72 + (i % 2) * 0.1, (i % 2) * 0.12 - 0.05)]), ball(0.14, ROCK, 0.3, 0.07, 0.24)]],
    ss_flowers: [0.9, [...range(5, i => { const x = -0.28 + i * 0.14, z = (i * 5 % 3 - 1) * 0.16; return [box(0.03, 0.18, 0.03, SAGE, x, 0.09, z), ball(0.055, [YOLK, PINK, '#fff3d8', RED, YOLK][i], x, 0.2, z)]; }), ...range(4, i => [box(0.03, 0.14, 0.03, SAGE2, -0.25 + i * 0.16, 0.07, (i % 2 ? -0.18 : 0.2), { rz: i % 2 ? 0.3 : -0.3 })])]],
    ss_tuft: [0.8, [...range(9, i => [box(0.035, 0.14 + (i % 4) * 0.05, 0.035, [SAGE, SAGE2, '#c2b06a'][i % 3], Math.cos(i * 2.4) * (0.05 + i * 0.022), 0.09, Math.sin(i * 2.4) * (0.05 + i * 0.02), { rz: Math.cos(i * 2.4) * -0.4, rx: Math.sin(i * 2.4) * 0.4 })]), ball(0.06, ROCK, 0.18, 0.03, 0.14)]],
    ss_planter: [1.1, [box(0.94, 0.26, 0.48, SAND, 0, 0.13, 0), box(0.96, 0.06, 0.5, TEAL, 0, 0.2, 0), box(0.82, 0.05, 0.36, '#7a5433', 0, 0.26, 0), ...range(3, i => [ball(0.13, i % 2 ? LEAF : SAGE, -0.28 + i * 0.28, 0.36, 0)]), ...range(9, i => [ball(0.055, [PINK, YOLK, '#fff3d8'][i % 3], -0.36 + i * 0.09, 0.42 + (i % 3) * 0.05, (i % 3 - 1) * 0.12)])]],
    // ---- what people work at
    ss_kiln: [2, [cyl(0.72, 0.8, 0.5, CLAY2, 0, 0.25, 0, {}, 14), ball(0.7, CLAY, 0, 0.5, 0), cyl(0.2, 0.25, 0.5, CLAY2, 0, 1.28, 0), cyl(0.15, 0.15, 0.03, DARK, 0, 1.54, 0), cyl(0.29, 0.29, 0.12, SAND2, 0, 0.42, 0.68, { rx: Math.PI / 2 }, 14), box(0.58, 0.42, 0.12, SAND2, 0, 0.21, 0.72), cyl(0.2, 0.2, 0.13, '#ff9a3c', 0, 0.42, 0.7, { rx: Math.PI / 2, glow: 0.9 }, 14), box(0.4, 0.38, 0.13, '#ff7a2a', 0, 0.21, 0.74, { glow: 0.8 }), ...range(3, i => [cyl(0.06, 0.06, 0.4, WOOD, -0.66 + i * 0.03, 0.06 + i * 0.1, 0.6, { rz: Math.PI / 2 })])]],
    ss_shelf: [1.4, [...[-0.56, 0.56].map(x => box(0.07, 1.15, 0.36, WOOD, x, 0.57, 0)), ...[0.14, 0.56, 0.98].map(y => box(1.15, 0.05, 0.38, PALE, 0, y, 0)), ...range(4, i => [cyl(0.1, 0.07, 0.2, [CLAY, TEAL, YOLK, INDIGO][i], -0.38 + i * 0.25, 0.27, 0.04), cyl(0.075, 0.1, 0.22, [TEAL2, CLAY2, CREAM, CLAY][i], -0.38 + i * 0.25, 0.7, 0.04), cyl(0.11, 0.06, 0.12, [CLAY, CREAM, INDIGO, TEAL][i], -0.38 + i * 0.25, 1.07, 0.04)])]],
    ss_cloths: [2.4, [...[-0.92, 0.92].flatMap(x => [cyl(0.045, 0.05, 1.6, WOOD, x, 0.8, 0), ball(0.07, YOLK, x, 1.62, 0)]), bar(-0.92, 1.5, 0.92, 1.5, 0.03, ROPE), ...cloths([[-0.56, 0.6, 0.95, TEAL2], [0.06, 0.52, 0.85, CREAM], [0.6, 0.46, 0.95, INDIGO]], 1.5, 0), box(0.6, 0.05, 0.03, INDIGO, -0.56, 0.66, 0.005), box(0.52, 0.05, 0.03, RED, 0.06, 0.78, 0.005), cyl(0.25, 0.2, 0.22, CLAY, 0.1, 0.11, 0.3), cyl(0.21, 0.21, 0.02, '#5aa9d6', 0.1, 0.22, 0.3)]],
    ss_board: [1.5, [...[-0.5, 0.5].map(x => box(0.1, 1.35, 0.1, WOOD, x, 0.67, 0)), box(1.0, 0.72, 0.06, SAND, 0, 0.86, 0), box(1.2, 0.05, 0.34, TEAL, 0, 1.4, 0.1, { rx: 0.35 }), ...[[-0.32, 1.0, CREAM, 0.06], [0.02, 0.97, '#f7e2a8', -0.05], [0.33, 1.02, CREAM, 0.03], [-0.2, 0.7, '#ffd9cf', -0.08], [0.2, 0.7, CREAM, 0.07]].flatMap(([x, y, c, rz], i) => [box(0.24, 0.24, 0.02, c, x, y, 0.045, { rz }), box(0.15, 0.02, 0.02, DARK, x, y + 0.04, 0.055, { rz }), box(0.15, 0.02, 0.02, DARK, x, y - 0.02, 0.055, { rz }), ball(0.02, i % 2 ? RED : TEAL, x, y + 0.1, 0.06)])]],
    ss_seat: [1.3, [cyl(0.4, 0.4, 0.05, '#b5753e', 0, 0.38, 0, {}, 12), cyl(0.36, 0.36, 0.02, YOLK, 0, 0.41, 0, {}, 12), cyl(0.06, 0.12, 0.36, WOOD, 0, 0.18, 0), cyl(0.05, 0.08, 0.15, '#d9a64a', -0.1, 0.5, 0), cyl(0.04, 0.03, 0.06, CREAM, 0.14, 0.45, 0.08), cyl(0.04, 0.03, 0.06, CREAM, 0.1, 0.45, -0.12), ...[[-0.5, 0.16, RED], [0.5, 0.18, INDIGO]].map(([x, z, c]) => cyl(0.2, 0.22, 0.16, c, x, 0.08, z, {}, 10))]],
    ss_bells: [1.3, [...[-0.5, 0.5].map(x => cyl(0.045, 0.05, 1.25, WOOD, x, 0.62, 0)), box(1.15, 0.07, 0.07, WOOD, 0, 1.22, 0), ...range(4, i => { const x = -0.34 + i * 0.23, k = 1.25 - i * 0.2; return [box(0.02, 0.3, 0.02, ROPE, x, 1.05, 0), cyl(0.05 * k, 0.12 * k, 0.2 * k, '#e2b04a', x, 0.85, 0), ball(0.035 * k, '#8a6420', x, 0.85 - 0.12 * k, 0)]; }), box(0.4, 0.3, 0.3, PALE, 0.1, 0.15, 0.2), cyl(0.06, 0.12, 0.16, '#e2b04a', 0.1, 0.38, 0.2)]],
    // ---- the caravan yard
    ss_tent: [3, [...range(8, i => { const s = i < 4 ? -1 : 1, k = i % 4; return [box(0.44, 0.05, 1.5, k % 2 ? CREAM : RED, s * (0.2 + k * 0.33), 1.42 - k * 0.36, -0.1, { rz: -s * 0.83 })]; }), box(2.5, 0.05, 1.4, SAND2, 0, 0.02, -0.1), cyl(0.05, 0.05, 1.7, WOOD, 0, 0.85, 0.6), ball(0.08, YOLK, 0, 1.74, 0.6), box(0.9, 0.3, 0.5, INDIGO, -0.42, 0.18, -0.1), box(0.24, 0.12, 0.42, CREAM, -0.72, 0.38, -0.1), ...jar(0.55, 0.25, 0.8, CLAY, CREAM), ...[-1, 1].flatMap(s => [bar(s * 1.2, 0.35, s * 1.45, 0.02, 0.025, ROPE, 0.6)])]],
    ss_camel: [2, camel(-0.1, 0, '#d3a062', '#b27f45', RED)], ss_camel_pale: [2, camel(-0.1, 0, '#e3c391', '#c39f68', INDIGO)],
    ss_trough: [1.4, [box(1.15, 0.36, 0.5, SAND2, 0, 0.18, 0), box(1.0, 0.03, 0.36, '#5aa9d6', 0, 0.35, 0), box(1.2, 0.07, 0.07, SAND, 0, 0.38, 0.22), box(1.2, 0.07, 0.07, SAND, 0, 0.38, -0.22), cyl(0.12, 0.1, 0.2, PALE, 0.45, 0.1, 0.38)]],
    ss_cart: [1.9, [box(1.2, 0.08, 0.7, PALE, -0.05, 0.46, 0), ...[0.34, -0.34].map(z => box(1.2, 0.24, 0.06, WOOD, -0.05, 0.6, z)), box(0.06, 0.24, 0.7, WOOD, -0.65, 0.6, 0), ...[0.42, -0.42].flatMap(z => [ring(0.3, 0.045, DARK, -0.1, 0.32, z), box(0.55, 0.045, 0.03, WOOD, -0.1, 0.32, z), box(0.045, 0.55, 0.03, WOOD, -0.1, 0.32, z)]), ...[0.25, -0.25].map(z => box(0.6, 0.06, 0.05, WOOD, 0.75, 0.4, z, { rz: -0.25 })), ...[-0.42, 0.0, 0.36].flatMap((x, i) => [cyl(0.17, 0.17, 0.42, [CLAY, SAND2, CLAY2][i], x, 0.74, 0), cyl(0.175, 0.175, 0.04, IRON, x, 0.84, 0)])]],
  });
})(typeof window !== 'undefined' ? window : globalThis);
