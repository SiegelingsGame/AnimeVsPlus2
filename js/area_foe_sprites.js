/* ANIME VS+ — the expansion areas' own large foes (presentation only).
 * Registers each sheet of js/area_foe_data.js (built by tools/build_area_foes.py) as an animated species under its own key
 * (nk_*), the route the Siegelings use, so the world, both battle views and the cards show them with no other change.
 * `bulk` says how much larger than an ordinary foe the picture stands (AVCustom.bulkOf).
 * Godot: each sheet imports as one SpriteFrames (state rows, square cells); bulk is the AnimatedSprite's scale.
 */
(function (root) {
  'use strict';
  const C = root.AVCustom, D = root.AVAreaFoeData;
  if (!C || !D) return;
  for (const [key, foe] of Object.entries(D)) {
    const img = new Image(), states = Object.entries(foe.states), of = f => Object.fromEntries(states.map(([k, s]) => [k, f(s)]));
    img.onload = () => C.registerSpecies(key, {
      size: foe.cell, bulk: foe.bulk, sideOnly: true, outline: false, frames: of(s => s.frames), durations: of(s => Array(s.frames).fill(s.ms)),
      draw(g, state, i) { g.drawImage(img, i * foe.cell, foe.states[state].row * foe.cell, foe.cell, foe.cell, 0, 0, foe.cell, foe.cell); },
    });
    img.src = foe.sheet;
  }
})(window);
