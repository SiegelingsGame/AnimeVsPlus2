/* Hands on a map (presentation only): drag, pinch, double-tap and mouse wheel on one element, for the big map (js/explore.js) and the
 * sea chart (js/sea_chart_view.js).
 *   AVMapHand.attach(el, { pan(dx, dy), zoom(factor, x, y), end() })   pixels on the screen; x, y = the point that stays put
 *   AVMapHand.zoomed(cam, sheet, factor, fx, fy, least) and hold(cam, sheet)   the sums, without a screen, so they run in Node
 * A camera is { x, y, w, h }: the part of a sheet that fills the view, in the sheet's own units.
 * Godot: InputEventScreenDrag and InputEventMagnifyGesture on a Camera2D with limits. */
(function (root) {
  'use strict';
  const SLOP = 8, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  /** Keep a camera on its sheet { w, h }. */
  function hold(cam, sheet) { cam.x = clamp(cam.x, 0, Math.max(0, sheet.w - cam.w)); cam.y = clamp(cam.y, 0, Math.max(0, sheet.h - cam.h)); return cam; }
  /** Zoom by `factor` (over 1 = closer) round the point (fx, fy), as shares of the view. `least` = the narrowest view. The shape stays. */
  function zoomed(cam, sheet, factor, fx, fy, least) {
    const shape = cam.h / cam.w, most = Math.min(sheet.w, sheet.h / shape), w = clamp(cam.w / factor, Math.min(least, most), most), h = w * shape;
    cam.x += (cam.w - w) * fx; cam.y += (cam.h - h) * fy; cam.w = w; cam.h = h; return hold(cam, sheet);
  }
  function attach(el, on) {
    const down = new Map(); let moved = false, wheel = null, last = null, was = null, due = 0;
    const mid = () => { const p = [...down.values()], x = p.reduce((a, q) => a + q.x, 0) / p.length, y = p.reduce((a, q) => a + q.y, 0) / p.length; return { x, y, far: p.length > 1 ? Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) : 0 }; };
    // Two fingers report one after the other: both are read once a frame, or the map would drift between them.
    const flush = () => {
      cancelAnimationFrame(due); due = 0; if (!was || !down.size) return; const now = mid(), old = was; was = now;
      if (old.far > 12 && now.far > 12 && now.far !== old.far) on.zoom(now.far / old.far, old.x, old.y);
      if (now.x !== old.x || now.y !== old.y) on.pan(now.x - old.x, now.y - old.y);
    };
    el.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse' && e.button) return;
      if (!down.size) moved = false;
      if (down.size > 1) return; // two fingers are enough
      flush(); down.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY }); was = mid();
    });
    el.addEventListener('pointermove', e => {
      const p = down.get(e.pointerId); if (!p) return;
      p.x = e.clientX; p.y = e.clientY;
      if (!moved) {
        if (down.size < 2 && Math.hypot(p.x - p.x0, p.y - p.y0) < SLOP) return;
        moved = true; // only now: capturing at once would take the tap away from a pin
        for (const id of down.keys()) try { el.setPointerCapture(id); } catch { /* the finger is already gone */ }
      }
      due ||= requestAnimationFrame(flush);
    });
    const up = e => {
      if (!down.has(e.pointerId)) return;
      if (moved) flush(); down.delete(e.pointerId); if (down.size) { was = mid(); return; }
      if (moved) { last = null; return on.end(); }
      if (e.type !== 'pointerup' || e.target.closest?.('button, [data-tap]')) return;
      const near = last && e.timeStamp - last.t < 320 && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 30;
      if (near) { last = null; moved = true; on.zoom(2, e.clientX, e.clientY); on.end(); } else last = { t: e.timeStamp, x: e.clientX, y: e.clientY };
    };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    // letting go after a drag is not a tap on what lies under the finger
    el.addEventListener('click', e => { if (moved) { moved = false; e.stopPropagation(); e.preventDefault(); } }, true);
    el.addEventListener('wheel', e => { e.preventDefault(); on.zoom(Math.exp(-clamp(e.deltaY * (e.deltaMode ? 30 : 1), -120, 120) * (e.ctrlKey ? 0.01 : 0.0025)), e.clientX, e.clientY); clearTimeout(wheel); wheel = setTimeout(on.end, 160); }, { passive: false });
  }
  root.AVMapHand = { attach, zoomed, hold };
})(typeof window !== 'undefined' ? window : globalThis);
