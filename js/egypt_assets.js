/* Desert scenery from the supplied Pixel Art Ancient Egypt pack. */
(function (root) {
  'use strict';
  const defs = {
    pyramid: ['Pyramid.png', 60, 30, 138, 130],
    doorway: ['Pyramid-with-Door.png', 60, 30, 138, 130],
    pillar: ['Pillar.png', 46, 29, 35, 83],
    vase: ['Vase.png', 12, 20, 105, 105],
  };
  const images = {}, textures = {};
  for (const [key, d] of Object.entries(defs)) {
    const im = new Image(); im.src = `assets/egypt/${d[0]}`; images[key] = im;
  }
  function draw(ctx, key, x, base, height, alpha = 1) {
    const d = defs[key], im = images[key]; if (!d || !im.complete || !im.naturalWidth) return false;
    const width = height * d[3] / d[4], old = ctx.globalAlpha;
    ctx.globalAlpha *= alpha; ctx.imageSmoothingEnabled = false;
    ctx.drawImage(im, d[1], d[2], d[3], d[4], x - width / 2, base - height, width, height);
    ctx.globalAlpha = old; return true;
  }
  function texture(THREE, key) {
    if (!defs[key]) return null;
    if (!textures[key]) {
      const d = defs[key], c = document.createElement('canvas'); c.width = d[3]; c.height = d[4];
      const tex = new THREE.CanvasTexture(c); tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false;
      const im = images[key];
      const paint = () => { if (im.naturalWidth) { c.getContext('2d').drawImage(im, d[1], d[2], d[3], d[4], 0, 0, d[3], d[4]); tex.needsUpdate = true; } };
      if (im.complete) paint(); else im.addEventListener('load', paint, { once: true });
      textures[key] = tex;
    }
    return textures[key];
  }
  function pick(key, x, y) {
    const n = ((x * 7 + y * 13) % 11 + 11) % 11;
    if (key === 'map_ember_a' && n < 3) return 'pyramid';
    if (key === 'map_ember_b' && n < 4) return 'pillar';
    if (key === 'map_ember_c' && n < 3) return 'vase';
    return null;
  }
  root.AVEgypt = { draw, texture, pick, isDesert: name => /desert|oasis|ruins|sunscar|dunes/i.test(name || '') };
})(typeof window !== 'undefined' ? window : globalThis);
