/* Ties the sprite sheet image to the frame table that describes it.
 * assets/sprites.js (frame coordinates) and assets/sprites.png (the sheet) are rebuilt together, but browsers cache
 * them separately: an iPhone home-screen app could pair new coordinates with an old sheet, so portraits showed
 * slices of the wrong fighters. Every sheet URL now carries a hash of the frame table, so each version of
 * sprites.js loads the sheet that was built with it.
 * Every file that draws from the sheet loads it with `AVSprites.load(image)`, which tries again after a failed
 * download. Before that, one lost request on a phone left the title and the world black for the whole visit.
 * Godot: not needed; the sheet and its frames are imported together as one resource. */
(function (root) {
  const meta = root.AVSprites || {};
  const text = JSON.stringify([meta.width, meta.height, meta.cell, meta.frames]);
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  meta.url = 'assets/sprites.png?v=' + (h >>> 0).toString(36);
  const RETRY = [1000, 4000]; // waits before the second and third try
  meta.load = image => {
    let tries = 0;
    image.addEventListener('error', () => { if (tries < RETRY.length) setTimeout(() => { image.src = meta.url; }, RETRY[tries++]); });
    image.src = meta.url;
  };
  root.AVSprites = meta;
  if (root.document) root.document.documentElement.style.setProperty('--sprite-sheet', `url("${meta.url}")`);
})(typeof window !== 'undefined' ? window : globalThis);
