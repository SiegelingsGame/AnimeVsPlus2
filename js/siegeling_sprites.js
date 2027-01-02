/* ANIME VS+ — Siegeling sprites (presentation only).
 * Registers each filtered sheet (assets/siegelings/<id>.png, built by tools/build_siegelings.py) as an animated
 * species under the key 'sg_<id>', the same route the animated Pokémon and monsters use, so the world, battles and
 * the premade picker animate them with no other change. Frames are already outlined and palette-reduced at build
 * time, so nothing is filtered at runtime.
 * A sprite with `real` has only those states drawn by the owner (the Legendaries walk and nothing else); the build made
 * the rest from them. `stills` are creatures with one picture: one cell each of assets/siegelings/stills.png, every state
 * the same frame, for figures, boards and portraits (never fighters: they have no card).
 * How big each one stands is AVSiegelings.stature (rarity, evolution and build), so this file loads after js/siegelings.js.
 * Godot: each sheet imports as one SpriteFrames (state rows, 48 px cells, feet at the listed row); stills as an AtlasTexture each.
 */
(function (root) {
  'use strict';
  const C = root.AVCustom, S = root.AVSiegelingData;
  if (!C || !S) return;
  const stand = id => { const s = root.AVSiegelings.stature(id); return { ...s, world: s.bulk }; };
  for (const [id, sp] of Object.entries(S.sprites)) {
    const img = new Image();
    img.onload = () => {
      const frames = {}, durations = {}, rows = {};
      for (const [state, s] of Object.entries(sp.states)) { frames[state] = s.frames; durations[state] = Array(s.frames).fill(s.ms); rows[state] = s.row; }
      C.registerSpecies('sg_' + id, {
        size: sp.cell, sideOnly: true, outline: false, frames, durations, ...stand(id),
        draw(g, state, i) { g.drawImage(img, i * sp.cell, rows[state] * sp.cell, sp.cell, sp.cell, 0, 0, sp.cell, sp.cell); },
      });
    };
    img.src = sp.sheet;
  }
  const T = S.stills;
  if (T) {
    const img = new Image(), one = { idle: 1, walk: 1, attack: 1, hurt: 1, pose: 1 };
    img.onload = () => { for (const [id, st] of Object.entries(T.at)) C.registerSpecies('sg_' + id, { size: T.cell, sideOnly: true, outline: false, still: true, frames: one, ...stand(id), draw(g) { g.drawImage(img, st.col * T.cell, st.row * T.cell, T.cell, T.cell, 0, 0, T.cell, T.cell); } }); };
    img.src = T.sheet;
  }
})(window);
