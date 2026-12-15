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
  const huecoArt = {
    hueco_tree(g) {
      rect(g, '#69768c', 6, 11, 5, 12);
      rect(g, '#b0bed0', 7, 9, 2, 13);
      rect(g, '#c8d6dd', 8, 5, 3, 9);
      rect(g, '#dbe7e8', 9, 2, 2, 8);
      rect(g, '#b0bed0', 3, 10, 6, 2);
      rect(g, '#c8d6dd', 2, 7, 2, 5);
      rect(g, '#a6b8c9', 9, 13, 7, 2);
      rect(g, '#dae5e7', 15, 9, 2, 6);
      rect(g, '#8c9cb2', 5, 21, 8, 2);
    },
    hueco_lantern(g) {
      rect(g, '#566780', 6, 19, 12, 4);
      rect(g, '#95a3b9', 10, 10, 4, 11);
      rect(g, '#546087', 7, 5, 10, 7);
      rect(g, '#7bd4ec', 9, 6, 6, 5);
      rect(g, '#d6fcff', 11, 7, 2, 4);
      rect(g, '#c5d2e5', 6, 4, 12, 2);
    },
    hueco_moon(g) {
      rect(g, '#637088', 5, 20, 14, 3);
      rect(g, '#bdc7db', 7, 17, 10, 4);
      rect(g, '#b5cee8', 8, 4, 4, 13);
      rect(g, '#e9f5fc', 9, 5, 3, 10);
      rect(g, '#e9f5fc', 10, 3, 5, 3);
      rect(g, '#d6e8f8', 11, 14, 6, 4);
      rect(g, '#e9f5fc', 16, 12, 3, 4);
    },
    hueco_arch(g) {
      rect(g, '#6e7993', 2, 8, 4, 14);
      rect(g, '#d1ddef', 3, 9, 2, 12);
      rect(g, '#6e7993', 18, 8, 4, 14);
      rect(g, '#d1ddef', 19, 9, 2, 12);
      rect(g, '#7e8faa', 3, 6, 18, 3);
      rect(g, '#eef3fa', 5, 4, 14, 3);
      rect(g, '#ccd8ee', 8, 2, 8, 3);
      rect(g, '#a4c2e2', 6, 9, 12, 1);
    },
    hueco_hollow(g) {
      rect(g, '#17172c', 5, 10, 14, 10);
      rect(g, '#292d47', 4, 12, 6, 8);
      rect(g, '#292d47', 14, 12, 6, 8);
      rect(g, '#747e9d', 4, 19, 4, 4);
      rect(g, '#747e9d', 16, 19, 4, 4);
      rect(g, '#a6b2c9', 7, 4, 10, 10);
      rect(g, '#eaf1ec', 8, 5, 8, 6);
      rect(g, '#d7e4e4', 9, 11, 6, 3);
      rect(g, '#2f354f', 8, 7, 3, 2);
      rect(g, '#2f354f', 13, 7, 3, 2);
      rect(g, '#8293ad', 11, 10, 2, 2);
      rect(g, '#d8e7e8', 6, 3, 3, 4);
      rect(g, '#d8e7e8', 15, 3, 3, 4);
    },
  };
  for (const [key, draw] of Object.entries(huecoArt)) {
    root.AVCustom.registerSpecies(key, { size: 24, frames: { idle: 1 }, sideOnly: true, draw });
  }
  // My Hero Academia campaign: an original specimen tank for the Nomu Factory.
  root.AVCustom.registerSpecies('mha_tank', {
    size: 24, frames: { idle: 1 }, sideOnly: true,
    draw(g) {
      rect(g, '#3b414c', 5, 20, 14, 3);
      rect(g, '#59616e', 6, 19, 12, 2);
      rect(g, '#2d5a4c', 7, 5, 10, 14);
      rect(g, '#4fa588', 8, 8, 8, 11);
      rect(g, '#8be8c4', 9, 9, 2, 8);
      rect(g, '#31735f', 11, 11, 3, 5);
      rect(g, '#d6fff0', 14, 7, 1, 2);
      rect(g, '#d6fff0', 10, 6, 1, 1);
      rect(g, '#59616e', 6, 3, 12, 3);
      rect(g, '#3b414c', 8, 1, 8, 2);
      rect(g, '#9aa3b0', 7, 4, 10, 1);
      rect(g, '#9aa3b0', 7, 19, 10, 1);
      rect(g, '#e05a4a', 16, 21, 2, 1);
    },
  });
  // One Piece campaign: an original small sailing ship, a vermilion gate and a blossom tree.
  const seaArt = {
    anime_ship(g) {
      rect(g, '#1f5d8d', 1, 20, 22, 3);
      rect(g, '#4f2e22', 3, 15, 18, 5);
      rect(g, '#744633', 2, 14, 20, 2);
      rect(g, '#dcb57a', 5, 16, 14, 1);
      rect(g, '#4f2e22', 19, 11, 3, 4);
      rect(g, '#5a3a2a', 11, 2, 2, 13);
      rect(g, '#f2ead6', 6, 4, 12, 8);
      rect(g, '#d8ccb0', 6, 10, 12, 2);
      rect(g, '#2c2c34', 10, 6, 4, 3);
      rect(g, '#f2ead6', 11, 7, 2, 1);
      rect(g, '#c44633', 12, 0, 4, 2);
      rect(g, '#7fc4e0', 3, 21, 5, 1);
      rect(g, '#7fc4e0', 15, 21, 6, 1);
    },
    anime_torii(g) {
      rect(g, '#5a1d18', 5, 9, 3, 14);
      rect(g, '#5a1d18', 16, 9, 3, 14);
      rect(g, '#c44633', 6, 9, 1, 13);
      rect(g, '#c44633', 17, 9, 1, 13);
      rect(g, '#a93226', 3, 7, 18, 2);
      rect(g, '#2b1c22', 1, 3, 22, 2);
      rect(g, '#c44633', 2, 5, 20, 2);
      rect(g, '#2b1c22', 11, 7, 2, 3);
      rect(g, '#3d2530', 4, 21, 5, 2);
      rect(g, '#3d2530', 15, 21, 5, 2);
    },
    anime_helm(g) {
      rect(g, '#4f2e22', 10, 15, 4, 8);
      rect(g, '#744633', 11, 16, 1, 6);
      rect(g, '#3a2219', 7, 21, 10, 2);
      rect(g, '#5a3a2a', 6, 3, 12, 2);
      rect(g, '#5a3a2a', 6, 13, 12, 2);
      rect(g, '#5a3a2a', 4, 5, 2, 8);
      rect(g, '#5a3a2a', 18, 5, 2, 8);
      rect(g, '#8a5a3c', 11, 1, 2, 16);
      rect(g, '#8a5a3c', 2, 8, 20, 2);
      rect(g, '#dcb57a', 10, 7, 4, 4);
      rect(g, '#f2d49a', 11, 8, 2, 2);
    },
    wano_ferry(g) {
      rect(g, '#1f5d8d', 0, 20, 24, 3);
      rect(g, '#3a2219', 2, 16, 20, 4);
      rect(g, '#5a3a2a', 1, 15, 22, 2);
      rect(g, '#c44633', 3, 17, 18, 1);
      rect(g, '#3a2219', 11, 3, 2, 13);
      rect(g, '#2b1c22', 5, 4, 14, 9);
      rect(g, '#3d2530', 5, 11, 14, 2);
      rect(g, '#e8dcc0', 10, 6, 4, 3);
      rect(g, '#2b1c22', 10, 7, 1, 1);
      rect(g, '#2b1c22', 13, 7, 1, 1);
      rect(g, '#e8dcc0', 10, 9, 4, 1);
      rect(g, '#ffc98f', 20, 12, 2, 3);
      rect(g, '#7fc4e0', 4, 21, 5, 1);
      rect(g, '#7fc4e0', 16, 21, 5, 1);
    },
    wano_blossom(g) {
      rect(g, '#5a3a2a', 10, 13, 4, 10);
      rect(g, '#744633', 11, 14, 1, 8);
      rect(g, '#5a3a2a', 7, 12, 4, 2);
      rect(g, '#5a3a2a', 13, 11, 5, 2);
      rect(g, '#e48fae', 3, 5, 18, 8);
      rect(g, '#f2b6c9', 5, 3, 14, 6);
      rect(g, '#fbd7e2', 8, 2, 8, 4);
      rect(g, '#cf6f92', 4, 11, 6, 3);
      rect(g, '#cf6f92', 14, 10, 6, 3);
      rect(g, '#fbd7e2', 6, 7, 3, 2);
      rect(g, '#fbd7e2', 15, 6, 3, 2);
    },
  };
  for (const [key, draw] of Object.entries(seaArt)) {
    root.AVCustom.registerSpecies(key, { size: 24, frames: { idle: 1 }, sideOnly: true, draw });
  }
  // Persona campaign: an original Dark Hour coffin and the oversized full moon over Tartarus.
  root.AVCustom.registerSpecies('persona_coffin', {
    frames: { idle: 1 }, sideOnly: true,
    draw(g) {
      rect(g, '#14301f', 3, 14, 10, 1);
      rect(g, '#2a1d24', 5, 1, 6, 2);
      rect(g, '#3a2730', 4, 3, 8, 10);
      rect(g, '#2a1d24', 5, 13, 6, 2);
      rect(g, '#6b2430', 4, 3, 1, 10);
      rect(g, '#6b2430', 11, 3, 1, 10);
      rect(g, '#b8a27a', 7, 4, 2, 7);
      rect(g, '#b8a27a', 5, 6, 6, 2);
    },
  });
  root.AVCustom.registerSpecies('persona_moon', {
    size: 24, frames: { idle: 1 }, sideOnly: true,
    draw(g) {
      rect(g, '#e9e39a', 7, 1, 10, 22);
      rect(g, '#e9e39a', 4, 3, 16, 18);
      rect(g, '#e9e39a', 2, 6, 20, 12);
      rect(g, '#f6f2c2', 5, 4, 10, 10);
      rect(g, '#fffbe6', 6, 5, 4, 3);
      rect(g, '#cbc47a', 14, 7, 4, 4);
      rect(g, '#cbc47a', 7, 15, 3, 3);
      rect(g, '#cbc47a', 16, 16, 2, 2);
    },
  });
})(window);
