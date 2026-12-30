/* ANIME VS+ Adventure — the six tall landmarks of the open world, one per region (places: AVWorldGeography.LANDMARKS).
 * Each is one part list: js/world3d.js builds it as a solid model, and the same list is drawn from the front as the 2D
 * sprite, so both views always match. Units are tiles; y is up; the foot stands at 0, 0, 0.
 * Godot: build each model once as a scene; bake the 2D sprite from it. */
(function (root) {
  'use strict';
  const SIZE = 96, UNIT = 17;   // sprite canvas and pixels per tile: a sprite of scale 6 is 96px wide
  const MODELS = {
    // two leaning stones whose carved heads meet, with a lantern between them
    wl_heron: [
      ['cyl', [1.0, 1.2, 0.3, 9], '#7f8a72', -1.45, 0.15, 0], ['cyl', [1.0, 1.2, 0.3, 9], '#7f8a72', 1.45, 0.15, 0],
      ['cyl', [0.3, 0.52, 2.6, 7], '#a8a493', -1.5, 1.5, 0, { rz: -0.1 }], ['cyl', [0.3, 0.52, 2.6, 7], '#a8a493', 1.5, 1.5, 0, { rz: 0.1 }],
      ['cyl', [0.24, 0.32, 1.35, 7], '#b7b3a1', -1.12, 3.25, 0, { rz: -0.5 }], ['cyl', [0.24, 0.32, 1.35, 7], '#b7b3a1', 1.12, 3.25, 0, { rz: 0.5 }],
      ['cyl', [0.2, 0.25, 0.95, 7], '#c5c1ae', -0.5, 4.0, 0, { rz: -1.15 }], ['cyl', [0.2, 0.25, 0.95, 7], '#c5c1ae', 0.5, 4.0, 0, { rz: 1.15 }],
      ['ball', 0.34, '#d3cfbc', 0, 4.18, 0], ['cone', [0.15, 0.62, 5], '#d9a441', 0, 3.78, 0.14, { rz: Math.PI }],
      ['ball', 0.4, '#6f9c4b', -1.75, 2.75, 0.1], ['ball', 0.32, '#83b257', 1.72, 1.5, 0.3], ['ball', 0.26, '#6f9c4b', -0.9, 3.75, 0.12],
      ['ball', 0.2, '#ffd56a', 0, 3.2, 0.1, { glow: 1 }],
    ],
    // a sandstone needle through a bronze hour ring
    wl_sundial: [
      ['cyl', [1.55, 1.75, 0.28, 10], '#c78f55', 0, 0.14, 0], ['cyl', [1.15, 1.3, 0.28, 10], '#dcab6c', 0, 0.42, 0],
      ['cyl', [0.3, 0.66, 3.5, 4], '#e3b878', 0, 2.3, 0, { ry: 0.785 }], ['cone', [0.43, 0.85, 4], '#f3d79b', 0, 4.45, 0, { ry: 0.785 }],
      ['ring', [1.35, 0.1], '#c98a2e', 0, 2.75, 0, { rz: 0.35, ry: 0.35 }], ['box', [2.9, 0.09, 0.09], '#f0c357', 0, 2.75, 0.1, { rz: 0.35 }],
      ['ball', 0.17, '#fff0a8', 1.28, 3.2, 0.1, { glow: 0.8 }], ['ball', 0.17, '#fff0a8', -1.28, 2.3, 0.1, { glow: 0.8 }],
      ['box', [0.4, 0.8, 0.4], '#b97c45', -1.4, 0.55, 0.5], ['box', [0.4, 0.55, 0.4], '#b97c45', 1.4, 0.45, 0.5],
    ],
    // one great fang of old ice
    wl_whitetooth: [
      ['ball', 1.0, '#dbe8f2', 0, 0.05, 0], ['ball', 0.75, '#c8dae8', -1.05, 0, 0.1], ['ball', 0.7, '#c8dae8', 1.05, 0, 0.1],
      ['cone', [0.98, 5.0, 6], '#bfe0f4', 0.1, 2.5, 0, { rz: -0.07 }], ['cone', [0.5, 2.7, 5], '#9fcbe8', -1.0, 1.3, 0.1, { rz: 0.2 }], ['cone', [0.45, 2.0, 5], '#d9f1fc', 1.05, 1.0, 0.15, { rz: -0.24 }],
      ['cone', [0.24, 3.0, 4], '#f4fcff', -0.2, 2.1, 0.6, { rz: -0.06 }], ['cone', [0.25, 1.1, 5], '#eef9ff', 0.5, 0.6, 0.7],
    ],
    // the old lookout mast above Neon Harbor
    wl_mast: [
      ['box', [2.3, 0.36, 1.5], '#4a5169', 0, 0.18, 0], ['box', [0.13, 4.4, 0.13], '#7d88a6', -0.5, 2.4, 0, { rz: -0.09 }], ['box', [0.13, 4.4, 0.13], '#7d88a6', 0.5, 2.4, 0, { rz: 0.09 }],
      ...[0.9, 1.7, 2.5, 3.3, 4.0].map((y, i) => ['box', [1.2 - i * 0.14, 0.09, 0.09], '#a3aecb', 0, y, 0.04, { rz: i % 2 ? 0.3 : -0.3 }]),
      ['box', [1.7, 0.12, 0.9], '#5b6480', 0, 3.6, 0], ['ring', [0.62, 0.07], '#35d6e8', 0, 4.35, 0, { glow: 0.9 }], ['box', [0.07, 1.0, 0.07], '#c7d0e6', 0, 4.8, 0], ['ball', 0.17, '#ff4f7a', 0, 5.2, 0, { glow: 1 }],
      ['box', [0.85, 0.42, 0.06], '#ff4f9a', 0.95, 3.0, 0.1, { glow: 0.7 }], ['box', [0.7, 0.34, 0.06], '#35d6e8', -0.95, 2.3, 0.1, { glow: 0.7 }],
    ],
    // a ring of broken pillars on a barrow
    wl_crown: [
      ['ball', 1.0, '#4e465f', -0.85, -0.1, 0], ['ball', 1.15, '#584f6a', 0, 0, -0.1], ['ball', 1.0, '#4e465f', 0.85, -0.1, 0],
      ...[[-1.55, 1.9, -0.17, 0.2], [-0.95, 2.7, -0.1, -0.35], [-0.32, 3.7, -0.03, -0.5], [0.4, 3.2, 0.05, -0.5], [1.02, 2.4, 0.12, -0.3], [1.6, 1.7, 0.2, 0.2]].flatMap(([x, h, rz, z]) => [['cyl', [0.19, 0.26, h, 6], '#8f86a3', x, 0.5 + h / 2, z, { rz: -rz }], ['cone', [0.3, 0.55, 5], '#b7aecb', x + Math.sin(rz) * h / 2, 0.68 + h, z, { rz: -rz }]]),
      ['ball', 0.36, '#c77dff', 0, 1.85, 0.3, { glow: 1 }], ['cone', [0.16, 0.6, 5], '#e3bcff', 0, 2.35, 0.3, { glow: 1 }],
    ],
    // boulders that never came down
    wl_hung: [
      ['cyl', [1.2, 1.5, 0.3, 8], '#6864ae', 0, 0.15, 0], ['cyl', [0.8, 0.95, 0.3, 8], '#8a86cf', 0, 0.45, 0], ['cone', [0.42, 0.8, 5], '#a9a5ea', 0, 1.0, 0],
      ['ball', 0.72, '#7673bd', 0.1, 2.35, 0], ['ball', 0.46, '#8f8cd6', -0.95, 3.15, 0.1], ['ball', 0.52, '#6b68b2', 0.85, 3.6, 0], ['ball', 0.36, '#a6a3e6', -0.2, 4.45, 0.1], ['ball', 0.22, '#8f8cd6', 1.3, 2.5, 0.2], ['ball', 0.2, '#8f8cd6', -1.35, 2.2, 0.2],
      ['ring', [1.5, 0.05], '#e8dcff', 0, 2.9, 0.1, { glow: 0.9, rz: 0.25, rx: 1.2 }], ['ball', 0.15, '#fff0b8', 0, 1.6, 0.3, { glow: 1 }],
    ],
  };

  const tint = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
  /** The model seen from the front, lit from the upper left, with the sprites' dark outline. js/area_props.js draws its smaller props with it too. */
  function draw(g, parts, size = SIZE, unit = UNIT, foot = 5) {
    const c = document.createElement('canvas'); c.width = c.height = size; const q = c.getContext('2d', { willReadFrequently: true }), ox = size / 2, oy = size - foot;
    const poly = (points, fill) => { q.fillStyle = fill; q.beginPath(); points.forEach(([x, y], i) => q[i ? 'lineTo' : 'moveTo'](Math.round(x), Math.round(y))); q.closePath(); q.fill(); };
    for (const [shape, d, color, px, py, pz, o = {}] of [...parts].sort((a, b) => a[5] - b[5])) {
      const turn = -(o.rz || 0), cos = Math.cos(turn), sin = Math.sin(turn), P = (x, y) => [ox + (px + x * cos + y * sin) * unit, oy - (py - x * sin + y * cos) * unit];
      const lit = o.glow ? [0.45, 0.15, 0, -0.1] : [0.28, 0.06, -0.14, -0.34];
      if (shape === 'rock') { // a faceted stone: a lit top left, a dark foot
        const [r, w, h] = d, ring = k => [...Array(7)].map((_, i) => { const a = i * 0.8976 + (o.ry || 0); return P(Math.cos(a) * r * w * k, Math.sin(a) * r * h * k); });
        poly(ring(1), tint(color, lit[2])); poly(ring(0.8).map(([x, y]) => [x - r * 0.12 * unit, y - r * 0.12 * unit]), tint(color, lit[1])); if (r > 0.09) poly(ring(0.45).map(([x, y]) => [x - r * 0.26 * unit, y - r * 0.3 * unit]), tint(color, lit[0]));
      }
      else if (shape === 'ball') { const [x, y] = P(0, 0), r = d * unit; [[0, 0, 1, 2], [-0.12, -0.14, 0.8, 1], [-0.3, -0.34, 0.42, 0]].forEach(([a, b, k, s]) => { q.fillStyle = tint(color, lit[s]); q.beginPath(); q.arc(x + a * r, y + b * r, r * k, 0, 7); q.fill(); }); }
      else if (shape === 'ring') { const [x, y] = P(0, 0), flat = o.rx ? 0.32 : 0.96; q.strokeStyle = tint(color, lit[1]); q.lineWidth = Math.max(2, d[1] * 2 * unit); q.beginPath(); q.ellipse(x, y, d[0] * unit * (o.ry ? 0.9 : 1), d[0] * unit * flat, turn, 0, 7); q.stroke(); }
      else if (shape === 'cyl' && Math.abs(Math.sin(o.rx || 0)) > 0.97) { const [x, y] = P(0, 0); q.fillStyle = tint(color, lit[1]); q.beginPath(); q.arc(x, y, Math.max(d[0], d[1]) * unit, 0, 7); q.fill(); } // lying towards us: a disc
      else {
        const [t, b, h] = shape === 'box' ? [d[0] / 2, d[0] / 2, d[1]] : shape === 'cone' ? [0, d[0], d[1]] : [d[0], d[1], d[2]];
        const bands = shape === 'box' && d[0] < 0.2 ? [[-1, 1, 1]] : [[-1, -0.45, 0], [-0.45, 0.25, 1], [0.25, 0.7, 2], [0.7, 1, 3]];
        for (const [u, v, s] of bands) poly([P(u * t, h / 2), P(v * t, h / 2), P(v * b, -h / 2), P(u * b, -h / 2)], tint(color, lit[s]));
      }
    }
    // hard pixels and an ink edge, like the other map sprites
    const im = q.getImageData(0, 0, size, size), a = im.data, on = (x, y) => x >= 0 && y >= 0 && x < size && y < size && a[(y * size + x) * 4 + 3] > 110, out = g.createImageData(size, size), z = out.data;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      if (on(x, y)) { for (let k = 0; k < 3; k++) z[i + k] = Math.round(a[i + k] / 9) * 9; z[i + 3] = 255; }
      else if (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1)) { z[i] = 34; z[i + 1] = 26; z[i + 2] = 44; z[i + 3] = 255; }
    }
    g.putImageData(out, 0, 0);
  }
  for (const [key, parts] of Object.entries(MODELS)) root.AVCustom?.registerSpecies(key, { size: SIZE, frames: { idle: 1 }, sideOnly: true, draw: g => draw(g, parts) });
  root.AVWorldLandmarks = { MODELS, SIZE, draw };
})(window);
