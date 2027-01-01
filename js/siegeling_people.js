/* ANIME VS+ — the people of the Siegelings game as sprites (presentation only).
 * Registers each filtered sheet (assets/siegelings/people/<key>.png, built by tools/build_siegeling_people.py from the
 * owner's own art) as an animated species under 'sgp_<key>', the route the Siegelings use ('sg_<id>'), so the world,
 * talk portraits, recruit cards and battles draw them with no other change. The sheet holds eight directions; this
 * game asks for four and mirrors right for left.
 * Godot: each sheet imports as one SpriteFrames; `states.<state>.by.<direction>` is [row, columns], and the
 * diagonal rows are there for an 8-way walk.
 */
(function (root) {
  'use strict';
  const C = root.AVCustom, S = root.AVSiegelingPeopleData;
  if (!C || !S) return;
  const DIR = { d: 'down', u: 'up', r: 'right' };
  for (const [key, sp] of Object.entries(S.people)) {
    const img = new Image();
    const clip = (state, dir) => { const by = sp.states[state].by; return by[DIR[dir]] || by.right || by.down; };
    img.onload = () => {
      const frames = {}, durations = {};
      for (const [state, s] of Object.entries(sp.states)) { frames[state] = Math.max(...Object.values(s.by).map(b => b[1].length)); durations[state] = Array(frames[state]).fill(s.ms); }
      C.registerSpecies(S.prefix + key, {
        size: sp.cell, outline: false, frames, durations, bulk: sp.bulk || 1, world: sp.bulk || 1,
        draw(g, state, i, n, dir) { const [row, cols] = clip(state, dir); g.drawImage(img, cols[i % cols.length] * sp.cell, row * sp.cell, sp.cell, sp.cell, 0, 0, sp.cell, sp.cell); },
      });
    };
    img.src = sp.sheet;
  }
})(window);
