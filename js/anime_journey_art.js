/* Original train and capsule travel markers for the portal campaigns. */
(function (root) {
  'use strict';
  const rect = (g, color, x, y, w, h) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
  root.AVCustom.registerSpecies('anime_train', {
    size: 24, frames: { idle: 1 }, sideOnly: true,
    draw(g) {
      rect(g, '#303447', 3, 14, 19, 6);
      rect(g, '#3d5968', 4, 9, 13, 8);
      rect(g, '#728788', 5, 7, 11, 4);
      rect(g, '#a0e3ef', 6, 11, 4, 3);
      rect(g, '#a0e3ef', 12, 11, 3, 3);
      rect(g, '#9d443e', 4, 16, 17, 2);
      rect(g, '#315663', 17, 12, 3, 4);
      rect(g, '#e9c476', 20, 14, 2, 2);
      rect(g, '#22283b', 6, 20, 4, 3);
      rect(g, '#22283b', 15, 20, 4, 3);
    },
  });
  root.AVCustom.registerSpecies('anime_capsule', {
    size: 24, frames: { idle: 1 }, sideOnly: true,
    draw(g) {
      rect(g, '#536476', 4, 13, 16, 7);
      rect(g, '#dadecb', 5, 9, 14, 8);
      rect(g, '#eaeada', 8, 6, 8, 4);
      rect(g, '#6c9cb8', 7, 10, 10, 4);
      rect(g, '#a8def0', 9, 10, 5, 2);
      rect(g, '#d89455', 4, 17, 16, 2);
      rect(g, '#303c50', 5, 20, 4, 3);
      rect(g, '#303c50', 15, 20, 4, 3);
    },
  });
  root.AVCustom.registerSpecies('anime_neon', {
    frames: { idle: 1 }, sideOnly: true,
    draw(g) {
      rect(g, '#35435d', 6, 7, 4, 8);
      rect(g, '#6e5b84', 3, 2, 10, 7);
      rect(g, '#ea86c5', 2, 2, 12, 1);
      rect(g, '#49c3cf', 4, 4, 8, 3);
      rect(g, '#d6ffff', 5, 5, 3, 1);
    },
  });
  root.AVCustom.registerSpecies('anime_stair', {
    frames: { idle: 1 }, sideOnly: true,
    draw(g) {
      for (let step = 0; step < 4; step++) {
        rect(g, '#b88160', 3 + step, 13 - 3 * step, 10 - step, 2);
        rect(g, '#6a453c', 3 + step, 15 - 3 * step, 10 - step, 1);
      }
    },
  });
  root.AVCustom.registerSpecies('anime_screen', {
    frames: { idle: 1 }, sideOnly: true,
    draw(g) {
      rect(g, '#5b3e37', 1, 1, 14, 14);
      rect(g, '#e8bc8f', 2, 2, 12, 11);
      for (const x of [5, 10]) rect(g, '#935a46', x, 2, 1, 11);
      for (const y of [5, 9]) rect(g, '#935a46', 2, y, 12, 1);
      rect(g, '#6f4141', 2, 12, 12, 2);
    },
  });
})(window);
