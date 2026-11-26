/* ANIME VS+ — battle cutscene templates (pure data builders, no DOM).
 * Each function returns a PixelForge spec (pixelforge/core.js renders it) for a 160x90 anime-style
 * cut-in, personalised with the fighter's sprite, the move/boss name and the element's colours.
 * Sprites are referenced as image layers with src 'sprite:<atlas key>'; the player (js/cutscene.js)
 * supplies their pixels, so these builders stay engine-agnostic and run in Node.
 * Godot: the same specs bake to frame sequences (node pixelforge/cli.js --spec) or a port of
 * pixelforge/core.js renders them at runtime; play them on a CanvasLayer over the battle.
 */
(function (root) {
  'use strict';
  const W = 160, H = 90;
  const ft = (from, to, ease, start, end) => ({ from, to, ease, start, end });
  const k = (keys, ease) => ({ keys, ease });

  // Six-step ramp (dark -> bright) built around one element colour.
  function rampFor(hex) {
    const c = [1, 3, 5].map(i => parseInt(String(hex || '#ffffff').slice(i, i + 2), 16) || 0);
    const mix = (t, to) => '#' + c.map(v => Math.round(v + (to - v) * t).toString(16).padStart(2, '0')).join('');
    return [mix(0.82, 0), mix(0.58, 0), mix(0.28, 0), mix(0, 0), mix(0.45, 255), mix(0.82, 255)];
  }
  // The built-in 3x5 font covers A-Z, 0-9 and a little punctuation.
  function clean(text) { return String(text || '').toUpperCase().replace(/&/g, '+').replace(/[^A-Z0-9 !?.,\-+:'/]/g, '').replace(/\s+/g, ' ').trim(); }
  // Pick the largest scale that fits `room` px and keep the line inside the frame.
  function fit(text, cx, room) {
    let scale = 3;
    while (scale > 1 && text.length * 4 * scale - scale > room) scale--;
    const w = text.length * 4 * scale - scale;
    return { scale, x: Math.max(w / 2 + 3, Math.min(W - 3 - w / 2, cx)) };
  }

  // Up to two lines at the biggest scale that fits: long move names wrap instead of shrinking to 1x.
  function lines(text, cx, room) {
    const one = fit(text, cx, room);
    if (one.scale >= 2 || text.indexOf(' ') < 0) return [Object.assign({ text }, one)];
    const words = text.split(' ');
    let best = null;
    for (let i = 1; i < words.length; i++) {
      const a = words.slice(0, i).join(' '), b = words.slice(i).join(' '), sa = fit(a, cx, room), sb = fit(b, cx, room), sc = Math.min(sa.scale, sb.scale);
      if (!best || sc > best.sc || (sc === best.sc && Math.abs(a.length - b.length) < best.diff)) best = { sc, diff: Math.abs(a.length - b.length), a, b };
    }
    return [best.a, best.b].map(t => { const f = fit(t, cx, room); return { text: t, scale: best.sc, x: Math.max((t.length * 4 * best.sc - best.sc) / 2 + 3, Math.min(W - 3 - (t.length * 4 * best.sc - best.sc) / 2, cx)) }; });
  }

  /** Ultimate cut-in. o: { name, color, sprite, side: 'party'|'enemy', fighter } */
  function ultimate(o) {
    const r = rampFor(o.color), dir = o.side === 'enemy' ? -1 : 1, name = clean(o.name) || 'ULTIMATE';
    const spriteX = dir > 0 ? 40 : 120, textCx = dir > 0 ? 106 : 54, title = lines(name, textCx, 96);
    const lineH = title[0].scale * 5 + 3, top = 44 - (title.length * lineH) / 2;
    const sub = clean(o.fighter ? `${o.fighter} - ULTIMATE` : 'ULTIMATE');
    return {
      w: W, h: H, frames: 30, fps: 15, seed: 61, shake: k([[0, 0], [0.68, 0], [0.7, 4], [0.85, 1], [1, 0]]),
      layers: [
        { type: 'bg', top: r[0], bottom: r[1], bands: 6 },
        { type: 'speedlines', x: spriteX, y: 48, count: 60, inner: 30, length: 80, ramp: r, bright: 0.65 },
        { type: 'cutin', end: 0.68, y: 50, height: k([[0, 0], [0.14, 44], [0.86, 44], [1, 0]], 'outCubic'), angle: -9 * dir, ramp: [r[2], r[3], r[4], r[5]], bright: 0.42, scroll: 90 * dir },
        { type: 'image', end: 0.68, src: 'sprite:' + o.sprite, x: spriteX, y: 82, scale: 4, flipX: dir < 0 ? 1 : 0, slide: ft(-100 * dir, 0, 'outCubic', 0, 0.22), whiten: k([[0, 0.9], [0.2, 0], [1, 0]]) },
        ...title.map((l, i) => ({ type: 'text', start: 0.16 + i * 0.06, end: 0.68, text: l.text, x: l.x, y: top + i * lineH + l.scale * 2.5, scale: l.scale, color: r[5], outline: r[0], reveal: ft(0, 1, 'linear', 0, 0.4) })),
        { type: 'text', start: 0.3, end: 0.68, text: sub, x: fit(sub, textCx, 100).x, y: top + title.length * lineH + 3, scale: 1, color: r[4], outline: r[0], reveal: ft(0, 1, 'linear', 0, 0.35) },
        { type: 'invert', start: 0.68, end: 0.72 },
        { type: 'slash', start: 0.72, x: 80, y: 48, radius: 46, angle: -30 * dir, arc: 210, thickness: 16, squash: 0.5, tilt: -14 * dir, flip: dir > 0 ? 'cw' : 'ccw', ramp: r, progress: ft(0, 1.8, 'outCubic') },
        { type: 'rays', start: 0.74, x: 80, y: 48, count: 14, length: k([[0, 6], [0.3, 70], [1, 80]], 'outQuad'), inner: k([[0, 0], [0.5, 10], [1, 60]]), width: 6, ramp: r },
        { type: 'particles', start: 0.74, x: 80, y: 48, count: 50, spawn: 0.2, life: 0.8, speed: 140, size: 1.6, shape: 'spark', ramp: r },
        { type: 'flash', start: 0.66, end: 0.8, color: r[5], amount: k([[0, 1], [1, 0]]) },
        { type: 'letterbox', size: k([[0, 0], [0.08, 9], [0.92, 9], [1, 0]], 'outCubic') }
      ], post: []
    };
  }

  /** Boss reveal. o: { name, title, color, sprite } */
  function bossIntro(o) {
    const r = rampFor(o.color), name = clean(o.name) || 'BOSS', title = clean(o.title), big = fit(name, 80, 150);
    big.scale = Math.min(big.scale, 2); big.x = fit(name.slice(0, Math.floor(150 / 8)), 80, 150).x;
    return {
      w: W, h: H, frames: 40, fps: 14, seed: 62,
      layers: [
        { type: 'bg', mode: 'radial', top: r[1], bottom: '#06040c', x: 80, y: 62, bands: 7 },
        { type: 'flame', x: 80, y: 84, width: 36, height: k([[0, 0], [0.4, 70], [1, 76]], 'outQuad'), ramp: r, turbulence: 1.1, gain: 0.9 },
        { type: 'image', end: 0.47, src: 'sprite:' + o.sprite, x: 80, y: 86, scale: 3, silhouette: '#05030a' },
        { type: 'image', start: 0.45, src: 'sprite:' + o.sprite, x: 80, y: 86, scale: 3, whiten: k([[0, 1], [0.25, 0], [1, 0]]) },
        { type: 'particles', x: 80, y: 84, count: 40, spawn: 1, life: 0.5, angle: -90, spread: 40, speed: 90, areaX: 40, size: 1, ramp: r },
        { type: 'flash', start: 0.43, end: 0.55, color: r[5], amount: k([[0, 1], [1, 0]]) },
        { type: 'text', start: 0.08, text: 'BOSS BATTLE', x: 80, y: 16, scale: 1, color: r[4], outline: '#05030a', reveal: ft(0, 1, 'linear', 0, 0.25) },
        { type: 'text', start: 0.5, text: name, x: big.x, y: 25, scale: big.scale, color: r[5], outline: r[0], reveal: ft(0, 1, 'linear', 0, 0.55) },
        title ? { type: 'text', start: 0.7, text: title, x: fit(title, 80, 150).x, y: 25 + big.scale * 3 + 5, scale: 1, color: '#d8d8e8', outline: '#05030a', reveal: ft(0, 1, 'linear', 0, 0.6) } : null,
        { type: 'letterbox', size: k([[0, 0], [0.12, 12], [1, 12]], 'outCubic') }
      ].filter(Boolean), post: []
    };
  }

  /** Summon. o: { name, color, sprite, summoner } */
  function summon(o) {
    const r = rampFor(o.color || '#6c4cff'), name = clean(o.name) || 'SUMMON', big = fit(name, 80, 150);
    return {
      w: W, h: H, frames: 34, fps: 15, seed: 63,
      layers: [
        { type: 'bg', top: '#0d0f1a', bottom: r[0], bands: 5 },
        { type: 'circle', x: 80, y: 76, radius: ft(0, 52, 'outBack', 0, 0.3), rings: 3, runes: 28, star: 7, starStep: 3, squash: 0.3, ramp: r, bright: 1 },
        { type: 'flame', start: 0.25, x: 80, y: 76, width: 22, height: k([[0, 0], [0.25, 90], [0.75, 90], [1, 0]]), mode: 'pillar', ramp: r, scroll: -5 },
        { type: 'particles', start: 0.25, x: 80, y: 74, count: 50, spawn: 0.8, life: 0.5, angle: -90, spread: 20, speed: 120, areaX: 20, size: 1, shape: 'square', ramp: r },
        { type: 'flash', start: 0.5, end: 0.62, color: r[5] },
        { type: 'image', start: 0.55, src: 'sprite:' + o.sprite, x: 80, y: k([[0, 100], [0.3, 80], [1, 78]], 'outBack'), scale: 3, whiten: k([[0, 1], [0.3, 0], [1, 0]]) },
        { type: 'text', start: 0.6, text: 'SUMMON', x: 80, y: 12, scale: 1, color: r[4], outline: r[0], reveal: ft(0, 1, 'linear', 0, 0.3) },
        { type: 'text', start: 0.66, text: name, x: big.x, y: 25, scale: Math.min(2, big.scale), color: r[5], outline: r[0], reveal: ft(0, 1, 'linear', 0, 0.5), wave: 1 }
      ], post: []
    };
  }

  /** Victory. o: { sprites: [atlas keys], title } */
  function victory(o) {
    const sprites = (o.sprites || []).slice(0, 4), n = sprites.length, gap = 34;
    return {
      w: W, h: H, frames: 32, fps: 14, seed: 64,
      layers: [
        { type: 'bg', mode: 'radial', top: '#3d2405', bottom: '#0d0f1a', x: 80, y: 45, bands: 6 },
        { type: 'rays', x: 80, y: 45, count: 16, length: 120, inner: 18, width: 8, spin: 40, variance: 0.1, ramp: 'gold', bright: 0.6, gain: 0.7 },
        { type: 'particles', x: 80, y: -4, count: 70, spawn: 0.9, life: 0.7, angle: 90, spread: 60, speed: 40, gravity: 80, areaX: 80, size: 1.2, shape: 'square', ramp: 'hero' }
      ].concat(sprites.map((s, i) => ({ type: 'image', start: 0.1 + i * 0.06, src: 'sprite:' + s, x: 80 + (i - (n - 1) / 2) * gap, y: 86, scale: 3, bob: 2, whiten: k([[0, 1], [0.15, 0], [1, 0]]) })))
        .concat([{ type: 'text', text: 'VICTORY!', x: 80, y: 24, scale: 4, color: '#ffd34d', outline: '#3d2405', reveal: ft(0, 1, 'linear', 0, 0.3), wave: 1 }]),
      post: []
    };
  }

  root.AVCutscenes = { rampFor, clean, ultimate, bossIntro, summon, victory };
})(typeof window !== 'undefined' ? window : globalThis);
