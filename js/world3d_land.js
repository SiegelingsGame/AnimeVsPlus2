/* ANIME VS+ Adventure — the open world's land in 3D (three.js r149). js/world3d.js asks for one chunk at a time.
 * A chunk's ground is painted once by js/world_ground.js, the painter 2D uses, onto one texture: one draw call for flat
 * ground, one for rock and one for each kind of tree. The sea is a sunken floor with one moving sheet of glints over it.
 * Godot: ground = GridMap or baked chunk meshes, rock = MeshInstance3D per chunk, trees = MultiMeshInstance3D. */
(function (root) {
  'use strict';
  const THREE = root.THREE, W = root.AVWorld, Ground = root.AVWorldGround, GEO = root.AVWorldGeography;
  if (!THREE || !W || !Ground) return;
  const K = W.K, PX = 16, CHUNK = 16, SEA = -0.16;
  const art = Ground.painter(PX, PX);
  const nearest = t => { t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; return t; };
  const rock = h => 0.55 + 0.8 * h;

  /** Height of the rock's surface at a tile corner: the mean of the tiles round it, so ridges slope instead of stepping. */
  function corner(m, x, y) {
    if (m.square) return m.techno ? 1.9 : 1.7; // built walls: level and upright
    let sum = 0, n = 0, open = 0;
    for (const [a, b] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) { const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= m.w || Y >= m.h) continue; const i = Y * m.w + X; if (m.tiles[i] === K.CLIFF) { sum += rock(m.height[i]); n++; } else open++; }
    if (!n) return 0;
    const rough = (GEO.speck(x, y, 5) - 0.5) * 0.5; return Math.max(0.35, sum / n * (open ? 0.62 : 1) + rough);
  }
  /** Where something on top of a rock tile stands. */
  const rockTop = (m, x, y) => (corner(m, x, y) + corner(m, x + 1, y) + corner(m, x, y + 1) + corner(m, x + 1, y + 1)) / 4;

  /** How far the rock's corner at grid point (x, y) stands off the grid: outer corners are cut in, inner ones filled, and
   *  long sides wander, so no wall follows the tiles. */
  function drift(m, x, y) {
    if (m.square) return [0, 0];
    let n = 0, dx = 0, dy = 0;
    for (const [a, b] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) { const X = x + a, Y = y + b; if (X >= 0 && Y >= 0 && X < m.w && Y < m.h && m.tiles[Y * m.w + X] === K.CLIFF) { n++; dx += a + 0.5; dy += b + 0.5; } }
    if (!n) return [0, 0];
    const [pull, loose] = [[0.56, 0], [0.12, 0.24], [-0.36, 0], [0, 0.3]][n - 1];   // by how many of the four tiles are rock
    return [dx * pull + (GEO.speck(x, y, 11) - 0.5) * loose, dy * pull + (GEO.speck(x, y, 12) - 0.5) * loose];
  }
  /** Does the land meet water here? Those tiles are split finer, so the bank can follow the painted shore. */
  function shore(m, x, y) {
    const wet = m.tiles[y * m.w + x] === K.WATER;
    for (let Y = Math.max(0, y - 1); Y <= Math.min(m.h - 1, y + 1); Y++) for (let X = Math.max(0, x - 1); X <= Math.min(m.w - 1, x + 1); X++) { const t = m.tiles[Y * m.w + X]; if (t !== K.PLAZA && (t === K.WATER) !== wet) return true; }
    return false;
  }
  const BANK = 4, FLAT_EDGE = new Set([K.BRIDGE, K.PLAZA, K.BLDG, K.WALL, K.FLOOR, K.GATE]);   // these keep their square edge
  /** Is this tile split into BANK x BANK pieces? */
  const isSplit = (m, x, y) => { if (x < 0 || y < 0 || x >= m.w || y >= m.h) return false; const t = m.tiles[y * m.w + x]; return t !== K.VOID && !FLAT_EDGE.has(t) && shore(m, x, y); };
  /** Ground height from the painted wetness: level, then a short slope down to the sea's floor. */
  const bankHeight = (m, u, v) => SEA * Math.max(0, Math.min(1, (Ground.groundAt(m, u, v).wet - 0.42) / 0.18));

  const SIDE = [[0, 1, 0, 1, 1, 1], [1, 0, 1, 1, 1, 0], [0, -1, 1, 0, 0, 0], [-1, 0, 0, 0, 0, 1]];   // neighbour, then the edge's two corners
  /** A corner of cut rock follows the lowest rock at it, so cut rock slopes instead of leaving spikes. */
  const shareAt = (rocks, u, v) => { let k = 1; for (const [a, b] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) k = Math.min(k, rocks.get(W.key(u + a, v + b))?.share ?? 1); return k; };
  /** Move the rock on and round tile (x, y) to its cut height, whichever chunk it is in. Each face is lit by its new slope:
   *  with the old light, steep faces catch their own shadow in ribs. */
  function settle(rocks, x, y) { settleAll(rocks, [{ x, y }]); }
  /** The same for many tiles at once; rock they share is only worked out one time. */
  function settleAll(rocks, tiles) {
    const near = new Set(); for (const { x, y } of tiles) for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const r = rocks.get(W.key(x + a, y + b)); if (r) near.add(r); }
    for (const r of near) {
      const { position, normal } = r.mesh.geometry.attributes, P = position.array, end = r.i + r.count;
      for (let n = r.i; n < end; n++) { const up = r.home[n * 3 + 1]; if (up > 0) P[n * 3 + 1] = up * shareAt(rocks, r.at[n * 2], r.at[n * 2 + 1]); }
      for (let n = r.i; n < end; n += 3) {
        const i = n * 3, ax = P[i + 3] - P[i], ay = P[i + 4] - P[i + 1], az = P[i + 5] - P[i + 2], bx = P[i + 6] - P[i], by = P[i + 7] - P[i + 1], bz = P[i + 8] - P[i + 2];
        const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, len = Math.hypot(nx, ny, nz) || 1;
        for (let k = 0; k < 3; k++) normal.setXYZ(n + k, nx / len, ny / len, nz / len);
      }
      normal.needsUpdate = position.needsUpdate = true;
    }
  }
  const isCut = r => (r?.share ?? 1) < 1;
  /** Take a chunk's rock out of the table when the chunk goes. Rock beside it that leaned on a cut tile stands up again. */
  function forget(rocks, blocks) {
    for (const r of blocks) rocks.delete(W.key(r.x, r.y));
    for (const r of blocks) if (isCut(r)) settle(rocks, r.x, r.y);
  }
  /** Meshes for one chunk. rocks: every rock tile on show, by tile, so that rock cut in one chunk meets the rock in the next;
   *  the caller owns it and calls `forget` with `blocks` when it drops the chunk. walls: rock tall enough to hide the player. */
  // Yield only while the partially painted canvas and vertex lists are private.
  // The final step publishes complete meshes and their rock entries together.
  function* terrainSteps(m, cx, cy, rocks) {
    const x0 = cx * CHUNK, y0 = cy * CHUNK, x1 = Math.min(m.w, x0 + CHUNK), y1 = Math.min(m.h, y0 + CHUNK), span = CHUNK * PX;
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = span; const g = canvas.getContext('2d');
    const flat = { p: [], u: [], n: [] }, stone = { p: [], u: [], c: [], k: [] }, walls = new Map(), color = new THREE.Color();
    const quad = (o, a, b, c, d, ua, ub, uc, ud) => { for (const [v, t] of [[a, ua], [b, ub], [c, uc], [b, ub], [d, ud], [c, uc]]) { o.p.push(v[0], v[1], v[2]); o.u.push(t[0], t[1]); } };
    let wet = false; const blocks = [];
    // Finish writes to the shared border atlas before reading it for the texture.
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x += 4) {
      art.prepare(m, x, y, Math.min(x + 3, x1 - 1), y);
      yield;
    }
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      if ((x - x0) % 8 === 0) yield;
      const i = y * m.w + x, t = m.tiles[i]; if (t === K.VOID) continue;
      const px = (x - x0) * PX, py = (y - y0) * PX, look = m.lookAt(x, y), shade = Ground.COLORS[look].rock;
      if (t === K.PLAZA || t === K.BLDG || t === K.WALL || t === K.FLOOR) { const own = m.pave?.[i]; if (own) root.AVFiveArt.pave(g, px, py, own, (x * 7 + y * 13) % 5); else { paving(g, px, py, look, (x * 7 + y * 13) % 5); art.wear(g, m, x, y, px, py); } } else art.tile(g, m, x, y, px, py, 0);
      const U = (a, b) => [(px + a * PX) / span, 1 - (py + b * PX) / span];
      if (t === K.CLIFF) {
        const h = [corner(m, x, y), corner(m, x + 1, y), corner(m, x, y + 1), corner(m, x + 1, y + 1)], from = stone.p.length / 3;
        // the top is split along the flatter diagonal and lit by its own slope
        // a point of the rock: place, then the grid corner it belongs to, which `lower` needs after the drift
        const off = [drift(m, x, y), drift(m, x + 1, y), drift(m, x, y + 1), drift(m, x + 1, y + 1)], point = (a, b, up) => { const d = off[a + b * 2]; return [x + a + d[0], up, y + b + d[1], x + a, y + b]; };
        const A = point(0, 0, h[0]), B = point(1, 0, h[1]), E = point(0, 1, h[2]), D = point(1, 1, h[3]);
        if (Math.abs(h[0] - h[3]) < Math.abs(h[1] - h[2])) { tri(stone, A, E, D); tri(stone, A, D, B); } else { tri(stone, A, E, B); tri(stone, B, E, D); }
        const top = stone.p.length / 3 - from, C = Ground.COLORS[look], crown = C.crown || (m.areaKey || m.richRock ? look === 'frost' ? ['#ffffff', '#c4d5e6'] : [C.g[3], C.tall[1]] : null);
        for (let k = 0; k < top; k++) {
          const n = from + k; color.set(shade[0]);
          if (crown) { const u = stone.p[n * 3], v = stone.p[n * 3 + 2], grown = Ground.patch(u, v), r = GEO.speck(x, y, 20 + (k / 3 | 0)); stone.u[n * 2] = u * 0.5; stone.u[n * 2 + 1] = v * 0.5; if (grown >= 0) color.set(crown[grown]); color.offsetHSL(0, 0, (r - 0.5) * 0.07); }
          else stone.u[n * 2] = stone.u[n * 2 + 1] = 0.01;   // the open world's tops stay plain
          stone.c.push(color.r, color.g, color.b);
        }
        for (const [a, b, ax, ay, bx, by] of SIDE) {
          const X = x + a, Y = y + b; if (X >= 0 && Y >= 0 && X < m.w && Y < m.h && m.tiles[Y * m.w + X] === K.CLIFF) continue;
          const P = point(ax, ay, h[ax + ay * 2]), Q = point(bx, by, h[bx + by * 2]), R = point(ax, ay, SEA), S = point(bx, by, SEA);
          if (m.square) { // a built wall: a dark foot, the wall, a lit line near the top
            const cut = (p, k) => [p[0], p[1] * k, p[2], p[3], p[4]], levels = [[1, shade[1]], [0.86, m.techno ? '#7ff0ff' : crown[0]], [0.81, shade[0]], [0.2, shade[3] || shade[2]]];
            levels.forEach(([k, ink], n) => { const next = levels[n + 1]?.[0], lo = next == null ? [R, S] : [cut(P, next), cut(Q, next)], p = cut(P, k), q = cut(Q, k); tri(stone, p, lo[0], lo[1]); tri(stone, p, lo[1], q); color.set(ink); if (n === 1 && m.techno) color.multiplyScalar(1.6); for (let v = 0; v < 6; v++) stone.c.push(color.r, color.g, color.b); });
            continue;
          }
          if (crown) {   // a ledge part of the way down, lit stone above it and dark below
            const ledge = (p, gx, gy, out) => { const k = 0.42 + GEO.speck(gx, gy, 14) * 0.26, o = out * (0.1 + GEO.speck(gx, gy, 15) * 0.2); return [p[0] + a * o, p[1] * k, p[2] + b * o, gx, gy]; };
            const ps = ledge(P, x + ax, y + ay, 1), qs = ledge(Q, x + bx, y + by, 1), pt = ledge(P, x + ax, y + ay, 0.1), qt = ledge(Q, x + bx, y + by, 0.1); pt[1] += 0.05; qt[1] += 0.05;
            const band = (p, q, r, s, ink, k = 0) => { tri(stone, p, r, s); tri(stone, p, s, q); for (let n = 0; n < 6; n++) { color.set(ink); color.offsetHSL(0, 0, k); stone.c.push(color.r, color.g, color.b); } }, r = GEO.speck(x, y, 16 + ax + ay * 2);
            band(P, Q, pt, qt, shade[2], (r - 0.5) * 0.08); band(pt, qt, ps, qs, r < 0.55 ? crown[0] : shade[1]); band(ps, qs, R, S, shade[2], -0.05 + (r - 0.5) * 0.05);
            continue;
          }
          tri(stone, P, R, S); tri(stone, P, S, Q);
          color.set(shade[2]); for (let k = 0; k < 6; k++) stone.c.push(color.r, color.g, color.b);
        }
        const peak = Math.max(...h), block = { x, y, top: peak, visibleTop: peak, i: from, count: stone.p.length / 3 - from, land: true };
        blocks.push(block); if (peak > 1.1) walls.set(W.key(x, y), block);
      }   // rock drifts off its tiles, so the ground below it shows: it is made like any other ground and lies level with it
      if (m.hangs) for (const [a, b, ax, ay, bx, by] of SIDE) { // a piece of ground that hangs in nothing: its side, and the rock under it
        if (W.get(m, x + a, y + b) !== K.VOID) continue; const thin = m.pave?.[i] === root.AVFiveWorlds?.PAVE.light, deep = (u, v) => thin ? 0.12 : 1.1 + GEO.speck(x + u, y + v, 61) * 1.5, pull = thin ? 0 : 0.45;
        const P = [x + ax, 0, y + ay, x + ax, y + ay], Q = [x + bx, 0, y + by, x + bx, y + by], R = [x + ax - a * pull, -deep(ax, ay), y + ay - b * pull, x + ax, y + ay], S = [x + bx - a * pull, -deep(bx, by), y + by - b * pull, x + bx, y + by];
        tri(stone, P, R, S); tri(stone, P, S, Q); for (let k = 0; k < 6; k++) { color.set(thin ? '#8ffcf4' : k === 0 || k === 3 || k === 5 ? shade[1] : shade[3] || shade[2]); stone.c.push(color.r, color.g, color.b); }
      }
      if (isSplit(m, x, y)) {
        const Z = []; for (let b = 0; b <= BANK; b++) for (let a = 0; a <= BANK; a++) Z.push(bankHeight(m, x + a / BANK, y + b / BANK));
        const spot = (a, b) => [x + a / BANK, Z[b * (BANK + 1) + a], y + b / BANK], uv = (a, b) => U(a / BANK, b / BANK);
        for (let b = 0; b < BANK; b++) for (let a = 0; a < BANK; a++) quad(flat, spot(a, b), spot(a, b + 1), spot(a + 1, b), spot(a + 1, b + 1), uv(a, b), uv(a, b + 1), uv(a + 1, b), uv(a + 1, b + 1));
        wet = true; continue;
      }
      const level = t === K.WATER ? SEA : 0; if (level) wet = true;
      const wall = (a, b) => t !== K.WATER && W.get(m, x + a, y + b) === K.WATER, joins = SIDE.map(([a, b]) => isSplit(m, x + a, y + b) && !wall(a, b));
      if (!joins.some(Boolean)) quad(flat, [x, level, y], [x, level, y + 1], [x + 1, level, y], [x + 1, level, y + 1], U(0, 0), U(0, 1), U(1, 0), U(1, 1));
      else {   // beside a split tile: take over its points along the shared edge, or hairlines of sky show between the two
        const rim = [], height = (a, b) => bankHeight(m, x + a, y + b);
        [[0, 1, 1, 1], [1, 1, 1, 0], [1, 0, 0, 0], [0, 0, 0, 1]].forEach(([ax, ay, bx, by], side) => {
          const n = joins[side] ? BANK : 1, before = joins[(side + 3) % 4]; for (let k = 0; k < n; k++) { const a = ax + (bx - ax) * k / n, b = ay + (by - ay) * k / n; rim.push([a, b, k || joins[side] || before ? height(a, b) : level]); }
        });
        rim.forEach(([a, b, up], k) => { const [c, d, to] = rim[(k + 1) % rim.length]; for (const [u, v, h] of [[0.5, 0.5, level], [a, b, up], [c, d, to]]) { flat.p.push(x + u, h, y + v); flat.u.push(...U(u, v)); } });
      }
      if (t !== K.WATER) for (const [a, b, ax, ay, bx, by] of SIDE) {   // the bank
        const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= m.w || Y >= m.h || m.tiles[Y * m.w + X] !== K.WATER) continue;
        const uv = U(ax ? 0.96 : 0.04, ay ? 0.96 : 0.04), ub = U(bx ? 0.96 : 0.04, by ? 0.96 : 0.04);
        quad(flat, [x + ax, 0, y + ay], [x + ax, SEA - 0.1, y + ay], [x + bx, 0, y + by], [x + bx, SEA - 0.1, y + by], uv, uv, ub, ub);   // a little below the water's floor: no crack
      }
    }
    yield;
    const meshes = [], add = (o, material) => {
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(o.u, 2)); if (o.c) geo.setAttribute('color', new THREE.Float32BufferAttribute(o.c, 3));
      if (o === flat) geo.setAttribute('normal', new THREE.Float32BufferAttribute(o.p.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); else geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, material); mesh.receiveShadow = true; meshes.push(mesh); return mesh;
    };
    if (flat.p.length) add(flat, new THREE.MeshLambertMaterial({ map: nearest(new THREE.CanvasTexture(canvas)) }));
    if (stone.p.length) {
      const mesh = add(stone, new THREE.MeshLambertMaterial({ map: m.square ? built(m.techno) : m.areaKey || m.richRock ? crackle() : strata(), vertexColors: true, side: THREE.DoubleSide })); mesh.castShadow = true;
      const home = Float32Array.from(stone.p);
      for (const r of blocks) rocks.set(W.key(r.x, r.y), Object.assign(r, { mesh, home, at: stone.k }));
      for (const wall of walls.values()) wall.lower = top => { wall.share = top / wall.top; };   // the caller settles them together
      // rock next door may be cut already
      const edge = r => r.x === x0 || r.y === y0 || r.x === x1 - 1 || r.y === y1 - 1;
      for (const r of blocks) if (edge(r)) for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (isCut(rocks.get(W.key(r.x + a, r.y + b)))) settle(rocks, r.x + a, r.y + b);
    }
    return { meshes, walls, wet, blocks };
  }
  const tri = (o, a, b, c) => { for (const v of [a, b, c]) { o.p.push(v[0], v[1], v[2]); o.k.push(v[3], v[4]); o.u.push((v[0] + v[2]) * 0.5, v[1] * 0.5); } };
  let strataTex = null, crackleTex = null; const builtTex = {};
  /** Built walls of the five worlds' halls: courses of cut stone, or metal panels. */
  function built(techno) {
    if (builtTex[!!techno]) return builtTex[!!techno];
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, 64, 64);
    if (techno) for (let y = 0; y < 64; y += 32) for (let x = 0; x < 64; x += 32) { g.fillStyle = '#b8b8c0'; g.fillRect(x, y, 32, 1); g.fillRect(x, y, 1, 32); g.fillStyle = '#ffffff'; g.fillRect(x + 1, y + 1, 30, 1); g.fillStyle = '#c4c4cc'; for (const [p, q] of [[3, 3], [27, 3], [3, 27], [27, 27]]) g.fillRect(x + p, y + q, 2, 2); }
    else for (let y = 0, k = 0; y < 64; y += 8, k++) for (let x = -(k % 2) * 8; x < 64; x += 16) { g.fillStyle = GEO.speck(x, y, 5) < 0.4 ? '#dcdcdc' : '#f4f4f4'; g.fillRect(x + 1, y + 1, 15, 7); g.fillStyle = '#a8a4a8'; g.fillRect(x, y, 16, 1); g.fillRect(x, y, 1, 8); }
    const t = nearest(new THREE.CanvasTexture(c)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.isSharedSprite = true; return (builtTex[!!techno] = t);
  }
  /** Pale layered stone, tinted by each corner's colour. */
  function strata() {
    if (strataTex) return strataTex;
    const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); g.fillStyle = '#f4f4f4'; g.fillRect(0, 0, 32, 32);
    for (let i = 0; i < 26; i++) { const v = GEO.speck(i, 3); g.fillStyle = i % 3 ? '#dcdcdc' : '#ffffff'; g.fillRect((v * 32) | 0, (GEO.speck(i, 9) * 32) | 0, 4 + ((v * 97) % 8 | 0), 1); }
    const t = nearest(new THREE.CanvasTexture(c)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.isSharedSprite = true; return (strataTex = t);
  }
  /** The same for the expansion areas, with cracks and pebbles, because their rock fills more of the picture. */
  function crackle() {
    if (crackleTex) return crackleTex;
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), S = (n, k) => GEO.speck(n, k); g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 90; i++) { g.fillStyle = i % 3 ? '#dedede' : '#ffffff'; g.fillRect(S(i, 3) * 64 | 0, S(i, 9) * 64 | 0, 2 + S(i, 4) * 5 | 0, 1); }
    for (let i = 0; i < 9; i++) { let x = S(i, 21) * 64 | 0, y = S(i, 22) * 64 | 0; for (let k = 0; k < 9; k++) { g.fillStyle = '#b4b0b4'; g.fillRect(x & 63, y & 63, 2, 1); x += S(k, 30 + i) < 0.5 ? 1 : 2; y += S(k, 50 + i) < 0.6 ? 1 : -1; } }
    for (let i = 0; i < 12; i++) { const x = S(i, 71) * 60 | 0, y = S(i, 72) * 60 | 0; g.fillStyle = '#c4c0c4'; g.fillRect(x, y + 1, 3, 2); g.fillStyle = '#ffffff'; g.fillRect(x, y, 3, 1); }
    const t = nearest(new THREE.CanvasTexture(c)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.isSharedSprite = true; return (crackleTex = t);
  }
  const slabs = new Map();
  function paving(g, px, py, look, n) {
    const key = `${look === 'rift' ? 'rift' : look === 'storm' ? 'storm' : 'stone'}|${n}`;
    if (!slabs.has(key)) {
      const [a, b, l, s] = key.startsWith('rift') ? ['#c4c2ea', '#b4b1e0', '#dbd9f7', '#8f8bc9'] : key.startsWith('storm') ? ['#6d7189', '#616579', '#80849c', '#454a5e'] : ['#b9b2a4', '#aaa395', '#cbc5b8', '#87806f'];
      const c = document.createElement('canvas'); c.width = c.height = PX; const q = c.getContext('2d'), R = (color, ...r) => { q.fillStyle = color; q.fillRect(...r); };
      R(a, 0, 0, PX, PX); R(n % 2 ? b : l, n % 2 ? 0 : 8, 0, 8, 8); R(n > 2 ? b : a, 4, 8, 8, 8); R(s, 0, 0, PX, 1); R(s, 0, 8, PX, 1); R(s, n % 2 ? 8 : 4, 0, 1, 8); R(s, n % 2 ? 3 : 11, 8, 1, 8); slabs.set(key, c);
    }
    g.drawImage(slabs.get(key), px, py);
  }

  // ---------------------------------------------------------------- trees
  /** Which map sprites stand as solid trees. */
  const TREES = { map_outskirts_a: 'broad', map_outskirts_e: 'pine', map_frost_a: 'snow', map_outskirts_b: 'bush', o_boulder: 'boulder', ...root.AVFiveArt?.TREES };
  const LEAF = { outskirts: '#7fb24c', meadow: '#8fc04f', grove: '#4d9150', heath: '#8f9f5c', steppe: '#a7ab4c', coast: '#9bb158', beach: '#a9b862', highlands: '#7f9c6b', marsh: '#5f8f58', moor: '#7a8262', crypt: '#74738c', abyss: '#6d5f86', ember: '#a8a84c', volcanic: '#8a6a50', frost: '#6fa08a', rift: '#7f9fdc', storm: '#5c8a62', cave: '#86806c', ruins: '#8b9168', terrace: '#86b347', stair: '#b98b45', moth: '#7f6fb4', salt: '#a08fc0', ...root.AVFiveArt?.LEAF };
  /** One tree as a single geometry: 60 to 80 faceted triangles, one unit tall, painted by corner colours. */
  function build(kind) {
    const parts = []; const put = (geo, color, sx, sy, sz, x, y, z, ry = 0) => { const q = geo.index ? geo.toNonIndexed() : geo; q.scale(sx, sy, sz); q.rotateY(ry); q.translate(x, y, z); parts.push([q, new THREE.Color(color)]); };
    const ball = () => new THREE.IcosahedronGeometry(1, 0), cone = () => new THREE.ConeGeometry(1, 1, 7, 1, true), trunk = (r, h, c) => put(new THREE.CylinderGeometry(0.7, 1, 1, 5, 1, true), c, r, h, r, 0, h / 2, 0);
    if (root.AVFiveArt?.tree(kind, { put, ball, cone, trunk })) { /* js/five_worlds_art.js made it */ }
    else if (kind === 'broad') { trunk(0.075, 0.44, '#7a5636'); put(ball(), '#f2f2f2', 0.37, 0.3, 0.35, 0, 0.66, 0, 0.4); put(ball(), '#d8dcd0', 0.25, 0.21, 0.25, -0.25, 0.5, 0.08, 1.3); put(ball(), '#c9d0c2', 0.25, 0.2, 0.25, 0.25, 0.52, 0.06, 2.2); }
    else if (kind === 'pine' || kind === 'snow') { const s = kind === 'snow'; trunk(0.06, 0.24, '#6d4c34'); put(cone(), s ? '#a9c4c0' : '#c4ccba', 0.34, 0.42, 0.34, 0, 0.36, 0); put(cone(), s ? '#cfe2e4' : '#dde3d2', 0.27, 0.38, 0.27, 0, 0.58, 0, 0.5); put(cone(), '#ffffff', 0.18, 0.34, 0.18, 0, 0.82, 0, 1); }
    else if (kind === 'bush') { put(ball(), '#e6ead8', 0.4, 0.34, 0.36, 0, 0.26, 0); put(ball(), '#cdd4bd', 0.26, 0.22, 0.26, 0.24, 0.18, 0.1, 1); }
    else put(ball(), '#ffffff', 0.44, 0.4, 0.4, 0, 0.26, 0, 0.6);
    const p = [], n = [], c = [];
    for (const [geo, color] of parts) { geo.computeVertexNormals(); const a = geo.attributes; for (let i = 0; i < a.position.count; i++) { p.push(a.position.getX(i), a.position.getY(i), a.position.getZ(i)); n.push(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i)); const low = 0.72 + 0.34 * Math.min(1, a.position.getY(i)); c.push(color.r * low, color.g * low, color.b * low); } geo.dispose(); }
    const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); out.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return out;
  }
  const stock = {};
  /** Instances of one kind of tree. The entries work like the sprite props' `facing` list, so the same fade applies. */
  function trees(kind, objects, m) {
    const S = stock[kind] || (stock[kind] = { geo: build(kind), mat: new THREE.MeshLambertMaterial({ vertexColors: true, side: ['pine', 'snow', 'dead', 'twist', 'palm', 'flame', 'giant', 'glitch'].includes(kind) ? THREE.DoubleSide : THREE.FrontSide }) });
    const mesh = new THREE.InstancedMesh(S.geo, S.mat, objects.length), matrix = new THREE.Matrix4(), color = new THREE.Color(), facing = [];
    objects.forEach((o, i) => {
      const r = GEO.speck(o.x, o.y, 7), look = m.lookAt(o.x, o.y), grown = kind === 'bush' ? 1 : kind === 'boulder' ? 0.8 : 1.16, size = (o.scale || 1) * grown * (0.94 + r * 0.16), up = m.tiles[o.y * m.w + o.x] === K.CLIFF ? rockTop(m, o.x, o.y) - 0.12 : 0;
      const p = { x: o.x + 0.5 + (r - 0.5) * 0.24, y: up, z: o.y + 0.55 + (GEO.speck(o.x, o.y, 8) - 0.5) * 0.24, width: size, depth: size, size, ry: r * 6.28, tree: true, cut: 1, i }; facing.push(p);
      place(matrix, p); mesh.setMatrixAt(i, matrix);
      color.set(root.AVFiveArt?.OWN[o.key] || (kind === 'boulder' ? Ground.COLORS[look].rock[0] : kind === 'snow' && look === 'frost' ? '#a8cbc4' : LEAF[look])); color.offsetHSL((r - 0.5) * 0.035, 0, (GEO.speck(o.x, o.y, 9) - 0.5) * 0.07); mesh.setColorAt(i, color);
    });
    mesh.castShadow = true; mesh.receiveShadow = true; mesh.userData.shared = true; return { mesh, facing };
  }
  const euler = new THREE.Euler(), quat = new THREE.Quaternion(), at = new THREE.Vector3(), size3 = new THREE.Vector3();
  const place = (matrix, p) => matrix.compose(at.set(p.x, p.y, p.z), quat.setFromEuler(euler.set(0, p.ry || 0, 0)), size3.set(p.width * p.cut, p.size * p.cut, (p.depth || p.size) * p.cut));

  /** A soft dark patch under every upright prop, so sprites sit on the ground. */
  let blot = null;
  function shadows(spots) {
    if (!blot) {
      const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d'); g.fillStyle = 'rgba(24,18,34,.34)'; for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (Math.hypot(x - 7.5, y - 7.5) < 7.4) g.fillRect(x, y, 1, 1);
      const geo = new THREE.PlaneGeometry(1, 0.5); geo.rotateX(-Math.PI / 2); blot = { geo, mat: new THREE.MeshBasicMaterial({ map: nearest(new THREE.CanvasTexture(c)), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }) };
    }
    const mesh = new THREE.InstancedMesh(blot.geo, blot.mat, spots.length), matrix = new THREE.Matrix4();
    spots.forEach(([x, y, z, s], i) => mesh.setMatrixAt(i, matrix.makeScale(s, 1, s).setPosition(x, y + 0.015, z))); mesh.userData.shared = true; return mesh;
  }
  /** Glints that drift over all water near the player. Godot: a ShaderMaterial with scrolling UVs. */
  function glints() {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    for (let i = 0; i < 26; i++) { g.fillStyle = i % 3 ? 'rgba(210,242,248,.42)' : 'rgba(255,255,255,.62)'; g.fillRect((GEO.speck(i, 1) * 60) | 0, (GEO.speck(i, 2) * 63) | 0, 3 + i % 4, 1); }
    const map = nearest(new THREE.CanvasTexture(c)); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(24, 24);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(96, 96).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false })); mesh.position.y = SEA + 0.02; mesh.renderOrder = 1; mesh.frustumCulled = false; return mesh;
  }

  // ---------------------------------------------------------------- landmarks
  const GROWN = 1.3, molds = new Map();
  /** A landmark's part list (js/world_landmarks.js) as two geometries: lit stone, and the parts that shine. */
  function mold(key) {
    if (molds.has(key)) return molds.get(key);
    const make = { box: d => new THREE.BoxGeometry(...d), cyl: ([a, b, h, n]) => new THREE.CylinderGeometry(a, b, h, n), ball: r => new THREE.IcosahedronGeometry(r, 1), cone: ([r, h, n]) => new THREE.ConeGeometry(r, h, n), ring: ([r, t]) => new THREE.TorusGeometry(r, t, 5, 20) };
    const out = [[[], [], []], [[], [], []]], c = new THREE.Color();
    for (const [shape, dims, color, x, y, z, o = {}] of root.AVWorldLandmarks.MODELS[key]) {
      let geo = make[shape](dims); if (geo.index) geo = geo.toNonIndexed(); geo.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(euler.set(o.rx || 0, o.ry || 0, o.rz || 0)).setPosition(x, y, z)); geo.computeVertexNormals(); c.set(color);
      const [p, n, k] = out[o.glow ? 1 : 0], a = geo.attributes; for (let i = 0; i < a.position.count; i++) { p.push(a.position.getX(i), a.position.getY(i), a.position.getZ(i)); n.push(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i)); k.push(c.r, c.g, c.b); } geo.dispose();
    }
    const geos = out.map(([p, n, k]) => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(k, 3)); return geo; });
    molds.set(key, geos); return geos;
  }
  function landmark(o) {
    const group = new THREE.Group(), mats = [new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true }), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true })];
    mold(o.key).forEach((geo, i) => { const mesh = new THREE.Mesh(geo, mats[i]); mesh.castShadow = !i; mesh.receiveShadow = !i; mesh.userData.sharedGeo = true; group.add(mesh); });
    group.position.set(o.x + 0.5, 0, o.y + 0.5); group.scale.setScalar(GROWN);
    return { group, fade(target, off) { const dz = group.position.z - target.z, hides = !off && dz > 0.4 && dz < 7 && Math.abs(group.position.x - target.x) < 2.8; for (const m of mats) m.opacity += ((hides ? 0.16 : 1) - m.opacity) * 0.2; } };
  }
  /** Landmarks beyond the fog show as pale shapes on the horizon, in their true direction. */
  function skyline(m) {
    const group = new THREE.Group(), NEAR = 33, FAR = 150, AT = 46;
    const marks = m.landmarks.map(l => { const mat = new THREE.MeshBasicMaterial({ fog: false, transparent: true, depthWrite: false }), mesh = new THREE.Mesh(mold(l.key)[0], mat); mesh.userData.sharedGeo = true; mesh.renderOrder = -1; group.add(mesh); return { l, mesh, mat }; });
    return { group, update(target, sky) { for (const { l, mesh, mat } of marks) { const dx = l.x - target.x, dz = l.y - target.z, d = Math.hypot(dx, dz); mesh.visible = d > NEAR && d < FAR; if (!mesh.visible) continue; const k = Math.min(1, AT / d); mesh.position.set(target.x + dx * k, 0, target.z + dz * k); mesh.scale.setScalar(GROWN * 1.7 * Math.max(0.55, k)); mat.color.copy(sky).multiplyScalar(0.72); mat.opacity = 0.75 * Math.min(1, (d - NEAR) / 12) * Math.min(1, (FAR - d) / 40); } } };
  }

  root.AVWorld3DLand = { landmark, skyline, terrainSteps, settleAll, forget, trees, TREES, place, shadows, glints, rockTop, SEA };
})(window);
