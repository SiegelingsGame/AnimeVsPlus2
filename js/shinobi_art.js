/* Original Konoha gate sprite shared by the 2D and 3D renderers. */
(function (root) {
  'use strict';
  root.AVCustom.registerSpecies('shinobi_leaf_gate', {
    size: 48, frames: { idle: 1 }, sideOnly: true, outline: false,
    draw(g) {
      const rect = (color, x, y, w, h) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
      for (const x of [4, 38]) {
        rect('#443132', x, 23, 6, 24);
        rect('#916147', x + 1, 25, 4, 20);
        rect('#d9a668', x + 1, 25, 1, 19);
        rect('#523b3b', x - 1, 44, 8, 3);
        rect('#567750', x + (x < 20 ? 6 : -4), 28, 4, 16);
      }
      rect('#443132', 3, 20, 42, 7);
      rect('#b57447', 5, 22, 38, 3);
      rect('#7c372d', 0, 17, 48, 5);
      rect('#c76639', 2, 15, 44, 5);
      rect('#e99449', 5, 12, 38, 5);
      rect('#f3ba64', 8, 10, 32, 4);
      for (let x = 7; x < 45; x += 5) {
        rect('#ad5334', x, 15, 1, 5);
        if (x < 39) rect('#cf783f', x + 1, 11, 1, 4);
      }
      rect('#523634', 18, 20, 12, 9);
      rect('#f0c689', 19, 21, 10, 7);
      rect('#a64939', 24, 22, 3, 1);
      rect('#a64939', 22, 23, 5, 2);
      rect('#a64939', 21, 25, 4, 1);
      rect('#a64939', 21, 26, 1, 1);
    },
  });
  root.AVCustom.registerSpecies('shinobi_rain_pipe', {
    size: 24, frames: { idle: 1 }, sideOnly: true,
    draw(g) {
      const rect = (color, x, y, w, h) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
      rect('#384750', 7, 5, 7, 17);
      rect('#6a9094', 8, 5, 3, 16);
      rect('#abc0b4', 8, 6, 1, 14);
      rect('#577178', 6, 17, 9, 2);
      rect('#2e424c', 6, 20, 10, 3);
      rect('#5a7c80', 7, 4, 13, 5);
      rect('#9aada3', 9, 4, 9, 2);
      rect('#334952', 17, 5, 4, 7);
      rect('#78b4ad', 18, 11, 2, 3);
      rect('#9fd3cf', 18, 16, 1, 2);
    },
  });
})(window);

// A rolled courier dispatch with a vermilion seal and gold end caps.
globalThis.AVCustom.registerSpecies('fivegate_scroll', {
  size:24, frames:{idle:1}, sideOnly:true, outline:false,
  draw(g) {
    const rect=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
    rect('#402533',3,8,18,13);rect('#c98542',4,9,16,11);
    rect('#ffe8ac',5,10,14,8);rect('#fff6da',5,10,14,2);
    for(const y of [7,18]){
      rect('#392035',1,y,22,4);rect('#bd3f36',3,y,18,3);
      rect('#ff9461',3,y,18,1);
      for(const x of [2,20])rect('#ffdb76',x,y,2,3);
    }
    rect('#6a2934',11,7,2,15);rect('#8a2436',9,11,6,6);
    rect('#f74c3f',10,11,4,5);rect('#ffdc71',11,12,2,2);
  }
});
