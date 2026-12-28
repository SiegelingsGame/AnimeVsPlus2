/* ANIME VS+ — battle cutscene player (presentation only).
 * Renders a js/cutscene_data.js spec with PixelForge (pixelforge/core.js) and plays it as a
 * full-screen pixel overlay. Tap, click or any key skips. The game waits for onDone before it
 * continues, so skipping simply resumes the battle sooner.
 * Godot: a CanvasLayer with a TextureRect showing pre-rendered frames (or a ported renderer),
 * with an input handler for skip; onDone maps to a `finished` signal.
 */
(function (root) {
  'use strict';
  const R = root.AVRender;
  let active = null;

  // 16x16 RGBA of a battle sprite, resolving animated sprite sets to their idle frame.
  function spritePixels(key) {
    // LPC class sprites come as a 50px crop of the standing frame
    const lpc = root.AVLpc && root.AVLpc.portraitCanvas(key, 'right');
    if (lpc) { try { return { w: lpc.width, h: lpc.height, data: lpc.getContext('2d').getImageData(0, 0, lpc.width, lpc.height).data }; } catch (e) { /* fall through */ } }
    let k = key;
    if (R && !R.has(k) && root.AVSpriteAnim && root.AVSpriteAnim.frame) k = root.AVSpriteAnim.frame(key, 'idle', 0, 'right') || key;
    if (!R || !R.has(k)) k = 'cls_FIGHTER';
    const c = R.portrait(k, 16);
    try { return { w: 16, h: 16, data: c.getContext('2d').getImageData(0, 0, 16, 16).data }; } catch (e) { return null; }
  }
  function assetsFor(spec) {
    const out = {};
    for (const L of spec.layers) if (L.type === 'image' && /^sprite:/.test(L.src || '') && !out[L.src]) {
      const px = spritePixels(L.src.slice(7));
      if (px) out[L.src] = px;
    }
    return out;
  }

  /**
   * Play a spec. opts: { speed (battle pace multiplier), onDone }. Returns false (and calls onDone
   * straight away) when PixelForge is unavailable, so callers never stall.
   */
  function play(spec, opts) {
    opts = opts || {};
    const done = () => { if (opts.onDone) opts.onDone(); };
    if (!root.PixelForge || !spec) { done(); return false; }
    if (active) active.finish();
    let res;
    const assets = assetsFor(spec);
    // Templates size sprites for 16px atlas art; scale larger (LPC) sprites down to the same on-screen height.
    for (const L of spec.layers) { const a = L.type === 'image' && assets[L.src]; if (a && a.h > 16) L.scale = Math.max(1, Math.round((L.scale || 1) * 16 / a.h)); }
    try { res = root.PixelForge.render(spec, { assets }); }
    catch (e) { console.warn('Cutscene render failed', e); done(); return false; }

    const wrap = document.createElement('div');
    wrap.className = 'cutscene';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-label', opts.label || 'Cutscene');
    wrap.innerHTML = '<canvas class="cutscene-canvas"></canvas><div class="cutscene-skip">Tap to skip ▸</div>';
    const cv = wrap.querySelector('canvas');
    cv.width = res.w; cv.height = res.h;
    const g = cv.getContext('2d');
    document.body.appendChild(wrap);

    // Faster battle pace plays cutscenes faster too, capped so ×4 stays readable.
    const fps = res.fps * Math.min(2, Math.max(1, opts.speed || 1));
    const t0 = performance.now();
    let raf = 0, finished = false, last = -1;
    const finish = () => {
      if (finished) return;
      finished = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKey, true);
      res = null;
      wrap.classList.add('out');
      const drop = () => { cv.width = cv.height = 0; wrap.remove(); };
      if (root.matchMedia?.('(prefers-reduced-motion: reduce)').matches) drop();
      else setTimeout(drop, 180);
      active = null;
      done();
    };
    const onKey = e => { e.preventDefault(); e.stopPropagation(); finish(); };
    wrap.addEventListener('pointerdown', e => { e.preventDefault(); finish(); });
    window.addEventListener('keydown', onKey, true);
    const tick = now => {
      // rAF timestamps are the frame's start time, which can precede t0 by a few ms
      const f = Math.max(0, Math.floor((now - t0) / 1000 * fps));
      if (f >= res.n) return finish();
      if (f !== last) { g.putImageData(new ImageData(res.frames[f], res.w, res.h), 0, 0); last = f; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    active = { finish };
    return true;
  }

  root.AVCutscenePlayer = { play, spritePixels, skip: () => active && active.finish() };
})(typeof window !== 'undefined' ? window : globalThis);
