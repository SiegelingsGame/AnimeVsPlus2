/* The Bastion's furniture and stonework as real 3D models (js/bastion.js names them with `model`; js/world3d.js places them).
 * Drawing only. Each model is a list of shaped parts, joined into one mesh per surface (wood, stone, iron, cloth...) so a full
 * hall stays cheap to draw. Units are tiles, y is up, the foot stands at 0, 0, 0 and the front faces +z (the camera).
 * Godot: one PackedScene per model (export these meshes as glTF), StandardMaterial3D per surface, the rift as a ShaderMaterial. */
(function (root) {
  'use strict';
  const THREE = root.THREE; if (!THREE) return;
  const PI = Math.PI, V2 = (x, y) => new THREE.Vector2(x, y), V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const seeded = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  // ------------------------------------------------------------ surfaces, painted once
  const grids = new Map();
  function noise(x, y, px, py) { // smooth noise that repeats every px by py cells, so the textures tile
    const k = px + ':' + py; let g = grids.get(k); if (!g) { const r = seeded(px * 73 + py); grids.set(k, g = Float32Array.from({ length: px * py }, r)); }
    const x0 = Math.floor(x), y0 = Math.floor(y), s = t => t * t * (3 - 2 * t), fx = s(x - x0), fy = s(y - y0), at = (a, b) => g[((b % py) + py) % py * px + ((a % px) + px) % px];
    return (at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx) * (1 - fy) + (at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx) * fy;
  }
  const cloud = (u, v, px, py, n = 4) => { let sum = 0, amp = 0.5; for (let i = 0; i < n; i++) { sum += amp * noise(u * px, v * py, px, py); px *= 2; py *= 2; amp /= 2; } return sum / (1 - amp * 2); };
  function paint(size, shade) { // shade(u, v) → [r, g, b] 0..1, or one number
    const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'), img = g.createImageData(size, size), d = img.data;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const s = shade(x / size, y / size), i = (y * size + x) * 4, a = typeof s === 'number' ? [s, s, s] : s; for (let k = 0; k < 3; k++) d[i + k] = Math.max(0, Math.min(255, a[k] * 255)); d[i + 3] = 255; }
    g.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
  }
  const PAINT = {
    wood: () => paint(256, (u, v) => { const bend = cloud(u, v, 3, 2, 2) * 2.4, ring = Math.sin((u * 7 + bend) * 2 * PI) * 0.5 + 0.5, pore = noise(u * 96, v * 5, 96, 5); return 0.62 + ring * 0.2 + cloud(u, v, 24, 2, 2) * 0.22 - (pore > 0.78 ? 0.16 : 0); }),
    stone: () => paint(256, (u, v) => { const n = cloud(u, v, 5, 5, 5), pit = noise(u * 64, v * 64, 64, 64), vein = Math.abs(cloud(u, v, 3, 3, 4) - 0.5); return 0.52 + n * 0.55 - (pit > 0.84 ? 0.12 : 0) - (vein < 0.012 ? 0.14 : 0); }),
    metal: () => paint(256, (u, v) => 0.66 + cloud(u, v, 6, 6, 4) * 0.34 - (noise(u * 9, v * 120, 9, 120) > 0.86 ? 0.1 : 0)),
    cloth: () => paint(128, (u, v) => 0.74 + (Math.sin(u * 2 * PI * 32) * Math.sin(v * 2 * PI * 32)) * 0.12 + cloud(u, v, 6, 6, 3) * 0.2),
  };
  const textures = {}, texture = kind => textures[kind] ||= PAINT[kind]();
  const materials = {};
  function material(kind) {
    return materials[kind] ||= (() => {
      const std = o => new THREE.MeshStandardMaterial({ vertexColors: true, ...o }), skin = (kind, bumpScale, o) => std({ map: texture(kind), bumpMap: texture(kind), bumpScale, ...o });
      // Matte surfaces use the cheap material: reflections there cost twice the drawing time and hardly show.
      const matte = kind => new THREE.MeshLambertMaterial({ vertexColors: true, map: texture(kind) });
      switch (kind) {
        case 'wood': return matte('wood');
        case 'stone': return matte('stone');
        case 'iron': return skin('metal', 0.006, { roughness: 0.5, metalness: 0.65 });
        case 'shine': return skin('metal', 0.002, { roughness: 0.24, metalness: 0.85 }); // blades, brass, pewter
        case 'cloth': return matte('cloth');
        case 'clay': return std({ map: texture('stone'), roughness: 0.55 });
        case 'glass': return std({ roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.78 });
        case 'leaf': return new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
        case 'glow': return new THREE.MeshBasicMaterial({ vertexColors: true });
        case 'fire': return new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
      }
    })();
  }

  // ------------------------------------------------------------ shapes
  /** A box with softened edges, like planed timber or dressed stone. */
  function block(w, h, d, r = 0.015) {
    const g = new THREE.BoxGeometry(2, 2, 2, 3, 3, 3), p = g.attributes.position, n = g.attributes.normal, half = [w / 2, h / 2, d / 2]; r = Math.min(r, ...half.map(v => v * 0.9));
    for (let i = 0; i < p.count; i++) {
      const at = [p.getX(i), p.getY(i), p.getZ(i)], inner = at.map((v, k) => Math.sign(v) * (half[k] - r)), dir = V3(...at.map(v => Math.abs(v) > 0.9 ? Math.sign(v) : 0)).normalize();
      p.setXYZ(i, inner[0] + dir.x * r, inner[1] + dir.y * r, inner[2] + dir.z * r); n.setXYZ(i, dir.x, dir.y, dir.z);
    }
    return project(g, w >= h && w >= d ? 0 : h >= d ? 1 : 2);
  }
  /** Lay the texture flat on each side; `grain` is the axis its streaks follow. */
  function project(g, grain = 1, scale = 1) {
    const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) { const P = [p.getX(i), p.getY(i), p.getZ(i)], N = [n.getX(i), n.getY(i), n.getZ(i)].map(Math.abs), face = N.indexOf(Math.max(...N)), rest = [0, 1, 2].filter(a => a !== face), along = rest.includes(grain) ? grain : rest[0]; uv[i * 2] = P[rest.find(a => a !== along)] * scale; uv[i * 2 + 1] = P[along] * scale; }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
  }
  /** A turned shape: [radius, height] from the foot up. */
  function turned(profile, seg = 18) {
    const g = new THREE.LatheGeometry(profile.map(([r, y]) => V2(Math.max(0.0001, r), y)), seg), uv = g.attributes.uv, wide = Math.max(...profile.map(p => p[0])) * 2 * PI, tall = Math.abs(profile.at(-1)[1] - profile[0][1]) || 0.3;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.max(1, Math.round(wide)), uv.getY(i) * tall); return g;
  }
  const rod = (r, h, seg = 10, top = r) => turned([[0, -h / 2], [r, -h / 2], [top, h / 2], [0, h / 2]], seg);
  const ball = (r, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b);
  const pipe = (points, r, seg = 20, round = 7) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => V3(...p))), seg, r, round);
  const hoop = (r, t) => new THREE.TorusGeometry(r, t, 7, 28);
  function cut(points, depth, bevel = 0.012) { // an outline with thickness
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([x, y]) => V2(x, y))), { depth: depth - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 6 }); g.translate(0, 0, -depth / 2 + bevel); return project(g, 1);
  }
  const drop = (r, h) => turned([[0, 0], [r * 0.7, h * 0.08], [r, h * 0.25], [r * 0.72, h * 0.5], [r * 0.3, h * 0.78], [0, h]], 9);

  /** Collects parts and joins them into one mesh per surface. */
  class Build {
    constructor(seed = 1) { this.bins = {}; this.rnd = seeded(seed); this.live = []; }
    /** at: [x, y, z, rx, ry, rz, scale]. `vary` shifts the tone a little so no two boards match. */
    add(kind, geo, color, at = [], vary = 0.08) {
      const [x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1] = at, m = new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), Array.isArray(s) ? V3(...s) : V3(s, s, s));
      geo.applyMatrix4(m); const c = new THREE.Color(color).multiplyScalar(1 + (this.rnd() - 0.5) * 2 * vary), uv = geo.attributes.uv, du = this.rnd(), dv = this.rnd(); if (uv) for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) + du, uv.getY(i) + dv);
      (this.bins[kind] ||= []).push([geo, c]); return this;
    }
    fire(x, y, z, k = 1) { // flames move, so each is its own little mesh
      for (const [r, h, c, dx, dz, lean] of [[0.09, 0.34, '#ff6a1c', 0, 0, 0], [0.06, 0.25, '#ffa53a', 0.045, 0.02, -0.15], [0.055, 0.22, '#ff9430', -0.05, 0.015, 0.18], [0.035, 0.16, '#ffe9a6', 0, 0.03, 0]]) {
        const b = new Build(1).add('fire', drop(r * k, h * k), c, [0, 0, 0, 0, 0, lean], 0).join(); const m = b.children[0]; m.position.set(x + dx * k, y, z + dz * k); m.castShadow = false; this.live.push(m);
      } return this;
    }
    join() {
      const group = new THREE.Group();
      for (const [kind, parts] of Object.entries(this.bins)) {
        const count = parts.reduce((n, [g]) => n + g.attributes.position.count, 0), out = { position: new Float32Array(count * 3), normal: new Float32Array(count * 3), uv: new Float32Array(count * 2), color: new Float32Array(count * 3) }, index = []; let at = 0;
        for (const [g, c] of parts) {
          const n = g.attributes.position.count; for (const k of ['position', 'normal', 'uv']) if (g.attributes[k]) out[k].set(g.attributes[k].array, at * (k === 'uv' ? 2 : 3));
          for (let i = 0; i < n; i++) out.color.set([c.r, c.g, c.b], (at + i) * 3);
          if (g.index) for (const i of g.index.array) index.push(i + at); else for (let i = 0; i < n; i++) index.push(i + at); at += n; g.dispose();
        }
        const geo = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(out)) geo.setAttribute(k, new THREE.BufferAttribute(a, k === 'uv' ? 2 : 3)); geo.setIndex(index);
        const mesh = new THREE.Mesh(geo, material(kind)), lit = kind !== 'glow' && kind !== 'fire'; mesh.castShadow = lit && kind !== 'glass'; mesh.receiveShadow = lit; mesh.userData.shared = true; group.add(mesh);
      }
      for (const m of this.live) { m.userData.flame = this.rnd() * 6; group.add(m); }
      return group;
    }
  }

  // ------------------------------------------------------------ the models
  const OAK = '#8a5a34', OAKD = '#5e3a22', WALNUT = '#6b4128', PALE = '#b98a58', STONE = '#8d8a86', STONED = '#6b6966', IRON = '#5a5f6c', STEEL = '#cfd6e2', BRASS = '#d9a94e', PEWTER = '#b9bfc9', WAX = '#f3e6c4', BLUE = '#33477f';
  const leg = h => turned([[0, 0], [0.03, 0], [0.036, 0.03], [0.026, 0.06], [0.034, h * 0.3], [0.043, h * 0.55], [0.03, h * 0.68], [0.046, h * 0.72], [0.03, h * 0.76], [0.042, h * 0.82], [0.042, h], [0, h]], 12);
  const candle = (b, x, y, z, h = 0.14) => { b.add('clay', rod(0.022, h, 10), WAX, [x, y + h / 2, z], 0.02); b.fire(x, y + h, z, 0.3); };
  const book = (b, x, y, z, h, w, c) => { b.add('cloth', block(w, h, 0.2, 0.008), c, [x, y + h / 2, z]); b.add('shine', block(w + 0.004, 0.012, 0.202, 0.002), BRASS, [x, y + h * 0.8, z]); };
  const bottle = (b, x, y, z, c, k = 1) => { b.add('glass', turned([[0, 0], [0.055 * k, 0], [0.068 * k, 0.03 * k], [0.062 * k, 0.1 * k], [0.024 * k, 0.145 * k], [0.022 * k, 0.19 * k], [0.03 * k, 0.2 * k]], 14), c, [x, y, z], 0.02); b.add('glow', turned([[0, 0.008], [0.048 * k, 0.012], [0.054 * k, 0.06 * k], [0, 0.065 * k]], 12), new THREE.Color(c).multiplyScalar(0.7), [x, y, z], 0); b.add('wood', rod(0.02 * k, 0.045 * k, 8), PALE, [x, y + 0.205 * k, z]); };
  const planks = (b, n, w, h, d, y, c, z = 0, gap = 0.006) => { for (let i = 0; i < n; i++) b.add('wood', block(w, h, d / n - gap, 0.012), c, [0, y, z - d / 2 + d / n * (i + 0.5)], 0.14); };

  const MODELS = {
    /** A high-backed oak chair with turned legs, a shaped crest and a cushion. `groove`: something was tied round one leg. */
    chair(b, { tone = BLUE, groove }) {
      const seat = 0.44, back = 1.08;
      for (const s of [-1, 1]) {
        b.add('wood', leg(seat - 0.03), WALNUT, [s * 0.2, 0, 0.19]);
        b.add('wood', pipe([[s * 0.195, 0, -0.235], [s * 0.19, 0.42, -0.19], [s * 0.19, 0.72, -0.2], [s * 0.198, back, -0.265]], 0.029, 18, 8), WALNUT);
        b.add('wood', ball(0.038, 12, 8), WALNUT, [s * 0.198, back + 0.02, -0.268]);
        b.add('wood', rod(0.014, 0.4, 8), OAKD, [s * 0.2, 0.17, -0.015, PI / 2]);
        b.add('wood', block(0.03, 0.065, 0.36), WALNUT, [s * 0.2, seat - 0.065, 0]);
      }
      b.add('wood', rod(0.014, 0.38, 8), OAKD, [0, 0.17, 0, 0, 0, PI / 2]); b.add('wood', block(0.36, 0.065, 0.03), WALNUT, [0, seat - 0.065, 0.19]); b.add('wood', block(0.36, 0.065, 0.03), WALNUT, [0, seat - 0.065, -0.19]);
      b.add('wood', block(0.49, 0.035, 0.46, 0.016), OAK, [0, seat - 0.018, 0]);
      b.add('cloth', block(0.42, 0.06, 0.38, 0.028), tone, [0, seat + 0.026, 0.012], 0.03);
      for (const [x, z] of [[-0.2, -0.17], [0.2, -0.17], [-0.2, 0.195], [0.2, 0.195]]) b.add('shine', ball(0.012, 8, 6), BRASS, [x, seat + 0.035, z]);
      const crest = [[-0.21, 0], [0.21, 0], [0.215, 0.07]]; for (let i = 1; i < 10; i++) { const x = 0.215 - i * 0.043; crest.push([x, 0.07 + Math.sin(i / 10 * PI) * 0.075]); } crest.push([-0.215, 0.07]);
      b.add('wood', cut(crest, 0.034), OAK, [0, 0.93, -0.248, -0.14]); b.add('wood', block(0.38, 0.05, 0.028), OAK, [0, 0.6, -0.196]);
      for (const x of [-0.11, 0, 0.11]) b.add('wood', cut([[-0.026, 0], [0.026, 0], [0.036, 0.16], [0.022, 0.33], [-0.022, 0.33], [-0.036, 0.16]], 0.018, 0.004), OAK, [x, 0.615, -0.2, -0.13]);
      if (groove) b.add('wood', turned([[0.046, 0], [0.036, 0.008], [0.036, 0.02], [0.046, 0.028]], 14), '#e6c9a0', [0.2, 0.245, 0.19], 0);
    },
    /** The long table, laid for twelve. Two of the places have been used. */
    table(b) {
      const L = 5.9, W = 0.98, H = 0.72;
      planks(b, 5, L - 0.3, 0.06, W, H - 0.03, OAK); for (const s of [-1, 1]) b.add('wood', block(0.16, 0.066, W + 0.03, 0.02), WALNUT, [s * (L / 2 - 0.08), H - 0.03, 0]);
      for (const s of [-1, 1]) b.add('wood', block(L - 0.7, 0.1, 0.04), WALNUT, [0, H - 0.115, s * 0.34]);
      for (const x of [-2.35, 0, 2.35]) {
        b.add('wood', block(0.16, 0.08, 0.8, 0.03), WALNUT, [x, 0.04, 0]); b.add('wood', block(0.13, 0.07, 0.74, 0.02), WALNUT, [x, H - 0.1, 0]);
        for (const z of [-0.2, 0.2]) b.add('wood', turned([[0, 0], [0.075, 0], [0.085, 0.05], [0.05, 0.09], [0.065, 0.2], [0.082, 0.3], [0.05, 0.4], [0.075, 0.45], [0.075, 0.52], [0, 0.52]], 16), WALNUT, [x, 0.08, z]);
      }
      b.add('wood', block(4.9, 0.09, 0.07, 0.015), OAKD, [0, 0.24, 0]);
      b.add('cloth', block(L - 0.75, 0.008, 0.3, 0.003), BLUE, [0, H + 0.004, 0], 0); for (const s of [-1, 1]) b.add('cloth', block(L - 0.75, 0.01, 0.022, 0.003), '#c79a45', [0, H + 0.005, s * 0.135], 0);
      for (let i = 0; i < 6; i++) for (const s of [-1, 1]) {
        const x = i - 2.5, z = s * 0.32, used = i === 0;
        b.add('shine', turned([[0, 0.006], [0.085, 0.006], [0.105, 0.018], [0.135, 0.022], [0.137, 0.017], [0.1, 0], [0, 0]], 24), PEWTER, [x, H, z], 0.03);
        b.add('shine', turned([[0, 0], [0.036, 0], [0.032, 0.012], [0.014, 0.025], [0.014, 0.05], [0.036, 0.07], [0.042, 0.14], [0.036, 0.14], [0.03, 0.078], [0, 0.074]], 14), BRASS, [x + s * 0.2, H, z - s * 0.06]);
        b.add('shine', block(0.012, 0.006, 0.15, 0.003), STEEL, [x - s * 0.17, H + 0.004, z]);
        if (used) { b.add('clay', ball(0.055), '#b97a3c', [x - 0.02, H + 0.035, z, 0, 0.4, 0, [1.2, 0.6, 0.9]]); b.add('clay', block(0.06, 0.035, 0.045, 0.008), '#ecc65f', [x + 0.05, H + 0.035, z + 0.03, 0, 0.6]); }
      }
      for (const x of [-1.5, 0, 1.5]) {
        b.add('shine', turned([[0, 0], [0.075, 0], [0.07, 0.015], [0.02, 0.035], [0.016, 0.1], [0.028, 0.12], [0.014, 0.14], [0.014, 0.21], [0, 0.21]], 16), BRASS, [x, H, 0]);
        b.add('shine', pipe([[-0.15, 0.24, 0], [-0.13, 0.17, 0], [0, 0.19, 0], [0.13, 0.17, 0], [0.15, 0.24, 0]], 0.009, 24, 7), BRASS, [x, H, 0]);
        for (const [dx, y] of [[-0.15, 0.24], [0, 0.22], [0.15, 0.24]]) { b.add('shine', turned([[0, 0], [0.034, 0.012], [0.036, 0.02], [0, 0.02]], 12), BRASS, [x + dx, H + y - 0.01, 0]); candle(b, x + dx, H + y + 0.01, 0, 0.11); }
      }
      b.add('wood', turned([[0, 0], [0.1, 0], [0.17, 0.06], [0.16, 0.06], [0.09, 0.015], [0, 0.015]], 20), PALE, [-0.75, H, 0]); for (const [x, z, c] of [[-0.8, 0, '#b5362f'], [-0.7, 0.03, '#c9892f'], [-0.74, -0.05, '#7f9a3a']]) b.add('clay', ball(0.05), c, [x, H + 0.065, z]);
    },
    /** A dressed-stone arch. With `light` it holds a rift of that colour; `ivy` is the forgotten one in Willowmere. */
    arch(b, { light, ivy }) {
      const c = ivy ? '#9a988c' : STONE, R = 0.72, T = 0.34, Y = 1.3;
      if (!ivy) { b.add('stone', block(2.5, 0.09, 1.15, 0.02), STONED, [0, 0.045, 0.08]); b.add('stone', block(2.2, 0.08, 0.8, 0.02), c, [0, 0.13, 0]); }
      for (const s of [-1, 1]) {
        b.add('stone', block(0.54, 0.2, 0.62, 0.03), STONED, [s * (R + T / 2), ivy ? 0.1 : 0.25, 0]); let y = ivy ? 0.2 : 0.35; const n = 4, h = (Y - y) / n;
        for (let i = 0; i < n; i++, y += h) b.add('stone', block(T + (i % 2 ? 0.0 : 0.07), h - 0.012, 0.46 + (i % 2 ? 0.05 : 0), 0.028), c, [s * (R + T / 2 + (b.rnd() - 0.5) * 0.012), y + h / 2, 0, 0, (b.rnd() - 0.5) * 0.03], 0.13);
        b.add('stone', block(T + 0.16, 0.09, 0.58, 0.025), STONED, [s * (R + T / 2), Y + 0.03, 0]);
        if (light) for (let i = 0; i < 3; i++) b.add('glow', cut([[0, -0.07], [0.022, 0], [0, 0.07], [-0.022, 0]], 0.01, 0.002), light, [s * (R + T / 2), 0.55 + i * 0.24, 0.262], 0);
      }
      const N = 9, a0 = PI / N; for (let i = 0; i < N; i++) {
        const mid = (i + 0.5) * a0, key = i === 4, half = a0 / 2 - 0.008, r0 = R - (key ? 0.05 : 0), r1 = R + T + (key ? 0.09 : i % 2 ? 0.03 : 0), pts = []; for (const [r, k] of [[r0, -1], [r1, -1], [r1, 1], [r0, 1]]) pts.push([Math.cos(PI / 2 + k * half) * r, Math.sin(PI / 2 + k * half) * r]);
        b.add('stone', cut(pts, key ? 0.56 : 0.47, 0.02), key ? STONED : c, [0, Y + 0.07, 0, 0, 0, mid - PI / 2], 0.13);
      }
      if (light) { b.add('shine', hoop(0.075, 0.016), BRASS, [0, Y + 0.07 + R + 0.17, 0.29]); b.add('glow', ball(0.058, 14, 10), light, [0, Y + 0.07 + R + 0.17, 0.28, 0, 0, 0, [1, 1, 0.5]], 0); }
      if (ivy) { const v = []; for (let i = 0; i <= 10; i++) { const a = PI - i / 10 * PI * 0.62; v.push([Math.cos(a) * 1.0, i < 1 ? 0.05 : Y + Math.sin(a) * 1.0, 0.26]); } v.splice(1, 0, [-1.02, 0.7, 0.29]); const curve = new THREE.CatmullRomCurve3(v.map(p => V3(...p))); b.add('wood', new THREE.TubeGeometry(curve, 50, 0.016, 6), '#5b4a33');
        for (let i = 0; i < 170; i++) { const p = curve.getPoint(b.rnd()), k = 0.6 + b.rnd() * 0.7; b.add('leaf', new THREE.ShapeGeometry(new THREE.Shape([[0, 0], [0.05, 0.03], [0.045, 0.075], [0, 0.12], [-0.045, 0.075], [-0.05, 0.03]].map(q => V2(...q)))), ['#4f7a3a', '#6a9446', '#3d6432'][i % 3], [p.x + (b.rnd() - 0.5) * 0.26, p.y + (b.rnd() - 0.6) * 0.2, p.z + 0.02 + b.rnd() * 0.07, -0.5 + b.rnd() * 0.5, (b.rnd() - 0.5) * 1.4, b.rnd() * 6, k], 0.15); } }
    },
    /** One tile of the low dry-stone wall beside the Old Arch. `n` only makes neighbours differ. */
    lowwall(b, { n = 0 }) {
      for (let row = 0; row < 3; row++) { let x = -0.5; const cuts = [[0.34, 0.36, 0.3], [0.22, 0.42, 0.36], [0.4, 0.28, 0.32]][(row + n) % 3]; for (const w of cuts) { b.add('stone', block(w - 0.012, 0.2, 0.36 - row * 0.03 + b.rnd() * 0.04, 0.03), row % 2 ? '#9a988c' : STONED, [x + w / 2, 0.1 + row * 0.205, 0, 0, (b.rnd() - 0.5) * 0.06], 0.16); x += w; } }
      b.add('stone', block(1.0, 0.09, 0.46, 0.03), '#a5a396', [0, 0.66, 0, 0, 0, (b.rnd() - 0.5) * 0.02], 0.13);
      for (let i = 0; i < 14; i++) b.add('leaf', new THREE.ShapeGeometry(new THREE.Shape([[0, 0], [0.05, 0.03], [0.045, 0.075], [0, 0.12], [-0.045, 0.075], [-0.05, 0.03]].map(q => V2(...q)))), ['#4f7a3a', '#6a9446', '#3d6432'][i % 3], [(b.rnd() - 0.5) * 0.9, 0.7 - b.rnd() * b.rnd() * 0.5, 0.25, -0.4, (b.rnd() - 0.5), b.rnd() * 6], 0.15);
    },
    /** A ruined gatehouse tower: courses of old stone with a broken top, fallen blocks at its foot, and ivy. */
    tower(b, { n = 0 }) {
      const W = 0.92, rows = n ? 9 : 12, h = 0.27;
      for (let row = 0; row < rows; row++) for (const [dx, dz, side] of [[0, 1, 0], [0, -1, 0], [1, 0, 1], [-1, 0, 1]]) {
        const cuts = row % 2 ? [0.3, 0.34, 0.28] : [0.42, 0.22, 0.28]; let at = -W / 2;
        for (const w of cuts) { const mid = at + w / 2; at += w; const lean = (side ? mid * dx : mid * (n ? -1 : 1)) + dz * 0.12; if (row > rows - 5 && row > rows - 3.2 + lean * 5 + b.rnd() * 0.8) continue; // the top is broken off at a slant
          const out = W / 2 - 0.1 + (b.rnd() - 0.5) * 0.03; b.add('stone', side ? block(0.22, h - 0.014, w - 0.012, 0.03) : block(w - 0.012, h - 0.014, 0.22, 0.03), row === 0 ? STONED : row % 3 ? '#a19f92' : '#8f8d82', [side ? dx * out : mid, h * (row + 0.5), side ? mid : dz * out, 0, (b.rnd() - 0.5) * 0.04], 0.18); }
      }
      b.add('glow', block(0.13, 0.5, 0.02, 0.005), '#120e16', [0, 1.45, W / 2 + 0.012], 0); // an arrow slit
      for (let i = 0; i < 6; i++) { const s = 0.12 + b.rnd() * 0.16, a = b.rnd() * PI; b.add('stone', block(s * 1.4, s, s, 0.03), STONED, [Math.cos(a) * 0.62, s / 2, 0.36 + Math.sin(a) * 0.32, 0, b.rnd() * 3, (b.rnd() - 0.5) * 0.4], 0.18); }
      const leaf = new THREE.Shape([[0, 0], [0.05, 0.03], [0.045, 0.075], [0, 0.12], [-0.045, 0.075], [-0.05, 0.03]].map(q => V2(...q)));
      for (let i = 0; i < 150; i++) { const y = b.rnd() ** 0.8 * (rows - 3) * h, vine = Math.sin(y * 2.1 + n) * 0.22 + (n ? 0.12 : -0.12); b.add('leaf', new THREE.ShapeGeometry(leaf), ['#4f7a3a', '#6a9446', '#3d6432'][i % 3], [vine + (b.rnd() - 0.5) * 0.34, y, W / 2 + 0.03 + b.rnd() * 0.05, -0.4 + b.rnd() * 0.4, (b.rnd() - 0.5) * 0.8, b.rnd() * 6], 0.15); }
    },
    /** A bandit cage: iron bars in a timber frame, on a cart bed, with a lock. Big enough for one cross smith. */
    cage(b) {
      const R = 0.48, H = 1.62, IRONB = '#4b4a50', TIMBER = '#6b4a30';
      b.add('wood', block(1.12, 0.1, 1.12, 0.015), TIMBER, [0, 0.06, 0], 0.1); b.add('wood', block(1.12, 0.09, 1.12, 0.015), TIMBER, [0, H, 0], 0.1); b.add('wood', block(0.86, 0.06, 1.16, 0.012), '#5a3d27', [0, H + 0.07, 0, 0, 0.04], 0.1);
      for (const x of [-1, 1]) for (const z of [-1, 1]) b.add('wood', block(0.1, H, 0.1, 0.014), '#5a3d27', [x * 0.5, H / 2, z * 0.5], 0.12);
      for (let i = 0; i < 5; i++) { const p = -0.34 + i * 0.17; for (const [x, z] of [[p, R], [p, -R], [R, p], [-R, p]]) b.add('iron', rod(0.017, H - 0.1, 8), IRONB, [x, H / 2, z], 0.1); }
      for (const y of [0.55, 1.12]) for (const s of [-1, 1]) { b.add('iron', block(0.94, 0.045, 0.03, 0.006), IRONB, [0, y, s * R], 0.1); b.add('iron', block(0.03, 0.045, 0.94, 0.006), IRONB, [s * R, y, 0], 0.1); }
      b.add('shine', block(0.13, 0.15, 0.06, 0.014), BRASS, [0.3, 0.8, R + 0.04], 0); b.add('iron', hoop(0.045, 0.013), IRONB, [0.3, 0.9, R + 0.04], 0);
    },
    /** What the ivy arch gains when the portal opens in it: runes and a lit keystone. The rift itself is added in make(). */
    rift(b, { light }) {
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.add('glow', cut([[0, -0.07], [0.022, 0], [0, 0.07], [-0.022, 0]], 0.01, 0.002), light, [s * 0.89, 0.55 + i * 0.24, 0.27], 0);
      b.add('glow', ball(0.06, 14, 10), light, [0, 2.26, 0.29, 0, 0, 0, [1, 1, 0.5]], 0);
    },
    /** The way home: a low ringed step between two broken pillars, so nothing stands between the camera and whoever arrives. */
    home(b, { light }) {
      b.add('stone', project(turned([[0, 0], [0.98, 0], [1.0, 0.03], [0.98, 0.1], [0.8, 0.105], [0.79, 0.17], [0, 0.175]], 40), 0), STONED); b.add('glow', new THREE.RingGeometry(0.62, 0.66, 48), light, [0, 0.182, 0, -PI / 2], 0);
      for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI + 0.2; b.add('glow', block(0.03, 0.004, 0.13, 0.001), light, [Math.cos(a) * 0.52, 0.18, Math.sin(a) * 0.52, 0, -a + PI / 2], 0); }
      for (const s of [-1, 1]) { b.add('stone', block(0.42, 0.14, 0.42, 0.03), STONED, [s * 1.05, 0.07, 0]); b.add('stone', block(0.32, 0.26, 0.32, 0.03), STONE, [s * 1.05, 0.27, 0, 0, 0.05 * s]); b.add('stone', block(0.3, s < 0 ? 0.2 : 0.1, 0.3, 0.04), STONE, [s * 1.05, s < 0 ? 0.5 : 0.45, 0, 0.06, 0.12, 0.05 * s]); }
    },
    /** A wrought-iron lantern post with a glazed lamp. */
    lantern(b, { light = '#ffd08a' }) {
      b.add('stone', turned([[0, 0], [0.17, 0], [0.17, 0.06], [0.12, 0.1], [0, 0.1]], 8), STONED); b.add('iron', turned([[0, 0.1], [0.06, 0.1], [0.065, 0.16], [0.03, 0.22], [0.024, 0.7], [0.04, 0.74], [0.022, 0.78], [0.02, 1.34], [0, 1.34]], 12), IRON);
      for (let i = 0; i < 4; i++) b.add('iron', pipe([[0.022, 1.16, 0], [0.1, 1.2, 0], [0.11, 1.29, 0], [0.06, 1.33, 0]], 0.009, 14, 6), IRON, [0, 0, 0, 0, i * PI / 2 + PI / 4]);
      b.add('iron', turned([[0, 1.34], [0.1, 1.34], [0.115, 1.36], [0.1, 1.385], [0, 1.385]], 6), IRON); for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI; b.add('iron', rod(0.008, 0.29, 6), IRON, [Math.sin(a) * 0.112, 1.52, Math.cos(a) * 0.112, 0.1, a]); }
      b.add('fire', turned([[0.09, 1.385], [0.12, 1.65]], 6), new THREE.Color(light).multiplyScalar(0.62), [], 0); b.add('glow', drop(0.05, 0.2), new THREE.Color(light).lerp(new THREE.Color('#ffffff'), 0.45), [0, 1.42, 0], 0);
      b.add('iron', turned([[0.15, 1.655], [0.155, 1.67], [0.08, 1.76], [0.035, 1.79], [0.03, 1.82], [0, 1.86]], 6), IRON);
    },
    /** Boggrin's forge: a brick hearth under an iron hood, with coals, tools and a bellows. */
    forge(b) {
      const brick = '#94604c'; for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) for (const z of [0.42]) b.add('stone', block(0.255, 0.13, 0.12, 0.014), brick, [-0.66 + i * 0.262 + (r % 2 ? 0.05 : -0.03), 0.07 + r * 0.14, z], 0.18);
      b.add('stone', block(1.56, 0.56, 0.84, 0.02), '#7a5144', [0, 0.28, -0.03]); b.add('stone', block(1.7, 0.09, 1.04, 0.025), STONED, [0, 0.61, 0]);
      for (const [x, z, w, d] of [[0, 0.36, 1.1, 0.1], [0, -0.36, 1.1, 0.1], [-0.52, 0, 0.1, 0.64], [0.52, 0, 0.1, 0.64]]) b.add('stone', block(w, 0.12, d, 0.02), brick, [x, 0.71, z]);
      for (let i = 0; i < 46; i++) { const hot = b.rnd() < 0.5; b.add(hot ? 'glow' : 'stone', new THREE.IcosahedronGeometry(0.05 + b.rnd() * 0.035, 0), hot ? ['#ff5a1c', '#ff8a2e', '#ffb84a'][i % 3] : '#2c2527', [(b.rnd() - 0.5) * 0.86, 0.69 + b.rnd() * 0.05, (b.rnd() - 0.5) * 0.54, b.rnd() * 6, b.rnd() * 6], 0.12); }
      b.fire(-0.14, 0.72, 0, 0.85).fire(0.16, 0.72, -0.05, 0.65);
      for (const [x, z] of [[-0.68, -0.4], [0.68, -0.4], [-0.68, 0.36], [0.68, 0.36]]) b.add('iron', rod(0.028, 0.75, 8), IRON, [x, 1.02, z]);
      const hood = new THREE.CylinderGeometry(0.24, 1.08, 0.55, 4, 1, true); hood.rotateY(PI / 4); hood.scale(1, 1, 0.66); b.add('iron', project(hood.toNonIndexed()), IRON, [0, 1.66, -0.02]); hood.dispose?.();
      b.add('iron', block(1.56, 0.06, 1.0, 0.015), '#454954', [0, 1.385, -0.02]); b.add('iron', rod(0.17, 0.8, 14), IRON, [0, 2.3, -0.02]); b.add('iron', hoop(0.175, 0.018), '#454954', [0, 2.05, -0.02, PI / 2]);
      for (const [x, h] of [[-0.5, 0.42], [-0.38, 0.36], [0.44, 0.44]]) { b.add('iron', rod(0.011, h, 6), STEEL, [x, 1.36 - h / 2, 0.5]); b.add('iron', block(0.06, 0.05, 0.02, 0.006), IRON, [x, 1.36 - h, 0.5]); }
    },
    anvil(b) {
      b.add('wood', turned([[0, 0], [0.27, 0], [0.25, 0.08], [0.24, 0.34], [0.245, 0.36], [0, 0.36]], 18), '#7b5638'); b.add('iron', hoop(0.247, 0.013), IRON, [0, 0.26, 0, PI / 2]);
      b.add('iron', cut([[-0.2, 0], [0.18, 0], [0.16, 0.05], [0.09, 0.09], [0.08, 0.15], [0.14, 0.19], [0.24, 0.2], [0.26, 0.29], [-0.16, 0.29], [-0.27, 0.275], [-0.4, 0.27], [-0.27, 0.215], [-0.13, 0.18], [-0.08, 0.13], [-0.1, 0.08], [-0.19, 0.045]], 0.17, 0.015), '#6d7382', [0, 0.36, 0]);
      b.add('shine', block(0.4, 0.012, 0.15, 0.004), STEEL, [0.05, 0.655, 0]); b.add('wood', rod(0.016, 0.36, 8), PALE, [0.06, 0.69, 0.02, 0, 0.5, PI / 2]); b.add('shine', block(0.08, 0.08, 0.15, 0.012), '#8f97a6', [-0.1, 0.71, 0.1, 0, 0.5]);
    },
    barrel(b) {
      const at = t => 0.2 + Math.sin(t * PI) * 0.055, H = 0.72; for (let i = 0; i < 16; i++) { const g = new THREE.LatheGeometry(Array.from({ length: 9 }, (_, k) => V2(at(k / 8), k / 8 * H)), 2, i / 16 * 2 * PI + 0.012, PI / 8 - 0.024); b.add('wood', g, OAK, [], 0.16); }
      b.add('wood', turned([[0, 0.02], [0.195, 0.02], [0.2, 0.05]], 24), OAKD); b.add('wood', turned([[0.196, H - 0.05], [0.19, H - 0.04], [0, H - 0.04]], 24), OAK); for (const t of [0.1, 0.32, 0.68, 0.9]) b.add('iron', turned([[at(t - 0.03) + 0.004, H * (t - 0.03)], [at(t) + 0.01, H * t], [at(t + 0.03) + 0.004, H * (t + 0.03)]], 28), IRON, [], 0.03);
      for (const [x, z, r] of [[0.05, 0.04, 0.3], [-0.07, 0.0, -0.25], [0, -0.07, 0.1]]) { b.add('wood', rod(0.014, 0.8, 7), PALE, [x, 0.92, z, 0.05, 0, r * 0.6]); b.add('shine', block(0.05, 0.13, 0.012, 0.005), STEEL, [x - r * 0.24, 1.33, z + 0.02, 0.05, 0, r * 0.6]); }
    },
    crate(b) {
      const S = 0.6; b.add('wood', block(S - 0.06, S - 0.06, S - 0.06), OAKD, [0, S / 2, 0]);
      for (let i = 0; i < 4; i++) { const y = 0.075 + i * 0.15; for (const s of [-1, 1]) { b.add('wood', block(S - 0.03, 0.138, 0.025, 0.007), PALE, [0, y, s * (S / 2 - 0.03)], 0.14); b.add('wood', block(0.025, 0.138, S - 0.03, 0.007), PALE, [s * (S / 2 - 0.03), y, 0], 0.14); } b.add('wood', block(S - 0.02, 0.025, 0.138, 0.007), PALE, [0, S - 0.01, -0.225 + i * 0.15], 0.14); }
      for (const x of [-1, 1]) for (const z of [-1, 1]) { b.add('wood', block(0.075, S, 0.03, 0.007), OAK, [x * 0.262, S / 2, z * 0.293]); for (const y of [0.06, S - 0.06]) b.add('iron', ball(0.012, 7, 5), IRON, [x * 0.262, y, z * 0.31]); }
      b.add('wood', block(0.62, 0.07, 0.024, 0.007), OAK, [0, S / 2, 0.29, 0, 0, 0.72]);
    },
    /** A wall of Boggrin's work on an oak frame: a shield, a hammer, and the katana that fits nobody's hand. */
    rack(b) {
      for (const s of [-1, 1]) { b.add('wood', block(0.09, 1.75, 0.09, 0.015), WALNUT, [s * 0.78, 0.88, 0]); b.add('wood', block(0.12, 0.07, 0.5, 0.02), WALNUT, [s * 0.78, 0.035, 0]); b.add('wood', ball(0.06), WALNUT, [s * 0.78, 1.79, 0]); }
      for (let i = 0; i < 6; i++) b.add('wood', block(1.48, 0.2, 0.03, 0.008), OAK, [0, 0.55 + i * 0.205, -0.02], 0.13); b.add('wood', block(1.7, 0.09, 0.12, 0.02), WALNUT, [0, 1.7, 0]);
      const blade = [], edge = []; for (let i = 0; i <= 14; i++) { const t = i / 14, x = -0.62 + t * 0.86, y = Math.pow(1 - t, 2) * 0.12; blade.push([x, y + 0.018]); edge.unshift([x + (i === 0 ? 0.05 : 0), y - 0.018]); }
      b.add('shine', cut([...blade, ...edge].reverse(), 0.018, 0.004), '#eef3fb', [0.04, 1.42, 0.07], 0); b.add('shine', rod(0.055, 0.016, 18), BRASS, [0.29, 1.42, 0.07, 0, 0, PI / 2]); b.add('cloth', rod(0.021, 0.26, 10), '#9c2f3c', [0.43, 1.42, 0.07, 0, 0, PI / 2 - 0.03]); for (let i = 0; i < 6; i++) b.add('cloth', hoop(0.021, 0.005), '#f0e2c8', [0.33 + i * 0.04, 1.42, 0.07, 0, PI / 2 + (i % 2 ? 0.4 : -0.4)]); b.add('shine', ball(0.025, 10, 8), BRASS, [0.565, 1.417, 0.07]);
      for (const x of [-0.4, 0.2]) b.add('iron', pipe([[x, 1.38, 0], [x, 1.37, 0.08], [x, 1.41, 0.11]], 0.012, 10, 6), IRON);
      b.add('iron', turned([[0, 0.06], [0.1, 0.055], [0.22, 0.02], [0.25, 0], [0.25, -0.012], [0, 0.03]], 30), '#6f7f9e', [-0.42, 0.95, 0.02, PI / 2]); b.add('shine', hoop(0.245, 0.016), BRASS, [-0.42, 0.95, 0.03]); b.add('shine', turned([[0.075, 0], [0.06, 0.04], [0, 0.06]], 18), BRASS, [-0.42, 0.95, 0.06, PI / 2]);
      b.add('wood', rod(0.022, 0.72, 8), PALE, [0.2, 0.92, 0.05, 0, 0, 0.1]); b.add('iron', block(0.3, 0.16, 0.15, 0.025), '#7f8796', [0.17, 1.24, 0.07, 0, 0, 0.1]); b.add('shine', turned([[0, 0], [0.035, 0.01], [0.03, 0.12], [0.06, 0.14], [0.013, 0.16], [0.02, 0.58], [0, 0.66]].map(([r, y]) => [r * 0.8, y])), STEEL, [0.52, 0.55, 0.05]);
    },
    /** The hearth: a stone fireplace with a carved mantel, logs and firedogs. */
    hearth(b) {
      for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) b.add('stone', block(0.34 + (i % 2 ? 0.05 : 0), 0.215, 0.5, 0.025), STONE, [s * 0.62, 0.17 + i * 0.22, 0], 0.13); b.add('stone', block(0.46, 0.1, 0.6, 0.02), STONED, [s * 0.62, 0.05, 0]); b.add('stone', cut([[0, 0], [0.16, 0.2], [0, 0.2]], 0.24), STONED, [s * 0.5, 1.02, 0.24, 0, PI / 2]); }
      b.add('stone', block(1.7, 0.08, 0.95, 0.02), STONED, [0, 0.04, 0.18]); b.add('stone', block(0.95, 1.2, 0.08), '#33292c', [0, 0.65, -0.2]); for (let i = 0; i < 7; i++) b.add('stone', cut([[-0.085, 0], [0.085, 0], [0.105, 0.24], [-0.105, 0.24]], 0.5), STONE, [-0.54 + i * 0.18, 0.95 + (i === 3 ? 0.03 : 0), 0.01], 0.13);
      b.add('wood', block(1.85, 0.11, 0.66, 0.03), WALNUT, [0, 1.27, 0.04]); for (let r = 0; r < 4; r++) { const w = 1.3 - r * 0.2; for (let i = 0; i < 4; i++) b.add('stone', block(w / 4 - 0.012, 0.23, 0.42 - r * 0.02, 0.025), STONE, [-w / 2 + w / 4 * (i + 0.5), 1.45 + r * 0.24, -0.04], 0.13); } b.add('stone', block(0.86, 0.09, 0.52, 0.02), STONED, [0, 2.38, -0.04]);
      for (const [x, z, a, y] of [[0, 0.08, 0.2, 0.17], [0.02, -0.06, -0.25, 0.17], [0, 0.02, 0.05, 0.28]]) { b.add('wood', rod(0.055, 0.62, 10), '#5a3b28', [x, y, z, 0, a, PI / 2]); b.add('glow', rod(0.03, 0.4, 7), '#ff5a1c', [x, y - 0.04, z + 0.02, 0, a, PI / 2], 0.1); } b.fire(-0.13, 0.26, 0.05, 1.05).fire(0.12, 0.26, 0.02, 1.25).fire(0, 0.28, 0.1, 0.9);
      for (const s of [-1, 1]) { b.add('iron', rod(0.018, 0.34, 8), IRON, [s * 0.34, 0.25, 0.24]); b.add('shine', ball(0.035), BRASS, [s * 0.34, 0.44, 0.24]); candle(b, s * 0.7, 1.325, 0.12, 0.13); } bottle(b, -0.38, 1.325, 0.08, '#79b7c9', 0.9); book(b, 0.32, 1.325, 0.06, 0.2, 0.05, '#7a3b3b'); book(b, 0.38, 1.325, 0.06, 0.23, 0.05, '#3b5a7a');
    },
    /** Shelves of potions, or of books. */
    shelf(b, { books }) {
      for (const s of [-1, 1]) b.add('wood', block(0.06, 1.7, 0.36, 0.012), WALNUT, [s * 0.52, 0.85, 0]); b.add('wood', block(1.0, 1.66, 0.025), OAKD, [0, 0.85, -0.16]); b.add('wood', block(1.2, 0.08, 0.44, 0.02), WALNUT, [0, 1.73, 0]); b.add('wood', block(1.12, 0.09, 0.4, 0.015), WALNUT, [0, 0.045, 0]);
      const tones = ['#7a3040', '#2f4b78', '#3f6a4c', '#8a6a34', '#573a70', '#2e6a70'], glass = ['#c04bff', '#48d6a0', '#ff7a5a', '#5aa8ff', '#ffd45a'];
      for (let r = 0; r < 4; r++) { const y = 0.1 + r * 0.4; if (r) b.add('wood', block(1.0, 0.035, 0.34, 0.008), OAK, [0, y - 0.018, 0]); if (books) { let x = -0.46; while (x < 0.4) { const w = 0.045 + b.rnd() * 0.04; if (b.rnd() < 0.9) book(b, x + w / 2, y, 0.03, 0.22 + b.rnd() * 0.1, w, tones[Math.floor(b.rnd() * 6)]); x += w + 0.004; } } else for (let i = 0; i < 5; i++) bottle(b, -0.38 + i * 0.19 + (b.rnd() - 0.5) * 0.03, y, (b.rnd() - 0.5) * 0.12, glass[Math.floor(b.rnd() * 5)], 1.0 + b.rnd() * 0.45); }
    },
    /** Domminus's cauldron, on three feet over a small fire. */
    cauldron(b, { light = '#b47bff' }) {
      for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * PI; b.add('stone', new THREE.IcosahedronGeometry(0.09, 1), STONED, [Math.cos(a) * 0.4, 0.04, Math.sin(a) * 0.4, b.rnd() * 6, b.rnd() * 6, 0, [1.1, 0.8, 1]], 0.15); }
      for (const a of [0.2, 1.3, 2.4]) b.add('wood', rod(0.035, 0.5, 8), '#4a3024', [0, 0.07, 0, 0, a, PI / 2]); b.fire(-0.08, 0.09, 0.12, 0.75).fire(0.1, 0.09, 0.08, 0.7);
      for (let i = 0; i < 3; i++) { const a = i / 3 * 2 * PI + PI / 2; b.add('iron', pipe([[Math.cos(a) * 0.24, 0.4, Math.sin(a) * 0.24], [Math.cos(a) * 0.32, 0.25, Math.sin(a) * 0.32], [Math.cos(a) * 0.33, 0, Math.sin(a) * 0.33]], 0.026, 12, 7), IRON); }
      b.add('iron', turned([[0, 0.24], [0.18, 0.26], [0.32, 0.38], [0.37, 0.54], [0.33, 0.7], [0.3, 0.75], [0.35, 0.8], [0.345, 0.82], [0.28, 0.79], [0.28, 0.74], [0.3, 0.6]], 30), '#4b4f5b'); b.add('glow', turned([[0, 0.752], [0.29, 0.745]], 26), light, [], 0); for (let i = 0; i < 9; i++) { const a = b.rnd() * 6.3, r = b.rnd() * 0.2; b.add('glow', ball(0.02 + b.rnd() * 0.025, 9, 7), new THREE.Color(light).lerp(new THREE.Color('#ffffff'), 0.35), [Math.cos(a) * r, 0.755, Math.sin(a) * r], 0.1); }
      for (const s of [-1, 1]) b.add('iron', hoop(0.06, 0.013), IRON, [s * 0.39, 0.66, 0, 0, 0, 0]); b.add('wood', rod(0.018, 0.7, 8), PALE, [0.12, 1.0, -0.02, 0.1, 0, -0.35]);
    },
    /** A round table with a cloth, jars and a crystal. */
    witchtable(b) {
      b.add('wood', turned([[0, 0], [0.26, 0], [0.24, 0.05], [0.07, 0.1], [0.06, 0.2], [0.1, 0.32], [0.05, 0.42], [0.09, 0.5], [0.09, 0.6], [0, 0.6]], 18), WALNUT); b.add('wood', turned([[0, 0.6], [0.44, 0.6], [0.46, 0.62], [0.44, 0.645], [0, 0.645]], 32), OAK);
      const cloth = new THREE.CylinderGeometry(0.465, 0.5, 0.22, 64, 3, true), p = cloth.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), low = (0.11 - p.getY(i)) / 0.22, r = Math.hypot(p.getX(i), p.getZ(i)) + Math.sin(a * 11) * 0.028 * low; p.setX(i, Math.cos(a) * r); p.setZ(i, Math.sin(a) * r); } cloth.computeVertexNormals(); b.add('cloth', cloth, '#46305f', [0, 0.545, 0], 0); b.add('cloth', turned([[0, 0.655], [0.466, 0.655]], 48), '#46305f', [], 0); b.add('cloth', hoop(0.38, 0.008), '#d9b45c', [0, 0.656, 0, PI / 2]);
      bottle(b, -0.24, 0.655, 0.1, '#48d6a0', 1.3); bottle(b, 0.27, 0.655, 0.02, '#ff7a5a', 1.1); bottle(b, 0.18, 0.655, -0.2, '#5aa8ff', 1.4); candle(b, -0.18, 0.655, -0.2, 0.16);
      b.add('shine', turned([[0, 0], [0.07, 0], [0.05, 0.03], [0.055, 0.05], [0, 0.04]], 16), BRASS, [0, 0.655, 0.06]); b.add('glass', ball(0.095, 22, 16), '#d9c4ff', [0, 0.785, 0.06], 0); b.add('glow', ball(0.04, 12, 9), '#a76bff', [0, 0.785, 0.06], 0);
    },
    plant(b) {
      b.add('clay', turned([[0, 0], [0.14, 0], [0.2, 0.26], [0.225, 0.27], [0.225, 0.32], [0.19, 0.32], [0.18, 0.27], [0, 0.27]], 22), '#a85f42');
      for (let i = 0; i < 34; i++) { const a = i * 2.4, k = 0.4 + b.rnd() * 0.5, lean = 0.25 + b.rnd() * 0.75; b.add('leaf', new THREE.ShapeGeometry(new THREE.Shape([[0, 0], [0.045, 0.18], [0.035, 0.36], [0, 0.52], [-0.035, 0.36], [-0.045, 0.18]].map(q => V2(...q)))), ['#4d7f45', '#66994f', '#386338'][i % 3], [Math.sin(a) * 0.05, 0.27, Math.cos(a) * 0.05, lean, a, 0, k + 0.3], 0.12); }
      for (let i = 0; i < 6; i++) { const a = i * 1.05; b.add('leaf', ball(0.035, 9, 7), '#d58bff', [Math.sin(a) * 0.17, 0.66 + (i % 3) * 0.06, Math.cos(a) * 0.17]); }
    },
    /** A ruined corner of the old outer wall, with its bricked-up door. The bricks are as worn as the wall. */
    wall(b) {
      const W = 3.2, rows = 9, top = x => 2.45 - Math.max(0, -0.85 - x) * 1.7, h = 0.27; for (let r = 0; r < rows; r++) { let x = -W / 2 - (r % 2 ? 0.2 : 0); while (x < W / 2 - 0.05) { const w = 0.36 + b.rnd() * 0.2, a = Math.max(x, -W / 2), z = Math.min(x + w, W / 2), y = r * h + h / 2; x += w; const inDoor = Math.abs((a + z) / 2) < 0.52 && y < 1.55; if (z - a < 0.08 || inDoor || y > top(a) || r === rows - 1 && b.rnd() < 0.45) continue; b.add('stone', block(z - a - 0.012, h - 0.012, 0.5 + b.rnd() * 0.04, 0.03), STONE, [(a + z) / 2, y, 0], 0.14); } }
      b.add('stone', block(1.16, 1.7, 0.3), '#5b5550', [0, 0.85, -0.05]); for (let r = 0; r < 12; r++) for (let i = 0; i < 5; i++) { const x = -0.42 + i * 0.21 + (r % 2 ? 0.05 : -0.05), y = 0.07 + r * 0.125; if (Math.abs(x) < 0.5) b.add('stone', block(0.2, 0.113, 0.1, 0.014), '#97705e', [x, y, 0.13 + b.rnd() * 0.02], 0.18); }
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.add('stone', block(0.17, 0.33, 0.58, 0.025), STONED, [s * 0.6, 0.17 + i * 0.34, 0], 0.1); for (let i = 0; i < 7; i++) { const a = (i + 0.5) / 7 * PI; b.add('stone', cut([[-0.12, 0], [0.12, 0], [0.15, 0.22], [-0.15, 0.22]], 0.58), STONED, [Math.cos(a) * 0.52, 1.36 + Math.sin(a) * 0.3, 0, 0, 0, a - PI / 2], 0.1); }
      b.add('iron', hoop(0.05, 0.012), IRON, [0.3, 0.8, 0.2]);
      // the return along the drop, broken lower toward the camera
      for (let r = 0; r < 8; r++) for (let i = 0; i < 7 - r * 0.8; i++) { const z = 0.45 + i * 0.44 + (r % 2 ? 0.2 : 0); if (z < 3.3) b.add('stone', block(0.42, h - 0.012, 0.428, 0.03), STONE, [W / 2 - 0.24, r * h + h / 2, z, 0, (b.rnd() - 0.5) * 0.03], 0.14); }
      for (const [x, z, s, a] of [[1.0, 3.0, 0.24, 0.5], [0.85, 2.55, 0.16, 1.1], [-1.75, 0.3, 0.22, 0.3]]) b.add('stone', block(s * 1.4, s, s, 0.03), STONE, [x, s / 2, z, 0, a]);
    },
  };

  // ------------------------------------------------------------ rifts, floor and sky
  const time = { value: 0 };
  // Every layer of the tear uses this: its ragged edge breathes, and `ray` is the line of sight in the rift's own space.
  const TEAR_VS = `varying vec2 p; varying vec3 ray; uniform float time;
    void main(){ vec3 q = position; q.x *= 1.0 + 0.045 * sin(time * 2.6 + q.y * 7.0) + 0.02 * sin(time * 7.0 + q.y * 19.0); p = q.xy; ray = q - (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(q, 1.0); }`;
  const NOISE = `float h(vec2 v){ return fract(sin(dot(v, vec2(127.1, 311.7))) * 43758.5453); }
    float n(vec2 v){ vec2 i = floor(v), f = fract(v); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
    float cloud(vec2 v){ return n(v) * 0.5 + n(v * 2.1 + 7.0) * 0.3 + n(v * 4.3 + 3.0) * 0.2; }`;
  // Space behind the tear. Each sheet of cloud or stars lies `d` behind the opening, so they slide past each other as you walk by.
  const SPACE_FS = `varying vec2 p; varying vec3 ray; uniform float time, solid; uniform vec3 tint; ${NOISE}
    vec2 at(float d){ return p + ray.xy / max(abs(ray.z), 0.3) * d; }
    float stars(vec2 v, float cells, float rare, float big){ vec2 g = v * cells, i = floor(g), f = fract(g) - 0.5; float s = h(i); vec2 o = (vec2(h(i + 3.1), h(i + 5.7)) - 0.5) * 0.6; return step(rare, s) * smoothstep(big, big * 0.25, length(f - o)) * (0.55 + 0.45 * sin(time * (1.0 + s * 3.0) + s * 90.0)); }
    void main(){ if (solid < h(floor(gl_FragCoord.xy))) discard;
      vec2 far = at(5.0), mid = at(2.2), near = at(0.8); vec3 cool = vec3(0.10, 0.22, 0.55);
      vec3 col = vec3(0.022, 0.010, 0.07) + tint * 0.05;
      col += tint * smoothstep(0.45, 0.85, cloud(far * 0.55 + vec2(time * 0.012, 0.0))) * 0.55 + cool * smoothstep(0.5, 0.9, cloud(far * 0.5 + 21.0)) * 0.8;
      col += mix(tint, vec3(1.0, 0.55, 0.85), 0.4) * smoothstep(0.58, 0.95, cloud(mid * 1.1 - vec2(0.0, time * 0.03))) * 0.6;
      col += vec3(0.8, 0.88, 1.0) * stars(far, 2.6, 0.55, 0.11) + vec3(1.0) * stars(mid + 4.0, 3.4, 0.72, 0.12) + mix(tint, vec3(1.0), 0.6) * stars(near + vec2(0.0, -time * 0.05), 4.2, 0.86, 0.13);
      gl_FragColor = vec4(col, 1.0); }`;
  const FLAT_FS = 'uniform float solid; uniform vec3 tint; void main(){ gl_FragColor = vec4(tint * solid, 1.0); }';
  const HALO_FS = 'varying vec2 p; uniform float time, solid, power; uniform vec3 tint; void main(){ float r = length(p); gl_FragColor = vec4(tint * pow(max(0.0, 1.0 - r), 2.0) * power * solid * (0.92 + 0.08 * sin(time * 5.0)), 1.0); }';
  const HALO_VS = 'varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
  const calm = root.matchMedia?.('(prefers-reduced-motion: reduce)');
  /** What fills an open arch: the tear of the Universe Rift film (js/portal_cinematic.js, same ragged SIDES), with space behind it,
   *  a white-hot rim, light on the stone and the ground, motes drifting out, small bolts and floating stones. `foot` is where it starts.
   *  Drawn after the scenery and before whoever stands close behind it (js/world3d.js placeActor), so they show in front of it.
   *  Godot: ShaderMaterials on the same meshes, GPUParticles3D for the motes, a MultiMesh for the stones. */
  function rift(light, foot) {
    const G = new THREE.Group(), T = 2.0, W = 1.36, SIDES = root.AVRiftArt.SIDES, N = SIDES[0].length, tint = new THREE.Color(light), solid = { value: 1 }, seed = seeded(Math.round(tint.getHex()) + 5);
    const pts = []; for (let i = 0; i < N; i++) pts.push([SIDES[1][i] * W, ((i + 0.5) / N - 0.5) * T]); pts.push([0, T / 2]); for (let i = N - 1; i >= 0; i--) pts.push([-SIDES[0][i] * W, ((i + 0.5) / N - 0.5) * T]); pts.push([0, -T / 2]);
    const tear = grow => new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => V2(x + Math.sign(x) * grow, y * (1 + grow / T * 2)))));
    const layer = (geo, vertexShader, fragmentShader, c, order, z, add, more = {}) => { const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { time, solid, tint: { value: c }, ...more }, vertexShader, fragmentShader })); m.position.set(0, foot + T / 2, z); m.renderOrder = order; G.add(m); return m; };
    const pale = tint.clone().lerp(new THREE.Color('#ffffff'), 0.82), disc = () => new THREE.CircleGeometry(1, 32), halo = (r, power, order, z) => { const m = layer(disc(), HALO_VS, HALO_FS, tint, order, z, true, { power: { value: power } }); m.scale.set(r, r * 1.15, 1); return m; };
    halo(1.55, 1.1, 1, -0.12); layer(tear(0.115), TEAR_VS, FLAT_FS, tint.clone().multiplyScalar(0.85), 2, -0.06, true); layer(tear(0.045), TEAR_VS, FLAT_FS, pale, 3, -0.03, true); layer(tear(0), TEAR_VS, SPACE_FS, tint, 4, 0, false); halo(1.7, 0.3, 5, 0.42);
    const pool = halo(1.5, 0.75, 1, 0.75); pool.rotation.x = -PI / 2; pool.position.y = foot + 0.012;
    const COUNT = 54, motes = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(COUNT * 3), 3)), new THREE.PointsMaterial({ color: pale, size: 0.075, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); motes.frustumCulled = false; motes.renderOrder = 7; G.add(motes);
    const seeds = Array.from({ length: COUNT }, () => [seed(), seed() * PI * 2, 0.5 + seed(), seed() < 0.35 ? -1 : 1]); // drifting out toward you, or (-1) being drawn in
    const bolts = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(4 * 5 * 2 * 3), 3)), new THREE.LineBasicMaterial({ color: pale, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); bolts.frustumCulled = false; bolts.renderOrder = 7; G.add(bolts);
    const ROCKS = 7, rocks = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ color: '#7d766f', flatShading: true, emissive: tint, emissiveIntensity: 0.12 }), ROCKS); rocks.frustumCulled = false; G.add(rocks);
    const rockSeeds = Array.from({ length: ROCKS }, (_, i) => ({ side: i % 2 ? 1 : -1, x: 0.42 + seed() * 0.95, y: 0.35 + seed() * 2.0, z: 0.36 + seed() * 0.4, s: 0.028 + seed() * 0.05, w: seed() * 6 })), o = new THREE.Object3D(); let boltAt = 0;
    G.userData.update = (now, fade) => {
      solid.value = fade; const t = calm?.matches ? 0 : now / 1000, p = motes.geometry.attributes.position;
      motes.material.opacity = 0.9 * fade;
      seeds.forEach(([s, a, v, way], i) => { const k = (t * 0.13 * v + s) % 1, out = way > 0 ? k : 1 - k, turn = a + out * 1.6, r = 0.35 + out * 0.75; p.setXYZ(i, Math.cos(turn) * r * 0.85, foot + T / 2 + Math.sin(turn) * r * 1.15 + out * 0.25, 0.04 + Math.sin(k * PI) * 0.12 + out * out * 1.1 * (0.4 + s)); }); p.needsUpdate = true;
      rockSeeds.forEach((r, i) => { o.position.set(r.side * r.x, foot + r.y + Math.sin(t * 0.9 + r.w) * 0.07, r.z); o.rotation.set(t * 0.4 + r.w, t * 0.3 + r.w, 0); o.scale.set(r.s * 1.2, r.s, r.s); o.updateMatrix(); rocks.setMatrixAt(i, o.matrix); }); rocks.instanceMatrix.needsUpdate = true;
      if (now > boltAt || now < boltAt - 1000) { boltAt = now + 90 + Math.random() * 120; bolts.visible = !calm?.matches && fade > 0.5 && Math.random() < 0.45; if (!bolts.visible) return; const q = bolts.geometry.attributes.position; let i = 0; // cosmetic chance only
        for (let b = 0; b < 4; b++) { const e = 1 + Math.floor(Math.random() * (N - 2)), side = b % 2; let x = (side ? 1 : -1) * SIDES[side ? 1 : 0][e] * W, y = foot + (e + 0.5) / N * T, z = 0.02; for (let k = 0; k < 5; k++) { const nx = x + (side ? 1 : -1) * (Math.random() * 0.1 - 0.01), ny = y + (Math.random() - 0.5) * 0.16, nz = z + Math.random() * 0.1; q.setXYZ(i++, x, y, z); q.setXYZ(i++, nx, ny, nz); x = nx; y = ny; z = nz; } } q.needsUpdate = true; }
    };
    return G;
  }
  let slabs = null;
  /** Worn flagstones, 4 tiles to the picture: worn edges and joints are painted in. */
  function flagstones() {
    if (slabs) return slabs; const r = seeded(9), N = 512, rows = [0, 0.17, 0.33, 0.52, 0.68, 0.84, 1], stones = rows.slice(1).map((_, i) => { const n = 4 + Math.floor(r() * 2), off = r() * 0.2, cuts = Array.from({ length: n }, (_, k) => off + (k + (r() - 0.5) * 0.35) / n); return cuts.map((c, k) => ({ a: c, b: k + 1 < n ? cuts[k + 1] : cuts[0] + 1, tone: 0.8 + r() * 0.3, warm: (r() - 0.5) * 0.05 })); });
    const shade = (u, v) => { const j = Math.max(0, rows.findIndex(t => t > v) - 1), s = stones[j].find(s => u >= s.a && u < s.b || u + 1 >= s.a && u + 1 < s.b), x = u >= s.a && u < s.b ? u : u + 1; const wob = (cloud(u, v, 12, 12, 3) - 0.5) * 0.012, edge = Math.min(x - s.a, s.b - x, v - rows[j], rows[j + 1] - v) + wob, joint = Math.min(1, Math.max(0, (edge - 0.001) / 0.008)), n = cloud(u, v, 16, 16, 4);
      const t = (0.5 + n * 0.5) * s.tone * (0.32 + joint * 0.68); return [t * (0.92 + s.warm), t * 0.94, t * (1.04 - s.warm)]; };
    const map = paint(N, shade); map.anisotropy = 8;
    return slabs = new THREE.MeshLambertMaterial({ map, color: '#85848a' });
  }
  /** The island: one paved surface, with rough rock falling away below its edge. `tiles` is a list of [x, y]. */
  function island(tiles) {
    const group = new THREE.Group(), has = new Set(tiles.map(t => t.join())), pos = [], uv = [], norm = [], index = [];
    for (const [x, y] of tiles) { const i = pos.length / 3; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { pos.push(x + a, 0, y + b); uv.push((x + a) / 4, -(y + b) / 4); norm.push(0, 1, 0); } index.push(i, i + 2, i + 1, i + 1, i + 2, i + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index);
    const floor = new THREE.Mesh(g, flagstones()); floor.receiveShadow = true; floor.userData.shared = true; group.add(floor);
    const b = new Build(77); for (const [x, y] of tiles) for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { if (has.has((x + dx) + ',' + (y + dy))) continue; const cx = x + 0.5 + dx * 0.47, cz = y + 0.5 + dy * 0.47, side = dx ? PI / 2 : 0;
      b.add('stone', block(1.02, 0.17, 0.2, 0.03), STONE, [cx, 0.0, cz, 0, side], 0.1); b.add('stone', block(1.0, 0.8, 0.14, 0.03), STONED, [cx, -0.46, cz, 0, side], 0.12); // Godot: the same kerb as a MeshInstance3D along the edge
      for (let k = 0; k < 2; k++) b.add('stone', new THREE.IcosahedronGeometry(0.55, 1), k ? '#45434b' : '#5a5759', [cx - dx * (0.15 + k * 0.4) + (b.rnd() - 0.5) * 0.3, -0.98 - k * 0.6, cz - dy * (0.15 + k * 0.4) + (b.rnd() - 0.5) * 0.3, b.rnd() * 6, b.rnd() * 6, 0, [1.1, 0.95 + b.rnd() * 0.5, 0.9]], 0.15); }
    const rock = b.join(); rock.children.forEach(m => { m.castShadow = false; }); group.add(rock); return group;
  }
  /** Something for metal to reflect: a dim sky, a warm side and a cool side. Godot: a ReflectionProbe or the sky itself. */
  function reflections(renderer) {
    const s = new THREE.Scene(), wall = (c, x, y, z, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); }; s.background = new THREE.Color('#1b2140');
    wall('#ffc98a', -6, 2, 3, 4, 3); wall('#9fb6ff', 6, 4, 1, 5, 4); wall('#dfe6ff', 0, 8, 0, 6, 6); wall('#ffb070', 3, 1, 6, 2, 2);
    const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, 0.06); p.dispose(); s.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); return t.texture;
  }

  const made = new Map();
  /** A model by name, ready to place. The same name and options share one set of meshes' geometry. */
  function make(name, opt = {}) {
    const id = name + JSON.stringify(opt); if (!made.has(id)) { const b = new Build(id.length * 31 + name.charCodeAt(0)); MODELS[name](b, opt); made.set(id, b.join()); }
    const group = made.get(id).clone(); group.userData.flames = group.children.filter(m => m.userData.flame != null); if (opt.light && (name === 'arch' || name === 'rift')) { const r = rift(opt.light, name === 'rift' ? 0.01 : 0.17); group.add(r); group.userData.rift = r; } return group;
  }
  /** Once a frame: rifts move and flames lick. `fade` is set by js/world3d.js on a model the camera is about to run into. */
  function tick(now, flames, rifts = []) { time.value = now / 1000 % 1000;
    for (const g of rifts) if (g.visible) g.userData.rift.userData.update(now, g.userData.fade ?? 1);
    for (const f of flames) { const t = now / 130 + f.userData.flame * 7, s = 1 + Math.sin(t) * 0.13 + Math.sin(t * 2.3) * 0.07; f.scale.set(1.9 - s * 0.9, s, 1.9 - s * 0.9); f.rotation.z = Math.sin(t * 0.6) * 0.09; } }
  root.AVBastionModels = { names: Object.keys(MODELS), make, island, reflections, tick };
})(typeof window !== 'undefined' ? window : globalThis);
