/* ANIME VS+ — original looks for the card roster (presentation only).
 * js/original_looks_data.js (tools/build_original_looks.js) holds one sprite-builder look for every person among the cards.
 * While its switch is on (AVOriginalLooks.enabled), this file makes the card key 'cd_<card name>' draw that look instead of
 * the old card art, everywhere a sprite is asked for by key: battles, menus, icons and the map. Creatures have no look and
 * keep their sprite. Nothing is baked: a look is dressed in the browser by js/lpc_custom.js the first time its key is used.
 *   1. at once        the class's own sprite stands in (never the old card art)
 *   2. a moment later the standing figure, both ways round: enough for icons, lists and portraits
 *   3. when it moves  the whole sheet (walk, attack, cast, fall, gun), dressed when a clip other than standing is first asked for
 * `?originalLooks=off` (or `=on`) in the address overrides the switch for one visit, for comparing.
 * Godot: none of this is needed there. Bake each look to a SpriteFrames once (the same parts and ramps) and load it by card.
 */
(function (root) {
  'use strict';
  const DATA = root.AVOriginalLooks, LPC = root.AVLpc, CUSTOM = root.AVLpcCustom, KIT = root.AVLpcKit, SHEETS = root.AVLpcData && root.AVLpcData.sheets;
  if (!DATA || !LPC || !CUSTOM || !KIT || !SHEETS) return;
  let asked = null;
  try { asked = new URLSearchParams(root.location.search).get('originalLooks'); } catch (e) { /* no address to read */ }
  const on = asked === 'off' || asked === '0' ? false : asked === 'on' || asked === '1' ? true : !!DATA.enabled;
  const api = root.AVOriginalSprites = { on, has: () => false, ready: () => false, ensure: () => Promise.resolve(null), entry: () => null };
  if (!on) return;

  // one record per fighter, found by the old card name and by the new one (cards are being renamed)
  const byKey = new Map(), byN = [];
  Object.entries(DATA.looks).forEach(([id, e], n) => {
    const rec = { n, name: e.name, cls: e.cls, look: e.look, stage: 0, sheet: null, wait: null, full: null };
    byN.push(rec);
    for (const name of [id.slice(0, id.lastIndexOf('|')), e.name]) if (!byKey.has('cd_' + name)) byKey.set('cd_' + name, rec); // two cards with one name: the first keeps the key
  });
  const standIn = cls => (root.AVLpcData.byClass[cls] || root.AVLpcData.byClass.FIGHTER || [])[0] || null;

  // a few at a time, so a long list of cards does not stall the page
  const queue = []; let busy = 0;
  const later = job => new Promise((ok, fail) => { queue.push(() => job().then(ok, fail)); pump(); });
  function pump() { while (busy < 3 && queue.length) { busy++; queue.shift()().finally(() => { busy--; pump(); }); } }
  const blobOf = canvas => new Promise(ok => canvas.toBlob(ok, 'image/png'));

  /** Icons already on the page (pxIcon in js/game.js marks them with data-px) switch to the look once it is dressed. */
  function repaint(rec) {
    if (!root.document || !root.AVRender) return;
    root.document.querySelectorAll('.pxi[data-px]').forEach(el => {
      if (byKey.get(el.dataset.px) !== rec) return;
      const tmp = root.document.createElement('span'); tmp.style.cssText = root.AVRender.spriteCss(el.dataset.px, +el.dataset.pxSize || 32);
      for (const k of ['backgroundImage', 'backgroundPosition', 'backgroundSize', 'backgroundRepeat']) el.style[k] = tmp.style[k];
    });
  }
  const held = look => KIT.options.weapon.find(o => o.id === look.weapon) || {};
  const riseOf = look => { const h = KIT.heights.find(x => x.id === look.height) || {}; return h.grow ? h.grow.length : h.shrink ? -h.shrink.length : 0; };

  /** Step 2: the standing figure, facing left (mirrored) and right, as a two-row sheet. */
  function stand(rec) {
    if (rec.wait) return rec.wait;
    return rec.wait = later(async () => {
      const c = await CUSTOM.still(rec.look, null, true), f = c.width, out = root.document.createElement('canvas');
      out.width = f; out.height = 2 * f;
      const g = out.getContext('2d'); g.imageSmoothingEnabled = false;
      g.save(); g.translate(f, 0); g.scale(-1, 1); g.drawImage(c, 0, 0); g.restore();
      g.drawImage(c, 0, f);
      const h = held(rec.look), feet = (f - 64) / 2 + 62, id = `NAMED_original_${rec.n}_stand`; // NAMED_: not offered as a builder sprite (CAST in js/lpc_sprites.js)
      SHEETS[id] = { img: URL.createObjectURL(await blobOf(out)), cls: rec.cls, weapon: h.style || rec.look.weapon, dual: !!h.dual || h.guns > 1, spins: false, shield: h.shield || null, label: rec.name, move: null,
        clips: { idle: { fps: 2, loop: true, anim: 'idle', left: { y: 0, f, n: 1, feet }, right: { y: f, f, n: 1, feet } } }, rise: riseOf(rec.look), pad: f - 64, custom: true, original: 'stand' };
      if (rec.stage < 2) { rec.sheet = id; rec.stage = 1; LPC.preload('lpc:' + id); repaint(rec); }
      return id;
    }).catch(e => { console.warn('original look', rec.name, e); rec.wait = null; return null; });
  }
  /** Step 3: the whole animated sheet. The most recent MAX_FULL are kept; an older one goes back to its standing figure. */
  const MAX_FULL = 32, fulls = [];
  function whole(rec) {
    if (rec.full) return rec.full;
    return rec.full = later(async () => {
      const { record } = await CUSTOM.compose(rec.look, { cls: rec.cls, label: rec.name }), id = `NAMED_original_${rec.n}_full`;
      record.original = 'full';
      SHEETS[id] = record; rec.sheet = id; rec.stage = 2;
      LPC.preload('lpc:' + id); repaint(rec);
      fulls.push(rec);
      while (fulls.length > MAX_FULL) {
        const old = fulls.shift(), was = SHEETS[`NAMED_original_${old.n}_full`];
        old.full = null; old.stage = SHEETS[`NAMED_original_${old.n}_stand`] ? 1 : 0; old.sheet = old.stage ? `NAMED_original_${old.n}_stand` : null;
        if (!old.stage) { old.wait = null; }
        // the sheet record stays (its id may still be in a renderer's hands this frame); only its picture is let go
        if (was) setTimeout(() => URL.revokeObjectURL(was.img), 5000);
      }
      return id;
    }).catch(e => { console.warn('original look', rec.name, e); rec.full = null; return null; });
  }

  /* The card key's sheet is looked up through AVLpcAlias (js/lpc_sprites.js resolve). A getter there lets the look be
   * dressed on first use, and wins over the old 'cd_' entries (atlas frames and named sheets) without touching them.
   * Godot: a plain lookup from card to its baked SpriteFrames. */
  const alias = root.AVLpcAlias || (root.AVLpcAlias = {});
  for (const [key, rec] of byKey) {
    Object.defineProperty(alias, key, { enumerable: true, configurable: true,
      get() { if (!rec.sheet) stand(rec); return rec.sheet || standIn(rec.cls); },
      set() { /* the old card art's alias is ignored while the switch is on */ } });
  }
  // a clip other than standing asked of a standing figure: dress the whole sheet (the figure stands in until it is ready)
  const frame0 = LPC.frame;
  LPC.frame = function (id, clip, dir, progress, time) {
    const s = SHEETS[id];
    if (s && s.original === 'stand' && clip && clip !== 'idle') { const rec = byN[+id.split('_')[2]]; if (rec) whole(rec); }
    return frame0(id, clip, dir, progress, time);
  };

  api.has = key => byKey.has(key);
  api.entry = key => { const r = byKey.get(key); return r ? { name: r.name, cls: r.cls, look: r.look } : null; };
  api.ready = (key, full) => { const r = byKey.get(key); return !!r && r.stage >= (full ? 2 : 1); };
  /** Dress a card's look ahead of time; resolves to its sheet id. `full` = the whole animated sheet. */
  api.ensure = (key, full) => { const r = byKey.get(key); return r ? (full ? whole(r) : stand(r)) : Promise.resolve(null); };
})(typeof window !== 'undefined' ? window : globalThis);
