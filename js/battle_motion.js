/* ANIME VS+: fighters that move around the battlefield (presentation only).
 * Extends the 3D battle scene (js/battle3d.js). Rules, menus and HUD are untouched: the engine has already resolved an action when
 * consume() runs, so this only decides where everyone stands while it plays. Nothing here is ever read by the engine.
 *   - Melee fighters run in, and stay in: they circle whoever they are fighting.
 *   - Ranged fighters open up range first, then shoot from the side of their cover.
 *   - A shot that lands catches its target leaning out of cover. A shot that misses finds them ducked behind it.
 *   - Everyone runs at the pace of their own SPD, and a Blitz flashes its fighter round behind an enemy.
 *   - Between actions people peek, shuffle and change cover.
 * It moves each unit's `home` (where the scene thinks it stands), so all existing attacks, effects and cameras follow along.
 * The cover is the map's own set pieces (js/battle_dressing.js) where a scene has them, else built from its rock, trees, walls and colours.
 * Off with ?stillbattle, and in previews. Godot: a NavigationAgent3D per fighter and a "take positions" step awaited before the attack track.
 */
(function (root) {
  'use strict';
  const THREE = root.THREE, R = root.AVRender;
  if (!THREE || !R || !R.Battle3D) return;
  const Base = R.Battle3D;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z), UP = V3(0, 1, 0);
  const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), between = (a, b) => a + Math.random() * (b - a);
  const off = /[?&]stillbattle\b/.test(root.location ? root.location.search : '');
  // Tuning. Distances in world units (1 = one tile), speeds in units a second, times in ms.
  const TUNE = {
    reach: 5.7, melee: 0.95, safe: 6, run: 10.5, jog: 3.8, longestRun: 1300, crouch: 0.4,
    // how much wider the battlefield is than the old line-up needed: cover, scenery and reach spread by `room` (areas with props of
    // their own close by take `areaRoom`), and the wide camera stands back as far as it needs to within `lens`
    room: 1.45, areaRoom: 1.2, lens: [1.05, 1.75], classicLens: [0.6, 1.9],
    // how SPD shows: 50 is an ordinary runner; `pace` is the slowest and the quickest, as a share of that
    spd: 50, pace: [0.5, 1.8], blitz: 170, blitzStare: 750,
    leanBefore: 430, leanAfter: 330,
    // where cover stands, by terrain: x, z, and what it is (none: the map's own small pieces). Open country has next to none and is
    // fought in the open; woods have trunks and boulders; caves have rock walls and boulders. Never a ring: unevenly spread.
    cover: {
      open: [[-3.9, -1.4], [3.7, 2.3]],
      built: [[-3.9, -1.2], [3.7, 1.9], [0.9, -4.1], [-1.9, 3.9]],
      forest: [[-4.3, -1.2, 'boulder'], [3.9, 2.7, 'tree'], [0.9, -4.6, 'fallen'], [-2.5, 4.3, 'tree'], [4.9, -2.3, 'tree']],
      cave: [[-4.5, -0.9, 'cliff'], [4.2, 2.4, 'boulder'], [1.9, -4.5, 'cliff'], [-1.5, 4.6, 'boulder']]
    },
    roam: 6.3, // how far out fighters go where the cover is big
    spread: 0.45
  };
  const RANGED = ['RANGER', 'MAGE', 'HEALER', 'SUMMONER', 'TACTICIAN'];
  const HURT = e => e.amount > 0 && !['heal', 'stat'].includes(e.kind);
  // What a map's cover is made of, by the wall of its battle place (js/battle_places*.js); anything else uses its rock.
  const BUILT = ['houses', 'row', 'mill', 'kilns', 'quay', 'hulls', 'decks', 'hold'], WOODED = ['trees'], ROCKY = ['cave', 'grotto', 'shaft', 'crater'];

  /** The set pieces of a dressed map that a fighter can duck behind, cut down to size: solid, about waist to head high, not on fire. */
  function setPieces(biome, site) {
    const W = root.AVBattleDressing, P = root.AVBattlePlaces; if (!W || !P || !W.DRESS || !P.tools) return [];
    const list = ((W.SITES || {})[site] || {}).near || (W.DRESS[biome] || W.DRESS.outskirts).near, out = [], box = new THREE.Box3();
    for (const parts of list) {
      if (parts.some(p => p[6] && p[6].glow === 1)) continue;
      const geos = P.tools.mold(THREE, [{ parts, at: new THREE.Matrix4() }]); box.makeEmpty();
      for (const g of geos) if (g.attributes.position.count) { g.computeBoundingBox(); box.union(g.boundingBox); }
      const w = box.max.x - box.min.x, s = Math.min(1, 2.3 / w, 2.1 / box.max.y);
      const bulk = Math.max(...parts.map(([shape, d, , , y]) => shape === 'ball' ? Math.min(d * 2, y + d) : shape === 'box' ? Math.min(d[0], d[1]) : shape === 'cyl' ? Math.min(Math.max(d[0], d[1]) * 2, d[2]) : Math.min(d[0] * 2, d[1])));
      if (s < 0.6 || box.max.y * s < 0.75 || bulk * s < 0.55) { geos.forEach(g => g.dispose()); continue; }
      for (const g of geos) { const a = g.attributes.color.array; for (let i = 0; i < a.length; i++) a[i] = Math.pow(a[i], 1.6); g.translate(-(box.max.x + box.min.x) / 2, 0, -(box.max.z + box.min.z) / 2); } // same colour depth as the ring of scenery
      out.push({ geos, s, from: list.indexOf(parts), r: clamp(w * s / 2, 0.65, 0.98) });
    }
    return out;
  }

  /** How far a piece of cover reaches from its middle in direction `d`: long things like a car are an ellipse. */
  function edge(c, d) {
    if (!c.half) return c.r;
    const n = Math.hypot(d.x, d.z) || 1, cos = Math.cos(c.yaw), sin = Math.sin(c.yaw), along = (d.x * cos - d.z * sin) / n, across = (d.x * sin + d.z * cos) / n;
    return 1 / Math.hypot(along / c.half[0], across / c.half[1]);
  }
  const clearOf = (c, v) => { const d = v.clone().sub(c.at); return d.length() > edge(c, d) + 0.15; };

  /** A small tiling pixel texture, drawn over white so the material's colour shows through. */
  function pixels(paint) {
    const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 32, 32); paint(g);
    const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.encoding = THREE.sRGBEncoding; t._ownedCanvas = true; return t;
  }

  /** The battle cameras (the `battleView` setting): 'classic' stands still with one side on the left and the other on the right, 'vs' circles
   *  the line-up and cuts in on attacks, 'action' lets the fighters move. Every battle map has to work in all three. */
  const VIEWS = ['classic', 'vs', 'action'];
  class MovingBattle extends Base {
    initialize(canvas, B) { this.view = off ? 'vs' : VIEWS.includes(this.o.view) ? this.o.view : 'vs'; this.dynamic = this.view === 'action' && !this.o.preview; super.initialize(canvas, B); }

    /** City maps fight in the street (js/battle_city.js) instead of a field. */
    buildLandscape(S, P, rnd) {
      if (!this.o.city || this.o.preview || !root.AVBattleCity) return super.buildLandscape(S, P, rnd);
      this.city = root.AVBattleCity.build(THREE, S, { night: this.biome === 'storm' || !!P.dark, rnd, still: !this.dynamic }); this.landscape = { site: 'city', biome: this.biome };
    }
    // ------------------------------------------------------------ cover, from the map's own scenery
    /** What kind of ground this is: 'open' | 'built' | 'forest' | 'cave' (TUNE.cover). */
    terrain() {
      const site = this.o.site || 'wild', wall = this.place && this.place.wall;
      if (this.place) return BUILT.includes(wall) ? 'built' : WOODED.includes(wall) ? 'forest' : ROCKY.includes(wall) ? 'cave' : 'open';
      return site === 'cave' ? 'cave' : site === 'town' || site === 'castle' ? 'built' : this.biome === 'grove' ? 'forest' : 'open';
    }
    build() {
      super.build(); this.cover = []; this.room = this.place ? TUNE.areaRoom : TUNE.room; this.reach = TUNE.reach * this.room;
      if (!this.dynamic) return;
      if (this.city) { this.cover = this.city.cover; return; } // a street brings its own (js/battle_city.js)
      // the few small trees at the arena's edge now stand where people run and the close-up cameras pass: this cover replaces them
      const gone = new THREE.Matrix4().makeScale(0, 0, 0);
      (this.dressing ? [] : this.landscapeTrees || []).forEach((t, i) => { if (Math.hypot(t.x, t.z) < 12) this.scene.traverse(o => { if (o.isInstancedMesh && i < o.count) o.setMatrixAt(i, gone); }); });
      const land = this.terrain(); if (land === 'forest' || land === 'cave') this.reach = TUNE.roam * this.room;
      this.widen();
      const P = this.P, site = this.o.site || 'wild', wall = this.place && this.place.wall;
      const grain = { rough: pixels(g => { for (let i = 0; i < 90; i++) { g.fillStyle = i % 3 ? '#0000001f' : '#ffffff40'; g.fillRect((i * 37) % 32, (i * 53 + i * i) % 32, 2, 1 + i % 2); } }),
        brick: pixels(g => { for (let y = 0; y < 32; y += 8) { g.fillStyle = '#00000055'; g.fillRect(0, y + 7, 32, 1); for (let x = y % 16 ? 4 : 12; x < 32; x += 16) g.fillRect(x, y, 1, 8); g.fillStyle = '#ffffff44'; g.fillRect(0, y, 32, 1); } }),
        plank: pixels(g => { g.fillStyle = '#00000060'; for (let y = 7; y < 32; y += 8) g.fillRect(0, y, 32, 1); g.fillRect(0, 0, 3, 32); g.fillRect(29, 0, 3, 32); g.fillStyle = '#ffffff33'; for (let y = 0; y < 32; y += 8) g.fillRect(3, y, 26, 1); for (const y of [3, 27]) { g.fillStyle = '#e8d8b0'; g.fillRect(1, y, 1, 1); g.fillRect(30, y, 1, 1); } }) };
      const mat = (c, map = 'rough') => { const m = new THREE.MeshLambertMaterial({ color: c, flatShading: true, map: grain[map] }); if (land === 'open') m.color.convertSRGBToLinear(); return m; };
      const rock = [mat(P.side[0]), mat(new THREE.Color(P.side[0]).lerp(new THREE.Color(P.top[2]), 0.45))], moss = mat(P.top[0]);
      const forest = !this.place && ['outskirts', 'grove', 'meadow', 'marsh', 'coast', 'highlands', 'frost'].includes(this.biome);
      const kinds = land === 'built' ? ['wall', 'crates'] : forest ? ['log', 'rock'] : ['rock'];
      const wood = mat('#80603f'), crate = mat('#a87c4e', 'plank'), cut = mat('#b08a5c'), stone = mat(site === 'castle' ? '#8d899b' : new THREE.Color(P.side[0]).lerp(new THREE.Color('#d8c7a5'), 0.45), 'brick'), cap = mat(site === 'castle' ? '#3b3d57' : '#71473c');
      const leaf = mat({ frost: '#d4e9e8', highlands: '#a9c8c6', marsh: '#517e63', grove: '#285b39' }[this.biome] || '#4f8a45');
      const own = this.dressing && (land === 'open' || land === 'built') ? setPieces(this.biome, site) : [], jog = () => (Math.random() - 0.5) * 2 * TUNE.spread;
      TUNE.cover[land].forEach(([bx, bz, big], i) => {
        const px = bx * this.room, pz = bz * this.room;
        if (big) return this.landmark(big, px + jog() * 0.6, pz + jog() * 0.6, { rock: land === 'cave' ? [mat('#8a7059'), mat('#6d5846')] : [mat('#8b8f86'), mat('#767b70')], moss, wood, cut, leaf, wet: land === 'cave' });
        if (own.length && i >= own.length) return; // each thing once
        const x = px + jog(), z = pz + jog();
        const g = new THREE.Group(), piece = own.length ? own[i % own.length] : null, kind = piece ? 'piece' : kinds[i % kinds.length];
        const add = (geo, m, px, py, pz, s, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(px, py, pz); if (s) o.scale.set(...s); o.rotation.set(0, ry, rz); g.add(o); };
        const lump = new THREE.DodecahedronGeometry(1, 0);
        if (piece) piece.geos.forEach((geo, lit) => { if (geo.attributes.position.count) add(geo, lit ? new THREE.MeshBasicMaterial({ vertexColors: true }) : new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), 0, 0, 0, [piece.s, piece.s, piece.s], Math.PI / 2); });
        else if (kind === 'rock') { add(lump, rock[0], 0, 0.36, 0, [0.62, 0.72, 0.8], i); add(lump, rock[1], 0.1, 0.26, 0.62, [0.46, 0.5, 0.42], i * 2); add(lump, moss, -0.05, 0.92, -0.05, [0.4, 0.16, 0.46], i); }
        else if (kind === 'spire') { add(new THREE.ConeGeometry(0.62, 2, 5), rock[0], 0, 0.95, 0, null, i); add(new THREE.ConeGeometry(0.45, 1.2, 5), rock[1], 0.1, 0.55, 0.6, null, i); add(new THREE.ConeGeometry(0.42, 0.95, 5), rock[0], -0.05, 0.42, -0.6, null, i * 2); }
        else if (kind === 'log') { // a fallen trunk, end on to its stump
          const trunk = new THREE.CylinderGeometry(0.4, 0.46, 1.9, 7); trunk.rotateX(Math.PI / 2); add(trunk, wood, 0, 0.42, 0); add(new THREE.CylinderGeometry(0.3, 0.3, 1.94, 7).rotateX(Math.PI / 2), cut, 0, 0.42, 0);
          add(new THREE.CylinderGeometry(0.36, 0.46, 0.95, 7), wood, 0.05, 0.47, -0.75); add(new THREE.CylinderGeometry(0.28, 0.28, 0.02, 7), cut, 0.05, 0.96, -0.75); add(lump, leaf, 0, 0.8, 0.5, [0.34, 0.2, 0.4]);
        } else if (kind === 'bush') { const ball = new THREE.IcosahedronGeometry(1, 1); add(ball, leaf, 0, 0.5, 0.35, [0.62, 0.62, 0.62]); add(ball, leaf, 0.05, 0.42, -0.45, [0.55, 0.52, 0.55]); }
        else if (kind === 'wall') { add(new THREE.BoxGeometry(0.5, 0.95, 1.8), stone, 0, 0.47, 0); add(new THREE.BoxGeometry(0.66, 0.14, 1.96), cap, 0, 1, 0); }
        else { add(new THREE.BoxGeometry(0.95, 0.95, 0.95), crate, 0, 0.47, -0.3, null, 0.2); add(new THREE.BoxGeometry(0.7, 0.06, 0.7), cut, 0, 0.97, -0.3, null, 0.2); add(new THREE.CylinderGeometry(0.34, 0.34, 0.85, 9), wood, 0.05, 0.42, 0.62); add(new THREE.CylinderGeometry(0.36, 0.36, 0.1, 9), cap, 0.05, 0.6, 0.62); }
        const sh = new THREE.Mesh(this.shadowGeo, new THREE.MeshBasicMaterial({ map: this.shadowTex, transparent: true, depthWrite: false }));
        sh.scale.setScalar(1.6); sh.position.y = 0.012; g.add(sh);
        g.position.set(x, 0, z); g.rotation.y = -Math.atan2(z, x) + jog(); // broad side more or less to the middle
        const twin = piece && this.dressing.pieces && this.dressing.pieces[piece.from]; // it moved in from the ring: don't show it twice
        if (twin) { twin.gone = true; for (const t of twin.mats) t._mesh.visible = false; }
        this.scene.add(g); this.cover.push({ kind, at: V3(x, 0, z), r: piece ? piece.r : 0.92, g });
      });
      if (own.length) for (let i = this.dressing.pieces.length; i--;) if (this.dressing.pieces[i].gone) this.dressing.pieces.splice(i, 1);
    }
    /** Move the ring of scenery (js/battle_dressing.js) out with the battlefield. */
    widen() {
      if (this.o.site === 'cave' && !this.place) this.scene.traverse(o => { if (o.isMesh && o.geometry.type === 'ConeGeometry' && Math.hypot(o.position.x, o.position.z) < 27) o.visible = false; }); // where the wide shot now stands
      const D = this.dressing; if (!D || !D.pieces) return; const k = 1 + (this.room - 1) * 0.75;
      for (const p of D.pieces) { p.x *= k; p.z *= k; for (const t of p.mats) t._mesh.position.set(p.x, 0, p.z); }
      for (const w of D.animals || []) w.r *= k;
      this.scene.traverse(o => { if (o.isMesh && o.renderOrder === -1 && o.geometry.type === 'PlaneGeometry') o.scale.setScalar(this.room); }); // the worn ground
    }
    /** The wide shot leans toward where the fight is, and stands back just far enough to keep everyone clear of the menus. */
    orbitShot() {
      const shot = super.orbitShot(), classic = this.view === 'classic' && !this.o.preview;
      if (classic) shot.fn = () => ({ pos: V3(0, 5.4, 15), look: V3(0, 0.9, 0), fov: 42 });
      else if (!this.dynamic) return shot;
      const range = classic ? TUNE.classicLens : TUNE.lens, wide = shot.fn, mid = this.mid ||= V3(0, 0, 0); this.lens ||= range[classic ? 1 : 0];
      shot.fn = (k, t) => {
        const p = wide(k, t), all = !this.units ? [] : classic ? [...this.units.values()] : this.standing(); if (!(this.insets && this.insets.right)) p.look.y -= 0.9; // the fight sits a little high, above the raised turn card
        if (all.length) {
          const lo = V3(99, 0, 99), hi = V3(-99, 0, -99); for (const x of all) { lo.min(x.home); hi.max(x.home); }
          if (!classic) mid.lerp(lo.add(hi).multiplyScalar(0.4).setY(0), 0.03);
          for (let i = classic ? 60 : 1; i--;) this.lens = clamp(this.lens + clamp(this.crowding(p, mid, all), classic ? -0.1 : -0.004, classic ? 0.1 : 0.02), ...range); // classic settles at once and then holds still
        }
        const far = this.lens * (classic ? 1.1 : 1); // classic keeps room at the edges for shields and big swings
        p.pos.set(p.pos.x * far, p.pos.y * (0.75 + far * 0.25), p.pos.z * far).add(mid); p.look.add(mid); return p;
      };
      return shot;
    }
    /** The classic camera never cuts to an attack; it only leaves its place when somebody is scanned. */
    play(shot, at) { if (this.view !== 'classic' || this.o.preview || ['orbit', 'inspect'].includes(shot.name)) super.play(shot, at); }
    /** How far the outermost fighter is over the edge of the open part of the screen (above 0) or inside it (below 0), seen from the wide shot. */
    crowding(p, mid, all) {
      const cam = this.scout ||= new THREE.PerspectiveCamera(), v = this.insets || {}, w = this.W || 1, h = this.H || 1;
      const width = Math.max(1, w - (v.left || 0) - (v.right || 0)), height = Math.max(1, h - (v.top || 0) - (v.bottom || 0));
      cam.fov = p.fov * (this.fovBoost || 1); cam.aspect = this.camera.aspect; cam.view = this.camera.view && { ...this.camera.view };
      cam.position.set(p.pos.x * this.lens, p.pos.y * (0.75 + this.lens * 0.25), p.pos.z * this.lens).add(mid);
      const look = p.look.clone().add(mid); cam.position.lerp(look, 1 - this.portraitPullback); cam.lookAt(look); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
      const card = v.right ? 0 : Math.min(96, height * 0.2); // how far the turn card stands up over the party cards
      let over = -1;
      for (const x of all) for (const y of [0, x.size * 1.15]) {
        const q = x.home.clone().setY(y).project(cam), px = (q.x + 1) / 2 * w, py = (1 - q.y) / 2 * h;
        over = Math.max(over, Math.abs(px - (v.left || 0) - width / 2) / width * 2 - 0.94, Math.abs(py - (v.top || 0) - height / 2) / height * 2 - 0.96, x.u.side === 'party' ? (py - (h - (v.bottom || 0) - card)) / height * 2 : -1);
      }
      return over * 0.2;
    }
    /** Something big: a tree, a boulder, a fallen giant or a stretch of rock wall. Taller than a fighter, so it turns to glass when it hides one. */
    landmark(kind, x, z, { rock, moss, wood, cut, leaf, wet }) {
      const g = new THREE.Group(), mine = new Map(), rnd = Math.random, lump = new THREE.DodecahedronGeometry(1, 0);
      const add = (geo, m, px, py, pz, s, rx = 0, ry = 0, rz = 0) => { if (!mine.has(m)) { const own = m.clone(); own.transparent = true; if (!wet) own.color.convertSRGBToLinear(); mine.set(m, own); } const o = new THREE.Mesh(geo, mine.get(m)); o.position.set(px, py, pz); if (s) o.scale.set(...s); o.rotation.set(rx, ry, rz); g.add(o); };
      let half, tall;
      if (kind === 'cliff') { // broad side along z
        for (let i = 0; i < 6; i++) { const t = (i - 2.5) / 2.5, h = 1.75 - Math.abs(t) * 0.75 + rnd() * 0.3; add(lump, rock[i % 2], (rnd() - 0.5) * 0.35, h * 0.62, t * 1.75, [0.78, h, 0.72], 0, i * 1.3); }
        for (let i = 0; i < 5; i++) add(lump, rock[(i + 1) % 2], (i % 2 ? 0.75 : -0.7), 0.16, (i - 2) * 0.8, [0.34, 0.3, 0.4], 0, i);
        half = [0.85, 2.3]; tall = 2.9;
      } else if (kind === 'boulder') {
        add(lump, rock[0], 0, 0.85, 0, [1.2, 1.25, 1.45], 0, rnd() * 6); add(lump, rock[1], 0.35, 0.5, 1.15, [0.75, 0.8, 0.7], 0, 1); add(lump, rock[1], -0.5, 0.3, -1.2, [0.5, 0.45, 0.5], 0, 2);
        if (!wet) add(lump, moss, -0.05, 1.85, -0.1, [0.75, 0.22, 0.9], 0, 1);
        half = [1.2, 1.65]; tall = 2;
      } else if (kind === 'fallen') {
        add(new THREE.CylinderGeometry(0.62, 0.74, 4.2, 9), wood, 0, 0.62, 0, null, Math.PI / 2); add(new THREE.CylinderGeometry(0.5, 0.5, 4.24, 9), cut, 0, 0.62, 0, null, Math.PI / 2);
        add(new THREE.CylinderGeometry(0.12, 0.2, 1.3, 6), wood, 0.2, 1.35, 0.9, null, 0.3, 0, -0.5); add(lump, moss, 0, 1.2, -0.5, [0.5, 0.16, 1.0]);
        half = [0.75, 2.2]; tall = 1.35;
      } else {
        add(new THREE.CylinderGeometry(0.5, 0.72, 6, 9), wood, 0, 3, 0);
        for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.3; add(new THREE.ConeGeometry(0.3, 1.3, 5), wood, Math.cos(a) * 0.72, 0.22, Math.sin(a) * 0.72, null, Math.sin(a) * 0.95, 0, -Math.cos(a) * 0.95); }
        const ball = new THREE.IcosahedronGeometry(1, 1); for (const [a, b, c, k] of [[0, 7.1, 0, 2.3], [1.5, 6.4, 0.6, 1.5], [-1.3, 6.5, -0.8, 1.6], [0.2, 6.3, -1.6, 1.3]]) add(ball, leaf, a, b, c, [k, k * 0.85, k]);
        half = [0.85, 0.85]; tall = 6;
      }
      const sh = new THREE.Mesh(this.shadowGeo, new THREE.MeshBasicMaterial({ map: this.shadowTex, transparent: true, depthWrite: false })); sh.scale.set(half[0] * 2, 1, half[1] * 3.2); sh.position.y = 0.012; g.add(sh);
      const yaw = -Math.atan2(z, x) + (rnd() - 0.5) * 0.4; g.position.set(x, 0, z); g.rotation.y = yaw;
      this.scene.add(g); this.cover.push({ kind, at: V3(x, 0, z), half, yaw, g, tall, mats: [...mine.values()], a: 1 });
    }
    /** Is this piece between the camera and somebody? */
    hidesSomeone(c) {
      const cam = this.camera.position;
      return this.standing().some(x => {
        const to = x.home.clone().sub(cam).setY(0), len = to.length() || 1; to.divideScalar(len);
        const d = c.at.clone().sub(cam).setY(0), along = d.dot(to); if (along < 0 || along > len + 0.2) return false;
        d.addScaledVector(to, -along); return d.length() < edge(c, d) + 0.05 && lerp(cam.y, x.size * 0.75, along / len) < c.tall; // a head showing over it, or round its side, is fine
      });
    }
    makeUnits() {
      super.makeUnits();
      if (this.dynamic) for (const x of this.units.values()) { x.home.multiplyScalar(1 + (this.room - 1) * 0.6); x.g.position.copy(x.home); }
      for (const x of this.units.values()) x.move = { path: null, vel: V3(0, 0, 0), crouch: 0, crouchTo: 0, foe: null, cover: null, next: performance.now() + between(900, 2200), puff: 0, plans: [] };
    }

    // ------------------------------------------------------------ who, and where
    standing() { const now = performance.now(); return [...this.units.values()].filter(x => !R.shownVitals(this, x.u, now).dead); }
    /** How quick this fighter is on their feet, from their current SPD. */
    pace(x) { return clamp(Math.pow((x.u.spd || 0) / TUNE.spd, 1.3), ...TUNE.pace); }
    foesOf(x) { return this.standing().filter(o => o.u.side !== x.u.side); }
    nearest(x) { return this.foesOf(x).sort((a, b) => a.home.distanceTo(x.home) - b.home.distanceTo(x.home))[0] || null; }
    ranged(x) { return RANGED.includes(x.u.cls) && !x.u.isBoss; }
    hides(x) { return !x.u.isBoss && x.size < 2.2; }
    gap(a, b) { return TUNE.melee * (a.size + b.size) / 2; }
    inside(v) { v.y = 0; const r = v.length(); return r > this.reach ? v.multiplyScalar(this.reach / r) : v; }
    /** Fighters look at whoever they are fighting, or where they are running. */
    teamCenter(side) {
      const x = this.looking; if (!x) return super.teamCenter(side);
      if (x.move.stare) { if (performance.now() < x.move.stare.until) return x.move.stare.at.clone(); x.move.stare = null; } // has not noticed yet
      if (x.move.path && !x.move.path.face && x.move.vel.lengthSq() > 1) return x.home.clone().add(x.move.vel).setY(0.8);
      const f = x.move.foe && !x.move.foe.u.dead ? x.move.foe : this.nearest(x);
      return f ? f.home.clone().setY(0.8) : super.teamCenter(side);
    }
    behind(x, c) {
      const foes = this.foesOf(x), threat = foes.reduce((a, f) => a.add(f.home), V3(0, 0, 0)).multiplyScalar(1 / Math.max(1, foes.length));
      return this.inside(this.off(c, c.at.clone().sub(threat).setY(0).normalize(), 0.3));
    }
    off(c, d, gap) { return c.at.clone().addScaledVector(d, edge(c, d) + gap); }
    /** A step out to the side of the cover: the side nearer to where they already are, or the open one. */
    beside(x, c, toward) {
      const from = this.behind(x, c), d = from.clone().sub(c.at).setY(0).normalize(), side = V3(-d.z, 0, d.x);
      if (side.dot(toward.home.clone().sub(c.at)) < 0) side.negate();
      return this.inside(from.addScaledVector(side, edge(c, side) + 0.2));
    }
    freeCover(x, minGap) {
      const taken = [...this.units.values()].filter(o => o !== x && !o.u.dead).map(o => o.move.cover);
      const near = v => Math.min(20, ...this.foesOf(x).map(f => f.home.distanceTo(v)));
      return this.cover.filter(c => !taken.includes(c)).map(c => { const v = this.behind(x, c); return { c, s: Math.min(near(v), minGap + 1) * 2 - v.distanceTo(x.home) * 0.5 + Math.random() }; }).sort((a, b) => b.s - a.s).map(o => o.c)[0] || null;
    }
    /** Somewhere to stand in the open with that much room to the nearest foe, not far from here. */
    openGround(x, room, far = 3.4) {
      const near = v => Math.min(room, ...this.foesOf(x).map(f => f.home.distanceTo(v))); let best = x.home.clone(), score = near(best) * 2;
      for (let i = 0; i < 14; i++) {
        const v = this.inside(x.home.clone().add(V3(between(-far, far), 0, between(-far, far))));
        if (!this.cover.every(c => clearOf(c, v)) || this.standing().some(o => o !== x && o.home.distanceTo(v) < 1.2)) continue;
        const mates = Math.min(3, ...this.standing().filter(o => o !== x && o.u.side === x.u.side).map(o => o.home.distanceTo(v))); // and not all in one spot
        const k = near(v) * 2 + mates - v.distanceTo(x.home) * 0.4; if (k > score) { score = k; best = v; }
      }
      return best;
    }
    /** Open ground beside a target, as near as possible to the side the attacker comes from. */
    toeToToe(x, T, at = T.home) {
      const d = x.home.clone().sub(at).setY(0).normalize(), g = this.gap(x, T);
      const spot = a => at.clone().addScaledVector(d.clone().applyAxisAngle(UP, a), g);
      const clear = v => v.length() <= this.reach && this.cover.every(c => clearOf(c, v)) && this.standing().every(o => o === x || o === T || o.home.distanceTo(v) > 0.9);
      return [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, 3.1].map(spot).find(clear) || spot(0);
    }

    // ------------------------------------------------------------ moving
    /** Points from here to there, round any cover in the way. */
    route(from, to) {
      const pts = [from.clone()]; let a = from;
      const hit = this.cover.map(c => {
        const d = to.clone().sub(a), len = d.length() || 1; d.divideScalar(len);
        const rel = c.at.clone().sub(a), along = rel.dot(d), side = rel.addScaledVector(d, -along);
        return { c, along, len, side, miss: side.length() };
      }).filter(h => h.along > 0.4 && h.along < h.len - 0.4 && h.miss < edge(h.c, h.miss > 0.05 ? h.side : V3(-(to.z - a.z), 0, to.x - a.x)) + 0.1).sort((p, q) => p.along - q.along);
      for (const h of hit) {
        const away = h.miss > 0.05 ? h.side.clone().normalize().negate() : V3(-(to.z - a.z), 0, to.x - a.x).normalize();
        pts.push(this.inside(this.off(h.c, away, 0.45)));
      }
      pts.push(to.clone()); return pts;
    }
    length(pts) { return pts.reduce((n, p, i) => i ? n + p.distanceTo(pts[i - 1]) : 0, 0); }
    send(x, pts, dur, o = {}) { const len = this.length(pts); if (len < 0.05) { x.move.crouchTo = o.duck ? 1 : 0; return; } x.move.path = { pts, len, t0: o.t0 || performance.now(), dur: Math.max(120, dur), duck: !!o.duck, face: !!o.face, fast: len / Math.max(120, dur) * 1000 > 5.5 }; x.move.crouchTo = 0; }
    walk(x, to, speed, o) { const pts = this.route(x.home, to), len = this.length(pts); this.send(x, pts, len / (speed * this.pace(x) * Math.sqrt(this.speed)) * 1000, o); }
    hide(x, c, speed) { if (!c) return; x.move.cover = c; this.walk(x, this.behind(x, c), speed || TUNE.run * 0.8, { duck: true }); }
    travel(x, now, dt) {
      const m = x.move, p = m.path;
      m.crouch += (m.crouchTo - m.crouch) * Math.min(1, dt * 13);
      for (const plan of m.plans.filter(q => now >= q.t0)) { m.plans.splice(m.plans.indexOf(plan), 1); if (!R.shownVitals(this, x.u, now).dead) plan.run(); }
      if (!p) { m.vel.multiplyScalar(Math.max(0, 1 - dt * 16)); return; }
      if (now < p.t0) return;
      const k = clamp((now - p.t0) / p.dur, 0, 1); let left = p.len * (k < 0.5 ? k * (0.8 + 0.4 * k) : 1 - (1 - k) * (0.8 + 0.4 * (1 - k)));
      const was = x.home.clone(); let i = 1;
      for (; i < p.pts.length - 1; i++) { const s = p.pts[i].distanceTo(p.pts[i - 1]); if (left <= s) break; left -= s; }
      const s = p.pts[i].distanceTo(p.pts[i - 1]) || 1; x.home.lerpVectors(p.pts[i - 1], p.pts[i], clamp(left / s, 0, 1));
      if (dt > 0) m.vel.copy(x.home).sub(was).divideScalar(dt);
      if (p.fast && now > m.puff) { m.puff = now + 95; this.dust(x); }
      if (k >= 1) { m.path = null; m.crouchTo = p.duck ? 1 : 0; }
    }
    dust(x) {
      const puff = root.AVAttackStyle && root.AVAttackStyle.projectile('m_puff'); if (!puff || root.AVEffectsMode === 'reduced') return;
      const at = x.home.clone();
      this.sprite({ canvas: puff, color: this.P.path[2], t0: performance.now(), dur: 360, size: 0.3, step: (f, k) => { f.mesh.position.copy(at).setY(0.12 + k * 0.35); f.mesh.scale.setScalar(0.25 + k * 0.35); f.mesh.material.opacity = 0.6 * (1 - k); } });
    }
    /** Between actions nobody stands still; the fighter whose turn it is only shifts on the spot, so they are easy to find. */
    idle(x, now) {
      const m = x.move, u = x.u;
      if (now < m.next || m.path || m.plans.length || now < this.busyUntil && this.cast?.has(x) || this.motion.get(u.uid) || u.stunned || u.frozen || u.rest > 0) return;
      const foe = m.foe && this.standing().includes(m.foe) ? m.foe : null, mine = this.B.current === u.uid;
      if (foe && foe.home.distanceTo(x.home) < this.gap(x, foe) + 0.9) {
        const d = x.home.clone().sub(foe.home).setY(0).applyAxisAngle(UP, (Math.random() < 0.5 ? -1 : 1) * between(0.35, 0.8)).normalize();
        const to = foe.home.clone().addScaledVector(d, this.gap(x, foe));
        if (!mine && to.length() < this.reach && this.cover.every(c => clearOf(c, to))) this.walk(x, to, TUNE.jog, { face: true });
        m.next = now + between(1000, 2300); return;
      }
      if (m.cover && (mine || Math.random() < 0.6)) { m.crouchTo = m.crouchTo ? 0 : 1; m.next = now + between(800, 1900); return; }
      const c = !mine && this.hides(x) ? this.freeCover(x, this.ranged(x) ? TUNE.safe : 2.5) : null;
      if (c) { this.hide(x, c); m.next = now + between(3200, 6500); return; }
      // out in the open they keep on their feet: sidestep, drift, keep their distance
      if (!mine) { const f = this.nearest(x), tight = this.standing().some(o => o !== x && o.u.side === x.u.side && o.home.distanceTo(x.home) < 1.9), out = tight || f && f.home.distanceTo(x.home) < (this.ranged(x) ? TUNE.safe : 2.2) ? this.openGround(x, TUNE.safe) : this.inside(x.home.clone().add(V3(between(-1.4, 1.4), 0, between(-1.4, 1.4))));
        if (this.cover.every(k => clearOf(k, out)) && this.standing().every(o => o === x || o.home.distanceTo(out) > 1.6)) this.walk(x, out, TUNE.jog, { face: true }); }
      m.next = now + between(1100, 2600);
    }

    // ------------------------------------------------------------ playing an action
    /** A Blitz is speed: gone in a streak of afterimages, and standing behind an enemy, who takes a moment to turn round. */
    blitzBehind(x) {
      const T = x.move.foe && this.standing().includes(x.move.foe) ? x.move.foe : this.nearest(x); if (!T) return;
      const now = performance.now(), from = x.home.clone(), back = T.home.clone().sub(from).setY(0).normalize(), g = this.gap(x, T) + 0.25;
      const w = Math.random() < 0.5 ? 1 : -1; // a little to one side, so the target does not hide them from the camera
      const spot = [0.55, -0.55, 0.9, -0.9, 0, 1.3, -1.3].map(a => T.home.clone().addScaledVector(back.clone().applyAxisAngle(UP, a * w), g))
        .find(v => v.length() <= this.reach + 0.6 && this.cover.every(c => clearOf(c, v)) && this.standing().every(o => o === x || o === T || o.home.distanceTo(v) > 0.8)); if (!spot) return;
      T.move.stare = { at: from.clone().setY(0.8), until: now + TUNE.blitzStare }; T.move.path = null; T.move.next = now + TUNE.blitzStare + 300;
      x.move.cover = null; x.move.crouchTo = 0; x.move.plans = []; x.move.foe = T; x.move.next = now + 1400;
      const side = V3(-back.z, 0, back.x).multiplyScalar(Math.random() < 0.5 ? 1.1 : -1.1), bend = T.home.clone().add(side); // round them, not through them
      this.send(x, [from, bend, spot], TUNE.blitz / Math.sqrt(this.speed), { fast: true });
      const n = root.AVEffectsMode === 'reduced' ? 3 : 8;
      for (let i = 0; i < n; i++) {
        const k = i / (n - 1), at = k < 0.7 ? from.clone().lerp(bend, k / 0.7) : bend.clone().lerp(spot, (k - 0.7) / 0.3);
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: x.spr.material.map, color: '#ffb37a', transparent: true, opacity: 0, depthWrite: false }));
        s.center.copy(x.spr.center); s.scale.copy(x.spr.scale); s.position.copy(at); this.scene.add(s);
        (this.ghosts ||= []).push({ s, t0: now + k * TUNE.blitz, dur: 260 + k * 260 });
      }
      this.dust(x);
    }
    consume() {
      if (this.dynamic) for (const n of this.B.anims) if (n.type === 'blitz' && this.U(n.actor)) this.blitzBehind(this.U(n.actor));
      const B = this.B, a = this.dynamic && B.anims.find(n => ['basic', 'special', 'ultimate'].includes(n.type) && n.target && n.target !== n.actor);
      const A = a && this.U(a.actor), T = a && this.U(a.target);
      if (!A || !T) { for (const n of (this.dynamic ? B.anims : [])) { const x = this.U(n.actor); if (x && n.type !== 'trait') x.move.crouchTo = 0; } return super.consume(); }
      const now = performance.now(), hurt = new Set(B.events.filter(HURT).map(e => e.uid));
      const AS = root.AVAttackStyle, style = AS && AS.of(A.key, a.comboElements ? a.comboElements[0] : a.element, a.type, A.u.cls, Object.assign({}, A.u.fightStyle, { boss: !!A.u.isBoss }));
      const melee = style ? style.melee : !this.ranged(A), was = new Map();
      for (const x of [A, T]) { x.move.plans = []; x.move.path = null; }
      // where the attacker has to be, and the way there
      let to = A.home, pts = [A.home.clone()];
      if (melee) { if (A.home.distanceTo(T.home) > this.gap(A, T) + 0.3) to = this.toeToToe(A, T); A.move.cover = null; pts = this.route(A.home, to); }
      else if (this.hides(A)) {
        const n = this.nearest(A); let c = A.move.cover;
        if (!c || (n && n.home.distanceTo(A.home) < TUNE.safe * 0.65)) { A.move.cover = null; c = this.freeCover(A, TUNE.safe) || c; } // too close: open up range first
        if (c) { A.move.cover = c; to = this.beside(A, c, T); pts = this.route(A.home, to); }
        else { to = this.openGround(A, TUNE.safe); pts = this.route(A.home, to); } // nothing to hide behind: back off and shoot from the open
      }
      A.move.foe = T; if (melee && !this.ranged(T)) T.move.foe = A;
      const len = this.length(pts), pace = Math.sqrt(this.speed), quick = this.pace(A), run = Math.min(TUNE.longestRun / Math.sqrt(quick), len / ((len > 1.8 ? TUNE.run : TUNE.jog * 1.3) * quick) * 1000) / pace;
      if (len > 2) this.track(A, T, run);
      this.send(A, pts, run, { face: !melee && len < 1.8 });
      // the move's name is already on screen for a moment before it starts: run during that, and only wait for the rest
      const wait = Math.max(0, run - R.attackNameHold(a));
      // let the scene plan its cameras, shots and effects around where they are going to be, then put them back to run there
      const leaners = this.standing().filter(x => x !== A && x.move.cover && hurt.has(x.u.uid) && !melee);
      const spots = new Map([[A, to]]); for (const x of leaners) spots.set(x, this.beside(x, x.move.cover, A));
      for (const [x, v] of spots) { was.set(x, x.home.clone()); x.home.copy(v); x.g.position.set(v.x, 0, v.z); }
      const impact = Base.after(wait, () => super.consume());
      for (const [x, v] of was) { x.home.copy(v); x.g.position.set(v.x, 0, v.z); }
      const hit = impact || now + wait;
      // caught leaning out: out just before the shot lands, take it, drop back
      for (const x of leaners) {
        const c = x.move.cover, plan = (t0, run) => x.move.plans.push({ t0, run });
        x.move.path = null;
        plan(hit - TUNE.leanBefore / pace, () => this.send(x, [x.home.clone(), spots.get(x)], 250 / pace, { face: true }));
        plan(hit + TUNE.leanAfter / pace, () => this.hide(x, c, TUNE.jog * 1.6));
      }
      // missed behind cover: they stay down and it goes past, instead of sidestepping into the open
      if (!hurt.has(T.u.uid) && T.move.cover) { T.move.crouchTo = 1; if (this.motion.get(T.u.uid)?.kind === 'dodge') this.motion.delete(T.u.uid); }
      else if (melee) T.move.crouchTo = 0;
      if (melee && T.move.cover && !this.ranged(T)) T.move.cover = null;
      if (!melee && A.move.cover) A.move.plans.push({ t0: Math.max(hit, this.busyUntil - 350), run: () => this.hide(A, A.move.cover) });
      this.cast = new Set([A, T, ...leaners]);
      for (const x of this.cast) x.move.next = this.busyUntil + between(500, 1600);
      return impact;
    }
    /** Come in a little on a long run, from the angle the camera already has. */
    track(A, T, dur) {
      const dir = this.pose.pos.clone().sub(this.pose.look).setY(0).normalize(), at = this.pose.look.clone();
      this.play({ name: 'run', dur, fn: () => {
        const mid = A.home.clone().lerp(T.home, 0.4), gap = A.home.distanceTo(T.home); at.lerp(mid.setY(0.9), 0.1);
        return { pos: at.clone().addScaledVector(dir, 7.4 + gap * 0.5).setY(3.4 + gap * 0.15), look: at.clone(), fov: 42 };
      } });
    }

    // ------------------------------------------------------------ per frame
    frame(now, dt) {
      if (this.dynamic) {
        const all = this.standing();
        for (const x of all) { if (!this.B.over) this.idle(x, now); this.travel(x, now, dt); }
        // idle fighters make room for each other
        for (const x of all) for (const o of all) if (x !== o && !x.move.path && !this.motion.get(x.u.uid)) { const d = x.home.clone().sub(o.home), g = 1.1 - d.length(); if (g > 0) this.inside(x.home.addScaledVector(d.length() ? d.normalize() : V3(0, 0, 1), g * Math.min(1, dt * 5))); }
        // ...and step out of anything solid they were nudged into
        for (const x of all) if (!x.move.path) for (const c of this.cover) { const d = x.home.clone().sub(c.at).setY(0), g = edge(c, d) + 0.05 - d.length(); if (g > 0) x.home.addScaledVector(d.length() ? d.normalize() : V3(0, 0, 1), g > 0.4 ? g * Math.min(1, dt * 8) : Math.min(g, dt * 2.5)); }
        // summons keep their place beside their fighter
        for (const x of this.units.values()) if (x.pet) { x.petOff ||= x.pet.at.clone().sub(x.home); x.pet.at.lerp(x.home.clone().add(x.petOff), Math.min(1, dt * 5)); }
        // cover never stands in the lens, or across a close-up's view of its subject
        const cam = this.camera.position, to = this.pose ? this.pose.look.clone().sub(cam).setY(0) : V3(0, 0, 0), len = to.length() || 1, low = cam.y < 3.4 && len < 9; to.divideScalar(len);
        for (const c of this.cover) if (c.tall) {
          const d = c.at.clone().sub(cam).setY(0), along = d.dot(to), scan = this.inspectUid && along > 0 && along < len && d.addScaledVector(to, -along).length() < edge(c, d) + 0.35; // scanning somebody: see all of them
          const want = scan || c.at.distanceTo(cam) < Math.max(...c.half) + 1.6 ? 0 : this.hidesSomeone(c) ? 0.5 : 1;
          if (c.a !== want) { c.a = want < c.a ? Math.max(want, c.a - dt * 4) : Math.min(want, c.a + dt * 2.5); c.g.visible = c.a > 0.02; for (const m of c.mats) { m.opacity = c.a; m.depthWrite = c.a > 0.3; } }
        } else { const d = c.at.clone().sub(cam).setY(0), along = d.dot(to), side = d.addScaledVector(to, -along).length(); c.g.visible = c.at.distanceTo(cam) > 3.4 && !(low && along > 0 && along < len - 0.3 && side < edge(c, d) + 0.35); }
      }
      for (const t of [...(this.ghosts || [])]) {
        const k = (now - t.t0) / t.dur; t.s.material.opacity = k < 0 ? 0 : 0.6 * (1 - k);
        if (k >= 1) { this.scene.remove(t.s); t.s.material.dispose(); this.ghosts.splice(this.ghosts.indexOf(t), 1); }
      }
      if (this.city && this.pose) this.city.look(this.camera, this.pose.look, dt);
      super.frame(now, dt);
    }
    updateUnit(x, now, t) {
      if (!this.dynamic) return super.updateUnit(x, now, t);
      this.looking = x; super.updateUnit(x, now, t); this.looking = null;
      const m = x.move, L = root.AVLpc, id = L && L.resolve(x.key), busy = this.motion.get(x.u.uid), speed = m.vel.length();
      let y = m.cover && m.cover.tall > 1.8 ? 0 : -m.crouch * TUNE.crouch; // behind something tall they stand; // no crouch frames: feet sunk behind waist-high cover read as one
      if (m.path && now >= m.path.t0 && speed > 0.8 && (!busy || now < busy.t0)) {
        const at = x.home.clone().project(this.camera).x, go = (m.path.face ? this.lookAt(x) : x.home.clone().add(m.vel)).project(this.camera).x, left = go < at;
        if (id) {
          const fr = L.frame(id, 'move', left ? 'left' : 'right', 0, t * clamp(speed / 4.2, 0.8, 1.9)), c = L.canvas(fr);
          if (c) { const k = x.size * fr.f / L.BODY_PX; x.spr.material.map = this.lpcTex(c); x.frameKey = fr.key; x.spr.scale.set(k, k, 1); x.feetCY = (fr.f - fr.feet) / fr.f; x.spr.center.set(0.5, x.feetCY); x.baseScale = k; }
        } else y += Math.abs(Math.sin(now / 85)) * 0.16; // sprites without a walk cycle hop along
        if (m.path.fast) x.spr.material.rotation = left ? 0.12 : -0.12;
      }
      x.g.position.y += y; x.sh.position.y -= y; x.ring.position.y = 0.04 - y;
    }
    lookAt(x) { const f = x.move.foe && !x.move.foe.u.dead ? x.move.foe : this.nearest(x); return f ? f.home.clone() : V3(0, 0, 0); }
  }
  MovingBattle.supported = Base.supported;
  MovingBattle.TUNE = TUNE;
  R.Battle3D = MovingBattle;
})(window);
