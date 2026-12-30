/* ANIME VS+ — battle dressing (presentation only): what stands between the fighters and the far landscape in the 3D battle.
 * Four layers, all from the tables below: a worn patch of ground under the fight, ground cover, set pieces in the ring
 * 9 to 24 tiles out, and a few animals of the biome (D.WILDLIFE). Expansion areas bring their own places (js/battle_places.js).
 * Set pieces are part lists in the format of js/town_props.js. Nothing here touches the battle or the engine's RNG.
 * Godot: one PackedScene per piece, a MultiMeshInstance3D per ground cover, and a Decal for the patch, placed from the same tables.
 */
(function (root) {
  'use strict';
  const { box, cyl, ball, cone, each, LIT, mold } = root.AVBattlePlaces.tools;
  const WOOD = '#7d5636', DARKWOOD = '#543824', STONE = '#9aa0a8', DARKSTONE = '#6c7078', FLAME = { glow: 1 };

  // ------------------------------------------------------------------ set pieces (units: tiles, foot at 0, 0, 0)
  const rock = (c, d, s = 1) => [ball(1.0 * s, c, 0, 0.35 * s), ball(0.65 * s, d, 0.95 * s, 0.2 * s, 0.35 * s), ball(0.4 * s, c, -0.85 * s, 0.12 * s, 0.5 * s)];
  const bush = (a, b, dot) => [ball(0.8, a, 0, 0.5), ball(0.62, b, 0.75, 0.38, 0.2), ball(0.55, b, -0.7, 0.34, 0.25), ...(dot ? each(7, i => [ball(0.09, dot, -0.9 + i * 0.3, 0.75 + (i % 3) * 0.18, 0.72 - (i % 2) * 0.12)]) : [])];
  const fence = (c, d) => [...each(4, i => [box(0.2, 1.15, 0.2, d, (i - 1.5) * 1.35, 0.57), box(0.26, 0.1, 0.26, c, (i - 1.5) * 1.35, 1.18)]), box(4.4, 0.16, 0.1, c, 0, 0.85), box(4.4, 0.16, 0.1, c, 0, 0.42, 0, { rz: 0.03 })];
  const crystals = (a, b) => [cone(0.42, 2.5, 5, a, 0, 1.15, 0, { glow: 0.8 }), cone(0.3, 1.7, 5, b, 0.6, 0.75, 0.1, { rz: -0.35, glow: 0.8 }), cone(0.28, 1.4, 5, b, -0.55, 0.6, 0.15, { rz: 0.4, glow: 0.8 }), cone(0.2, 0.9, 5, a, 0.1, 0.4, 0.6, { rx: 0.4, glow: 0.8 }), ball(0.6, DARKSTONE, 0, 0)];
  const deadTree = c => [cyl(0.16, 0.36, 2.8, c, 0, 1.4), cyl(0.05, 0.13, 1.7, c, 0.62, 2.9, 0, { rz: -0.8 }), cyl(0.05, 0.14, 1.9, c, -0.55, 3.1, 0.1, { rz: 0.6 }), cyl(0.03, 0.08, 1.0, c, 1.35, 3.6, 0, { rz: -0.15 }), cyl(0.03, 0.08, 0.9, c, -0.4, 2.1, 0.45, { rx: 0.9 })];
  const column = (c, d) => [box(1.5, 0.3, 1.5, d, 0, 0.15), cyl(0.5, 0.56, 2.6, c, 0, 1.6, 0, {}, 10), cyl(0.58, 0.58, 0.14, d, 0, 0.95, 0, {}, 10), cyl(0.3, 0.52, 0.5, c, 0.1, 3.05, 0, { rz: 0.2 }, 7)];
  const fallen = (c, d) => [...each(3, i => [cyl(0.5, 0.5, 1.15, i % 2 ? d : c, (i - 1) * 1.35, 0.46, (i % 2) * 0.35, { rz: Math.PI / 2, ry: i * 0.18 }, 10)]), box(1.2, 0.35, 1.2, d, 2.5, 0.17, 0.3, { ry: 0.4 })];
  const arch = (c, d) => [box(0.9, 3.2, 0.9, c, -1.7, 1.6), box(0.9, 2.5, 0.9, c, 1.7, 1.25), box(1.1, 0.3, 1.1, d, -1.7, 0.15), box(1.1, 0.3, 1.1, d, 1.7, 0.15), box(2.6, 0.7, 0.9, d, -0.85, 3.5), box(0.9, 0.5, 0.8, d, 0.8, 0.25, 1.0, { ry: 0.6 })];
  const lamp = (post, lit) => [cyl(0.3, 0.36, 0.3, post, 0, 0.15), cyl(0.08, 0.1, 2.9, post, 0, 1.6), box(0.5, 0.08, 0.5, post, 0, 3.0), box(0.36, 0.5, 0.36, lit, 0, 3.28, 0, LIT), cone(0.42, 0.34, 4, post, 0, 3.7, 0, { ry: Math.PI / 4 })];
  const brazier = c => [cyl(0.12, 0.5, 0.9, c, 0, 0.45), cyl(0.7, 0.4, 0.45, c, 0, 1.1, 0, {}, 10), cone(0.45, 1.2, 7, '#ff8a2a', 0, 1.85, 0, FLAME), cone(0.26, 0.8, 6, '#ffd56a', 0.1, 1.75, 0.2, FLAME)];
  const banner = (c, d) => [cyl(0.4, 0.5, 0.3, DARKSTONE, 0, 0.15), cyl(0.07, 0.09, 4.4, DARKWOOD, 0, 2.2), box(1.5, 0.1, 0.1, DARKWOOD, 0, 4.2), box(1.25, 2.1, 0.05, c, 0, 3.1, 0.04), box(0.4, 0.4, 0.06, d, 0, 3.3, 0.07, { rz: Math.PI / 4 }), box(1.25, 0.14, 0.06, d, 0, 2.2, 0.05)];
  const crates = (c, d) => [box(1.0, 1.0, 1.0, c, 0, 0.5), box(1.06, 0.12, 1.06, d, 0, 0.94), box(1.06, 0.12, 1.06, d, 0, 0.08), box(0.8, 0.8, 0.8, c, 0.15, 1.4, 0, { ry: 0.4 }), cyl(0.42, 0.42, 1.0, d, 1.15, 0.5, 0.15, {}, 10), cyl(0.46, 0.46, 0.12, c, 1.15, 0.5, 0.15, {}, 10)];
  const cart = (c, d, load) => [box(2.5, 0.14, 1.3, c, 0, 0.8), box(2.5, 0.4, 0.1, d, 0, 1.05, 0.62), box(2.5, 0.4, 0.1, d, 0, 1.05, -0.62), ...each(2, i => [cyl(0.55, 0.55, 0.12, d, -0.55, 0.55, i ? 0.78 : -0.78, { rx: Math.PI / 2 }, 12), cyl(0.16, 0.16, 0.16, c, -0.55, 0.55, i ? 0.8 : -0.8, { rx: Math.PI / 2 }, 8), box(1.5, 0.09, 0.09, d, 1.9, 0.62, i ? 0.45 : -0.45, { rz: -0.28 })]), ball(0.75, load, -0.35, 1.2), ball(0.55, load, 0.5, 1.12)];
  const sign = c => [box(0.18, 2.1, 0.18, DARKWOOD, 0, 1.05), box(1.5, 0.42, 0.1, c, 0.35, 1.75, 0.1), cone(0.3, 0.45, 4, c, 1.25, 1.75, 0.1, { rz: -Math.PI / 2 }), box(1.1, 0.36, 0.1, c, -0.3, 1.25, 0.1, { rz: 0.06 })];
  const logs = (c, end) => [...each(3, i => [cyl(0.36, 0.36, 2.4, c, 0, 0.36, (i - 1) * 0.74, { rz: Math.PI / 2 }, 8), cyl(0.28, 0.28, 2.44, end, 0, 0.36, (i - 1) * 0.74, { rz: Math.PI / 2 }, 8)]), ...each(2, i => [cyl(0.36, 0.36, 2.4, c, 0.1, 0.98, (i - 0.5) * 0.74, { rz: Math.PI / 2 }, 8), cyl(0.28, 0.28, 2.44, end, 0.1, 0.98, (i - 0.5) * 0.74, { rz: Math.PI / 2 }, 8)])];
  const mushrooms = (cap, stem, glow) => [[0, 0, 1.3], [0.85, 0.3, 0.8], [-0.7, 0.45, 0.6]].flatMap(([x, z, s]) => [cyl(0.14 * s, 0.2 * s, 1.0 * s, stem, x, 0.5 * s, z), cone(0.62 * s, 0.5 * s, 9, cap, x, 1.15 * s, z, glow ? { glow: 0.7 } : {}), ball(0.09 * s, '#fff4dc', x + 0.2 * s, 1.18 * s, z + 0.32 * s)]);
  const pine = (leaf, snow) => [cyl(0.2, 0.3, 1.0, DARKWOOD, 0, 0.5), ...each(3, i => [cone(1.5 - i * 0.38, 1.4, 8, leaf, 0, 1.5 + i * 0.85), ...(snow ? [cone(0.95 - i * 0.26, 0.72, 8, snow, 0, 1.92 + i * 0.85)] : [])])];
  const reeds = (c, tip) => each(9, i => [cyl(0.03, 0.05, 1.3 + (i % 4) * 0.3, c, (i - 4) * 0.2, 0.7 + (i % 4) * 0.15, (i % 3) * 0.25, { rz: (i - 4) * 0.035 }, 5), cyl(0.075, 0.075, 0.32, tip, (i - 4) * 0.215, 1.4 + (i % 4) * 0.3, (i % 3) * 0.25, {}, 5)]);
  const boat = c => [box(2.6, 0.14, 0.9, DARKWOOD, 0, 0.25), box(2.7, 0.45, 0.12, c, 0, 0.42, 0.5, { rx: 0.2 }), box(2.7, 0.45, 0.12, c, 0, 0.42, -0.5, { rx: -0.2 }), box(0.12, 0.5, 1.0, c, 1.35, 0.45, 0, { rz: -0.35 }), box(0.12, 0.5, 1.0, c, -1.35, 0.45, 0, { rz: 0.35 }), box(0.35, 0.08, 1.0, WOOD, -0.3, 0.55), cyl(0.04, 0.04, 2.6, WOOD, 0.4, 0.72, 0.3, { rz: 1.35 }, 5)];
  const stall = (cloth, cloth2, goods) => [...each(4, i => [box(0.12, 2.5, 0.12, DARKWOOD, i % 2 ? 1.4 : -1.4, 1.25, i < 2 ? 0.7 : -0.7)]), box(3.0, 0.9, 0.9, WOOD, 0, 0.45, 0.4), ...each(6, i => [box(0.55, 0.08, 2.0, i % 2 ? cloth : cloth2, (i - 2.5) * 0.55, 2.55, 0.1, { rx: 0.18 })]), ...each(8, i => [ball(0.16, goods[i % goods.length], (i - 3.5) * 0.34, 1.02, 0.35 + (i % 2) * 0.25)])];
  const house = (wall, roof, lit) => [box(5.0, 3.2, 3.8, wall, 0, 1.6), box(5.2, 0.3, 4.0, DARKSTONE, 0, 0.15), ...each(4, i => [box(0.18, 3.2, 0.12, DARKWOOD, (i - 1.5) * 1.6, 1.6, 1.92)]), box(5.0, 0.18, 0.14, DARKWOOD, 0, 3.05, 1.93), box(3.4, 0.24, 4.6, roof, -1.35, 4.05, 0, { rz: 0.62 }), box(3.4, 0.24, 4.6, roof, 1.35, 4.05, 0, { rz: -0.62 }), box(1.0, 1.9, 0.1, DARKWOOD, 0, 0.95, 1.95), ...each(2, i => [box(0.9, 0.9, 0.1, lit, i ? 1.65 : -1.65, 1.8, 1.96, LIT), box(1.1, 0.12, 0.3, DARKWOOD, i ? 1.65 : -1.65, 1.28, 2.05)]), box(0.7, 1.5, 0.7, DARKSTONE, 1.4, 4.8, -0.8)];
  const grave = (c, d) => [[0, 0, 0.05], [1.3, 0.3, -0.12], [-1.25, 0.2, 0.1]].flatMap(([x, z, rz], i) => [box(0.8, 1.1, 0.2, c, x, 0.55, z, { rz }), cyl(0.4, 0.4, 0.2, c, x, 1.1, z, { rx: Math.PI / 2 }, 10), box(1.0, 0.16, 0.6, d, x, 0.08, z + 0.15), box(0.4, 0.08, 0.04, d, x, 0.8, z + 0.12, { rz })]);
  const statue = (c, d) => [box(1.5, 0.8, 1.5, d, 0, 0.4), box(1.7, 0.18, 1.7, c, 0, 0.85), cyl(0.36, 0.55, 1.6, c, 0, 1.7, 0, {}, 8), box(1.15, 0.5, 0.5, c, 0, 2.5), ball(0.32, c, 0, 3.0), box(0.12, 2.3, 0.12, d, 0.72, 2.0, 0.35), box(0.55, 0.12, 0.14, d, 0.72, 2.6, 0.35)];
  const cactus = c => [cyl(0.32, 0.36, 2.6, c, 0, 1.3, 0, {}, 8), ball(0.32, c, 0, 2.6), cyl(0.2, 0.2, 0.8, c, 0.55, 1.4, 0, { rz: Math.PI / 2 }, 7), cyl(0.2, 0.2, 0.9, c, 0.9, 1.8, 0, {}, 7), cyl(0.18, 0.18, 0.6, c, -0.5, 1.0, 0, { rz: Math.PI / 2 }, 7), cyl(0.18, 0.18, 0.7, c, -0.78, 1.3, 0, {}, 7), ball(0.13, '#ff7f9f', 0.1, 2.95)];
  const bones = c => [...each(5, i => [cyl(0.05, 0.09, 1.7 - Math.abs(i - 1.5) * 0.2, c, (i - 2) * 0.6, 0.75, 0.55, { rx: -0.45 }, 5), cyl(0.05, 0.09, 1.7 - Math.abs(i - 1.5) * 0.2, c, (i - 2) * 0.6, 0.75, -0.55, { rx: 0.45 }, 5)]), cyl(0.1, 0.1, 3.2, c, 0, 0.12, 0, { rz: Math.PI / 2 }, 6), ball(0.48, c, 2.0, 0.38), box(0.5, 0.25, 0.4, c, 2.45, 0.2)];
  const palm = [...each(5, i => [cyl(0.17 - i * 0.015, 0.2 - i * 0.015, 0.8, i % 2 ? '#8f6a42' : '#7d5b38', i * 0.1, 0.4 + i * 0.75, 0, { rz: -0.13 }, 7)]), ...each(7, i => [cone(0.3, 2.0, 4, i % 2 ? '#5f9b45' : '#4c8439', 0.5 + Math.cos(i * 0.9) * 0.85, 3.85, Math.sin(i * 0.9) * 0.85, { rz: -Math.cos(i * 0.9) * 1.8, rx: Math.sin(i * 0.9) * 1.8 })])];
  const basalt = (c, d, hot) => [...each(7, i => [cyl(0.42, 0.42, 1.2 + ((i * 5) % 7) * 0.35, i % 2 ? c : d, Math.cos(i * 0.9) * 0.75 * (i ? 1 : 0), (1.2 + ((i * 5) % 7) * 0.35) / 2, Math.sin(i * 0.9) * 0.75 * (i ? 1 : 0), {}, 6)]), ball(0.35, hot, 1.2, 0, 0.7, { glow: 1 }), ball(0.25, hot, -1.2, 0, 0.6, { glow: 1 })];
  const vent = hot => [cone(1.5, 1.5, 8, '#4a3a36', 0, 0.7), cyl(0.5, 0.55, 0.12, hot, 0, 1.36, 0, FLAME, 8), ...each(4, i => [box(0.12, 0.05, 1.3, hot, Math.cos(i * 1.6) * 0.95, 0.62, Math.sin(i * 1.6) * 0.95, { ry: -i * 1.6 + Math.PI / 2, rx: 0.75, glow: 1 })])];
  const shard = (c, d) => [...each(3, i => [ball(0.55 - i * 0.12, i % 2 ? d : c, (i - 1) * 1.1, 1.5 + (i % 2) * 0.9, i * 0.2), cone(0.4 - i * 0.08, 0.9, 5, d, (i - 1) * 1.1, 0.85 + (i % 2) * 0.9, i * 0.2, { rz: Math.PI })]), box(1.4, 0.2, 1.4, d, 0, 0.1, 0, { ry: 0.5 })];
  const rune = (c, lit) => [box(1.0, 2.8, 0.5, c, 0, 1.4, 0, { rz: 0.05 }), box(1.4, 0.25, 0.9, c, 0, 0.12), box(0.12, 1.3, 0.06, lit, -0.02, 1.5, 0.28, LIT), box(0.5, 0.12, 0.06, lit, 0.05, 1.85, 0.28, { rz: 0.6, glow: 1 }), box(0.5, 0.12, 0.06, lit, -0.05, 1.2, 0.28, { rz: -0.6, glow: 1 })];
  const horns = c => each(4, i => [cyl(0.2, 0.34, 1.1, c, (i - 1.5) * 0.85, 0.5, (i % 2) * 0.5, { rz: 0.15 }, 6), cone(0.2, 1.4, 6, c, (i - 1.5) * 0.85 - 0.28, 1.6, (i % 2) * 0.5, { rz: 0.35 })]);
  const candles = lit => [box(1.6, 0.35, 0.9, DARKSTONE, 0, 0.17), ...each(6, i => [cyl(0.09, 0.11, 0.35 + (i % 3) * 0.2, '#e8dfc8', (i - 2.5) * 0.25, 0.5 + (i % 3) * 0.1, (i % 2) * 0.35 - 0.15, {}, 6), ball(0.09, lit, (i - 2.5) * 0.25, 0.78 + (i % 3) * 0.2, (i % 2) * 0.35 - 0.15, FLAME)])];
  const minecart = [box(1.7, 0.8, 1.1, '#6b7078', 0, 0.85), box(1.8, 0.12, 1.2, '#484c54', 0, 1.25), ...each(4, i => [cyl(0.24, 0.24, 0.1, '#3a3d44', i % 2 ? 0.55 : -0.55, 0.25, i < 2 ? 0.55 : -0.55, { rx: Math.PI / 2 }, 10)]), ...each(6, i => [ball(0.26, i % 2 ? '#7fd0ff' : '#a98a5a', (i - 2.5) * 0.25, 1.38, (i % 3 - 1) * 0.28, i % 2 ? { glow: 0.7 } : {})]), ...each(2, i => [box(4.4, 0.08, 0.1, '#8a8f98', 0, 0.06, i ? 0.55 : -0.55)]), ...each(6, i => [box(0.2, 0.06, 1.6, DARKWOOD, (i - 2.5) * 0.75, 0.03)])];
  const spires = (c, d) => [cone(0.7, 3.0, 6, c, 0, 1.45), cone(0.5, 1.9, 6, d, 0.9, 0.9, 0.3), cone(0.42, 1.4, 6, c, -0.8, 0.65, 0.4), cone(0.3, 0.9, 6, d, 0.2, 0.4, 0.95)];
  const rack = [box(2.4, 0.12, 0.3, DARKWOOD, 0, 1.5), box(0.14, 1.7, 0.3, DARKWOOD, -1.1, 0.85), box(0.14, 1.7, 0.3, DARKWOOD, 1.1, 0.85), box(2.4, 0.12, 0.4, DARKWOOD, 0, 0.3), ...each(4, i => [box(0.1, 1.9, 0.05, i % 2 ? '#c8d0dc' : '#a8b0bc', (i - 1.5) * 0.52, 1.3, 0.18), box(0.34, 0.09, 0.09, '#c9a04a', (i - 1.5) * 0.52, 0.85, 0.2)])];
  const campfire = [...each(7, i => [ball(0.2, DARKSTONE, Math.cos(i * 0.9) * 0.75, 0.1, Math.sin(i * 0.9) * 0.75)]), cyl(0.09, 0.09, 1.1, DARKWOOD, 0, 0.2, 0, { rz: 1.3 }), cyl(0.09, 0.09, 1.1, DARKWOOD, 0, 0.2, 0, { rx: 1.3 }), cone(0.36, 0.95, 6, '#ff8a2a', 0, 0.65, 0, FLAME), cone(0.2, 0.6, 6, '#ffd56a', 0.08, 0.6, 0.16, FLAME)];
  const flowers = cs => [ball(0.7, '#6aa544', 0, -0.35), ...each(12, i => [cyl(0.025, 0.03, 0.55, '#4f8a37', Math.cos(i * 2.4) * 0.22 * Math.sqrt(i), 0.4, Math.sin(i * 2.4) * 0.22 * Math.sqrt(i), {}, 4), ball(0.13, cs[i % cs.length], Math.cos(i * 2.4) * 0.22 * Math.sqrt(i), 0.72, Math.sin(i * 2.4) * 0.22 * Math.sqrt(i))])];

  // ------------------------------------------------------------------ which biome wears what
  /* near: pieces 9-13 tiles out · far: bigger or doubled pieces 15-21 out · cover: [shape, colours, count] of ground cover ·
   * patch: the worn ground under the fight. `SITES` (town, castle) replace near/far where the fight has one. */
  const G = (cs, n) => ['tuft', cs, n], PEB = (cs, n) => ['pebble', cs, n], BLOOM = (cs, n) => ['bloom', cs, n];
  const green = ['#6fb04a', '#5c9c3e', '#86c25c'];
  const DRESS = {
    outskirts: { patch: '#b89a62', cover: [G(green, 420), BLOOM(['#ffffff', '#ffd84a', '#ff9ac0'], 70), PEB(['#a7a59a', '#8c8a80'], 40)],
      near: [fence('#b98a58', WOOD), bush('#4f8f3c', '#66a84c', '#e2475a'), sign('#c89a62'), cart('#a5764a', DARKWOOD, '#e2c15c'), logs('#86603e', '#d3a873'), rock(STONE, DARKSTONE)], far: [pine('#4c8a44'), bush('#4f8f3c', '#66a84c'), rock(STONE, '#7d8a6a', 1.5)] },
    meadow: { patch: '#a99a5a', cover: [G(['#8cc454', '#7ab347', '#a3d568'], 460), BLOOM(['#ff8fb4', '#ffe04a', '#ffffff', '#b48cff'], 150), PEB(['#b3b0a2'], 24)],
      near: [flowers(['#ff6f9c', '#ffd23f', '#ffffff']), fence('#c79a66', WOOD), flowers(['#b48cff', '#ff9ac0', '#ffffff']), cart('#a5764a', DARKWOOD, '#e8cf6a'), bush('#5c9c3e', '#79b852', '#ffffff'), rock('#b0aea4', '#8f8d82')], far: [bush('#5c9c3e', '#79b852', '#ffd23f'), fence('#c79a66', WOOD), pine('#5d9a4a')] },
    grove: { patch: '#5f6a3c', cover: [G(['#4a8a52', '#3a7544', '#63a060'], 460), BLOOM(['#bfe8ff', '#ffe9a0'], 60), PEB(['#6c7a66'], 34)],
      near: [mushrooms('#d2503f', '#efe2c6'), logs('#5f4a32', '#b48a58'), bush('#2f6d42', '#43875a'), mushrooms('#7fd8c8', '#dff2e8', true), rock('#6f8068', '#56684f'), rune('#7c8a78', '#9affc8')], far: [pine('#2c6a42'), deadTree('#5a4430'), rock('#6f8068', '#56684f', 1.6)] },
    marsh: { patch: '#6a6446', cover: [G(['#7a9a5c', '#66884e', '#90ad6c'], 420), BLOOM(['#f2e6ff', '#ffd0e4'], 40), PEB(['#7a8272'], 34)],
      near: [reeds('#8aa05c', '#6a4a34'), boat('#8f6a45'), deadTree('#6a5a48'), reeds('#7a9456', '#5d4336'), rock('#7d8a78', '#637060'), mushrooms('#8a6fc0', '#e6dcf0', true)], far: [reeds('#8aa05c', '#6a4a34'), deadTree('#6a5a48'), bush('#4d7a56', '#5f8f62')] },
    coast: { patch: '#d8c088', cover: [G(['#a9b868', '#94a659'], 220), PEB(['#f4e6d0', '#e8b8a0', '#c9b9a0'], 130)],
      near: [boat('#3f86a8'), palm, crates('#b08456', DARKWOOD), rock('#a79f8f', '#8b8475'), reeds('#a3ad66', '#8a6a44'), logs('#c0a884', '#e0cfae')], far: [palm, rock('#a79f8f', '#8b8475', 1.7), palm] },
    highlands: { patch: '#8c8468', cover: [G(['#8fa67c', '#7b9269', '#a7bb90'], 360), BLOOM(['#b8a0e0', '#ffffff'], 60), PEB(['#a2a69f', '#858a84'], 80)],
      near: [rune('#8d949a', '#bfe6ff'), rock('#8f969c', '#6f767c'), pine('#4f7a5a'), fallen('#a4a9ac', '#858b90'), rock('#8f969c', '#73806c', 1.2), campfire], far: [pine('#4f7a5a'), arch('#949a9f', '#7a8086'), rock('#8f969c', '#6f767c', 1.9)] },
    frost: { patch: '#c2d3e2', cover: [G(['#a8c4d4', '#c4dae6'], 150), PEB(['#ffffff', '#c9dcea', '#aebfcd'], 170)],
      near: [pine('#4a7a78', '#f2f8ff'), crystals('#a6e4ff', '#d8f4ff'), rock('#8fa0b0', '#f0f6fc'), campfire, logs('#7a6250', '#f0f6fc'), fence('#9a8672', '#f4f9ff')], far: [pine('#3f6c70', '#f2f8ff'), pine('#4a7a78', '#ffffff'), rock('#8fa0b0', '#f0f6fc', 1.8)] },
    ember: { patch: '#b9803f', cover: [G(['#a89a4c', '#c0ac5a'], 130), PEB(['#b8703c', '#8f5330', '#e6c48c'], 170)],
      near: [cactus('#5f9a52'), bones('#f3e6c8'), column('#dcb478', '#b8894e'), rock('#b8703c', '#96552e'), fallen('#dcb478', '#b8894e'), crates('#b98a52', '#7a4a2a')], far: [palm, arch('#d0a468', '#a97a44'), rock('#b8703c', '#96552e', 2)] },
    volcanic: { patch: '#38302e', cover: [G(['#7a5a44'], 50), PEB(['#2e2726', '#5c4740', '#ff7a2a'], 190)],
      near: [vent('#ff7a26'), basalt('#4d4644', '#3a3433', '#ff8a30'), rock('#4a4341', '#352f2e'), deadTree('#2e2624'), basalt('#574e4a', '#413a38', '#ffb040'), bones('#c8b8a4')], far: [vent('#ff6a1c'), basalt('#4d4644', '#3a3433', '#ff8a30'), rock('#4a4341', '#352f2e', 2)] },
    storm: { patch: '#6a6c80', cover: [G(['#6d7a86', '#59656f'], 170), PEB(['#8488a0', '#5f6378'], 130)],
      near: [crystals('#6ff0ff', '#b8f8ff'), deadTree('#5a5468'), column('#8a8ea6', '#666a82'), rock('#6c7088', '#4f5268'), lamp('#3c4056', '#8af4ff'), fallen('#8a8ea6', '#666a82')], far: [deadTree('#5a5468'), arch('#787c94', '#5a5e76'), rock('#6c7088', '#4f5268', 2)] },
    abyss: { patch: '#544664', cover: [G(['#6a4f86', '#4f3b68'], 190), PEB(['#6a5a7c', '#463a56', '#c48aff'], 120)],
      near: [horns('#6f5a80'), crystals('#c07aff', '#e6b8ff'), deadTree('#3f3350'), candles('#d9a0ff'), statue('#75668a', '#54466a'), bones('#b8a8c8')], far: [horns('#5f4c70'), arch('#675878', '#4c3f5c'), crystals('#a060f0', '#d8a0ff')] },
    crypt: { patch: '#62606c', cover: [G(['#6f7a68', '#5a6456'], 200), PEB(['#8a8894', '#6a6874', '#d8d2c4'], 120)],
      near: [grave('#9a98a6', '#6e6c7a'), candles('#ffc070'), statue('#94929f', '#6e6c7a'), deadTree('#4a4048'), grave('#8a8896', '#626070'), brazier('#4a4854')], far: [arch('#84828f', '#605e6c'), deadTree('#4a4048'), grave('#9a98a6', '#6e6c7a')] },
    rift: { patch: '#5a5598', cover: [G(['#7a70d0', '#5f56b0'], 170), PEB(['#8f86e0', '#4f4890', '#ffe08a'], 130)],
      near: [shard('#8f84e8', '#5b52a8'), crystals('#ffd87a', '#fff0b8'), rune('#5f58a4', '#ffe08a'), arch('#7a72c4', '#544c98'), crystals('#b89aff', '#e4d6ff'), column('#8a82d0', '#5f58a4')], far: [shard('#8f84e8', '#5b52a8'), arch('#7a72c4', '#544c98'), rune('#5f58a4', '#c8b0ff')] },
    ruins: { patch: '#8a8470', cover: [G(['#8a9a62', '#748452'], 300), PEB(['#b0ab9a', '#8c8878'], 130)],
      near: [column('#c4bda6', '#9a937e'), fallen('#c4bda6', '#9a937e'), statue('#b4ad98', '#8c8572'), bush('#5d7a44', '#73904f'), arch('#b8b19a', '#918a76'), crates('#a07a50', '#5a4030')], far: [arch('#b8b19a', '#918a76'), column('#c4bda6', '#9a937e'), rock('#9a9582', '#7a7564', 1.8)] },
    cave: { patch: '#6a5c4e', cover: [G(['#6a8a7a'], 40), PEB(['#7a6c5e', '#54493f', '#8ac8ff'], 170)],
      near: [spires('#7a6a5a', '#5d5044'), mushrooms('#5fd0c0', '#d0f0ea', true), minecart, crystals('#7fd0ff', '#c0ecff'), lamp('#4a3a2c', '#ffc46a'), rock('#75685a', '#574c41')], far: [spires('#6d5f51', '#52463b'), crystals('#ffb060', '#ffe0a8'), spires('#7a6a5a', '#5d5044')] },
  };
  const SITES = {
    town: { patch: '#b9a888', near: [stall('#d8483f', '#fbeed6', ['#e2574a', '#f0b03c', '#7fb04a']), crates('#b08456', DARKWOOD), lamp('#3d4254', '#ffdf96'), cart('#a5764a', DARKWOOD, '#d8b85a'), stall('#3f78b8', '#f4f0e0', ['#8fd0e8', '#e8e0d0', '#e89a5a']), fence('#b98a58', WOOD), lamp('#3d4254', '#ffdf96')],
      far: [house('#e4d2ac', '#a8503c', '#ffe6a0'), house('#d2c4a8', '#5c6a8c', '#ffdf96'), house('#c9ab84', '#7a4a38', '#ffe6a0')], farAt: 19.5, farN: 11 },
    castle: { patch: '#8a88a0', near: [brazier('#4a4c60'), banner('#a8324a', '#f0c050'), statue('#9c9ab0', '#6c6a82'), rack, brazier('#4a4c60'), banner('#4a3f98', '#f0c050'), column('#a3a1b6', '#74728a')],
      far: [banner('#a8324a', '#f0c050'), column('#a3a1b6', '#74728a'), statue('#9c9ab0', '#6c6a82')], farAt: 18, farN: 12 },
  };

  // ------------------------------------------------------------------ building
  const TAU = Math.PI * 2, heightOf = list => Math.max(...list.map(([shape, d, , , y]) => y + (shape === 'ball' ? d : shape === 'box' ? d[1] / 2 : shape === 'cyl' ? d[2] / 2 : d[1] / 2)));
  const COVER = {
    tuft: () => [cone(0.05, 0.42, 3, '#ffffff', 0, 0.2), cone(0.045, 0.34, 3, '#e4e4e4', 0.09, 0.16, 0.03, { rz: -0.35 }), cone(0.045, 0.32, 3, '#e4e4e4', -0.09, 0.15, 0.02, { rz: 0.38 }), cone(0.04, 0.28, 3, '#d0d0d0', 0.01, 0.13, -0.08, { rx: -0.4 })],
    bloom: () => [cyl(0.015, 0.02, 0.3, '#6a9a4a', 0, 0.15, 0, {}, 3), ball(0.085, '#ffffff', 0, 0.32)],
    pebble: () => [ball(0.13, '#ffffff', 0, 0.03), ball(0.08, '#dddddd', 0.17, 0.02, 0.05)],
  };
  /** Baked colours are lit as linear light but shown as sRGB: deepen them so they sit with the textured ground and sprites. */
  const deepen = geo => { const a = geo.attributes.color.array; for (let i = 0; i < a.length; i++) a[i] = Math.pow(a[i], 1.6); return geo; };
  /** Dress the scene. Returns { look(camera, target, now, dt) } to run each frame: pieces between the camera and the fight fade, fires flicker, animals wander.
   *  Godot: a material distance/occlusion fade on each MeshInstance3D, an AnimationPlayer per animal. */
  function build(THREE, scene, { biome, site, P, rnd, spriteTex, lowEnd }) {
    const base = DRESS[biome] || DRESS.outskirts, D = { ...base, ...(SITES[site] || {}) }, pieces = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
    const river = site === 'river';   // the water runs 16-30 tiles out: keep the far row on the inner bank
    // worn ground under the fight: soft-edged, so it reads as trodden and not as a tile
    const pc = document.createElement('canvas'); pc.width = pc.height = 96; const g = pc.getContext('2d'); c.set(D.patch); const rgb = [c.r, c.g, c.b].map(v => v * 255 | 0);
    const img = g.createImageData(96, 96);
    for (let y = 0; y < 96; y++) for (let x = 0; x < 96; x++) {
      const a = Math.atan2(y - 48, x - 48), d = Math.hypot(x - 48, y - 48) / 48 + Math.sin(a * 5) * 0.035 + Math.sin(a * 3 + 1) * 0.05, k = Math.max(0, Math.min(1, (0.92 - d) / 0.34)), v = 0.86 + rnd() * 0.24, i = (y * 96 + x) * 4;
      rgb.forEach((n, j) => { img.data[i + j] = Math.min(255, n * v); }); img.data[i + 3] = rnd() < k ? 215 * Math.min(1, k + 0.25) : 0;
    }
    g.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(pc); tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.encoding = THREE.sRGBEncoding; tex._ownedCanvas = true;
    const patch = new THREE.Mesh(new THREE.PlaneGeometry(19, 15), new THREE.MeshLambertMaterial({ map: tex, transparent: true, depthWrite: false }));
    patch.rotation.x = -Math.PI / 2; patch.position.y = -0.012; patch.renderOrder = -1; scene.add(patch);
    // ground cover: thick outside the fight, thin and low inside it
    for (const [shape, colours, n] of D.cover) {
      const count = Math.round(n * (lowEnd ? 0.45 : 1) * (SITES[site] ? 0.45 : 1)), geo = mold(THREE, [{ parts: COVER[shape](), at: m.clone().identity() }]); geo[1].dispose();
      const mesh = new THREE.InstancedMesh(deepen(geo[0]), new THREE.MeshLambertMaterial({ vertexColors: true }), count);
      for (let i = 0; i < count; i++) {
        const angle = rnd() * TAU, r = i % 9 === 0 ? 2 + rnd() * 5 : 6.5 + Math.sqrt(rnd()) * 16, s = (r < 7 ? 0.7 : 1.1) + rnd() * 0.8;
        m.compose(new THREE.Vector3(Math.cos(angle) * r, -0.02, Math.sin(angle) * r), q.setFromAxisAngle(up, rnd() * TAU), new THREE.Vector3(s, s, s)); mesh.setMatrixAt(i, m); mesh.setColorAt(i, c.set(colours[rnd() * colours.length | 0]).convertSRGBToLinear());
      }
      mesh.frustumCulled = false; scene.add(mesh);
    }
    // set pieces: each is its own mesh so it can fade alone
    const stand = (parts, angle, r, size) => {
      const at = m.clone().compose(new THREE.Vector3(), q.clone().setFromAxisAngle(up, Math.PI / 2 - angle + Math.PI + (rnd() - 0.5) * 0.7), new THREE.Vector3(size, size, size)), mats = [];
      const x = Math.cos(angle) * r, z = Math.sin(angle) * r;
      mold(THREE, [{ parts, at }]).forEach((geo, i) => {
        if (!geo.attributes.position.count) return geo.dispose();
        const mat = i ? new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true }) : new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, transparent: true });
        const mesh = new THREE.Mesh(deepen(geo), mat); mesh.position.set(x, 0, z); mats.push(mat); scene.add(mesh); mat._mesh = mesh;
      });
      const span = Math.max(...parts.map(([shape, d, , px, , pz]) => Math.hypot(px, pz) + (shape === 'box' ? d[0] / 2 : shape === 'ball' ? d : Math.max(d[0], shape === 'cyl' ? d[1] : 0)))) * size;
      pieces.push({ x, z, h: heightOf(parts) * size, reach: Math.min(4.5, span), mats, a: 1, fire: parts.some(p => p[6] === FLAME), ph: rnd() * 6 });
    };
    const turn = rnd() * TAU, near = D.near.length, farN = D.farN || (river ? 7 : 12);
    for (let i = 0; i < near; i++) stand(D.near[i], turn + (i + (rnd() - 0.5) * 0.35) * TAU / near, 9.3 + (i % 3) * 1.5 + rnd() * 0.6, 1.05 + rnd() * 0.2);
    for (let i = 0; i < farN; i++) stand(D.far[i % D.far.length], turn + (i + 0.5 + (rnd() - 0.5) * 0.4) * TAU / farN, (river ? 13.6 : D.farAt || 15.5) + (i % 2) * (river ? 0.6 : 2.6) + rnd(), (D.farAt ? 1.05 : 1.2) + rnd() * 0.35);
    // two or three animals that live here (small and medium ones, so none is taken for a foe)
    const kinds = Object.values(root.AVData.WILDLIFE).filter(w => w.biomes.includes(biome) && w.size !== 'large'), animals = [];
    for (let i = 0; kinds.length && i < (SITES[site] ? 1 : 3); i++) {
      const w = kinds.splice(rnd() * kinds.length | 0, 1)[0]; if (!w) break;
      const fly = ['butterfly', 'dragonfly', 'firefly', 'bat'].includes(w.key.slice(2)), size = w.size === 'small' ? 0.55 : 0.8;
      const maps = [spriteTex(w.key), spriteTex(w.key, 'f')], s = new THREE.Sprite(new THREE.SpriteMaterial({ map: maps[0], alphaTest: 0.5, transparent: true })); s.center.set(0.5, 0); s.scale.set(size, size, 1);
      scene.add(s); animals.push({ s, maps, fly, a: rnd() * TAU, r: 7.6 + rnd() * 1.2, dir: rnd() < 0.5 ? 1 : -1, wait: rnd() * 3000, ph: rnd() * 6 });
    }
    const ray = { x: 0, z: 0 };
    return { pieces, animals, look(cam, target, now, dt) {
      const px = cam.position.x, pz = cam.position.z, py = cam.position.y, dx = target.x - px, dz = target.z - pz, len = Math.hypot(dx, dz) || 1;
      ray.x = dx / len; ray.z = dz / len;
      for (const p of pieces) {
        const ox = p.x - px, oz = p.z - pz, along = ox * ray.x + oz * ray.z, side = Math.abs(ox * ray.z - oz * ray.x), k = along / len;
        // hidden: right in front of the lens, or standing across the line to the fight and taller than that line
        const blocks = Math.hypot(ox, oz) < p.reach + 2.2 || (k > -0.05 && k < 0.95 && side < p.reach + 5.5 * Math.max(0.25, k) && p.h * 1.5 > py + (target.y - 0.6 - py) * Math.max(0, k));
        const next = blocks ? Math.max(0, p.a - dt * 5) : Math.min(1, p.a + dt * 3), flick = p.fire ? 0.86 + Math.sin(now / 90 + p.ph) * 0.08 + Math.sin(now / 37 + p.ph) * 0.06 : 1;
        if (next !== p.a) for (const t of p.mats) { t.opacity = next; t.depthWrite = next > 0.6; t._mesh.visible = next > 0.02; }
        p.a = next; if (p.fire && p.mats[1]) { p.mats[1]._mesh.scale.y = 0.94 + flick * 0.07; p.mats[1].color.setScalar(flick); }
      }
      for (const w of animals) {
        const going = Math.sin(now / 2600 + w.ph) > 0.1 && now > w.wait; if (going) w.a += w.dir * dt * (w.fly ? 0.11 : 0.075); if (Math.sin(now / 9000 + w.ph) < -0.97) w.dir = -w.dir, w.ph += 1;
        const x = Math.cos(w.a) * w.r, z = Math.sin(w.a) * w.r, y = w.fly ? 1.2 + Math.sin(now / 420 + w.ph) * 0.35 : going ? Math.abs(Math.sin(now / 130)) * 0.16 : 0; w.s.position.set(x, y, z);
        const right = (-Math.sin(w.a) * w.dir) * -ray.z + (Math.cos(w.a) * w.dir) * ray.x, map = w.maps[right < 0 ? 1 : 0]; if (w.s.material.map !== map) w.s.material.map = map;
        const d = Math.hypot(x - px, z - pz); // close to the lens an animal would look as big as a fighter
        w.s.material.opacity = Math.max(0, Math.min(1, (d - 9.5) / 2)); w.s.visible = d > 9.5;
      }
    } };
  }
  root.AVBattleDressing = { DRESS, SITES, build };
})(window);
