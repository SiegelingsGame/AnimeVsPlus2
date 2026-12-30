/* ANIME VS+ — the expansion areas' residents with a picture of their own (presentation only).
 * Registers each sheet of js/area_people_data.js (built by tools/build_area_people.py) as an animated species under its own key
 * (op_*), the route the Siegelings use, so both views of the world show them with no other change.
 * `bulk` says how much larger than an ordinary person the picture stands (AVCustom.bulkOf).
 * Godot: each sheet imports as one SpriteFrames (state rows, square cells); bulk is the AnimatedSprite's scale.
 */
(function (root) {
  'use strict';
  const C = root.AVCustom, D = root.AVAreaPeopleData;
  if (!C || !D) return;
  for (const [key, who] of Object.entries(D)) {
    const img = new Image(), states = Object.entries(who.states), of = f => Object.fromEntries(states.map(([k, s]) => [k, f(s)]));
    img.onload = () => C.registerSpecies(key, {
      size: who.cell, bulk: who.bulk, sideOnly: true, outline: false, frames: of(s => s.frames), durations: of(s => Array(s.frames).fill(s.ms)),
      draw(g, state, i) { g.drawImage(img, i * who.cell, who.states[state].row * who.cell, who.cell, who.cell, 0, 0, who.cell, who.cell); },
    });
    img.src = who.sheet;
  }
})(window);
