/* Original frontier Titan and ferry sprites. The Titan sprites also play in battle. */
(function (root) {
  'use strict';
  const palettes = {
    titan_wanderer: { skin: '#c79f79', light: '#eac3a0', shadow: '#986f54', hair: '#40382d', eyes: '#ffcc94' },
    titan_ridge: { skin: '#aa8374', light: '#cfaa93', shadow: '#765852', hair: '#39313a', eyes: '#f2c184' },
    titan_shore: { skin: '#c89072', light: '#ebb28e', shadow: '#9f6457', hair: '#593a36', eyes: '#ffb493' },
  };
  const rect = (g, color, x, y, w, h) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
  for (const [key, colors] of Object.entries(palettes)) {
    root.AVCustom.registerSpecies(key, {
      size: 32, frames: { idle: 2 }, sideOnly: true, durations: { idle: [440, 440] },
      draw(g, state, i) {
        const { skin, light, shadow, hair, eyes } = colors;
        const y = i ? 1 : 0;
        rect(g, shadow, 10, 19, 6, 10);
        rect(g, skin, 11, 21, 3, 7);
        rect(g, skin, 17, 19, 6, 10);
        rect(g, shadow, 20, 22, 2, 6);
        rect(g, shadow, 9, 28, 6, 3);
        rect(g, light, 18, 28, 6, 3);

        rect(g, shadow, 8, 12 + y, 4, 9);
        rect(g, skin, 7, 15 + y, 3, 7);
        rect(g, shadow, 6, 21 + y, 4, 3);
        rect(g, skin, 21, 12 + y, 4, 8);
        rect(g, light, 24, 14 + y, 2, 5);
        rect(g, shadow, 24, 19 + y, 3, 4);
        rect(g, skin, 11, 11 + y, 11, 10 - y);
        rect(g, light, 11, 12 + y, 4, 3);
        rect(g, light, 17, 12 + y, 4, 3);
        rect(g, shadow, 12, 16 + y, 9, 1);
        rect(g, shadow, 15, 17 + y, 2, 4 - y);

        rect(g, shadow, 13, 8 + y, 7, 4);
        rect(g, light, 12, 5 + y, 9, 4);
        rect(g, hair, 13, 2 + y, 6, 3);
        rect(g, hair, 11, 4 + y, 3, 4);
        rect(g, hair, 19, 4 + y, 2, 2);
        rect(g, shadow, 18, 8 + y, 3, 2);
        rect(g, hair, 14, 7 + y, 2, 1);
        rect(g, hair, 18, 7 + y, 2, 1);
        rect(g, eyes, 15, 7 + y, 1, 1);
        rect(g, eyes, 19, 7 + y, 1, 1);
        rect(g, light, 15, 9 + y, 4, 2);
        rect(g, hair, 16, 10 + y, 3, 1);
      },
    });
  }
  root.AVCustom.registerSpecies('maria_ferry', {
    size: 32, frames: { idle: 1 }, sideOnly: true,
    draw(g) {
      rect(g, '#2c3944', 2, 24, 28, 4);
      rect(g, '#536a74', 5, 28, 21, 2);
      rect(g, '#933e35', 3, 26, 26, 2);
      rect(g, '#b19670', 4, 22, 24, 3);
      rect(g, '#e6d4af', 8, 14, 15, 8);
      rect(g, '#43545d', 7, 12, 17, 3);
      rect(g, '#5f8c9f', 9, 16, 4, 3);
      rect(g, '#5f8c9f', 16, 16, 5, 3);
      rect(g, '#655855', 20, 6, 3, 6);
      rect(g, '#b06a51', 19, 5, 5, 2);
      rect(g, '#9a8276', 21, 3, 4, 1);
    },
  });
})(window);
