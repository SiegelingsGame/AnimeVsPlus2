/* Original pixel landmarks for the Digital World. */
(function (root) {
  'use strict';
  function rect(g, color, x, y, w, h) { g.fillStyle = color; g.fillRect(x, y, w, h); }
  const digitalArt = {
    digital_node(g) {
      rect(g, '#243c64', 4, 12, 8, 3);
      rect(g, '#5978aa', 6, 7, 4, 6);
      rect(g, '#3bbaca', 3, 4, 10, 4);
      rect(g, '#a4fff2', 5, 3, 6, 3);
      rect(g, '#43748b', 6, 1, 4, 2);
    },
    digital_tree(g) {
      rect(g, '#304664', 6, 8, 4, 7);
      rect(g, '#499471', 3, 4, 11, 6);
      rect(g, '#60b479', 4, 2, 8, 5);
      rect(g, '#a4e291', 6, 1, 4, 4);
      rect(g, '#8af0b5', 3, 7, 3, 1);
      rect(g, '#8af0b5', 11, 5, 2, 1);
      rect(g, '#daffd1', 7, 4, 2, 1);
      rect(g, '#6ba97f', 7, 10, 1, 4);
    },
    digital_barrier(g) {
      rect(g, '#403a7a', 1, 7, 14, 7);
      rect(g, '#835ed2', 1, 6, 14, 2);
      for (const x of [2, 5, 8, 11]) rect(g, '#d3a7fc', x, 8, 1, 5);
      rect(g, '#b57feb', 1, 13, 14, 1);
    },
    digital_core(g) {
      rect(g, '#292343', 2, 12, 12, 3);
      rect(g, '#8171ce', 3, 11, 10, 2);
      rect(g, '#453d76', 5, 8, 6, 4);
      rect(g, '#9b74db', 4, 5, 8, 4);
      rect(g, '#ad8bef', 5, 3, 6, 4);
      rect(g, '#e3c2ff', 6, 2, 4, 3);
      rect(g, '#fff1ff', 7, 1, 2, 4);
      rect(g, '#66eef0', 4, 11, 2, 1);
      rect(g, '#66eef0', 10, 11, 2, 1);
    },
  };
  for (const [key, draw] of Object.entries(digitalArt)) {
    root.AVCustom.registerSpecies(key, { frames: { idle: 1 }, sideOnly: true, draw });
  }
})(window);
