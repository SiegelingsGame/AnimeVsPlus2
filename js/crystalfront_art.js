/* Original Nexus landmarks shared by the 2D and 3D map renderers. */
(function (root) {
  'use strict';
  const pattern = [
    '................', '.........o......', '........oco.....', '.......occdo....',
    '....o..ocdado...', '...obooocaddo...', '...obabdadddo...', '..obbabadddo....',
    '..odbabadddo....', '...oddbdddo.....', '....oddddo......', '...oooooooooo...',
    '..olllmmmmmmlo..', '.olmmmmmmmmmmlo.', '.ommmmmmmmmmmmo.', '..oooooooooooo..',
  ];
  const colors = {
    azure_nexus: { o: '#142641', a: '#67c8f3', b: '#65a9ed', c: '#c6feff', d: '#397ac7', l: '#93c3e4', m: '#4b7499' },
    ember_nexus: { o: '#391f30', a: '#ff724b', b: '#ef6b69', c: '#ffe1a1', d: '#b63d54', l: '#f9a48b', m: '#8b5363' },
  };
  for (const [key, palette] of Object.entries(colors)) {
    root.AVCustom.registerSpecies(key, { frames: { idle: 1 }, sideOnly: true, draw(g) {
      pattern.forEach((row, y) => [...row].forEach((pixel, x) => {
        if (pixel === '.') return;
        g.fillStyle = palette[pixel]; g.fillRect(x, y, 1, 1);
      }));
    } });
  }
})(window);
