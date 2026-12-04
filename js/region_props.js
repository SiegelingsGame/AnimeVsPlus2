/* Lit pixel props that dress the journey regions' streets and plazas (Shinobi Lands, Wall Maria & Marley,
 * Digital World, Crystalfront, Verdant Reach). Drawn in code like the other region art, with one key light from
 * the upper left (the ground sheets' light, tools/build_region_tiles.py): every shape is a ramp of 3-4 steps,
 * lit on its top and left, shaded on its right and underside. Registered as AVCustom species, so the same
 * canvases feed the 2D map, the 3D cut-outs and Godot (bake each species to a sprite texture). */
(function (root) {
  'use strict';
  const rect = (g, c, x, y, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  /** A box lit from the upper left: [shade, base, light, highlight]. */
  function box(g, r, x, y, w, h) {
    rect(g, r[1], x, y, w, h);
    rect(g, r[2], x, y, w, 1); rect(g, r[2], x, y, 1, h);
    rect(g, r[0], x + w - 1, y + 1, 1, h - 1); rect(g, r[0], x + 1, y + h - 1, w - 1, 1);
    if (r[3] && w > 2) rect(g, r[3], x, y, 2, 1);
  }
  /** A round body lit from the upper left. */
  function ball(g, r, cx, cy, rad) {
    for (let y = -rad; y <= rad; y++) for (let x = -rad; x <= rad; x++) {
      if (x * x + y * y > rad * rad + rad * 0.6) continue;
      const l = (-x - y) / rad;
      rect(g, l > 0.9 && r[3] ? r[3] : l > 0.25 ? r[2] : l > -0.6 ? r[1] : r[0], cx + x, cy + y);
    }
  }
  const WOOD = ['#4a2f1f', '#6e4a30', '#946640', '#b98552'];
  const STONE = ['#55524f', '#77736c', '#9a958b', '#bfb9ab'];
  const LEAF = ['#2c4a27', '#3d6432', '#58913f', '#86b85a'];
  const CLAY = ['#7a3e22', '#a5552f', '#c8743f', '#e39a5c'];
  const STEEL = ['#2f343c', '#4a515c', '#6c7581', '#97a1ac'];

  const props = {
    // ---- Konoha
    leaf_dummy(g) {  // training post with a rope-wrapped log arm
      box(g, WOOD, 7, 3, 3, 12); box(g, WOOD, 3, 6, 11, 2);
      rect(g, '#d8c48f', 7, 9, 3, 1); rect(g, '#d8c48f', 7, 11, 3, 1);
      rect(g, '#33231a', 5, 15, 7, 1);
    },
    leaf_lantern(g) {  // stone lantern: base, post, lit firebox, roof
      box(g, STONE, 5, 13, 6, 2); box(g, STONE, 7, 9, 2, 4);
      box(g, STONE, 5, 6, 6, 3); rect(g, '#ffd27a', 6, 7, 2, 1); rect(g, '#ffb347', 8, 7, 2, 1);
      box(g, STONE, 3, 4, 10, 2); box(g, STONE, 6, 2, 4, 2);
    },
    leaf_banner(g) {  // white banner with a red spiral, on a pole
      box(g, WOOD, 3, 1, 1, 15); rect(g, '#2b1d16', 3, 1, 9, 1);
      box(g, ['#c9c2b2', '#e9e3d6', '#fbf8f1'], 4, 2, 7, 10);
      rect(g, '#b8432f', 6, 4, 3, 1); rect(g, '#b8432f', 8, 5, 1, 3); rect(g, '#b8432f', 6, 7, 2, 1); rect(g, '#b8432f', 6, 6, 1, 1);
      rect(g, '#b8432f', 4, 11, 7, 1);
    },
    leaf_stall(g) {  // noodle stall: red awning, counter, stools
      box(g, WOOD, 2, 9, 12, 5); box(g, ['#7a2a22', '#b8432f', '#de6648', '#f08a62'], 1, 3, 14, 3);
      for (let x = 2; x < 15; x += 3) rect(g, '#f6e6c4', x, 6, 2, 2);
      box(g, WOOD, 2, 6, 1, 3); box(g, WOOD, 13, 6, 1, 3);
      rect(g, '#f2d290', 4, 8, 3, 1); rect(g, '#d8c48f', 9, 8, 2, 1); box(g, WOOD, 4, 14, 2, 2); box(g, WOOD, 10, 14, 2, 2);
    },
    leaf_planter(g) {  // cedar planter with a clipped shrub
      box(g, WOOD, 3, 10, 10, 5); rect(g, '#33231a', 3, 15, 10, 1);
      ball(g, LEAF, 8, 7, 4); rect(g, '#e0655d', 6, 5, 1, 1); rect(g, '#e0655d', 10, 7, 1, 1);
    },
    // ---- Amegakure / Sunagakure
    rain_drum(g) {  // blue water drum with a rain-filled top
      box(g, ['#1f3a55', '#2f5a80', '#4b80a8', '#7fb0d0'], 4, 5, 8, 10);
      rect(g, '#1a2e44', 4, 8, 8, 1); rect(g, '#1a2e44', 4, 12, 8, 1);
      box(g, ['#2b4a63', '#3a6380', '#79aecb', '#a9d8ee'], 5, 4, 6, 2);
    },
    rain_signal(g) {  // cyan signal lamp on a pipe stand
      box(g, STEEL, 7, 5, 2, 10); box(g, STEEL, 5, 14, 6, 2);
      box(g, ['#1f8fa3', '#2fb7c8', '#83f1f2', '#e8ffff'], 5, 1, 6, 4); rect(g, '#2f343c', 5, 5, 6, 1);
    },
    sand_pots(g) {  // three clay storage pots
      ball(g, CLAY, 5, 11, 3); ball(g, CLAY, 11, 11, 3); ball(g, CLAY, 8, 8, 3);
      rect(g, '#5e2e18', 7, 4, 3, 1); rect(g, '#5e2e18', 4, 7, 2, 1); rect(g, '#5e2e18', 10, 7, 2, 1);
      rect(g, '#f1cc8d', 6, 13, 1, 1);
    },
    sand_awning(g) {  // cloth-shaded market table
      box(g, ['#6e2c1f', '#c8553d', '#e57a58', '#f6a07a'], 1, 3, 14, 2);
      for (let x = 1; x < 15; x += 4) rect(g, '#f1e2c4', x, 4, 2, 2);
      box(g, WOOD, 2, 5, 1, 9); box(g, WOOD, 13, 5, 1, 9); box(g, WOOD, 2, 10, 12, 3);
      ball(g, CLAY, 5, 9, 1); ball(g, ['#4d6a2c', '#6f8f3a', '#9cbc55', '#c5e078'], 9, 9, 1); ball(g, ['#7a5a1a', '#c49a2c', '#e8c14a', '#fff08c'], 11, 9, 1);
    },
    sand_cactus(g) {
      const C = ['#2c5a32', '#3f7a40', '#5f9e52', '#8cc46e'];
      box(g, C, 6, 4, 4, 11); box(g, C, 2, 7, 3, 4); box(g, C, 11, 6, 3, 5); box(g, C, 4, 9, 2, 2); box(g, C, 10, 9, 2, 2);
      rect(g, '#f38fb0', 7, 3, 2, 1); rect(g, '#8a6440', 5, 15, 6, 1);
    },
    // ---- Wall Maria / Marley
    maria_stall(g) {  // produce stall: striped canopy, crates of apples and cabbages
      box(g, ['#2f4a62', '#3f6488', '#5d86ab', '#86abc9'], 1, 2, 14, 3);
      for (let x = 2; x < 15; x += 4) rect(g, '#e9e3d6', x, 2, 2, 3);
      box(g, WOOD, 2, 5, 1, 10); box(g, WOOD, 13, 5, 1, 10); box(g, WOOD, 3, 10, 10, 4);
      ball(g, ['#7a1f1f', '#b8322c', '#e0554a', '#ff9a86'], 5, 9, 1); ball(g, ['#7a1f1f', '#b8322c', '#e0554a', '#ff9a86'], 7, 9, 1);
      ball(g, ['#3f6a2a', '#5f9a3a', '#8cc45a', '#c5e88c'], 10, 9, 2);
    },
    maria_well(g) {  // stone well with a winch roof
      box(g, STONE, 3, 9, 10, 6); rect(g, '#1d2733', 4, 9, 8, 2);
      box(g, WOOD, 3, 3, 1, 7); box(g, WOOD, 12, 3, 1, 7); box(g, ['#5c2a22', '#8a3f33', '#b25a48', '#cf7a62'], 2, 1, 12, 3);
      rect(g, '#d8c48f', 7, 5, 1, 4); box(g, WOOD, 6, 8, 3, 2);
    },
    maria_hay(g) {  // hay cart
      box(g, ['#8a6a24', '#b8902f', '#dcb546', '#f2d878'], 2, 4, 12, 6);
      box(g, WOOD, 1, 9, 14, 3); ball(g, WOOD, 4, 13, 2); ball(g, WOOD, 12, 13, 2); rect(g, '#33231a', 4, 13, 1, 1); rect(g, '#33231a', 12, 13, 1, 1);
    },
    marley_crates(g) {  // stacked shipping crates stencilled with a port mark
      box(g, ['#3f3a2c', '#5d5640', '#7e7558', '#a39a78'], 1, 8, 8, 7); box(g, ['#3a3f44', '#565d64', '#78808a', '#a0a8b0'], 8, 9, 7, 6);
      box(g, ['#3f3a2c', '#5d5640', '#7e7558', '#a39a78'], 4, 2, 8, 7);
      rect(g, '#2b2a24', 6, 5, 4, 1); rect(g, '#2b2a24', 3, 11, 4, 1); rect(g, '#c74a3a', 10, 11, 3, 1);
    },
    marley_gaslamp(g) {  // iron gas lamp with a warm mantle
      box(g, STEEL, 7, 5, 2, 10); box(g, STEEL, 5, 14, 6, 2); box(g, STEEL, 5, 1, 6, 1);
      box(g, ['#a85a1a', '#e0902c', '#ffd27a', '#fff3c2'], 5, 2, 6, 3); rect(g, '#2f343c', 5, 5, 6, 1);
    },
    // ---- Digital World
    dw_terminal(g) {  // holo terminal: a lit screen over a steel plinth
      box(g, STEEL, 5, 9, 6, 6); box(g, STEEL, 4, 14, 8, 2);
      box(g, ['#145a68', '#2fb7c8', '#83f1f2', '#e8ffff'], 2, 2, 12, 6);
      for (let y = 3; y < 7; y += 2) rect(g, '#0f3a46', 3, y, 9, 1);
      rect(g, '#ff8ad5', 11, 3, 2, 1);
    },
    dw_cube(g, st, i) {  // a data cube hovering over its pad; it bobs a pixel
      const lift = i % 2;
      box(g, ['#2a1e4a', '#473873', '#6b5ba2', '#9f8fd6'], 3, 13, 10, 2);
      box(g, ['#3b1e5c', '#7238a6', '#bb76e6', '#ffd6ff'], 5, 3 + lift, 6, 6);
      rect(g, '#ffc2ea', 6, 4 + lift, 1, 1); rect(g, '#ea5cbd', 5, 11, 6, 1);
    },
    dw_pylon(g) {  // a relay pylon with a glowing band
      box(g, ['#1a2e3d', '#2e4c62', '#4c728a', '#7aa0b8'], 6, 2, 4, 13);
      rect(g, '#4ad9e2', 6, 5, 4, 1); rect(g, '#4ad9e2', 6, 9, 4, 1); box(g, STEEL, 4, 14, 8, 2);
      rect(g, '#c8fffb', 7, 1, 2, 1);
    },
    // ---- Crystalfront
    rift_crystals(g) {  // a cluster of cyan crystals breaking out of rock
      box(g, STONE, 2, 12, 12, 3);
      const C = ['#1f6f86', '#2fa3c0', '#7ef0ff', '#e6ffff'];
      box(g, C, 7, 2, 3, 11); box(g, C, 4, 6, 3, 7); box(g, C, 10, 5, 3, 8);
      rect(g, '#e6ffff', 8, 3, 1, 4);
    },
    rift_tent(g) {  // campaign tent with a pennant
      for (let y = 0; y < 9; y++) { rect(g, '#6a7f5a', 8 - y, 5 + y, y + 1, 1); rect(g, '#4d5f42', 9, 5 + y, y, 1); }
      rect(g, '#2a2420', 7, 10, 3, 4); box(g, WOOD, 8, 1, 1, 5); rect(g, '#4ae3f0', 9, 1, 3, 2);
    },
    // ---- Verdant Reach
    reach_flowerbed(g) {  // a stone-edged bed of red and yellow flowers
      box(g, STONE, 1, 10, 14, 4);
      ball(g, LEAF, 4, 8, 2); ball(g, LEAF, 8, 7, 2); ball(g, LEAF, 12, 8, 2);
      for (const [x, y, c] of [[3, 6, '#ff6f7f'], [7, 5, '#ffd25a'], [11, 6, '#ff6f7f'], [5, 8, '#ffd25a'], [10, 8, '#ff9ab0']]) { rect(g, c, x, y, 2, 1); rect(g, '#fff0f0', x, y, 1, 1); }
    },
    reach_berry(g) {  // berry bush with fruit
      ball(g, LEAF, 8, 8, 6); rect(g, '#5c3a22', 7, 14, 2, 2);
      for (const [x, y] of [[5, 6], [9, 5], [11, 9], [6, 10]]) { rect(g, '#4f6ad8', x, y, 2, 2); rect(g, '#a9b8ff', x, y, 1, 1); }
    },
    reach_sign(g) {  // route signpost
      box(g, WOOD, 7, 6, 2, 9); box(g, ['#6e4a30', '#b98552', '#d8a868', '#ecc488'], 2, 2, 12, 5);
      rect(g, '#5c3a22', 4, 4, 8, 1); rect(g, '#4a2f1f', 5, 15, 6, 1);
    },
  };
  const frames = { dw_cube: 2 };
  for (const [key, draw] of Object.entries(props)) {
    root.AVCustom.registerSpecies(key, { frames: { idle: frames[key] || 1 }, durations: frames[key] ? { idle: [520, 520] } : undefined, sideOnly: true, draw });
  }

  /** Places dressing props on a built map, skipping any spot that is not open ground or plaza, or that holds a
   *  building, door, warp, prop or NPC, so dressing never blocks a route. Props do not block movement. */
  function dress(m, W, list) {
    const { K, get, key } = W, taken = new Set(m.objs.concat(m.npcs).map(o => key(o.x, o.y)));
    for (const b of m.buildings) for (let y = b.y - 1; y <= b.y + b.d; y++) for (let x = b.x - 1; x <= b.x + b.w; x++) taken.add(key(x, y));
    for (const k of Object.keys(m.warps)) taken.add(k);
    let placed = 0;
    for (const [x, y, k, scale = 1, extra = {}] of list) {
      const t = get(m, x, y);
      if ((t !== K.PLAZA && t !== K.GROUND) || taken.has(key(x, y))) continue;
      m.objs.push({ x, y, key: k, scale, block: false, ...extra }); taken.add(key(x, y)); placed++;
    }
    return placed;
  }
  /** Rule-based dressing: props settle on open plaza or ground beside buildings (within `reach` tiles of a wall),
   *  never next to a road, water or bridge (walkways stay clear) and at least `spacing` tiles apart.
   *  `pick(x, y, h)` names the prop for a spot from the district it is in ([key, scale] or null for none);
   *  h is a stable 0-99 hash of the spot, used for density and variety. */
  function scatter(m, W, { pick, reach = 2, spacing = 3, density = 45 }) {
    const { K, get } = W, list = [], placed = [];
    const open = t => t === K.PLAZA || t === K.GROUND;
    const near = (x, y) => m.buildings.some(b => x >= b.x - reach && x < b.x + b.w + reach && y >= b.y - reach && y < b.y + b.d + reach + 1);
    for (let y = 1; y < m.h - 1; y++) for (let x = 1; x < m.w - 1; x++) {
      if (!open(get(m, x, y)) || !near(x, y)) continue;
      let clear = true;
      for (let dy = -1; dy <= 1 && clear; dy++) for (let dx = -1; dx <= 1; dx++) {
        const t = get(m, x + dx, y + dy);
        if (t === K.ROAD || t === K.WATER || t === K.BRIDGE || t === K.GATE) { clear = false; break; }
      }
      if (!clear) continue;
      const h = ((x * 374761393 + y * 668265263) >>> 0) % 100;
      if (h >= density || placed.some(([px, py]) => Math.max(Math.abs(px - x), Math.abs(py - y)) < spacing)) continue;
      const choice = pick(x, y, h);
      if (!choice) continue;
      placed.push([x, y]); list.push([x, y, choice[0], choice[1] || 1, choice[2] || {}]);
    }
    return dress(m, W, list);
  }
  root.AVRegionProps = { keys: Object.keys(props), dress, scatter };
})(window);
