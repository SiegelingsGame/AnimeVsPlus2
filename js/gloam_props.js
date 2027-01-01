/* Gloamhaven's own things (keys gl_*), in the format of js/area_props.js and built the way js/harbor_props.js builds Neon Harbor's:
 * one part list each, solid in the 3D view, drawn from the front as the 2D picture. js/town_layouts.js places them.
 * Godot: one scene per prop in a MultiMesh or merged by the importer; `glow` parts are emissive. */
(function (root) {
  'use strict';
  const { box, cyl, ball, cone, bar, ring, range } = root.AVAreaProps.tools;
  const STONE = '#a29dba', STONE2 = '#827c9c', STONE3 = '#bdb8d0', MOSS = '#6f9a78', MOSS2 = '#557e64', IRON = '#2f2b3f', IRON2 = '#4a445f', WOOD = '#6d4f45', WOOD2 = '#8d6a58', BARK = '#594a5c', BARK2 = '#6d5b70', RIBBON = '#f6f1e6', WAX = '#f3e6c6', FLAME = '#ffc46a', PLUM = '#7a4f9c', PLUM2 = '#5c3b7c', ROSE = '#c8567c', PUMP = '#e88a3a', PUMP2 = '#c86a28', CREAM = '#efe6d2';
  const N = (n = 1) => ({ glow: n }), FLAT = { rx: Math.PI / 2 };
  /** A candle with its flame. */
  const candle = (x, y, z, h = 0.16) => [cyl(0.035, 0.04, h, WAX, x, y + h / 2, z, {}, 7), cone(0.03, 0.09, 6, FLAME, x, y + h + 0.05, z, N())];
  /** A small iron lantern standing or hanging. */
  const lamp = (x, y, z, k = 1) => [box(0.16 * k, 0.03 * k, 0.16 * k, IRON, x, y, z), box(0.11 * k, 0.17 * k, 0.11 * k, FLAME, x, y + 0.1 * k, z, N(0.9)), ...[-1, 1].flatMap(a => [-1, 1].map(b => box(0.02 * k, 0.18 * k, 0.02 * k, IRON, x + a * 0.065 * k, y + 0.1 * k, z + b * 0.065 * k))), cone(0.13 * k, 0.1 * k, 4, IRON, x, y + 0.24 * k, z, { ry: Math.PI / 4 })];
  /** A white ribbon tied in a bow: the grave has family in town. */
  const bow = (x, y, z, k = 1) => [box(0.16 * k, 0.06 * k, 0.03, RIBBON, x - 0.08 * k, y + 0.03 * k, z, { rz: -0.5 }), box(0.16 * k, 0.06 * k, 0.03, RIBBON, x + 0.08 * k, y + 0.03 * k, z, { rz: 0.5 }), box(0.045 * k, 0.2 * k, 0.02, RIBBON, x - 0.04 * k, y - 0.09 * k, z, { rz: -0.2 }), box(0.045 * k, 0.2 * k, 0.02, RIBBON, x + 0.04 * k, y - 0.09 * k, z, { rz: 0.2 })];
  const posy = (x, z, c = ROSE) => [...range(5, i => [ball(0.05, i % 2 ? c : CREAM, x - 0.12 + i * 0.06, 0.12 + (i % 2) * 0.04, z + (i % 3) * 0.03)]), box(0.24, 0.07, 0.1, MOSS2, x, 0.06, z)];
  /** A headstone with a round top. */
  const stone = (x, z, h, c = STONE, w = 0.46, rz = 0) => [box(w + 0.14, 0.09, 0.26, STONE2, x, 0.045, z), box(w, h, 0.14, c, x, 0.08 + h / 2, z, { rz }), cyl(w / 2, w / 2, 0.14, c, x - Math.sin(rz) * h / 2, 0.08 + h, z, { rx: Math.PI / 2 }, 14), ...[0.62, 0.48, 0.34].map((k, i) => box(w * (0.6 - i * 0.12), 0.025, 0.02, IRON2, x, 0.1 + h * k + 0.06, z + 0.075, { rz })), box(w * 0.5, 0.06, 0.15, MOSS, x - w * 0.18, 0.11, z + 0.02)];
  /** A leafless tree: a trunk that splits, and split again. */
  const bare = (x, z, k = 1, extra = []) => [bar(x, 0, x + 0.06 * k, 1.0 * k, 0.2 * k, BARK, z), bar(x + 0.06 * k, 0.95 * k, x - 0.42 * k, 1.75 * k, 0.12 * k, BARK, z), bar(x + 0.05 * k, 0.9 * k, x + 0.5 * k, 1.6 * k, 0.12 * k, BARK2, z + 0.02), bar(x + 0.04 * k, 1.1 * k, x + 0.1 * k, 2.1 * k, 0.09 * k, BARK, z - 0.04),
    bar(x - 0.4 * k, 1.7 * k, x - 0.82 * k, 1.95 * k, 0.06 * k, BARK2, z), bar(x - 0.36 * k, 1.66 * k, x - 0.42 * k, 2.25 * k, 0.06 * k, BARK, z), bar(x + 0.46 * k, 1.55 * k, x + 0.92 * k, 1.75 * k, 0.06 * k, BARK, z), bar(x + 0.46 * k, 1.55 * k, x + 0.58 * k, 2.15 * k, 0.06 * k, BARK2, z), bar(x + 0.1 * k, 2.0 * k, x + 0.32 * k, 2.42 * k, 0.045 * k, BARK2, z), bar(x + 0.1 * k, 2.0 * k, x - 0.1 * k, 2.44 * k, 0.045 * k, BARK, z),
    ...[-1, 1].map(s => bar(x + s * 0.05 * k, 0.16 * k, x + s * 0.32 * k, 0, 0.09 * k, BARK2, z + 0.03)), ...extra];
  const pumpkin = (x, y, z, k = 1, face = false) => [ball(0.17 * k, PUMP, x, y + 0.14 * k, z), ...[-1, 1].map(s => ball(0.15 * k, PUMP2, x + s * 0.09 * k, y + 0.135 * k, z)), box(0.04 * k, 0.09 * k, 0.04 * k, MOSS2, x, y + 0.31 * k, z), ...(face ? [...[-1, 1].map(s => box(0.05 * k, 0.05 * k, 0.03, '#ffe08a', x + s * 0.07 * k, y + 0.18 * k, z + 0.165 * k, { rz: 0.78, glow: 1 })), box(0.16 * k, 0.035 * k, 0.03, '#ffe08a', x, y + 0.08 * k, z + 0.165 * k, N())] : [])];
  const shroom = (x, z, h, c, r = 0.12) => [cyl(0.035, 0.05, h, CREAM, x, h / 2, z, {}, 7), cone(r, r * 0.8, 10, c, x, h + r * 0.3, z), ...[-1, 1].map(s => ball(0.018, CREAM, x + s * r * 0.4, h + r * 0.35, z + r * 0.5))];
  /** A market stall under a steep cloth roof, with lanterns at the corners. */
  const stall = (a, b, goods) => [
    ...[-0.68, 0.68].flatMap(x => [box(0.08, 1.5, 0.08, WOOD, x, 0.75, -0.34), box(0.08, 1.4, 0.08, WOOD, x, 0.7, 0.38), ...lamp(x, 1.08, 0.5, 0.8)]),
    box(1.44, 0.08, 0.66, WOOD2, 0, 0.62, 0.05), box(1.38, 0.54, 0.05, PLUM2, 0, 0.31, 0.35), ...range(6, i => [box(0.14, 0.12, 0.02, i % 2 ? b : a, -0.58 + i * 0.232, 0.52, 0.385)]),
    ...range(8, i => [box(0.215, 0.05, 0.72, i % 2 ? b : a, -0.75 + i * 0.215, 1.64, 0.3, { rx: 0.55 }), box(0.215, 0.05, 0.72, i % 2 ? b : a, -0.75 + i * 0.215, 1.64, -0.28, { rx: -0.55 }), cone(0.1, 0.12, 3, i % 2 ? b : a, -0.75 + i * 0.215, 1.4, 0.6, { rx: Math.PI })]), box(1.78, 0.07, 0.07, IRON, 0, 1.83, 0.01), ...goods];

  /** A gothic house at a third of its size, for the way the town looks from the open road: x, z its middle. */
  const house = (x, z, w, d, h, wall, roof, roof2, { tower, chimney } = {}) => [
    box(w, h, d, wall, x, h / 2, z), box(w + 0.08, 0.16, d + 0.08, STONE2, x, 0.08, z), ...[-1, 1].map(s => box(0.12, h * 0.9, 0.16, STONE2, x + s * w / 2, h * 0.45, z + d / 2)),
    ...range(4, i => { const k = i / 4, y = h + k * 0.95; return [box(w + 0.22 - (i ? 0.05 : 0), 0.26, (d + 0.3) * (1 - k), i % 2 ? roof2 : roof, x, y + 0.12, z)]; }), box(w + 0.2, 0.09, 0.09, IRON, x, h + 1.0, z), ...[-1, 1].map(s => cone(0.05, 0.3, 5, IRON, x + s * w / 2, h + 1.18, z)),
    ...range(Math.max(2, Math.floor(w / 0.45)), (i, n = Math.max(2, Math.floor(w / 0.45))) => [box(0.19, 0.26, 0.03, FLAME, x - w / 2 + (i + 0.5) * w / n, h * 0.64, z + d / 2 + 0.01, N(0.7)), cone(0.13, 0.13, 4, FLAME, x - w / 2 + (i + 0.5) * w / n, h * 0.64 + 0.18, z + d / 2 - 0.02, { ry: Math.PI / 4, glow: 0.7 })]),
    box(0.3, 0.42, 0.05, IRON, x, 0.25, z + d / 2 + 0.02), box(0.2, 0.36, 0.06, WOOD, x, 0.22, z + d / 2 + 0.03),
    ...(tower ? [cyl(0.36, 0.4, h + 0.9, wall, x + w / 2, (h + 0.9) / 2, z, {}, 10), cone(0.52, 1.1, 10, roof, x + w / 2, h + 1.42, z), ball(0.06, FLAME, x + w / 2, h + 2.0, z, N()), box(0.16, 0.3, 0.03, FLAME, x + w / 2, h + 0.4, z + 0.39, N(0.7))] : []),
    ...(chimney ? [box(0.2, 0.7, 0.2, STONE2, x - w * 0.28, h + 0.85, z), box(0.26, 0.07, 0.26, IRON, x - w * 0.28, h + 1.2, z)] : [])];

  root.AVAreaProps.add({
    // the lychgate on the grave road: two stone posts, a steep little roof and the lamp somebody lights each evening
    gl_town_gate: [4, [
      ...[-1.36, 1.36].flatMap(x => [box(0.6, 0.3, 0.6, STONE2, x, 0.15, 0), box(0.44, 1.7, 0.44, STONE, x, 1.0, 0), ...[0.55, 0.95, 1.4].map((y, i) => box(0.47, 0.03, 0.47, STONE2, x, y, i % 2 ? 0.01 : 0)), box(0.54, 0.12, 0.54, STONE3, x, 1.88, 0), box(0.2, 0.1, 0.46, MOSS, x * 0.96, 1.95, 0.02), ...lamp(x, 1.02, 0.34, 1.2), cone(0.08, 0.4, 5, IRON, x * 1.17, 2.26, 0)]),
      ...[-1, 1].flatMap(s => [box(1.95, 0.1, 1.0, PLUM, s * 0.84, 2.42, 0, { rz: -s * 0.5 }), box(1.95, 0.05, 1.06, PLUM2, s * 0.84, 2.35, 0, { rz: -s * 0.5 }), bar(s * 1.2, 1.95, s * 0.2, 2.55, 0.09, WOOD, 0.3)]), box(0.12, 0.12, 1.06, IRON, 0, 2.88, 0), cone(0.08, 0.42, 5, IRON, 0, 3.1, 0.4),
      box(2.4, 0.5, 0.1, WOOD, 0, 1.96, -0.02), ...lamp(0, 1.36, 0.1, 1.35)]],
    // Gloamhaven from the world road: steep roofs round the bell tower, the hill of stones with its lights. Origin: the gate.
    gl_town: [15, [
      ...house(-4.7, -1.8, 1.9, 1.1, 1.1, '#a49cbe', '#8868bd', '#7356a6', { chimney: true }),
      ...house(-2.5, -1.7, 1.5, 1.0, 1.0, '#a3aea6', '#6aa588', '#588d74', {}),
      ...house(-5.3, -3.6, 1.7, 1.1, 1.5, '#a49cbe', '#8868bd', '#7356a6', { tower: true }),
      ...house(1.9, -3.5, 1.9, 1.1, 1.3, '#aaa3c2', '#6aa588', '#588d74', { chimney: true }),
      // the bell
      box(1.5, 0.3, 1.4, STONE2, -1.7, 0.15, -3.6), box(1.16, 2.7, 1.1, STONE, -1.7, 1.6, -3.6), ...range(4, i => [box(1.2, 0.04, 1.14, STONE2, -1.7, 0.8 + i * 0.55, -3.6)]), box(1.34, 0.14, 1.28, STONE3, -1.7, 2.98, -3.6), ...[-1, 1].flatMap(a => [-1, 1].map(b => box(0.18, 0.95, 0.18, STONE, -1.7 + a * 0.5, 3.5, -3.6 + b * 0.46))), cone(0.38, 0.56, 12, '#f0b648', -1.7, 3.5, -3.6, N(0.55)), ball(0.09, '#8a6328', -1.7, 3.22, -3.6), box(1.36, 0.12, 1.3, STONE3, -1.7, 4.02, -3.6), cone(1.0, 1.5, 4, PLUM, -1.7, 4.8, -3.6, { ry: Math.PI / 4 }), cone(0.05, 0.5, 5, IRON, -1.7, 5.7, -3.6), box(0.26, 0.5, 0.04, FLAME, -1.7, 1.9, -3.03, N(0.8)),
      // the hill of stones
      ball(1.5, MOSS2, 2.4, -0.98, -1.5), ...[[1.6, -0.75, 0.3], [2.3, -0.55, 0.36], [3.0, -0.8, 0.3], [2.0, -1.35, 0.3], [2.75, -1.4, 0.34]].flatMap(([x, z, h], i) => [box(0.3, h, 0.1, i % 2 ? STONE3 : STONE, x, 0.36 + h / 2, z, { rz: (i % 3 - 1) * 0.08 }), cyl(0.15, 0.15, 0.1, i % 2 ? STONE3 : STONE, x, 0.36 + h, z, { rx: Math.PI / 2 }, 10), ball(0.05, FLAME, x + 0.24, 0.44, z + 0.08, N())]),
      ...bare(3.55, -2.3, 0.95), ...bare(-3.6, -2.9, 0.8)]],

    // ---- the stones
    gl_grave: [1, [...stone(0, -0.05, 0.42), ...bow(0.1, 0.42, 0.06, 0.9), ...lamp(-0.32, 0.02, 0.2, 0.9)]],
    gl_grave2: [1, [...stone(0.03, -0.08, 0.34, STONE3, 0.5, 0.07), ...posy(0.02, 0.2)]],
    gl_grave3: [1, [box(0.5, 0.12, 0.4, STONE2, 0, 0.06, -0.05), box(0.36, 0.14, 0.3, STONE, 0, 0.19, -0.05), box(0.22, 0.62, 0.2, STONE3, 0, 0.56, -0.05), cone(0.16, 0.2, 4, STONE3, 0, 0.96, -0.05, { ry: Math.PI / 4 }), ...bow(0, 0.6, 0.08, 0.8), ...candle(-0.3, 0, 0.22), ...candle(0.32, 0, 0.18, 0.11)]],
    gl_grave4: [1, [...stone(-0.24, -0.1, 0.3, STONE, 0.36, -0.06), ...stone(0.25, -0.02, 0.24, STONE3, 0.34, 0.05), ...candle(0.02, 0, 0.24, 0.12), ...posy(-0.24, 0.17, PLUM)]],
    gl_crypt: [3.2, [box(2.8, 0.18, 1.0, STONE2, 0, 0.09, 0), box(2.4, 1.25, 0.8, STONE, 0, 0.8, -0.05), ...[0.5, 0.85, 1.2].map(y => box(2.42, 0.025, 0.82, STONE2, 0, y, -0.05)), ...[-1.1, -0.45, 0.45, 1.1].flatMap(x => [cyl(0.1, 0.11, 1.1, STONE3, x, 0.75, 0.42, {}, 10), box(0.28, 0.1, 0.24, STONE3, x, 1.34, 0.42)]), box(2.7, 0.14, 1.06, STONE3, 0, 1.46, 0), ...[-1, 1].map(s => box(1.5, 0.12, 1.04, STONE2, s * 0.68, 1.8, 0, { rz: -s * 0.42 })), box(1.5, 0.3, 0.6, STONE, 0, 1.65, 0), box(0.62, 0.95, 0.06, IRON, 0, 0.66, 0.36), ...[-0.18, 0, 0.18].map(x => box(0.035, 0.9, 0.03, '#b9a06a', x, 0.66, 0.4)), ball(0.12, FLAME, 0, 1.68, 0.5, N(0.8)), ...lamp(-0.78, 0.2, 0.5), ...lamp(0.78, 0.2, 0.5), box(0.7, 0.05, 0.3, MOSS, -0.6, 1.98, 0.2, { rz: 0.42 })]],
    gl_statue: [1.5, [box(0.66, 0.2, 0.56, STONE2, 0, 0.1, 0), box(0.5, 0.3, 0.44, STONE, 0, 0.34, 0), cone(0.28, 1.0, 10, STONE3, 0, 0.98, 0), ball(0.14, STONE3, 0, 1.44, 0), cone(0.19, 0.32, 10, STONE, 0, 1.56, -0.02), ball(0.08, IRON2, 0, 1.43, 0.09), bar(0.1, 1.15, 0.36, 1.02, 0.09, STONE3, 0.12), ...lamp(0.38, 0.72, 0.12, 1.1), box(0.36, 0.05, 0.3, MOSS, -0.1, 0.51, 0.06), ...bow(0, 1.08, 0.2, 0.9)]],
    gl_stones: [1.5, [...range(4, i => [box(0.5, 0.62, 0.09, [STONE, STONE3, STONE2][i % 3], -0.42 + i * 0.16, 0.32, -0.1 + i * 0.03, { rz: 0.16 })]), box(0.5, 0.1, 0.62, STONE3, 0.42, 0.08, 0, { ry: 0.2 }), box(0.46, 0.1, 0.6, STONE, 0.42, 0.19, 0.02, { ry: -0.1 }), box(0.48, 0.1, 0.58, STONE3, 0.4, 0.3, 0, { ry: 0.12 }), bar(0.66, 0, 0.78, 1.05, 0.05, WOOD2, 0.24), box(0.2, 0.26, 0.04, IRON2, 0.65, 0.1, 0.24)]],
    gl_carving: [1.6, [box(1.3, 0.09, 0.56, WOOD2, 0, 0.5, 0), ...[-0.54, 0.54].map(x => box(0.09, 0.5, 0.46, WOOD, x, 0.25, 0)), box(0.62, 0.4, 0.09, STONE3, -0.22, 0.74, -0.05, { rx: -0.2 }), cyl(0.31, 0.31, 0.09, STONE3, -0.22, 0.93, -0.09, { rx: Math.PI / 2 - 0.2 }, 14), box(0.36, 0.03, 0.02, IRON2, -0.22, 0.86, 0.02), box(0.26, 0.03, 0.02, IRON2, -0.22, 0.78, 0.03), ...pumpkin(0.4, 0.54, 0.02, 0.95, true), box(0.2, 0.05, 0.05, IRON, 0.08, 0.57, 0.18), box(0.05, 0.05, 0.22, WOOD, 0.14, 0.58, 0.14)]],

    // ---- trees and growing things
    gl_bare: [2, bare(0, 0, 1)],
    gl_ribbons: [2.6, bare(0, 0, 1.2, [...[[-0.9, 2.2], [-0.62, 1.96], [-0.5, 2.5], [0.12, 2.3], [0.4, 1.8], [0.78, 1.92], [1.05, 2.0], [0.68, 2.4], [0.36, 2.8], [-0.2, 1.6]].flatMap(([x, y], i) => [box(0.05, 0.36 + (i % 3) * 0.1, 0.02, RIBBON, x, y - 0.2, 0.08 + (i % 2) * 0.05, { rz: (i % 3 - 1) * 0.16 }), box(0.11, 0.06, 0.04, RIBBON, x, y, 0.09)]), ...[[-0.72, 1.55], [0.62, 1.42]].flatMap(([x, y]) => [box(0.015, 0.3, 0.015, IRON, x, y + 0.42, 0.05), ...lamp(x, y, 0.05, 1.05)])])],
    gl_pumpkins: [1.4, [...pumpkin(-0.32, 0, 0, 1.25), ...pumpkin(0.24, 0, 0.1, 1.45, true), ...pumpkin(-0.02, 0, -0.24, 1), box(1.0, 0.03, 0.05, MOSS2, 0, 0.03, 0.28, { ry: 0.3 }), ...[-0.5, 0.52].map(x => ball(0.1, MOSS, x, 0.06, 0.2))]],
    gl_shrooms: [1.2, [...shroom(-0.3, 0.02, 0.34, PLUM, 0.2), ...shroom(0.02, 0.12, 0.2, ROSE, 0.14), ...shroom(0.28, -0.06, 0.44, '#d8a14e', 0.19), ...shroom(0.4, 0.2, 0.14, PLUM, 0.1), ...shroom(-0.06, -0.2, 0.26, '#d8a14e', 0.13), box(0.9, 0.05, 0.5, MOSS2, 0.02, 0.025, 0)]],
    gl_hedge: [1.1, [box(1.0, 0.5, 0.5, MOSS2, 0, 0.27, 0), box(0.92, 0.16, 0.44, MOSS, 0, 0.55, 0), ...range(5, i => [ball(0.13, i % 2 ? MOSS : MOSS2, -0.4 + i * 0.2, 0.56 + (i % 2) * 0.04, 0.14)]), ...range(4, i => [ball(0.045, i % 2 ? CREAM : ROSE, -0.32 + i * 0.22, 0.46 + (i % 3) * 0.1, 0.27)])]],
    gl_planter: [1.2, [box(0.86, 0.3, 0.42, STONE2, 0, 0.15, 0), box(0.92, 0.07, 0.48, STONE3, 0, 0.3, 0), ...range(6, i => [ball(0.12, i % 2 ? MOSS : MOSS2, -0.34 + i * 0.136, 0.4, (i % 2) * 0.1 - 0.05), ball(0.055, [ROSE, CREAM, PLUM][i % 3], -0.34 + i * 0.136, 0.52, 0.08)])]],

    // ---- what people make and mind
    gl_stall_candle: [1.9, stall(CREAM, PLUM, [...range(6, i => candle(-0.52 + i * 0.2, 0.66, 0.16 - (i % 2) * 0.16, 0.14 + (i % 3) * 0.08)), box(0.24, 0.16, 0.2, IRON2, 0.52, 0.74, 0.18), box(0.1, 0.02, 0.03, '#e0b85a', 0.52, 0.83, 0.18), ...range(4, i => [cyl(0.03, 0.03, 0.34, WAX, -0.42 + i * 0.28, 1.12, -0.2, {}, 6)])])],
    gl_stall_shroom: [1.9, stall(MOSS, CREAM, [...[-0.44, 0.04, 0.5].flatMap((x, k) => [box(0.38, 0.12, 0.36, WOOD, x, 0.72, 0.12), ...range(5, i => [ball(0.065, [[PLUM, ROSE], ['#d8a14e', CREAM], [ROSE, '#d8a14e']][k][i % 2], x - 0.12 + (i % 3) * 0.12, 0.8, 0.04 + Math.floor(i / 3) * 0.16)])]), ...range(3, i => [bar(-0.5 + i * 0.5, 1.4, -0.5 + i * 0.5, 1.12, 0.05, MOSS, -0.2)])])],
    gl_bread: [1.7, [box(1.3, 0.08, 0.56, WOOD2, 0, 0.56, 0), ...[-0.55, 0.55].map(x => box(0.08, 0.56, 0.46, WOOD, x, 0.28, 0)), box(1.1, 0.02, 0.62, CREAM, 0, 0.61, 0), box(0.36, 0.16, 0.02, CREAM, 0, 0.52, 0.3), ...[-0.4, -0.14].map(x => cyl(0.11, 0.13, 0.12, '#d79a55', x, 0.68, 0.04, {}, 9)), cyl(0.2, 0.2, 0.16, '#f0d8b8', 0.28, 0.7, 0, {}, 14), cyl(0.21, 0.21, 0.04, ROSE, 0.28, 0.79, 0, {}, 14), ...range(3, i => candle(0.2 + i * 0.08, 0.8, 0, 0.08)), ...bow(0.28, 0.7, 0.21, 0.8)]],
    gl_board: [1.6, [...[-0.54, 0.54].map(x => box(0.1, 1.4, 0.1, IRON, x, 0.7, 0)), box(1.16, 0.78, 0.08, WOOD, 0, 0.96, 0), ...[-1, 1].map(s => box(0.78, 0.07, 0.34, PLUM, s * 0.33, 1.54, 0.04, { rz: -s * 0.38 })), ...[[-0.34, 1.08, CREAM, 0.05], [0.04, 1.02, '#e9dcb8', -0.06], [0.38, 1.1, CREAM, 0.04], [-0.2, 0.74, '#e9dcb8', -0.04], [0.26, 0.72, CREAM, 0.07]].map(([x, y, c, rz]) => box(0.26, 0.28, 0.02, c, x, y, 0.05, { rz })), ...lamp(-0.7, 0.86, 0.06), ...lamp(0.7, 0.86, 0.06)]],
    gl_bench: [1.4, [box(1.15, 0.1, 0.42, STONE3, 0, 0.37, 0), ...[-0.4, 0.4].map(x => box(0.18, 0.34, 0.36, STONE2, x, 0.17, 0)), box(0.3, 0.03, 0.36, PLUM, -0.3, 0.43, 0), ...candle(0.46, 0.42, 0, 0.12)]],
    gl_lamps: [1.2, [...lamp(-0.26, 0.02, 0.1, 1.7), ...lamp(0.18, 0.02, 0.16, 1.4), ...lamp(0.02, 0.02, -0.16, 1.9), ...candle(0.4, 0, 0.04, 0.2)]],
    gl_barrow: [1.5, [box(0.72, 0.28, 0.46, WOOD2, 0.02, 0.44, 0), box(0.78, 0.05, 0.52, WOOD, 0.02, 0.58, 0), cyl(0.2, 0.2, 0.07, IRON, -0.48, 0.2, 0, FLAT, 12), ...[-1, 1].map(s => bar(0.3, 0.4, 0.82, 0.5, 0.05, WOOD, s * 0.2)), box(0.05, 0.32, 0.05, WOOD, 0.3, 0.16, 0.18), ...range(6, i => [ball(0.1, i % 2 ? ROSE : CREAM, -0.24 + i * 0.1, 0.64 + (i % 2) * 0.05, (i % 3 - 1) * 0.12)])]],
    gl_wood: [1.4, [...range(3, r => range(4 - r, i => [cyl(0.12, 0.12, 0.44, BARK2, -0.38 + r * 0.13 + i * 0.26, 0.13 + r * 0.22, 0, FLAT, 9), cyl(0.09, 0.09, 0.45, '#cfa57c', -0.38 + r * 0.13 + i * 0.26, 0.13 + r * 0.22, 0, FLAT, 9)])), box(0.06, 0.8, 0.4, IRON, -0.56, 0.4, 0), box(0.06, 0.8, 0.4, IRON, 0.6, 0.4, 0)]],
    gl_raven: [1.2, [box(0.09, 1.25, 0.09, WOOD, 0, 0.62, 0), box(0.7, 0.08, 0.08, WOOD, 0, 1.16, 0), ball(0.13, IRON, -0.12, 1.34, 0), box(0.3, 0.07, 0.12, IRON, -0.26, 1.3, 0, { rz: 0.4 }), ball(0.085, IRON, 0.0, 1.47, 0.02), cone(0.03, 0.12, 5, '#e0a94e', 0.1, 1.46, 0.03, { rz: -Math.PI / 2 }), ball(0.018, '#fff4c8', 0.03, 1.49, 0.09, N()), box(0.015, 0.18, 0.015, IRON, 0.28, 1.04, 0), ...lamp(0.28, 0.76, 0)]],
    // a line of ribbons and lamps across the street, five tiles long, hung high
    gl_line_5: [5.4, [...range(14, i => { const f = k => 2.5 - Math.sin(k * Math.PI) * 0.34, a = i / 14, b = (i + 1) / 14; return [bar(-2.6 + a * 5.2, f(a), -2.6 + b * 5.2, f(b), 0.025, IRON)]; }), ...range(13, i => { const k = (i + 0.5) / 13, y = 2.5 - Math.sin(k * Math.PI) * 0.34; return i % 3 === 1 ? lamp(-2.6 + k * 5.2, y - 0.32, 0, 1.05) : [box(0.07, 0.3, 0.02, i % 2 ? RIBBON : '#d9c8ee', -2.6 + k * 5.2, y - 0.16, 0, { rz: (i % 3 - 1) * 0.1 })]; })]],
    // the fence round the last street: iron spears on a low kerb
    gl_rail: [1, [box(1.0, 0.12, 0.2, STONE2, 0, 0.06, 0), ...[-0.375, -0.125, 0.125, 0.375].flatMap(x => [box(0.035, 0.42, 0.035, IRON, x, 0.32, 0), cone(0.035, 0.1, 4, IRON2, x, 0.57, 0)]), box(1.0, 0.035, 0.035, IRON2, 0, 0.44, 0), box(1.0, 0.035, 0.035, IRON2, 0, 0.2, 0)]],
    gl_leaves: [1.2, range(11, i => [box(0.09, 0.008, 0.06, [PUMP, ROSE, '#d8a14e', PLUM][i % 4], -0.45 + (i * 7 % 11) * 0.09, 0.012 + (i % 3) * 0.004, -0.3 + (i * 5 % 11) * 0.06, { ry: i * 0.9 })])],
  });
})(typeof window !== 'undefined' ? window : globalThis);
