/* The Abyss — full-screen animated films (presentation only).
 * 1. play(): entry descent intro (Ruin Shaft -> Crystal Cavern -> Rift Core -> 3 champion portals).
 * 2. playLayerReveal(): Floor 12 completion twist revealing that was only Layer 1 of 8 (98 stops).
 * 3. playFinaleReveal(): Floor 98 fake-out twist unveiling hidden Floor 99 (Random Boon) & Floor 100 (True Final Boss).
 * Godot: CanvasLayer cutscene scenes with AnimationPlayer, GPUParticles2D and AudioStreamPlayer cues.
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
  const LAYER_REVEAL_DURATION = 8.2;
  const FINALE_REVEAL_DURATION = 6.8;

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

  const LAYER_CUES = [
    [0.10, 'coin'],
    [1.15, 'rumble'],
    [1.65, 'shatter'],
    [2.10, 'whoosh'],
    [3.35, 'thunder'],
    [4.55, 'roar'],
    [5.70, 'thunder'],
    [6.95, 'resolve'],
    [7.35, 'summon'],
  ];
  const LAYER_CAPTIONS = [
    [0.15, 1.65, '', 'FLOOR 12 CLEARED'],
    [1.75, 3.35, null, 'That was only the 1st Layer of the Abyss.'],
    [3.45, 5.15, null, 'There are 8 layers total — 94 stops into the dark.'],
    [5.25, 6.85, null, 'The deeper you fall, the less you can see...'],
    [6.95, 8.05, '', 'LAYER 2 · SUNKEN OSSUARY'],
  ];

  const FINALE_CUES = [
    [0.15, 'rumble'],
    [1.75, 'shatter'],
    [2.35, 'roar'],
    [3.60, 'thunder'],
    [4.65, 'resolve'],
    [5.40, 'summon'],
  ];
  const FINALE_CAPTIONS = [
    [0.15, 1.70, null, 'Ninety-four floors... the silence of victory.'],
    [1.80, 3.55, null, 'Wait — another final layer awakens beneath the 8th!'],
    [3.65, 5.15, null, 'Six hidden floors: Bosses, midpoint heals & boons.'],
    [5.20, 6.65, '', 'FINAL LAYER · FLOORS 95–100'],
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

  function sizeCanvas(canvas, previewSize) {
    const rect = previewSize || canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const dpr = Math.min(2, root.devicePixelRatio || 1);
    const w = Math.round(rect.width), h = Math.round(rect.height);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    return { w, h, dpr };
  }

  function paintIntro(canvas, t, calm, seed, previewSize) {
    const dim = sizeCanvas(canvas, previewSize);
    if (!dim) return;
    const { w, h, dpr } = dim;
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
      for (const side of [-1, 1]) {
        g.beginPath();
        g.moveTo(side * S * 0.55, -S * 0.12);
        g.quadraticCurveTo(side * S * 1.15, -S * 0.55, side * S * 0.94, -S * 1.15);
        g.quadraticCurveTo(side * S * 0.76, -S * 0.62, side * S * 0.3, -S * 0.54);
        g.closePath(); g.fill(); g.stroke();
      }
      g.beginPath();
      g.moveTo(-S * 0.75, S * 0.26);
      g.bezierCurveTo(-S * 0.92, -S * 0.36, -S * 0.54, -S * 0.94, 0, -S * 0.98);
      g.bezierCurveTo(S * 0.54, -S * 0.94, S * 0.92, -S * 0.36, S * 0.75, S * 0.26);
      g.quadraticCurveTo(0, S * 0.52, -S * 0.75, S * 0.26);
      g.closePath(); g.fill(); g.stroke();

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

    // 5. Scrolling inked cliff walls + rushing crystal spires & cave bats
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

    // 6. Dramatic forked lightning strikes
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

    // 7. Act 4: Cosmic Abyss Rift tears open & summons 3 glowing champion portals!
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
      if (t > 6.85) {
        const fa = clamp((t - 6.85) / 0.45, 0, 1);
        g.fillStyle = `rgba(255, 248, 220, ${fa * 0.92})`;
        g.fillRect(0, 0, w, h);
      }
    }

    g.restore();
  }

  /** Cutscene 2: Floor 12 Victory shatters -> reveals 8 Abyssal Layers, 98 stops, growing horrors & absolute darkness. */
  function paintLayerReveal(canvas, t, calm, seed) {
    const dim = sizeCanvas(canvas);
    if (!dim) return;
    const { w, h, dpr } = dim;
    const g = canvas.getContext('2d');
    g.save();
    g.scale(dpr, dpr);

    let shake = 0;
    if (!calm) {
      if (t > 1.55 && t < 2.2) shake = (1 - (t - 1.55) / 0.65) * 10;
      else if (t > 4.55 && t < 5.2) shake = (1 - (t - 4.55) / 0.65) * 8;
      else if (t > 6.9 && t < 7.4) shake = (1 - (t - 6.9) / 0.5) * 6;
    }
    if (shake > 0.2) g.translate(Math.sin(t * 79) * shake, Math.cos(t * 67) * shake);

    const cx = w * 0.5, cy = h * 0.48;
    const layerCols = [
      '#ffe066', '#62f5a8', '#ff6338', '#63f3ff',
      '#ff4fb8', '#ffb84d', '#38e8ff', '#ff2e7a',
    ];

    // Act 1 (0 - 1.95s): Golden Floor 12 victory seal that cracks and shatters!
    if (t < 2.05) {
      const shatter = clamp((t - 1.55) / 0.5, 0, 1);
      const bg = g.createRadialGradient(cx, cy, 20, cx, cy, Math.max(w, h) * 0.85);
      bg.addColorStop(0, shatter > 0.3 ? '#3a145c' : '#ffe88a');
      bg.addColorStop(0.55, shatter > 0.3 ? '#1a0630' : '#9c45d8');
      bg.addColorStop(1, '#0c021c');
      g.fillStyle = bg;
      g.fillRect(-16, -16, w + 32, h + 32);

      // Rotating golden victory emblem fracturing apart
      const r = Math.min(w, h) * 0.22;
      g.save();
      g.translate(cx, cy);
      for (let i = 0; i < 8; i++) {
        const a0 = (i / 8) * Math.PI * 2;
        const a1 = ((i + 1) / 8) * Math.PI * 2;
        const mid = (a0 + a1) * 0.5;
        const fly = ease(shatter) * Math.min(w, h) * 0.55;
        g.save();
        g.translate(Math.cos(mid) * fly, Math.sin(mid) * fly);
        g.rotate(shatter * (i % 2 ? 1.4 : -1.4));
        g.globalAlpha = 1 - shatter * 0.85;
        g.fillStyle = i % 2 ? '#ffe066' : '#fff5bf';
        g.strokeStyle = '#2a0f4a';
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(0, 0);
        g.arc(0, 0, r, a0, a1);
        g.closePath();
        g.fill(); g.stroke();
        g.restore();
      }
      // Jagged obsidian cracks crawling across the seal from t=0.95s
      if (t > 0.9) {
        const cp = clamp((t - 0.9) / 0.7, 0, 1);
        g.strokeStyle = '#090014';
        g.lineWidth = 3 + cp * 3;
        for (let k = 0; k < 7; k++) {
          const ang = (k / 7) * Math.PI * 2 + 0.25;
          const len = Math.max(w, h) * 0.65 * cp;
          g.beginPath();
          g.moveTo(0, 0);
          g.lineTo(Math.cos(ang + 0.14) * len * 0.45, Math.sin(ang + 0.14) * len * 0.45);
          g.lineTo(Math.cos(ang - 0.1) * len, Math.sin(ang - 0.1) * len);
          g.stroke();
        }
      }
      g.restore();
      if (shatter > 0.05) drawBolt(g, cx, cy, w * 0.1, h * 0.15, '#ff4fa7', '#ffffff', 1 - shatter * 0.5, seed + 11);
      g.restore();
      return;
    }

    // Act 2 & 3 (1.95s - 8.2s): Endless vertical plunge past all 8 glowing layers into encroaching darkness!
    const plunge = clamp((t - 1.95) / 5.1, 0, 1);
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, plunge < 0.5 ? '#120526' : '#05010c');
    bg.addColorStop(0.55, plunge < 0.5 ? '#091a1c' : '#030008');
    bg.addColorStop(1, '#010003');
    g.fillStyle = bg;
    g.fillRect(-16, -16, w + 32, h + 32);

    // Speed lines rushing upward as the camera plunges
    if (!calm && t < 7.0) {
      g.strokeStyle = `rgba(170, 220, 255, ${0.22 * (1 - plunge * 0.7)})`;
      g.lineWidth = 2;
      for (let i = 0; i < 18; i++) {
        const lx = w * (0.1 + hash01(seed, 410 + i) * 0.8);
        const ly = (hash01(seed, 450 + i) * h - (t * 520 * (1 + (i % 3) * 0.3)) % h + h * 10) % h;
        g.beginPath(); g.moveTo(lx, ly); g.lineTo(lx, ly + 36); g.stroke();
      }
    }

    // Act 2 (1.95s - 5.15s): The 8 stacked glowing Abyssal Layer Rings!
    if (t < 5.45) {
      const fade = clamp(Math.min((t - 1.95) / 0.4, (5.45 - t) / 0.55), 0, 1);
      const topY = h * 0.12;
      const botY = h * 0.84;
      g.save();
      g.globalAlpha = fade;
      // Central vertical descent beam linking all 8 layers
      const beam = g.createLinearGradient(cx, topY, cx, botY);
      beam.addColorStop(0, '#ffe066');
      beam.addColorStop(0.5, '#63f3ff');
      beam.addColorStop(1, '#ff2e7a');
      g.strokeStyle = beam;
      g.lineWidth = 4;
      g.beginPath(); g.moveTo(cx, topY); g.lineTo(cx, botY); g.stroke();

      for (let i = 0; i < 8; i++) {
        const lit = clamp((t - (2.1 + i * 0.22)) / 0.3, 0, 1);
        if (lit <= 0.01) continue;
        const y = topY + (i / 7) * (botY - topY);
        const rx = Math.min(w * 0.36, 155) * (0.58 + i * 0.065) * ease(lit);
        const ry = Math.max(10, rx * 0.22);
        const col = layerCols[i];

        const rg = g.createRadialGradient(cx, y, 2, cx, y, rx * 1.15);
        rg.addColorStop(0, col + '44');
        rg.addColorStop(1, col + '00');
        g.fillStyle = rg;
        g.beginPath(); g.ellipse(cx, y, rx * 1.15, ry * 2.2, 0, 0, Math.PI * 2); g.fill();

        g.strokeStyle = col;
        g.lineWidth = i === 0 ? 3 : 2.5 + i * 0.2;
        g.beginPath(); g.ellipse(cx, y, rx, ry, 0, 0, Math.PI * 2); g.stroke();

        // Layer number badge on right rim
        g.font = "400 13px 'Bebas Neue', Impact, sans-serif";
        g.textAlign = 'left'; g.textBaseline = 'middle';
        g.fillStyle = i === 0 ? '#ffe066' : col;
        g.fillText(`LAYER ${i + 1}`, cx + rx + 10, y + 1);
      }
      g.restore();
    }

    // Act 3 (4.4s - 7.1s): Growing Eldritch Horrors & Pitch-Black Darkness Closing Around a Single Token Lantern!
    if (t > 4.35 && t < 7.3) {
      const k = clamp((t - 4.35) / 2.2, 0, 1);
      const out = clamp((7.3 - t) / 0.45, 0, 1);
      const S = Math.min(w, h) * (0.28 + k * 0.26);

      g.save();
      g.globalAlpha = out;
      // Colossal eldritch silhouette & sweeping tentacles filling the screen
      g.translate(cx, cy);
      g.fillStyle = '#040009';
      g.strokeStyle = `rgba(255, 46, 122, ${0.42 + k * 0.35})`;
      g.lineWidth = 2.5;
      for (let m = 0; m < 12; m++) {
        const ang = (m / 12) * Math.PI * 2 + Math.sin(t * 1.6 + m) * 0.14;
        const reach = S * (1.2 + (m % 3) * 0.35);
        g.beginPath();
        g.moveTo(Math.cos(ang - 0.1) * S * 0.3, Math.sin(ang - 0.1) * S * 0.3);
        g.quadraticCurveTo(Math.cos(ang + 0.25) * reach * 0.6, Math.sin(ang + 0.25) * reach * 0.6, Math.cos(ang) * reach, Math.sin(ang) * reach);
        g.quadraticCurveTo(Math.cos(ang - 0.22) * reach * 0.6, Math.sin(ang - 0.22) * reach * 0.6, Math.cos(ang + 0.1) * S * 0.3, Math.sin(ang + 0.1) * S * 0.3);
        g.closePath(); g.fill(); g.stroke();
      }

      // Closing darkness ring leaving only a tiny golden token lantern at center!
      const lanternR = Math.max(26, Math.min(w, h) * (0.42 - k * 0.32));
      const dark = g.createRadialGradient(0, 0, lanternR * 0.55, 0, 0, lanternR * 1.9);
      dark.addColorStop(0, 'rgba(255, 224, 102, 0.28)');
      dark.addColorStop(0.45, 'rgba(4, 0, 10, 0.85)');
      dark.addColorStop(1, 'rgba(1, 0, 3, 0.99)');
      g.fillStyle = dark;
      g.fillRect(-w, -h, w * 2, h * 2);

      // Tiny token light dot in the middle
      g.fillStyle = '#fff5b8';
      g.beginPath(); g.arc(0, 0, 10 + Math.sin(t * 9) * 1.5, 0, Math.PI * 2); g.fill();

      // Dozens of glowing eldritch eyes opening all around in the pitch-black outer dark!
      for (let e = 0; e < 18; e++) {
        const openAt = 4.6 + e * 0.08;
        const eo = ease(clamp((t - openAt) / 0.28, 0, 1));
        if (eo <= 0.02) continue;
        const ang = (e / 18) * Math.PI * 2 + hash01(seed, 600 + e) * 0.4;
        const dist = lanternR * 1.45 + hash01(seed, 650 + e) * Math.min(w, h) * 0.3;
        const ex = Math.cos(ang) * dist, ey = Math.sin(ang) * dist;
        const er = 8 + (e % 4) * 4;
        const col = layerCols[e % layerCols.length];
        g.fillStyle = col;
        g.beginPath(); g.ellipse(ex, ey, er, Math.max(1, er * 0.48 * eo), ang + Math.PI * 0.5, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#070012';
        g.beginPath(); g.ellipse(ex, ey, Math.max(1.5, er * 0.18), Math.max(1, er * 0.44 * eo), ang + Math.PI * 0.5, 0, Math.PI * 2); g.fill();
      }
      g.restore();

      if (!calm && t > 5.65 && t < 6.2) {
        const env = 1 - (t - 5.65) / 0.55;
        drawBolt(g, w * 0.08, h * 0.2, w * 0.92, h * 0.78, '#ff2e7a', '#ffffff', env, seed + 77);
      }
    }

    // Act 4 (6.85s - 8.2s): Emerald shockwave plunging into Layer 2 · Sunken Ossuary!
    if (t > 6.85) {
      const p = clamp((t - 6.85) / 1.35, 0, 1);
      const rr = Math.max(w, h) * 0.9 * ease(p);
      const eg = g.createRadialGradient(cx, cy, 4, cx, cy, Math.max(12, rr));
      eg.addColorStop(0, `rgba(180, 255, 200, ${0.85 * p})`);
      eg.addColorStop(0.5, `rgba(42, 168, 118, ${0.65 * p})`);
      eg.addColorStop(1, 'rgba(7, 20, 18, 0)');
      g.fillStyle = eg;
      g.beginPath(); g.arc(cx, cy, Math.max(12, rr), 0, Math.PI * 2); g.fill();
    }

    g.restore();
  }

  /** Cutscene 3: Floor 98 fake-out ending tears open to unveil Hidden Floor 99 (Random Boon) & Floor 100 (True Final Boss). */
  function paintFinaleReveal(canvas, t, calm, seed) {
    const dim = sizeCanvas(canvas);
    if (!dim) return;
    const { w, h, dpr } = dim;
    const g = canvas.getContext('2d');
    g.save();
    g.scale(dpr, dpr);

    let shake = 0;
    if (!calm) {
      if (t > 1.75 && t < 2.5) shake = (1 - (t - 1.75) / 0.75) * 12;
      else if (t > 3.55 && t < 4.15) shake = (1 - (t - 3.55) / 0.6) * 9;
    }
    if (shake > 0.2) g.translate(Math.sin(t * 83) * shake, Math.cos(t * 71) * shake);

    const cx = w * 0.5, cy = h * 0.46;
    g.fillStyle = '#020005';
    g.fillRect(-16, -16, w + 32, h + 32);

    // Dying embers of Floor 98 in Act 1
    for (let i = 0; i < 36; i++) {
      const life = (hash01(seed, 800 + i) + t * 0.14) % 1;
      const ex = hash01(seed, 850 + i) * w + Math.sin(t * 2 + i) * 10;
      const ey = h * (1 - life);
      const a = Math.sin(life * Math.PI) * (t < 1.8 ? 0.7 : 0.95);
      g.fillStyle = i % 3 === 0 ? `rgba(255, 224, 102, ${a})` : i % 2 ? `rgba(255, 46, 110, ${a})` : `rgba(168, 85, 255, ${a})`;
      g.beginPath(); g.arc(ex, ey, 1.5 + (i % 3) * 0.9, 0, Math.PI * 2); g.fill();
    }

    // Act 2 (1.75s+): Blinding cosmic Singularity Eye tears open the absolute black void!
    if (t > 1.7) {
      const p = ease(clamp((t - 1.7) / 1.4, 0, 1));
      const rr = Math.min(w, h) * 0.29 * p;

      // Reality fracture rays
      g.save();
      g.translate(cx, cy);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + t * 0.22;
        const len = Math.max(w, h) * 0.75 * p;
        const rg = g.createLinearGradient(0, 0, Math.cos(a) * len, Math.sin(a) * len);
        rg.addColorStop(0, i % 2 ? 'rgba(255, 224, 102, 0.75)' : 'rgba(255, 46, 110, 0.7)');
        rg.addColorStop(1, 'rgba(168, 85, 255, 0)');
        g.strokeStyle = rg;
        g.lineWidth = i % 2 ? 3.5 : 2;
        g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * len, Math.sin(a) * len); g.stroke();
      }

      // Triple counter-rotating cosmic rings
      const rings = [[rr * 1.35, '#a855ff', 0.65], [rr * 1.05, '#ff2e6e', -1.0], [rr * 0.78, '#ffe066', 1.4]];
      for (const [rad, col, spd] of rings) {
        g.save();
        g.rotate(t * spd);
        g.strokeStyle = col; g.lineWidth = 3;
        g.setLineDash([12, 8]);
        g.beginPath(); g.arc(0, 0, Math.max(1, rad), 0, Math.PI * 2); g.stroke();
        g.restore();
      }

      // Great Singularity Eye opening
      const eyeOpen = ease(clamp((t - 2.15) / 0.55, 0, 1));
      if (eyeOpen > 0.02) {
        const eg = g.createRadialGradient(0, 0, 2, 0, 0, Math.max(8, rr * 1.2));
        eg.addColorStop(0, '#fff9d6');
        eg.addColorStop(0.4, 'rgba(255, 46, 110, 0.85)');
        eg.addColorStop(1, 'rgba(168, 85, 255, 0)');
        g.fillStyle = eg; g.beginPath(); g.arc(0, 0, Math.max(8, rr * 1.2), 0, Math.PI * 2); g.fill();
        g.fillStyle = '#ffe066';
        g.beginPath(); g.ellipse(0, 0, Math.max(2, rr * 0.66), Math.max(1.5, rr * 0.34 * eyeOpen), 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#070012';
        g.beginPath(); g.ellipse(0, 0, Math.max(2, rr * 0.14), Math.max(1.5, rr * 0.32 * eyeOpen), 0, 0, Math.PI * 2); g.fill();
      }
      g.restore();

      if (!calm && t > 3.55 && t < 4.2) {
        const env = 1 - (t - 3.55) / 0.65;
        drawBolt(g, cx, cy, w * 0.1, h * 0.82, '#ffe066', '#ffffff', env, seed + 141);
        drawBolt(g, cx, cy, w * 0.9, h * 0.82, '#ff2e6e', '#ffffff', env, seed + 173);
      }
    }

    // Act 3 (4.0s+): All 6 hidden stops (95 Boss -> 96 Boss -> 97 Boon -> 98 Boss -> 99 Boon -> 100 True Boss) ignite!
    if (t > 3.95) {
      const p = ease(clamp((t - 3.95) / 0.9, 0, 1));
      const specs = [
        { num: '95', tag: 'BOSS', col: '#ff4fa7' },
        { num: '96', tag: 'BOSS', col: '#ff4fa7' },
        { num: '97', tag: '✦ BOON', col: '#ffe066' },
        { num: '98', tag: 'BOSS', col: '#ff4fa7' },
        { num: '99', tag: '✦ BOON', col: '#ffe066' },
        { num: '100', tag: 'TRUE', col: '#ff2e6e' },
      ];
      const spanW = Math.min(w * 0.84, 520);
      const startX = cx - spanW * 0.5;
      const nodes = specs.map((sp, i) => ({
        ...sp,
        x: startX + (i / (specs.length - 1)) * spanW,
        y: h * 0.76 + (i % 2 ? -9 : 9),
      }));
      g.save();
      g.globalAlpha = p;
      g.strokeStyle = '#ffe066'; g.lineWidth = 3.5; g.setLineDash([7, 5]);
      g.beginPath(); g.moveTo(nodes[0].x, nodes[0].y);
      for (let i = 1; i < nodes.length; i++) g.lineTo(nodes[i].x, nodes[i].y);
      g.stroke();
      g.setLineDash([]);
      const r = Math.max(17, Math.min(24, spanW / 20));
      for (const nd of nodes) {
        const ng = g.createRadialGradient(nd.x, nd.y, 2, nd.x, nd.y, r * 1.9);
        ng.addColorStop(0, nd.col + 'cc'); ng.addColorStop(1, nd.col + '00');
        g.fillStyle = ng; g.beginPath(); g.arc(nd.x, nd.y, r * 1.9, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#0e0220'; g.strokeStyle = nd.col; g.lineWidth = 3;
        g.beginPath(); g.arc(nd.x, nd.y, r, 0, Math.PI * 2); g.fill(); g.stroke();
        g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.font = `400 ${Math.round(r * 0.82)}px 'Bebas Neue', Impact, sans-serif`;
        g.fillText(nd.num, nd.x, nd.y + 1);
        g.fillStyle = nd.col;
        g.font = "900 9.5px Inter, sans-serif";
        g.fillText(nd.tag, nd.x, nd.y + r + 12);
      }
      g.restore();

      if (t > 6.25) {
        const fa = clamp((t - 6.25) / 0.55, 0, 1);
        g.fillStyle = `rgba(255, 240, 210, ${fa * 0.92})`;
        g.fillRect(0, 0, w, h);
      }
    }

    g.restore();
  }

  /** Shared full-screen film runner with Skip, keyboard shortcuts, SFX cues, and reduced-motion support. */
  function runFilm(cfg, done, opts) {
    const o = opts || {};
    if (!o.force && root.AVIntro === null) { done(); return { close() {} }; }
    const calm = root.matchMedia?.('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.fx === 'calm';
    const dur = calm ? 1.8 : cfg.duration;
    const seed = (o.seed || 42) >>> 0;

    const cover = document.createElement('div');
    cover.className = `cine abyss-intro${cfg.extraClass ? ` ${cfg.extraClass}` : ''}`;
    cover.setAttribute('role', 'dialog');
    cover.setAttribute('aria-label', cfg.ariaLabel);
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
      while (!calm && cfg.cues[cueIdx] && cfg.cues[cueIdx][0] <= t) {
        root.AVAudio?.sfx?.(cfg.cues[cueIdx++][1]);
      }
      const line = calm
        ? [0, 1.8, '', cfg.calmTitle]
        : cfg.captions.find(c => t >= c[0] && t < c[1]) || null;
      if (line !== lastCap) {
        lastCap = line;
        cap.classList.toggle('on', !!line);
        if (line) {
          cap.classList.toggle('place', line[2] === '');
          cap.classList.toggle('tell', line[2] === null);
          cap.textContent = line[3];
        }
      }
      cfg.paint(canvas, calm ? cfg.calmTime : t, calm, seed);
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

  /** Play the full-screen Abyss descent intro film, then call `done()`. */
  function play(done, opts) {
    const o = opts || {};
    let captions = o.resuming ? RESUME_CAPTIONS : CAPTIONS;
    if (o.resuming && o.layerName && o.layerNum > 1) {
      captions = [
        [0.35, 2.05, '', 'THE ABYSS'],
        [2.25, 4.05, null, `Layer ${o.layerNum} · ${o.layerName}.`],
        [4.20, 5.80, null, 'The depths wait where you left off.'],
        [5.90, 7.15, '', 'BACK INTO THE ABYSS'],
      ];
    }
    return runFilm({
      duration: DURATION,
      cues: CUES,
      captions,
      paint: paintIntro,
      calmTime: 4.9,
      calmTitle: 'THE ABYSS',
      ariaLabel: 'The Abyss intro',
    }, done, o);
  }

  /** Play the Floor 12 completion twist cutscene revealing all 8 Abyssal layers. */
  function playLayerReveal(done, opts) {
    return runFilm({
      duration: LAYER_REVEAL_DURATION,
      cues: LAYER_CUES,
      captions: LAYER_CAPTIONS,
      paint: paintLayerReveal,
      calmTime: 3.8,
      calmTitle: '8 LAYERS OF THE ABYSS',
      ariaLabel: 'Eight layers of the Abyss reveal',
      extraClass: 'abyss-layer-reveal',
    }, done, opts);
  }

  /** Play the Floor 98 fake-out twist cutscene revealing Floors 99 (Random Boon) & 100 (True Final Floor). */
  function playFinaleReveal(done, opts) {
    return runFilm({
      duration: FINALE_REVEAL_DURATION,
      cues: FINALE_CUES,
      captions: FINALE_CAPTIONS,
      paint: paintFinaleReveal,
      calmTime: 4.8,
      calmTitle: 'THE TRUE FINAL FLOORS',
      ariaLabel: 'Hidden Floors 99 and 100 reveal',
      extraClass: 'abyss-finale-reveal',
    }, done, opts);
  }

  root.AVAbyssIntro = {
    play, playLayerReveal, playFinaleReveal,
    DURATION, LAYER_REVEAL_DURATION, FINALE_REVEAL_DURATION,
    paintIntro, paintLayerReveal, paintFinaleReveal,
  };
})(typeof window !== 'undefined' ? window : globalThis);
