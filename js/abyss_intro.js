/* The Abyss — full-screen animated intro film (presentation only).
 * Plunges down the 3 strata (Ruin Shaft -> Crystal Cavern with forked lightning -> Rift Core where the
 * colossal eldritch leviathan opens its eyes -> Abyss Rift summoning three champion portals).
 * Godot: a CanvasLayer intro scene with AnimationPlayer, GPUParticles2D and AudioStreamPlayer cues.
 */
(function (root) {
  'use strict';

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = k => k * k * (3 - 2 * k);
  const hash01 = (seed, n) => {
    let x = Math.imul((seed ^ (n * 0x9E3779B9)) >>> 0, 0x85EBCA6B) >>> 0;
    x = Math.imul(x ^ (x >>> 13), 0xC2B2AE35) >>> 0;
    return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
  };

  const DURATION = 7.4;
  const CUES = [
    [0.05, 'rumble'],
    [0.45, 'whoosh'],
    [2.15, 'thunder'],
    [3.10, 'shatter'],
    [4.15, 'roar'],
    [4.75, 'thunder'],
    [5.85, 'resolve'],
    [6.35, 'summon'],
  ];
  const CAPTIONS = [
    [0.35, 2.05, '', 'THE ABYSS'],
    [2.25, 4.05, null, 'Twelve floors below the world.'],
    [4.20, 5.80, null, 'Choose one champion. No turning back.'],
    [5.90, 7.15, '', 'THREE CHAMPIONS AWAIT'],
  ];
  const RESUME_CAPTIONS = [
    [0.35, 2.05, '', 'THE ABYSS'],
    [2.25, 4.05, null, 'Twelve floors below the world.'],
    [4.20, 5.80, null, 'The depths wait where you left off.'],
    [5.90, 7.15, '', 'BACK INTO THE ABYSS'],
  ];

  function drawBolt(g, x1, y1, x2, y2, glow, core, alpha, seed) {
    if (alpha <= 0.02) return;
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len, segs = 8;
    const pts = [{ x: x1, y: y1 }];
    for (let i = 1; i < segs; i++) {
      const t = i / segs, j = (hash01(seed, i * 17) - 0.5) * len * 0.26;
      pts.push({ x: x1 + dx * t + nx * j, y: y1 + dy * t + ny * j });
    }
    pts.push({ x: x2, y: y2 });
    const trace = arr => { g.beginPath(); g.moveTo(arr[0].x, arr[0].y); for (let i = 1; i < arr.length; i++) g.lineTo(arr[i].x, arr[i].y); g.stroke(); };
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    g.globalAlpha = alpha * 0.4; g.strokeStyle = glow; g.lineWidth = 12; trace(pts);
    g.globalAlpha = alpha * 0.9; g.strokeStyle = glow; g.lineWidth = 5; trace(pts);
    g.globalAlpha = alpha; g.strokeStyle = core; g.lineWidth = 2.2; trace(pts);
    for (let b = 0; b < 2; b++) {
      const p0 = pts[2 + b * 3], side = b ? 1 : -1, fl = len * 0.26, ang = Math.atan2(dy, dx) + side * 0.58;
      const p1 = { x: p0.x + Math.cos(ang) * fl * 0.55, y: p0.y + Math.sin(ang) * fl * 0.55 };
      const p2 = { x: p0.x + Math.cos(ang) * fl, y: p0.y + Math.sin(ang) * fl };
      g.globalAlpha = alpha * 0.78; g.strokeStyle = glow; g.lineWidth = 3; trace([p0, p1, p2]);
      g.globalAlpha = alpha * 0.92; g.strokeStyle = core; g.lineWidth = 1.3; trace([p0, p1, p2]);
    }
    g.restore();
  }

  function paintIntro(canvas, t, calm, seed, previewSize) {
    const rect = previewSize || canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = Math.min(2, root.devicePixelRatio || 1);
    const w = Math.round(rect.width), h = Math.round(rect.height);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const g = canvas.getContext('2d');
    g.save();
    g.scale(dpr, dpr);

    // Subtle impact screen shake during lightning and rift tear
    let shake = 0;
    if (!calm) {
      if (t > 2.15 && t < 2.65) shake = (1 - (t - 2.15) / 0.5) * 7;
      else if (t > 4.75 && t < 5.25) shake = (1 - (t - 4.75) / 0.5) * 8;
      else if (t > 5.85 && t < 6.45) shake = (1 - (t - 5.85) / 0.6) * 6;
    }
    if (shake > 0.2) g.translate(Math.sin(t * 73) * shake, Math.cos(t * 61) * shake);

    const depth = clamp(t / 5.4, 0, 1); // 0 = Ruin Shaft, 0.45 = Crystal Cavern, 0.85+ = Rift Core
    const cx = w * 0.5, cy = h * 0.5;
    const INK = '#2a0f4a';

    // 1. Dynamic plunging sky gradient transitioning across all 3 strata
    const bg = g.createLinearGradient(0, 0, 0, h);
    if (depth < 0.4) {
      const k = depth / 0.4;
      bg.addColorStop(0, k < 0.5 ? '#ffdf78' : '#b26ad8');
      bg.addColorStop(0.5, k < 0.5 ? '#e88b76' : '#58249e');
      bg.addColorStop(1, '#2d1162');
    } else if (depth < 0.78) {
      bg.addColorStop(0, '#5a26a3');
      bg.addColorStop(0.55, '#2b1063');
      bg.addColorStop(1, '#12052c');
    } else {
      bg.addColorStop(0, '#1e0842');
      bg.addColorStop(0.5, '#3b0c68');
      bg.addColorStop(1, '#080116');
    }
    g.fillStyle = bg;
    g.fillRect(-12, -12, w + 24, h + 24);

    // 2. Act 1 volumetric sunbeams fading as we plunge deeper
    if (t < 2.6) {
      const a = clamp(1 - (t - 1.4) / 1.2, 0, 1);
      g.save(); g.globalCompositeOperation = 'screen';
      for (let i = 0; i < 3; i++) {
        const x0 = w * (0.14 + i * 0.28) + Math.sin(t * 1.4 + i) * 14;
        const beam = g.createLinearGradient(0, 0, 0, h * 0.75);
        beam.addColorStop(0, `rgba(255, 248, 196, ${0.55 * a})`);
        beam.addColorStop(1, 'rgba(255, 224, 102, 0)');
        g.fillStyle = beam;
        g.beginPath();
        g.moveTo(x0, 0); g.lineTo(x0 + w * 0.18, 0);
        g.lineTo(x0 + w * 0.32, h * 0.8); g.lineTo(x0 - w * 0.08, h * 0.8);
        g.closePath(); g.fill();
      }
      g.restore();
    }

    // 3. Cosmic starfield & vertical plunge speed lines
    const scrollY = (t * 420) % h;
    if (depth > 0.25) {
      const sa = clamp((depth - 0.25) / 0.35, 0, 1);
      for (let s = 0; s < 55; s++) {
        const sx = hash01(seed, 100 + s) * w;
        const sy = (hash01(seed, 200 + s) * h - t * (90 + (s % 4) * 55) % h + h * 10) % h;
        g.fillStyle = s % 4 === 0 ? `rgba(255,224,102,${sa})` : s % 3 === 0 ? `rgba(110,245,255,${sa})` : `rgba(255,214,248,${sa})`;
        g.beginPath(); g.arc(sx, sy, 1.2 + (s % 3) * 0.7, 0, Math.PI * 2); g.fill();
      }
    }
    // Vertical plunge motion streaks
    if (t < 5.6 && !calm) {
      const la = t < 4.5 ? 0.32 : clamp(1 - (t - 4.5) / 1.1, 0, 1) * 0.32;
      g.strokeStyle = depth < 0.4 ? `rgba(255, 240, 180, ${la})` : depth < 0.78 ? `rgba(110, 245, 255, ${la})` : `rgba(255, 110, 210, ${la})`;
      g.lineWidth = 2;
      for (let i = 0; i < 16; i++) {
        const lx = w * (0.14 + hash01(seed, 300 + i) * 0.72);
        const ly = (hash01(seed, 350 + i) * h - scrollY * (1.2 + (i % 3) * 0.4) + h * 4) % h;
        g.beginPath(); g.moveTo(lx, ly); g.lineTo(lx, ly + 28 + (i % 3) * 22); g.stroke();
      }
    }

    // 4. Act 3 (3.9s - 6.3s): Colossal Eldritch Leviathan Shadow rising & snapping its 5 eyes open!
    if (t > 3.7 && t < 6.45) {
      const eIn = ease(clamp((t - 3.7) / 0.85, 0, 1));
      const eOut = clamp(1 - (t - 5.75) / 0.7, 0, 1);
      const fade = eIn * eOut;
      const S = Math.min(w * 0.36, h * 0.24);
      const ey = cy + (1 - eIn) * h * 0.28;
      const rimLit = (t > 4.75 && t < 5.3) ? 0.95 : 0.38;

      g.save();
      g.translate(cx, ey);
      const veil = g.createRadialGradient(0, 0, S * 0.2, 0, 0, S * 2.2);
      veil.addColorStop(0, `rgba(6, 1, 18, ${0.78 * fade})`);
      veil.addColorStop(1, 'rgba(6, 1, 18, 0)');
      g.fillStyle = veil; g.beginPath(); g.arc(0, 0, S * 2.2, 0, Math.PI * 2); g.fill();

      g.fillStyle = `rgba(9, 2, 24, ${0.9 * fade})`;
      g.strokeStyle = `rgba(255, 98, 206, ${rimLit * fade})`;
      g.lineWidth = rimLit > 0.6 ? 3 : 1.6;
      // 7 writhing tentacles
      for (let k = 0; k < 7; k++) {
        const frac = (k - 3) / 3, bx = frac * S * 0.7, by = S * 0.22, tl = S * 1.45;
        const w1 = Math.sin(t * 3.4 + k * 1.2) * S * 0.28, w2 = Math.cos(t * 2.7 + k) * S * 0.36;
        const thick = S * (0.14 - Math.abs(frac) * 0.03);
        g.beginPath();
        g.moveTo(bx - thick, by);
        g.bezierCurveTo(bx + frac * S * 0.3 + w1 - thick * 0.6, by + tl * 0.45, bx + frac * S * 0.6 - w1 * 0.6 - thick * 0.25, by + tl * 0.8, bx + frac * S * 0.75 + w2, by + tl);
        g.bezierCurveTo(bx + frac * S * 0.6 - w1 * 0.6 + thick * 0.25, by + tl * 0.8, bx + frac * S * 0.3 + w1 + thick * 0.6, by + tl * 0.45, bx + thick, by);
        g.closePath(); g.fill(); if (rimLit > 0.6 || k % 3 === 0) g.stroke();
      }
      // Crown horns
      for (const side of [-1, 1]) {
        g.beginPath();
        g.moveTo(side * S * 0.55, -S * 0.12);
        g.quadraticCurveTo(side * S * 1.15, -S * 0.55, side * S * 0.94, -S * 1.15);
        g.quadraticCurveTo(side * S * 0.76, -S * 0.62, side * S * 0.3, -S * 0.54);
        g.closePath(); g.fill(); g.stroke();
      }
      // Mantle
      g.beginPath();
      g.moveTo(-S * 0.75, S * 0.26);
      g.bezierCurveTo(-S * 0.92, -S * 0.36, -S * 0.54, -S * 0.94, 0, -S * 0.98);
      g.bezierCurveTo(S * 0.54, -S * 0.94, S * 0.92, -S * 0.36, S * 0.75, S * 0.26);
      g.quadraticCurveTo(0, S * 0.52, -S * 0.75, S * 0.26);
      g.closePath(); g.fill(); g.stroke();

      // 5 glowing vertical-slit eyes snapping open in sequence!
      const eyes = [
        [0, -S * 0.16, S * 0.2, S * 0.115, 4.18],
        [-S * 0.35, 0, S * 0.11, S * 0.065, 4.35],
        [S * 0.35, 0, S * 0.11, S * 0.065, 4.42],
        [-S * 0.22, -S * 0.42, S * 0.08, S * 0.05, 4.52],
        [S * 0.22, -S * 0.42, S * 0.08, S * 0.05, 4.58],
      ];
      for (let i = 0; i < eyes.length; i++) {
        const [ox, oy, rx, ry, openAt] = eyes[i];
        const open = ease(clamp((t - openAt) / 0.26, 0, 1));
        if (open <= 0.02) continue;
        const eg = g.createRadialGradient(ox, oy, 1, ox, oy, rx * 2.4);
        eg.addColorStop(0, i === 0 ? `rgba(255, 224, 102, ${0.85 * fade * open})` : `rgba(255, 79, 167, ${0.78 * fade * open})`);
        eg.addColorStop(1, 'rgba(255, 79, 167, 0)');
        g.fillStyle = eg; g.beginPath(); g.arc(ox, oy, rx * 2.4, 0, Math.PI * 2); g.fill();
        g.fillStyle = i === 0 ? `rgba(255, 236, 130, ${fade})` : `rgba(255, 110, 210, ${fade})`;
        g.beginPath(); g.ellipse(ox, oy, rx, Math.max(1, ry * open), 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = `rgba(16, 4, 38, ${fade})`;
        g.beginPath(); g.ellipse(ox, oy, Math.max(1.4, rx * 0.19), Math.max(1, ry * open * 0.9), 0, 0, Math.PI * 2); g.fill();
      }
      g.restore();
    }

    // 5. Scrolling inked cliff walls + rushing torches (Act 1) and glowing crystal spires (Act 2)
    const wallW = w * 0.13;
    const wallCol = depth < 0.4 ? '#b8765a' : depth < 0.78 ? '#4c2586' : '#1b083b';
    for (const side of [-1, 1]) {
      g.beginPath();
      const xEdge = side < 0 ? -12 : w + 12;
      g.moveTo(xEdge, -12);
      const step = h / 8;
      const off = (t * 280) % step;
      for (let i = -1; i <= 9; i++) {
        const y = i * step - off;
        const jag = wallW * (0.65 + hash01(seed, 500 + side * 40 + ((i + Math.floor(t * 280 / step)) & 31)) * 0.65);
        g.lineTo(side < 0 ? jag : w - jag, y);
      }
      g.lineTo(xEdge, h + 12); g.closePath();
      g.fillStyle = wallCol; g.fill();
      g.strokeStyle = INK; g.lineWidth = 3.5; g.stroke();
    }
    // Crystal spires rushing past during Act 2
    if (t > 1.7 && t < 4.8) {
      const ca = clamp(Math.min((t - 1.7) / 0.4, (4.8 - t) / 0.5), 0, 1);
      g.save(); g.globalAlpha = ca;
      for (let k = 0; k < 6; k++) {
        const side = k % 2 ? 1 : -1;
        const cyPos = ((k * 170 - t * 340) % (h + 120) + (h + 120)) % (h + 120) - 60;
        const cxPos = side < 0 ? wallW * 0.85 : w - wallW * 0.85;
        g.save(); g.translate(cxPos, cyPos); g.rotate(side < 0 ? Math.PI * 0.46 : -Math.PI * 0.46);
        g.fillStyle = k % 3 === 0 ? '#ff5db8' : '#4ce9ff';
        g.strokeStyle = INK; g.lineWidth = 2.5;
        g.beginPath(); g.moveTo(-10, 0); g.lineTo(-6, -26); g.lineTo(0, -38); g.lineTo(8, -22); g.lineTo(10, 0); g.closePath();
        g.fill(); g.stroke();
        g.restore();
      }
      g.restore();
    }
    // Scattering cave bats in Act 1
    if (t > 0.4 && t < 2.2) {
      for (let b = 0; b < 5; b++) {
        const p = clamp((t - 0.4 - b * 0.1) / 1.4, 0, 1);
        if (p <= 0 || p >= 1) continue;
        const bx = w * (0.18 + b * 0.16) + Math.sin(p * 8 + b) * 28;
        const by = h * (0.85 - p * 1.05);
        const flap = Math.sin(t * 24 + b * 2) * 6;
        g.fillStyle = '#1b0734';
        g.beginPath();
        g.moveTo(bx, by); g.quadraticCurveTo(bx - 7, by - 5 - flap, bx - 14, by + flap * 0.5);
        g.quadraticCurveTo(bx - 5, by + 3, bx, by + 3.5);
        g.quadraticCurveTo(bx + 5, by + 3, bx + 14, by + flap * 0.5);
        g.quadraticCurveTo(bx + 7, by - 5 - flap, bx, by); g.fill();
        g.fillStyle = '#ffe066'; g.fillRect(bx - 2.5, by - 1, 2, 2); g.fillRect(bx + 0.8, by - 1, 2, 2);
      }
    }

    // 6. Dramatic forked lightning strikes (Act 2 cyan + Act 3 twin magenta/gold)
    if (!calm && t > 2.15 && t < 2.8) {
      const u = (t - 2.15) / 0.65;
      const env = u < 0.2 ? u / 0.2 : u < 0.36 ? 0.35 : u < 0.55 ? 1 : Math.max(0, 1 - (u - 0.55) / 0.45);
      g.fillStyle = `rgba(120, 246, 255, ${env * 0.2})`; g.fillRect(0, 0, w, h);
      drawBolt(g, w * 0.08, h * 0.34, w * 0.92, h * 0.58, '#4ce9ff', '#ffffff', env, seed + 17);
    }
    if (!calm && t > 4.75 && t < 5.4) {
      const u = (t - 4.75) / 0.65;
      const env = u < 0.2 ? u / 0.2 : u < 0.36 ? 0.35 : u < 0.55 ? 1 : Math.max(0, 1 - (u - 0.55) / 0.45);
      g.fillStyle = `rgba(255, 118, 214, ${env * 0.22})`; g.fillRect(0, 0, w, h);
      drawBolt(g, cx, cy, w * 0.06, h * 0.22, '#ff4fa7', '#fff8d6', env, seed + 53);
      drawBolt(g, cx, cy, w * 0.94, h * 0.72, '#ffe066', '#ffffff', env * 0.95, seed + 89);
    }

    // 7. Act 4 (5.65s - 7.4s): Cosmic Abyss Rift tears open & summons 3 glowing champion portals!
    if (t > 5.65) {
      const p = clamp((t - 5.65) / 1.45, 0, 1);
      const rr = Math.min(w, h) * 0.26 * ease(Math.min(1, p * 1.4));
      g.save();
      g.translate(cx, cy);
      const aura = g.createRadialGradient(0, 0, 4, 0, 0, rr * 2.2);
      aura.addColorStop(0, 'rgba(255, 232, 128, 0.9)');
      aura.addColorStop(0.45, 'rgba(255, 79, 167, 0.6)');
      aura.addColorStop(1, 'rgba(139, 70, 255, 0)');
      g.fillStyle = aura; g.beginPath(); g.arc(0, 0, rr * 2.2, 0, Math.PI * 2); g.fill();
      // Rotating starburst rift
      g.rotate(t * 1.4);
      g.beginPath();
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2, r = rr * (i % 2 ? 0.52 : 1.0);
        if (i === 0) g.moveTo(Math.cos(a) * r, Math.sin(a) * r); else g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      g.closePath();
      g.fillStyle = '#0c0324'; g.fill();
      g.strokeStyle = '#ff6bc8'; g.lineWidth = 3.5; g.stroke();
      g.restore();

      // 3 radiant summoning beams + 3 champion portals (Gold, Cyan, Pink)
      const spread = ease(clamp((p - 0.18) / 0.62, 0, 1));
      if (spread > 0.01) {
        const cols = ['#ffe066', '#4ce9ff', '#ff4fa7'];
        const targets = [
          [cx - Math.min(w * 0.28, 120) * spread, cy + Math.min(h * 0.14, 70) * spread],
          [cx, cy - Math.min(h * 0.22, 115) * spread],
          [cx + Math.min(w * 0.28, 120) * spread, cy + Math.min(h * 0.14, 70) * spread],
        ];
        for (let i = 0; i < 3; i++) {
          const [tx, ty] = targets[i];
          g.save();
          g.strokeStyle = cols[i]; g.lineWidth = 5 * spread; g.globalAlpha = 0.85;
          g.beginPath(); g.moveTo(cx, cy); g.lineTo(tx, ty); g.stroke();
          const pr = Math.min(w, h) * 0.095 * spread;
          const pg = g.createRadialGradient(tx, ty, 2, tx, ty, pr * 1.9);
          pg.addColorStop(0, '#fff'); pg.addColorStop(0.5, cols[i]); pg.addColorStop(1, 'rgba(0,0,0,0)');
          g.fillStyle = pg; g.beginPath(); g.arc(tx, ty, pr * 1.9, 0, Math.PI * 2); g.fill();
          g.strokeStyle = '#fff'; g.lineWidth = 2.5;
          g.beginPath(); g.arc(tx, ty, pr, 0, Math.PI * 2); g.stroke();
          g.restore();
        }
      }
      // Final white-gold crescendo flash into the 3-choice draft
      if (t > 6.85) {
        const fa = clamp((t - 6.85) / 0.45, 0, 1);
        g.fillStyle = `rgba(255, 248, 220, ${fa * 0.92})`;
        g.fillRect(0, 0, w, h);
      }
    }

    g.restore();
  }

  /** Play the full-screen Abyss descent intro film, then call `done()`. */
  function play(done, opts) {
    const o = opts || {};
    // Mirror New Game's AVIntro test hook so browser tests that set window.AVIntro = null skip cleanly unless forced.
    if (!o.force && root.AVIntro === null) { done(); return { close() {} }; }
    const calm = root.matchMedia?.('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.fx === 'calm';
    const dur = calm ? 1.8 : DURATION;
    const seed = (o.seed || 42) >>> 0;

    const cover = document.createElement('div');
    cover.className = 'cine abyss-intro';
    cover.setAttribute('role', 'dialog');
    cover.setAttribute('aria-label', 'The Abyss intro');
    cover.innerHTML = '<canvas class="abyss-intro-canvas" aria-hidden="true"></canvas><i class="cine-bar"></i><i class="cine-bar low"></i><p class="cine-cap" aria-live="polite"></p><button type="button" class="xskip">Skip ▸▸</button>';
    document.body.append(cover);

    const canvas = cover.querySelector('.abyss-intro-canvas');
    const cap = cover.querySelector('.cine-cap');
    const skipBtn = cover.querySelector('.xskip');
    let raf = 0, over = false, cueIdx = 0, lastCap = null;
    const start = performance.now();

    const finish = () => {
      if (over) return;
      over = true;
      if (raf) cancelAnimationFrame(raf);
      root.removeEventListener('keydown', onKey, true);
      cover.classList.add('gone');
      done();
      setTimeout(() => cover.remove(), 360);
    };
    const onKey = e => {
      e.stopImmediatePropagation();
      if (['Escape', 'Enter', ' '].includes(e.key)) { e.preventDefault(); if (!e.repeat) finish(); }
    };
    root.addEventListener('keydown', onKey, true);
    skipBtn.addEventListener('click', finish);

    const tick = now => {
      if (over) return;
      const t = Math.max(0, (now - start) / 1000);
      while (!calm && CUES[cueIdx] && CUES[cueIdx][0] <= t) {
        root.AVAudio?.sfx?.(CUES[cueIdx++][1]);
      }
      const caps = o.resuming ? RESUME_CAPTIONS : CAPTIONS;
      const line = calm
        ? [0, 1.8, '', 'THE ABYSS']
        : caps.find(c => t >= c[0] && t < c[1]) || null;
      if (line !== lastCap) {
        lastCap = line;
        cap.classList.toggle('on', !!line);
        if (line) {
          cap.classList.toggle('place', line[2] === '');
          cap.classList.toggle('tell', line[2] === null);
          cap.textContent = line[3];
        }
      }
      paintIntro(canvas, calm ? 4.9 : t, calm, seed);
      if (t >= dur) return finish();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return {
      close() {
        if (over) return;
        over = true;
        if (raf) cancelAnimationFrame(raf);
        root.removeEventListener('keydown', onKey, true);
        cover.remove();
      },
    };
  }

  root.AVAbyssIntro = { play, DURATION, paintIntro };
})(typeof window !== 'undefined' ? window : globalThis);
