/* ANIME VS+ — LPC class sprites (presentation only).
 * Sheets are built by tools/build_lpc.js into assets/lpc/ with metadata in js/lpc_data.js (AVLpcData).
 * Keys: 'lpc:<CLASS>_<weapon>' picks a specific weapon set; the classic 'cls_<CLASS>' atlas key resolves to the
 * class's default (first) set and a subclass's 'sc_<id>' key to its SUB_<id> set, so saves upgrade without migration.
 * Frames are 64px (128/192px for oversize weapon swings) with the character's feet at `feet` px from the top.
 * Godot: each sheet + record maps to a SpriteFrames resource (clip_dir animations) with an offset from `feet`.
 */
(function (root) {
  'use strict';
  const DATA = root.AVLpcData || { sheets: {}, byClass: {} };
  const images = new Map(), canvases = new Map();
  // Height of an LPC character in sheet pixels: renderers scale so this matches a 16px atlas sprite.
  const BODY_PX = 48;

  // The cast (js/lpc_cast_data.js), universe faces (js/lpc_universe_data.js) and named characters' card art
  // (js/lpc_named_data.js): alias keys map to LPC sheets here, and none of them are offered as builder sprites.
  const CAST = /^(NPC_|FOE_|BOSS_|HERO_|UNI_|NAMED_)/;
  function resolve(key) {
    if (!key) return null;
    const alias = root.AVLpcAlias && root.AVLpcAlias[key];
    if (alias && DATA.sheets[alias]) return alias;
    if (key.startsWith('lpc:')) return DATA.sheets[key.slice(4)] ? key.slice(4) : null;
    if (key.startsWith('cls_')) { const list = DATA.byClass[key.slice(4)]; return list && list[0]; }
    if (key.startsWith('sc_')) { const list = DATA.byClass['SUB_' + key.slice(3)]; return list && list[0]; }
    return null;
  }
  function sheet(id) { return DATA.sheets[id]; }
  function image(id) {
    let img = images.get(id);
    if (!img) { img = new Image(); img.src = DATA.sheets[id].img; images.set(id, img); }
    return img.complete && img.naturalWidth ? img : null;
  }
  function preload(key) { const id = resolve(key); if (id) image(id); }

  /** Frame record for a clip. progress (0..1) drives one-shot clips; looped clips use time (ms). */
  function frame(id, clip, dir, progress, time) {
    const s = DATA.sheets[id]; if (!s) return null;
    const c = s.clips[clip] || s.clips.idle, side = c[dir] || c.right;
    const n = side.n;
    const i = c.loop ? Math.floor((time || 0) / 1000 * c.fps) % n : Math.min(n - 1, Math.floor(Math.max(0, progress) * n));
    return { id, clip, dir, i, f: side.f, feet: side.feet, y: side.y, key: `${id}|${clip}|${dir}|${i}` };
  }
  /**
   * Whether the loaded picture holds a clip's rows. A rebuilt sheet can add rows below the old ones (the gun row), and a
   * phone may still have the older, shorter picture cached for a while: then the new rows would draw empty.
   */
  function holds(id, clip) {
    const s = DATA.sheets[id], c = s && s.clips[clip], img = s && image(id);
    if (!c || !img) return false;
    return ['left', 'right'].every(d => !c[d] || img.naturalHeight >= c[d].y + c[d].f);
  }
  /** Bound the frame-canvas cache on phones so 192px attack frames cannot grow iOS Safari's canvas backing memory unbounded. */
  const MAX_CANVASES = (() => {
    try { return matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 500 ? 96 : 256; }
    catch (e) { return 256; }
  })();
  function trimCache(limit = MAX_CANVASES) {
    while (canvases.size > limit) {
      const oldest = canvases.keys().next().value;
      const c = canvases.get(oldest);
      canvases.delete(oldest);
      if (c) c.width = c.height = 0;
    }
  }
  /** Canvas holding one frame (optionally flashed white); null until the sheet image has loaded. */
  function canvas(fr, white) {
    const k = fr.key + (white ? '|w' : '');
    if (canvases.has(k)) { const hit = canvases.get(k); canvases.delete(k); canvases.set(k, hit); return hit; }
    const img = image(fr.id); if (!img) return null;
    const c = document.createElement('canvas'); c.width = c.height = fr.f;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(img, fr.i * fr.f, fr.y, fr.f, fr.f, 0, 0, fr.f, fr.f);
    if (white) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#fff'; g.fillRect(0, 0, fr.f, fr.f); }
    canvases.set(k, c);
    trimCache();
    return c;
  }
  /** Square crop around the standing character (for portraits, icons and cutscenes). */
  const CROP = { x: 7, y: 13, size: 50 };
  // a tall fighter's picture starts higher, and a small one's a little lower, so the face stays in it
  const cropY = id => CROP.y - Math.max(-6, DATA.sheets[id].rise || 0);
  function portraitCanvas(key, dir) {
    const id = resolve(key); if (!id) return null;
    const fr = frame(id, 'idle', dir || 'right', 0, 0), full = canvas(fr);
    if (!full) return null;
    const off = (fr.f - 64) / 2, c = document.createElement('canvas');
    c.width = c.height = CROP.size;
    const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    g.drawImage(full, off + CROP.x, off + cropY(id), CROP.size, CROP.size, 0, 0, CROP.size, CROP.size);
    return c;
  }
  /** CSS background for HTML icons: the standing frame, cropped and scaled to `size` px. */
  function css(key, size) {
    const id = resolve(key); if (!id) return null;
    const s = DATA.sheets[id], side = s.clips.idle.right, k = size / CROP.size, off = (side.f - 64) / 2;
    image(id);
    return `background-image:url('${s.img}');background-repeat:no-repeat;width:${size}px;height:${size}px;` +
      `background-position:${-(off + CROP.x) * k}px ${-(side.y + off + cropY(id)) * k}px;image-rendering:pixelated;` +
      // background-size in px keeps the crop pixel-exact at any icon size
      `background-size:${sheetWidth(id) * k}px auto;`;
  }
  // widest row of the whole picture: several of the cast can share one sheet, and one with longer rows makes it wider
  const widths = new Map();
  function sheetWidth(id) {
    const { img } = DATA.sheets[id];
    if (!widths.has(img)) widths.set(img, Math.max(...Object.values(DATA.sheets).filter(s => s.img === img).flatMap(s => Object.values(s.clips)).flatMap(c => [c.left.f * c.left.n, c.right.f * c.right.n])));
    return widths.get(img);
  }
  function label(key) {
    const id = resolve(key); if (!id) return null;
    const s = DATA.sheets[id];
    // subclass labels already name their class, e.g. "Duelist (Fighter)"
    return id.startsWith('SUB_') || CAST.test(id) ? s.label : `${s.cls[0] + s.cls.slice(1).toLowerCase()} · ${s.label}`;
  }
  /** LPC key for a subclass sprite (sc_<id>) after choosing the Lv 4 speciality with Ultimate element `el`. */
  function specialityKey(subKey, el) {
    if (!subKey || !el || !subKey.startsWith('sc_')) return null;
    const list = DATA.byClass[`SPEC_${subKey.slice(3)}_${el}`];
    return list ? 'lpc:' + list[0] : null;
  }
  function keysFor(cls) { return (DATA.byClass[cls] || []).map(id => 'lpc:' + id); }
  // builder choices: base-class weapon sets and subclasses (specialities follow from the Lv 4 choice)
  function allKeys() { return Object.keys(DATA.sheets).filter(id => !id.startsWith('SPEC_') && !CAST.test(id)).map(id => 'lpc:' + id); }

  root.AVLpc = { BODY_PX, resolve, sheet, frame, holds, canvas, trimCache, portraitCanvas, css, label, keysFor, allKeys, preload, specialityKey };
})(typeof window !== 'undefined' ? window : globalThis);
