/* ANIME VS+ — Siegeling sprites (presentation only).
 * Registers each filtered sheet (assets/siegelings/<id>.png, built by tools/build_siegelings.py) as an animated
 * species under the key 'sg_<id>', the same route the animated Pokémon and monsters use, so the world, battles and
 * the premade picker animate them with no other change. Frames are already outlined and palette-reduced at build
 * time, so nothing is filtered at runtime.
 * Godot: each sheet imports as one SpriteFrames (state rows, 48 px cells, feet at the listed row).
 */
(function (root) {
  'use strict';
  const C = root.AVCustom, S = root.AVSiegelingData;
  if (!C || !S) return;
  for (const [id, sp] of Object.entries(S.sprites)) {
    const img = new Image();
    img.onload = () => {
      const frames = {}, durations = {}, rows = {};
      for (const [state, s] of Object.entries(sp.states)) { frames[state] = s.frames; durations[state] = Array(s.frames).fill(s.ms); rows[state] = s.row; }
      C.registerSpecies('sg_' + id, {
        size: sp.cell, sideOnly: true, outline: false, frames, durations,
        draw(g, state, i) { g.drawImage(img, i * sp.cell, rows[state] * sp.cell, sp.cell, sp.cell, 0, 0, sp.cell, sp.cell); },
      });
    };
    img.src = sp.sheet;
  }
})(window);
