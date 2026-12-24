/* Props of the expansion areas (keys nk_*). One part list each, in the format of js/town_props.js: js/world3d.js builds it as a
 * solid model and js/world_landmarks.js draws the same list from the front as the 2D sprite, so the two views always match.
 * [span, parts]: span is how many tiles wide the prop's picture is; units are tiles, y is up, the foot stands at 0, 0, 0.
 * All of it is our own design. The lists are pure data (Node reads the spans). Godot: one scene per prop, sprite baked from it. */
(function (root) {
  'use strict';
  const G = (n = 0.9) => ({ glow: n });
  const box = (w, h, d, c, x, y, z, o) => ['box', [w, h, d], c, x, y, z, o || {}], cyl = (a, b, h, c, x, y, z, o, n = 10) => ['cyl', [a, b, h, n], c, x, y, z, o || {}];
  const ball = (r, c, x, y, z, o) => ['ball', r, c, x, y, z, o || {}], ring = (r, t, c, x, y, z, o) => ['ring', [r, t], c, x, y, z, o || {}], cone = (r, h, n, c, x, y, z, o) => ['cone', [r, h, n], c, x, y, z, o || {}];
  const bar = (x0, y0, x1, y1, t, c, z = 0, o) => box(Math.hypot(x1 - x0, y1 - y0), t, t, c, (x0 + x1) / 2, (y0 + y1) / 2, z, { rz: Math.atan2(y1 - y0, x1 - x0), ...o });
  const flame = (x, y, z, k = 1) => [cone(0.08 * k, 0.28 * k, 7, '#ffb347', x, y + 0.14 * k, z, { glow: 1, flame: 1 }), ball(0.05 * k, '#fff0b8', x, y + 0.05 * k, z, G(1))];
  const range = (n, f) => [...Array(n)].flatMap((_, i) => f(i));
  const WOOD = '#6e4a35', PALE = '#a5774e', DARK = '#3a2c2e', IRON = '#4d5569', STONE = '#8d93a0', MOSS = '#6f8a5a', PAPER = '#f3ead2', RED = '#b5403c', ROPE = '#cbab72', GLOW = '#ffc778', STRAW = '#d9b65c', SNOW = '#edf4ff', SALT = '#f0e4e2', PINK = '#e8b8b4', WAX = '#f0dcae', SILK = '#dfe3ee';

  const MODELS = {
    // a bent post with one paper lamp and the lampkeepers' blue tag
    nk_lamp: [1.8, [cyl(0.2, 0.26, 0.14, STONE, 0, 0.07, 0), cyl(0.055, 0.07, 1.65, DARK, -0.12, 0.9, 0), bar(-0.14, 1.66, 0.34, 1.6, 0.07, DARK), cyl(0.03, 0.03, 0.1, IRON, 0.28, 1.53, 0), cyl(0.12, 0.16, 0.05, DARK, 0.28, 1.47, 0), cyl(0.17, 0.15, 0.36, GLOW, 0.28, 1.27, 0, G(1)), cyl(0.12, 0.08, 0.05, DARK, 0.28, 1.07, 0), box(0.07, 0.2, 0.02, '#4f7fc4', 0.28, 0.94, 0.02)]],
    // a squat lamp of three stones, no two the same
    nk_stonelamp: [1.5, [cyl(0.26, 0.32, 0.16, '#737985', 0, 0.08, 0, {}, 7), cyl(0.12, 0.17, 0.46, STONE, 0.02, 0.38, 0, {}, 7), box(0.42, 0.09, 0.38, '#737985', 0, 0.65, 0), box(0.3, 0.26, 0.28, STONE, 0, 0.82, 0), box(0.17, 0.17, 0.03, GLOW, 0, 0.82, 0.15, G(1)), cone(0.38, 0.24, 6, '#7d8390', 0, 1.06, 0), ball(0.07, STONE, 0, 1.2, 0), ball(0.1, MOSS, -0.2, 0.17, 0.2), ball(0.07, MOSS, 0.16, 1.02, 0.18)]],
    nk_well: [2.4, [cyl(0.72, 0.8, 0.6, STONE, 0, 0.3, 0, { stone: 1 }, 12), cyl(0.58, 0.58, 0.04, '#22344f', 0, 0.61, 0, {}, 12), box(0.12, 1.3, 0.12, WOOD, -0.72, 1.0, 0), box(0.12, 1.3, 0.12, WOOD, 0.72, 1.0, 0), box(1.75, 0.1, 0.12, DARK, 0, 1.5, 0), box(1.95, 0.08, 0.5, '#3d4a63', 0, 1.76, 0.18, { rx: 0.5 }), box(1.95, 0.08, 0.5, '#33405a', 0, 1.76, -0.18, { rx: -0.5 }), cyl(0.02, 0.02, 0.55, ROPE, 0.12, 1.22, 0), cyl(0.15, 0.12, 0.24, PALE, 0.12, 0.88, 0), ...range(3, i => [box(0.18, 0.18, 0.18, GLOW, -0.45 + i * 0.45, 0.72, 0.55, G(0.9))])]],
    // a bell in a plain frame, with a paper slip to catch the wind
    nk_bell: [1.7, [box(0.09, 1.4, 0.09, WOOD, -0.56, 0.7, 0), box(0.09, 1.4, 0.09, WOOD, 0.56, 0.7, 0), box(1.45, 0.1, 0.12, DARK, 0, 1.42, 0), box(0.05, 0.16, 0.05, ROPE, 0, 1.3, 0.02), cyl(0.13, 0.27, 0.26, '#d2a24b', 0, 1.1, 0.05), cyl(0.27, 0.36, 0.2, '#e3b75c', 0, 0.88, 0.05), box(0.74, 0.05, 0.1, '#8a6420', 0, 0.78, 0.06), ball(0.07, DARK, 0, 0.72, 0.05), box(0.12, 0.3, 0.02, PAPER, 0, 0.5, 0.06)]],
    nk_bale: [1.5, [box(1.1, 0.7, 0.75, STRAW, 0, 0.36, 0), box(1.12, 0.06, 0.77, '#a57f38', 0, 0.22, 0), box(1.12, 0.06, 0.77, '#a57f38', 0, 0.52, 0), ...range(6, i => [box(0.03, 0.2, 0.03, '#eccf80', -0.45 + i * 0.18, 0.75, 0.2 - i % 3 * 0.15, { rz: (i % 3 - 1) * 0.5 })])]],
    nk_mound: [1.3, [cyl(0.2, 0.5, 0.2, '#6d5140', 0, 0.1, 0, {}, 9), ball(0.12, '#7f604b', -0.2, 0.18, 0.12), ball(0.09, '#8a6a52', 0.2, 0.16, 0.18), ball(0.07, '#5d4536', 0.05, 0.25, 0)]],
    nk_rope: [1.6, [cyl(0.06, 0.08, 0.95, WOOD, -0.6, 0.48, 0), cyl(0.06, 0.08, 0.95, WOOD, 0.6, 0.48, 0), bar(-0.6, 0.78, 0, 0.62, 0.06, ROPE), bar(0, 0.62, 0.6, 0.78, 0.06, ROPE), box(0.42, 0.3, 0.05, PALE, 0, 0.46, 0.05), box(0.28, 0.035, 0.02, DARK, 0, 0.52, 0.08), box(0.2, 0.035, 0.02, DARK, -0.03, 0.44, 0.08)]],
    nk_gate: [1.6, [box(0.14, 1.4, 0.16, DARK, -0.62, 0.7, 0), box(0.14, 1.4, 0.16, DARK, 0.62, 0.7, 0), box(1.42, 0.12, 0.2, WOOD, 0, 1.36, 0), ...range(5, i => [box(0.17, 1.12, 0.07, i % 2 ? '#7a5742' : WOOD, -0.42 + i * 0.21, 0.62, 0)]), box(1.1, 0.09, 0.1, IRON, 0, 0.92, 0.03), box(1.1, 0.09, 0.1, IRON, 0, 0.32, 0.03), box(0.17, 0.2, 0.08, '#d2a24b', 0, 0.66, 0.07)]],
    nk_needles: [1, [ring(0.36, 0.05, '#c08a4a', 0, 0.03, 0, { rx: Math.PI / 2 }), ring(0.24, 0.04, '#9a6c3c', 0, 0.03, 0, { rx: Math.PI / 2 })]],
    // a flat ferry with a lamp at the stern
    nk_boat: [2.6, [box(1.9, 0.18, 0.62, '#5d4336', 0, 0.12, 0), box(2.0, 0.14, 0.08, WOOD, 0, 0.27, 0.3), box(2.0, 0.14, 0.08, WOOD, 0, 0.27, -0.3), box(0.34, 0.16, 0.6, PALE, -1.05, 0.28, 0, { rz: -0.35 }), box(0.34, 0.16, 0.6, PALE, 1.05, 0.28, 0, { rz: 0.35 }), box(0.18, 0.06, 0.6, PALE, -0.3, 0.32, 0), box(0.18, 0.06, 0.6, PALE, 0.4, 0.32, 0), cyl(0.03, 0.03, 0.9, DARK, 0.85, 0.75, 0), cyl(0.11, 0.1, 0.25, '#b9a07e', 0.85, 1.15, 0)]],
    // a bout post: rope-wound, two crossed practice staves, a round white mark
    nk_post: [2, [cyl(0.3, 0.36, 0.14, STONE, 0, 0.07, 0), cyl(0.13, 0.15, 1.5, WOOD, 0, 0.85, 0), ...range(4, i => [cyl(0.165, 0.165, 0.07, ROPE, 0, 0.42 + i * 0.1, 0)]), bar(-0.46, 0.5, 0.4, 1.5, 0.065, PALE, 0.16), bar(0.46, 0.5, -0.4, 1.5, 0.065, '#8c6242', 0.2), cyl(0.24, 0.24, 0.05, PAPER, 0, 1.36, 0.17, { rx: Math.PI / 2 }, 16), ball(0.09, RED, 0, 1.36, 0.19), cone(0.2, 0.16, 6, DARK, 0, 1.68, 0)]],
    nk_cairn: [1.5, [cyl(0.34, 0.42, 0.22, '#7d8390', 0, 0.11, 0, {}, 7), cyl(0.25, 0.3, 0.2, STONE, 0.03, 0.32, 0, {}, 6), cyl(0.17, 0.22, 0.17, '#a4a9b3', -0.02, 0.5, 0, {}, 7), ball(0.12, STONE, 0.02, 0.66, 0), box(0.05, 0.4, 0.02, RED, 0.16, 0.5, 0.2, { rz: -0.25 })]],
    ...Object.fromEntries([['nk_pot', '#a86a48', '#c78a62'], ['nk_potblue', '#4d6d9c', '#7a9cc8']].map(([k, a, b]) => [k, [1.3, [cyl(0.3, 0.2, 0.2, a, 0, 0.1, 0), cyl(0.33, 0.33, 0.28, a, 0, 0.34, 0), cyl(0.17, 0.32, 0.18, b, 0, 0.56, 0), cyl(0.21, 0.17, 0.07, b, 0, 0.68, 0), box(0.5, 0.04, 0.02, PAPER, 0, 0.38, 0.33)]]])),
    // a beehive kiln with two mouths, one lit
    nk_kiln: [2.8, [cyl(1.0, 1.15, 0.5, '#8a5a48', 0, 0.25, 0, { stone: 1 }, 14), cyl(0.72, 1.0, 0.5, '#9a6650', 0, 0.75, 0, { stone: 1 }, 14), cyl(0.35, 0.72, 0.35, '#a8745c', 0, 1.17, 0, { stone: 1 }, 14), cyl(0.22, 0.28, 0.65, '#6d4639', 0, 1.6, -0.1), box(0.52, 0.52, 0.1, '#2a1a1c', 0, 0.34, 1.06), box(0.36, 0.36, 0.12, '#ff8a3a', 0, 0.28, 1.08, G(1)), ...flame(0, 0.16, 1.18, 1.1), box(0.7, 0.1, 0.16, '#c78a62', 0, 0.65, 1.0), box(0.24, 0.2, 0.08, '#2a1a1c', 0.55, 0.84, 0.72)]],
    // a drying rack with folded cloth and herbs
    nk_rack: [1.8, [box(0.08, 1.2, 0.08, WOOD, -0.68, 0.6, 0), box(0.08, 1.2, 0.08, WOOD, 0.68, 0.6, 0), box(1.55, 0.06, 0.06, PALE, 0, 1.14, 0), box(1.45, 0.05, 0.05, PALE, 0, 0.72, 0), box(0.34, 0.5, 0.05, '#7a8ea6', -0.4, 0.9, 0.04), box(0.3, 0.36, 0.05, PAPER, 0, 0.96, 0.04), ...range(3, i => [cone(0.08, 0.26, 5, MOSS, 0.3 + i * 0.15, 0.98, 0.04, { rz: Math.PI })])]],
    nk_press: [2, [box(1.3, 0.16, 0.8, DARK, 0, 0.08, 0), box(0.14, 1.5, 0.16, WOOD, -0.56, 0.9, 0), box(0.14, 1.5, 0.16, WOOD, 0.56, 0.9, 0), box(1.35, 0.18, 0.24, WOOD, 0, 1.62, 0), cyl(0.08, 0.08, 0.75, IRON, 0, 1.25, 0), box(1.0, 0.14, 0.6, PALE, 0, 0.85, 0), box(0.86, 0.32, 0.52, PAPER, 0, 0.6, 0), box(0.95, 0.2, 0.58, '#7a5742', 0, 0.32, 0), bar(-0.42, 1.38, 0.42, 1.38, 0.05, IRON, 0.12)]],
    nk_vat: [2, [cyl(0.82, 0.74, 0.6, WOOD, 0, 0.3, 0, {}, 14), cyl(0.85, 0.85, 0.07, IRON, 0, 0.16, 0, {}, 14), cyl(0.85, 0.85, 0.07, IRON, 0, 0.46, 0, {}, 14), cyl(0.74, 0.74, 0.03, '#cfd6d8', 0, 0.61, 0, {}, 14), bar(-0.2, 0.62, 0.55, 1.2, 0.06, PALE), box(0.24, 0.05, 0.2, PAPER, -0.25, 0.65, 0.2)]],
    ...Object.fromEntries([['nk_sheet', PAPER, '#c9bb9a'], ['nk_sheetred', PAPER, RED]].map(([k, a, b]) => [k, [1.5, [bar(-0.6, 1.36, 0.6, 1.36, 0.05, ROPE), box(0.07, 1.4, 0.07, DARK, -0.6, 0.7, 0), box(0.07, 1.4, 0.07, DARK, 0.6, 0.7, 0), box(0.9, 1.02, 0.03, a, 0, 0.82, 0.03), box(0.9, 0.03, 0.02, '#c9bb9a', 0, 0.62, 0.05), box(0.24, 0.24, 0.03, b, k === 'nk_sheet' ? 0 : 0.2, 0.86, 0.05)]]])),
    nk_stack: [1.5, [...range(5, i => [box(0.95 - i % 2 * 0.08, 0.2, 0.62, i % 2 ? '#e2d5b4' : PAPER, (i % 3 - 1) * 0.04, 0.1 + i * 0.21, 0), box(0.12, 0.205, 0.64, '#8c6242', (i % 3 - 1) * 0.04, 0.1 + i * 0.21, 0)])]],
    nk_ledger: [1.4, [box(0.1, 0.72, 0.1, WOOD, 0, 0.36, 0), box(0.5, 0.08, 0.4, DARK, 0, 0.04, 0), box(0.86, 0.07, 0.5, WOOD, 0, 0.78, 0, { rx: 0.4 }), box(0.36, 0.05, 0.4, PAPER, -0.19, 0.85, 0.02, { rx: 0.4 }), box(0.36, 0.05, 0.4, '#e6d9b9', 0.19, 0.85, 0.02, { rx: 0.4 }), box(0.05, 0.24, 0.02, RED, 0.3, 0.72, 0.28)]],
    nk_shutter: [1.5, [box(1.1, 1.35, 0.12, DARK, 0, 0.75, 0), ...range(6, i => [box(0.96, 0.13, 0.05, i % 2 ? '#7a8ea6' : '#6a7d96', 0, 0.28 + i * 0.18, 0.07)]), box(0.05, 1.12, 0.03, '#2b2f3f', 0, 0.75, 0.11), box(0.1, 0.1, 0.05, '#d2a24b', 0.14, 0.72, 0.12), box(0.8, 0.02, 0.02, GLOW, 0, 0.19, 0.1, G(1))]],
    // the pass keepers' long horn on its cradle
    nk_horn: [2.2, [box(0.1, 0.8, 0.1, WOOD, -0.45, 0.4, 0), box(0.1, 0.55, 0.1, WOOD, 0.45, 0.28, 0), cyl(0.1, 0.05, 0.95, '#c39a5a', 0.45, 0.68, 0, { rz: 1.25 }), cyl(0.2, 0.1, 0.55, '#d9b06a', -0.24, 0.92, 0, { rz: 1.2 }), cyl(0.36, 0.2, 0.32, '#e8c684', -0.62, 1.08, 0, { rz: 1.15 }), ring(0.12, 0.03, '#4f7fc4', 0.1, 0.8, 0, { ry: Math.PI / 2 })]],
    nk_cocoon: [1.7, [ball(0.32, SILK, 0, 0.42, 0), ball(0.36, '#cfd4e4', 0, 0.68, 0), ball(0.26, SILK, 0.02, 1.0, 0), cyl(0.02, 0.1, 0.42, SILK, 0.02, 1.36, 0), ring(0.35, 0.025, '#a9b0c8', 0, 0.6, 0, { rx: 1.3 }), ring(0.3, 0.025, '#a9b0c8', 0, 0.85, 0, { rx: 1.8 }), bar(-0.5, 0.05, -0.2, 0.4, 0.03, SILK), bar(0.5, 0.05, 0.2, 0.4, 0.03, SILK)]],
    nk_wax: [1.5, [cyl(0.4, 0.5, 0.18, '#d8bf8a', 0, 0.09, 0, {}, 9), cyl(0.12, 0.14, 0.5, WAX, -0.18, 0.4, 0.05), cyl(0.13, 0.16, 0.75, WAX, 0.1, 0.5, -0.05), cyl(0.1, 0.12, 0.32, WAX, 0.3, 0.32, 0.12), ...flame(-0.18, 0.66, 0.05), ...flame(0.1, 0.88, -0.05, 1.1), ...flame(0.3, 0.49, 0.12, 0.8)]],
    nk_candle: [1.3, [cyl(0.3, 0.34, 0.08, IRON, 0, 0.04, 0), cyl(0.16, 0.18, 0.72, WAX, 0, 0.44, 0), cyl(0.18, 0.15, 0.12, '#fff1cc', 0, 0.76, 0), ...flame(0, 0.84, 0, 1.4), ring(0.12, 0.03, IRON, 0.32, 0.12, 0)]],
    nk_sconce: [1.3, [cyl(0.24, 0.3, 0.1, IRON, 0, 0.05, 0), cyl(0.05, 0.06, 0.95, IRON, 0, 0.55, 0), bar(-0.4, 1.0, 0.4, 1.0, 0.06, IRON), ...[-0.4, 0, 0.4].flatMap(x => [cyl(0.12, 0.08, 0.1, '#7a86a0', x, 1.08, 0), cyl(0.05, 0.05, 0.12, '#cfc3a4', x, 1.18, 0)])]],
    nk_silk: [1.5, [bar(-0.75, 1.5, 0.75, 0.1, 0.05, SILK), bar(0.75, 1.5, -0.75, 0.1, 0.05, SILK, 0.02), box(0.05, 1.6, 0.04, SILK, 0, 0.8, 0), bar(-0.75, 0.8, 0.75, 0.8, 0.05, SILK), ring(0.28, 0.025, '#f4f6ff', 0, 0.8, 0.02), ring(0.52, 0.025, '#f4f6ff', 0, 0.8, 0), ball(0.09, GLOW, 0, 0.8, 0.05, G(1)), ball(0.06, GLOW, 0.4, 1.15, 0.05, G(1)), ball(0.06, GLOW, -0.38, 0.45, 0.05, G(1))]],
    nk_drift: [1.7, [ball(0.5, SNOW, -0.3, 0.2, 0), ball(0.62, '#dbe8f8', 0.2, 0.28, -0.05), ball(0.38, SNOW, 0.1, 0.7, 0), ball(0.24, '#ffffff', -0.05, 1.0, 0.05), ring(0.5, 0.03, '#9fc4f0', 0.05, 0.75, 0.3, G(0.6))]],
    nk_sled: [1.9, [bar(-0.8, 0.1, 0.65, 0.1, 0.07, DARK, 0.3), bar(-0.8, 0.1, 0.65, 0.1, 0.07, DARK, -0.3), bar(0.65, 0.1, 0.88, 0.42, 0.07, DARK, 0.3), bar(0.65, 0.1, 0.88, 0.42, 0.07, DARK, -0.3), ...range(4, i => [box(0.3, 0.07, 0.72, i % 2 ? PALE : WOOD, -0.6 + i * 0.36, 0.3, 0)]), box(0.5, 0.26, 0.5, '#7a8ea6', -0.42, 0.48, 0), bar(-0.68, 0.5, -0.16, 0.5, 0.05, ROPE, 0.27)]],
    nk_shrine: [1.8, [box(0.9, 0.2, 0.7, STONE, 0, 0.1, 0, { stone: 1 }), box(0.62, 0.55, 0.45, '#7b8698', 0, 0.47, 0), box(0.34, 0.36, 0.05, '#2b2f3f', 0, 0.45, 0.24), ball(0.09, '#bcd6ff', 0, 0.42, 0.24, G(0.7)), box(0.98, 0.1, 0.72, '#4a5468', 0, 0.8, 0), ball(0.34, SNOW, -0.1, 0.86, 0), ball(0.24, SNOW, 0.25, 0.86, 0.05)]],
    nk_hotstone: [1.3, [cyl(0.42, 0.46, 0.12, IRON, 0, 0.06, 0), ...range(5, i => [ball(0.13, '#5d4a4c', -0.24 + i * 0.12, 0.18 + i % 2 * 0.05, (i % 3 - 1) * 0.14)]), ball(0.12, '#ff7a3a', 0.02, 0.32, 0.05, G(1)), ball(0.08, '#ffb05a', -0.16, 0.28, 0.16, G(1))]],
    nk_steam: [1.6, [cyl(0.42, 0.5, 0.2, STONE, 0, 0.1, 0, { stone: 1 }, 9), cyl(0.3, 0.3, 0.03, '#7fb3c4', 0, 0.21, 0), ball(0.2, '#dfeaf0', 0.05, 0.5, 0, G(0.3)), ball(0.16, '#eef5f8', -0.1, 0.82, 0, G(0.3)), ball(0.11, '#ffffff', 0.06, 1.1, 0, G(0.3))]],
    nk_saltpile: [1.7, [cone(0.62, 0.8, 9, SALT, 0, 0.4, 0), cone(0.36, 0.5, 8, PINK, 0.4, 0.25, 0.2), cone(0.28, 0.36, 8, '#ffffff', -0.42, 0.18, 0.24), box(0.05, 0.8, 0.05, WOOD, 0.1, 0.8, 0.12, { rz: -0.5 })]],
    // a lamp cut from one block of pink salt
    nk_saltlamp: [1.4, [box(0.5, 0.1, 0.44, DARK, 0, 0.05, 0), cyl(0.18, 0.27, 0.42, '#ffb09a', 0, 0.31, 0, G(0.22), 6), cone(0.19, 0.36, 6, '#ffc4ae', 0.02, 0.7, 0, G(0.22)), cone(0.1, 0.3, 5, '#ff9c86', 0.22, 0.32, 0.1, { glow: 0.2, rz: -0.35 })]],
    nk_cart: [1.9, [box(1.15, 0.5, 0.7, '#5a6072', 0, 0.55, 0), box(1.25, 0.08, 0.8, IRON, 0, 0.82, 0), cyl(0.18, 0.18, 0.1, DARK, -0.36, 0.18, 0.36, { rx: Math.PI / 2 }), cyl(0.18, 0.18, 0.1, DARK, 0.36, 0.18, 0.36, { rx: Math.PI / 2 }), ball(0.26, SALT, -0.22, 0.88, 0), ball(0.3, PINK, 0.14, 0.88, 0.05), ball(0.18, '#ffffff', 0.36, 0.9, -0.05)]],
    // the sign at the end of the tram line: a tall post, an arrow board and two road lamps
    nk_waymark: [2.2, [cyl(0.24, 0.3, 0.14, STONE, 0, 0.07, 0), box(0.14, 2.0, 0.14, WOOD, 0, 1.05, 0), box(1.7, 0.1, 0.12, DARK, 0, 1.78, 0), box(1.15, 0.36, 0.08, '#e8dcc0', 0.06, 1.25, 0.1), cone(0.25, 0.34, 4, '#e8dcc0', 0.78, 1.25, 0.1, { rz: -Math.PI / 2 }), box(0.7, 0.07, 0.03, '#33415e', 0, 1.25, 0.16), cone(0.11, 0.18, 3, '#33415e', 0.42, 1.25, 0.16, { rz: -Math.PI / 2 }), ...[-0.72, 0.72].flatMap(x => [box(0.03, 0.14, 0.03, IRON, x, 1.68, 0), cyl(0.17, 0.17, 0.05, DARK, x, 1.58, 0), cyl(0.18, 0.15, 0.36, GLOW, x, 1.38, 0, G()), cyl(0.12, 0.12, 0.05, DARK, x, 1.18, 0)]), box(0.2, 0.34, 0.03, '#4a78b8', 0.1, 0.72, 0.1)]],
    // an oven that has not been lit for a while
    nk_oven: [1.8, [box(1.3, 0.8, 0.9, '#7d7480', 0, 0.4, 0, { stone: 1 }), cyl(0.5, 0.65, 0.34, '#8d8492', 0, 0.96, 0, { stone: 1 }, 10), cyl(0.14, 0.18, 0.6, '#5f5866', 0.3, 1.35, -0.1), box(0.56, 0.46, 0.06, '#1e1a24', 0, 0.42, 0.46), box(0.66, 0.08, 0.1, IRON, 0, 0.7, 0.47), box(0.4, 0.05, 0.08, '#5d5762', 0, 0.24, 0.5)]],
    // a hook, a rope and a dark edge: the way down
    nk_drop: [1.5, [box(1.0, 0.06, 0.7, '#2b2433', 0, 0.03, 0.1), box(0.1, 0.9, 0.1, WOOD, -0.42, 0.45, -0.2), box(0.1, 0.9, 0.1, WOOD, 0.42, 0.45, -0.2), box(1.05, 0.1, 0.1, WOOD, 0, 0.9, -0.2), ring(0.11, 0.035, '#d2a24b', 0, 0.76, -0.14), cyl(0.04, 0.04, 0.66, ROPE, 0, 0.36, -0.06)]],
  };

  const SPAN = {}, UNIT = 24; // pixels per tile of the 2D pictures
  /** Give part lists to both views. A later world's file (js/area_props_sea.js) adds its own the same way. */
  function add(models) {
    Object.assign(MODELS, models); for (const [key, [span]] of Object.entries(models)) SPAN[key] = span;
    if (!root.AVCustom || !root.AVWorldLandmarks) return; // Node: the data is enough
    for (const [key, [span, parts]] of Object.entries(models)) {
      const size = Math.round(span * UNIT);
      root.AVCustom.registerSpecies(key, { size, frames: { idle: 1 }, sideOnly: true, draw: g => root.AVWorldLandmarks.draw(g, parts, size, UNIT, 2) });
      root.AVTownArt.models[key] = parts;
    }
  }
  root.AVAreaProps = { MODELS, SPAN, add, tools: { box, cyl, ball, ring, cone, bar, flame, range, G } };
  add(MODELS);
  if (!root.AVCustom || !root.AVWorldLandmarks) return;

  /* The dust moth: the one new creature of the Lamp Road. Moon-pale wings with a wick mark, and a fur collar. */
  const { rect, oval, line } = root.AVTownArt.brush;
  root.AVCustom.registerSpecies('nk_moth', {
    size: 32, sideOnly: true, frames: { idle: 4, walk: 4, attack: 4, hurt: 2 }, durations: { idle: [160, 160, 160, 160], walk: [100, 100, 100, 100], attack: [90, 90, 130, 140], hurt: [180, 180] },
    draw(g, state, i) {
      const lift = state === 'hurt' ? 3 : [0, -3, -5, -2][i % 4], y = 15 + (state === 'idle' ? [0, 1, 0, -1][i % 4] : 0), x = 16 - (state === 'attack' ? [0, -1, 4, 2][i] : 0);
      const W = ['#6e6480', '#9b90ac', '#c8bfd2', '#f0eaf2'], B = ['#4a3b4e', '#75607a', '#a68cab', '#e0cddf'];
      for (const s of [1, -1]) { // far wings first, then near
        oval(g, s > 0 ? W : ['#584f6a', '#83789a', '#aea4bd', '#d6cede'], x + s * 8, y - 3 + lift, 7, 5); oval(g, W, x + s * 6, y + 5 + Math.round(lift / 2), 5, 4);
        oval(g, '#3f3350', x + s * 9, y - 3 + lift, 2, 2, true); rect(g, '#ffcf6e', x + s * 9, y - 4 + lift, 1, 2);
        for (let k = 0; k < 4; k++) rect(g, '#5a4e6c', x + s * (4 + k * 3), y + 1 + lift + k % 2, 1, 1);
      }
      oval(g, B, x, y + 3, 2, 6); for (let k = 0; k < 3; k++) rect(g, B[0], x - 2, y + 4 + k * 2, 5, 1);
      oval(g, '#f4ead6', x, y - 2, 3, 2, true); oval(g, B, x, y - 5, 2, 2); rect(g, state === 'hurt' ? '#ffffff' : '#ff6a5c', x - 2, y - 5, 1, 1); rect(g, state === 'hurt' ? '#ffffff' : '#ff6a5c', x + 1, y - 5, 1, 1);
      line(g, '#d9cbe0', x - 1, y - 7, x - 5, y - 11); line(g, '#d9cbe0', x + 1, y - 7, x + 5, y - 11);
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
