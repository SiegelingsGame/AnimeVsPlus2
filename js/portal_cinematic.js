/* ANIME VS+ — the Universe Portal cinematic (presentation only).
 * Plays over whatever is on screen: Willowmere is built as its own small world (like the town on the title), the townsfolk
 * walk up to the light, the ground shakes, a rift in space tears open and leaves the portal behind.
 * What happens when is data: PORTAL_SCENE and riftAt(t) in js/universe_progression.js. This file only draws it.
 * Godot: a scene of its own with an AnimationPlayer, a Camera3D per shot, GPUParticles3D and an OmniLight3D. */
(function (root) {
  'use strict';
  const T3 = () => root.THREE, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, ease = k => k * k * (3 - 2 * k);
  const V = (x, y, z) => new (T3().Vector3)(x, y, z);
  const ADD = () => ({ transparent: true, blending: T3().AdditiveBlending, depthWrite: false, fog: false });

  function canvasTex(w, h, paint) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'));
    const t = new (T3().CanvasTexture)(c); t.magFilter = T3().NearestFilter; t.encoding = T3().sRGBEncoding; return t;
  }
  const glowTex = () => { const t = canvasTex(64, 64, g => { const f = g.createRadialGradient(32, 32, 0, 32, 32, 32); f.addColorStop(0, '#fff'); f.addColorStop(0.3, 'rgba(255,255,255,.45)'); f.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = f; g.fillRect(0, 0, 64, 64); }); t.magFilter = T3().LinearFilter; return t; };
  /** Deep space, seen through the rift. */
  const spaceTex = () => canvasTex(96, 160, g => {
    g.fillStyle = '#0a0424'; g.fillRect(0, 0, 96, 160);
    for (let i = 0; i < 46; i++) { const x = Math.random() * 96, y = Math.random() * 160, r = 10 + Math.random() * 26, f = g.createRadialGradient(x, y, 0, x, y, r), c = ['90,40,190', '30,90,210', '210,50,170'][i % 3]; f.addColorStop(0, `rgba(${c},.3)`); f.addColorStop(1, `rgba(${c},0)`); g.fillStyle = f; g.fillRect(0, 0, 96, 160); }
    for (let i = 0; i < 190; i++) { g.fillStyle = ['#fff', '#cfe4ff', '#ffd9f6'][i % 3]; const s = Math.random() < 0.12 ? 2 : 1; g.globalAlpha = 0.45 + Math.random() * 0.55; g.fillRect(Math.floor(Math.random() * 96), Math.floor(Math.random() * 160), s, s); }
  });

  /** Everything that glows, breaks or flies, in the 3D town `v3`, around the spot `at` (tile centre on the ground). */
  class Rift {
    constructor(v3, at, color) {
      const T = T3(), S = v3.scene; this.v3 = v3; this.at = at;
      const G = this.group = new T.Group(); G.position.copy(at); S.add(G);
      this.glow = glowTex();
      const halo = (c, y) => { const s = new T.Sprite(new T.SpriteMaterial({ map: this.glow, color: c, ...ADD() })); s.position.y = y; G.add(s); return s; };
      this.halo = halo(color, 1.5); this.core = halo('#ffffff', 1.5);
      // a tear with ragged sides, one unit high and wide; the rims are the same shape, a little larger, behind it
      const art = root.AVRiftArt, N = art.SIDES[0].length, side = [art.SIDES[1], art.SIDES[0]]; // the first is drawn on the right
      const shape = new T.Shape(); shape.moveTo(0, -0.5);
      for (let i = 0; i < N; i++) shape.lineTo(side[0][i], (i + 0.5) / N - 0.5); shape.lineTo(0, 0.5);
      for (let i = N - 1; i >= 0; i--) shape.lineTo(-side[1][i], (i + 0.5) / N - 0.5);
      const tear = new T.ShapeGeometry(shape), uv = tear.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) + 0.5, uv.getY(i) + 0.5);
      this.space = spaceTex(); this.space.wrapS = this.space.wrapT = T.RepeatWrapping;
      const layer = (material, z) => { const m = new T.Mesh(tear, material); m.position.set(0, 1.75, z); G.add(m); return m; };
      this.rims = [layer(new T.MeshBasicMaterial({ color, side: T.DoubleSide, ...ADD(), opacity: 0.75 }), -0.06), layer(new T.MeshBasicMaterial({ color: '#f6e8ff', side: T.DoubleSide, transparent: true, depthWrite: false, fog: false }), -0.03)];
      this.hole = layer(new T.MeshBasicMaterial({ map: this.space, side: T.DoubleSide, transparent: true, fog: false }), 0);
      this.rims[0].renderOrder = 1; this.rims[1].renderOrder = 2; this.hole.renderOrder = 3;
      // lightning, redrawn a few times a second: thin lines, which the low-resolution picture turns into pixel bolts
      const line = new T.BufferGeometry(); line.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(9 * 7 * 2 * 3), 3));
      this.bolts = new T.LineSegments(line, new T.LineBasicMaterial({ color: '#eed8ff', ...ADD() })); this.bolts.frustumCulled = false; this.bolts.renderOrder = 4; G.add(this.bolts); this.boltAt = 0;
      // cracks in the ground, from the middle outward
      const pos = []; this.cracks = [];
      for (let c = 0; c < 10; c++) {
        let a = c / 10 * Math.PI * 2 + Math.random() * 0.4, x = 0, z = 0; const from = pos.length / 3, steps = 8;
        for (let i = 0; i < steps; i++) {
          a += (Math.random() - 0.5) * 0.9; const l = 0.32 + Math.random() * 0.22, nx = x + Math.cos(a) * l, nz = z + Math.sin(a) * l, w = 0.075 * (1 - i / steps), w2 = 0.075 * (1 - (i + 1) / steps), sx = -Math.sin(a), sz = Math.cos(a);
          pos.push(x + sx * w, 0, z + sz * w, x - sx * w, 0, z - sz * w, nx + sx * w2, 0, nz + sz * w2, nx + sx * w2, 0, nz + sz * w2, x - sx * w, 0, z - sz * w, nx - sx * w2, 0, nz - sz * w2); x = nx; z = nz;
        }
        this.cracks.push([from, steps]);
      }
      const ground = new T.BufferGeometry(); ground.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); this.crackAll = pos.slice();
      this.floor = new T.Mesh(ground, new T.MeshBasicMaterial({ color: '#d9a8ff', side: T.DoubleSide, ...ADD() })); this.floor.position.y = 0.07; this.floor.frustumCulled = false; G.add(this.floor);
      const wave = new T.RingGeometry(0.86, 1, 48); wave.rotateX(-Math.PI / 2);
      this.wave = new T.Mesh(wave, new T.MeshBasicMaterial({ color, side: T.DoubleSide, ...ADD() })); this.wave.position.y = 0.1; G.add(this.wave);
      const cloud = (n, material, seed) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(n * 3), 3)); const p = new T.Points(g, new T.PointsMaterial(material)); p.frustumCulled = false; p.seeds = Array.from({ length: n }, seed); G.add(p); return p; };
      this.motes = cloud(150, { color: '#dcb4ff', size: 0.09, ...ADD() }, () => [Math.random() * Math.PI * 2, 1.5 + Math.random() * 3, Math.random(), Math.random() * 2 - 1]);
      this.dust = cloud(120, { color: '#c9a37c', size: 0.13, transparent: true, depthWrite: false }, () => [(Math.random() - 0.5) * 11, (Math.random() - 0.5) * 8, Math.random(), 0.5 + Math.random()]);
      const stone = new T.MeshLambertMaterial({ color: '#a8866a', flatShading: true });
      this.rocks = Array.from({ length: 16 }, (_, i) => { const s = 0.08 + Math.random() * 0.16, m = new T.Mesh(new T.BoxGeometry(s, s * 0.8, s), stone); m.castShadow = true; G.add(m); return { m, a: i / 16 * Math.PI * 2, r: 1.3 + Math.random() * 1.5, h: 0.5 + Math.random() * 2.4, spin: Math.random() * 3 }; });
      this.lamp = v3.spareLamps?.pop(); if (this.lamp) { this.lamp.color.set(color); this.lamp.distance = 13; this.lamp.decay = 1.3; this.lamp.position.set(at.x - 0.8, 1.8, at.z + 1.2); }
      // the sky darkens; remember the day it was
      this.day = { sky: S.background.clone(), fog: S.fog.color.clone(), sun: v3.sun.intensity, hemi: v3.hemi.intensity, night: v3.post.uniforms.night.value }; this.dark = new T.Color('#1b0f3a');
    }
    /** The portal's own cut-out, once it is on the map. */
    portal(mesh) { this.gate = mesh; const s = mesh.scale.x, art = root.AVRiftArt; this.gateTall = s * art.HEIGHT; this.gateWide = s * art.WIDTH; }
    update(f, t) {
      const { energy, quake, rift, portal, dark, burst } = f, v3 = this.v3, S = v3.scene, D = this.day, flick = 0.9 + Math.sin(t / 47) * 0.06 + Math.sin(t / 19) * 0.04;
      S.background.copy(D.sky).lerp(this.dark, dark); S.fog.color.copy(D.fog).lerp(this.dark, dark); v3.sun.intensity = D.sun * (1 - 0.72 * dark); v3.hemi.intensity = D.hemi * (1 - 0.4 * dark); v3.post.uniforms.night.value = lerp(D.night, 0.95, dark);
      const boom = burst > 0 && burst < 1 ? Math.sin(Math.sqrt(burst) * Math.PI) : 0;
      if (this.lamp) this.lamp.intensity = (energy * 0.9 + rift * 0.8 + portal * 0.35 + boom * 2.2) * flick;
      const size = (energy * 2.4 + rift * 3 + portal * 1.2 + boom * 7) * flick; this.halo.scale.set(size, size, 1); this.halo.material.opacity = 0.6;
      const core = (energy * (1 - rift) * 0.75 + boom * 4) * flick; this.core.scale.set(core, core, 1); this.core.visible = core > 0.01;
      // the tear shoots up as a thin line first, then is forced apart
      // the blast leaves it at the size of the portal, which then takes its place
      const calmed = ease(portal), tall = lerp(3.4 * Math.min(1, rift * 2.6), this.gateTall || 2.3, calmed), wide = lerp(0.09 + 2.5 * ease(clamp((rift - 0.3) / 0.7, 0, 1)), this.gateWide || 1.6, calmed), mid = lerp(1.75, (this.gateTall || 2.3) / 2 + 0.05, calmed), open = rift > 0 && portal < 1;
      for (const [m, k] of [[this.hole, 0], [this.rims[1], 0.13], [this.rims[0], 0.42 + 0.12 * Math.sin(t / 60)]]) { m.visible = open; m.position.y = mid; if (open) m.scale.set(wide * (1 + Math.sin(t / 90) * 0.03) + k * (1 - calmed), tall + k * 1.6 * (1 - calmed), 1); }
      this.space.offset.set(Math.sin(t / 4200) * 0.1, t / 16000);
      this.bolts.visible = rift > 0.05 && portal < 0.7;
      if (this.bolts.visible && t > this.boltAt) {
        this.boltAt = t + 70; const p = this.bolts.geometry.attributes.position; let i = 0;
        for (let b = 0; b < 9; b++) { let a = Math.random() * Math.PI * 2, x = Math.cos(a) * wide * 0.4, y = 1.75 + Math.sin(a) * tall * 0.4; for (let s = 0; s < 7; s++) { const nx = x + Math.cos(a) * 0.3 + (Math.random() - 0.5) * 0.35, ny = Math.max(0.05, y + Math.sin(a) * 0.3 + (Math.random() - 0.5) * 0.35); p.setXYZ(i++, x, y, 0.08); p.setXYZ(i++, nx, ny, 0.08); x = nx; y = ny; } }
        p.needsUpdate = true;
      }
      const split = clamp(quake * 1.3 + rift, 0, 1), g = this.floor.geometry.attributes.position; this.floor.visible = split > 0; this.floor.material.opacity = (0.95 - 0.95 * ease(clamp(burst / 3, 0, 1))) * flick;
      this.cracks.forEach(([from, steps]) => { for (let i = 0; i < steps * 6; i++) { const shown = Math.floor(i / 6) < split * steps, j = (from + i) * 3; g.setXYZ(from + i, shown ? this.crackAll[j] : 0, 0, shown ? this.crackAll[j + 2] : 0); } }); g.needsUpdate = true;
      this.wave.visible = burst > 0 && burst < 1; if (this.wave.visible) { const s = 0.5 + 8 * Math.sqrt(burst); this.wave.scale.set(s, 1, s); this.wave.material.opacity = 1 - burst; }
      const m = this.motes.geometry.attributes.position, out = burst > 0;
      this.motes.seeds.forEach(([a, r, s, z], i) => { const k = (t / 1100 + s) % 1, d = out ? r * Math.min(2.2, burst * 2.6) : r * (1 - k) ** 2, turn = a + (out ? 0 : k * 3); m.setXYZ(i, Math.cos(turn) * d, Math.max(0.05, 1.5 + Math.sin(turn) * d * 0.7), z * d * 0.6); }); m.needsUpdate = true;
      this.motes.material.opacity = out ? Math.max(0, 1 - burst * 0.8) : energy;
      const d = this.dust.geometry.attributes.position, dusty = Math.max(quake, rift * (1 - portal) * 0.4); this.dust.visible = dusty > 0.02; this.dust.material.opacity = dusty * 0.7;
      if (this.dust.visible) { this.dust.seeds.forEach(([x, z, s, v], i) => d.setXYZ(i, x + Math.sin(t / 500 + i) * 0.1, ((t / 1500 * v + s) % 1) * 1.1, z)); d.needsUpdate = true; }
      for (const r of this.rocks) { const up = ease(clamp(rift * 1.4, 0, 1)) * (1 - clamp(burst, 0, 1) ** 2), a = r.a + t / 1500; r.m.visible = rift > 0 && burst < 1; r.m.position.set(Math.cos(a) * r.r, 0.05 + r.h * up, Math.sin(a) * r.r * 0.7); r.m.rotation.set(t / 400 * r.spin, t / 500, 0); }
      if (this.gate) this.gate.visible = !open;
      // nothing may stand between a low camera and the rift: stalls and signs in the foreground step out of the shot
      const cam = v3.camera.position, people = new Set([...v3.actors.values()].map(a => a.mesh));
      for (const c of v3.cutouts) if (!people.has(c) && c !== this.gate) { const k = (c.position.z - this.at.z) / Math.max(0.1, cam.z - this.at.z), x = lerp(this.at.x, cam.x, k); c.visible = !(k > 0.2 && k < 1.1 && Math.abs(c.position.x - x) < 2.2); }
    }
    dispose() { this.v3.scene?.remove(this.group); this.v3.disposeObjects(this.group); this.space.dispose(); this.glow.dispose(); }
  }

  /** Where the camera is at `t`. A shot is [from, until, position, position, look, look, fov], measured from the portal's spot. */
  function shotAt(scene, t, at, portrait) {
    const s = scene.shots.findLast(s => t >= s[0]) || scene.shots[0], k = ease(clamp((t - s[0]) / (s[1] - s[0]), 0, 1)), mix = (a, b) => a.map((v, i) => lerp(v, b[i], k));
    const far = portrait ? 1.42 : 1, p = mix(s[2], s[3]), l = mix(s[4], s[5]);
    return { pos: V(at.x + p[0], l[1] + (p[1] - l[1]) * (portrait ? 1.2 : 1), at.z + p[2] * far), look: V(at.x + l[0], l[1], at.z + l[2]), fov: s[6] + (portrait ? 9 : 0) };
  }

  /** Play it. `o`: { scene, spot, uid, party (sprite keys standing in the crowd, or none), graphics, speed }. `done` runs once, whatever happens. */
  function play(o, done) {
    const P = root.AVUniverseProgression, { scene, spot } = o, calm = root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cover = document.createElement('div'); cover.className = 'cine'; cover.setAttribute('role', 'dialog'); cover.setAttribute('aria-label', scene.title);
    cover.innerHTML = '<div class="cine-world"></div><i class="cine-flash"></i><i class="cine-bar"></i><i class="cine-bar low"></i><p class="cine-cap" aria-live="polite"></p><i class="cine-black"></i><button type="button" class="xskip">Skip ▸▸</button>';
    document.body.append(cover);
    const $ = s => cover.querySelector(s), cap = $('.cine-cap');
    let ex = null, rift = null, frames = 0, t = 0, last = 0, cue = 0, said = null, over = false, open = false;
    const finish = () => {
      if (over) return; over = true; clearTimeout(guard); root.removeEventListener('keydown', keys, true); $('.cine-black').classList.remove('off');
      setTimeout(() => { if (over === 'closed') { cover.remove(); return; } done(); requestAnimationFrame(() => { cover.classList.add('gone'); setTimeout(() => cover.remove(), 420); }); }, 380); // `done` opens the next view, which closes this one
    };
    const keys = e => { e.stopImmediatePropagation(); if (['Escape', 'Enter', ' '].includes(e.key)) { e.preventDefault(); if (!e.repeat) finish(); } };
    root.addEventListener('keydown', keys, true); $('.xskip').addEventListener('click', finish);
    const guard = setTimeout(() => { if (frames < 3) finish(); }, 12000); // no picture: never keep the player waiting behind a black screen
    const walkers = [];
    const stage = () => {
      ex.camFollow = { px: spot.x, py: spot.y };
      ex.npcs = ex.npcs.filter(n => !n.animal); // a sheep once walked into the shot
      for (const [who, x, y, wait] of scene.crowd) {
        const hero = who === 'hero', n = hero ? o.party?.length && ex.p : ex.npcs.find(n => n.name === who || n.id === who); if (!n) continue;
        if (hero) { Object.assign(n, { x, y, px: x, py: y }); walkers.push({ n, path: [], x, y, wait }); continue; }
        n.wander = false; let path = ex.findPath(n.x, n.y, x, y, false) || [[x, y]];
        const skip = path.length - scene.walk; if (skip > 0) { [n.x, n.y] = path[skip - 1]; n.px = n.x; n.py = n.y; path = path.slice(skip); } // somebody from across town is already on the way
        n.mv = null; walkers.push({ n, path, x, y, wait });
      }
    };
    const face = (n, x, y) => { const dx = spot.x - x, dy = spot.y - y; n.dir = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up'; };
    const people = f => {
      for (const w of walkers) {
        const { n } = w; if (n.mv) continue;
        if (t > scene.stir + w.wait && w.path.length) { const [x, y] = w.path.shift(); n.mv = { fx: n.x, fy: n.y, tx: x, ty: y, t: 0 }; n.dir = x > n.x ? 'right' : x < n.x ? 'left' : y > n.y ? 'down' : 'up'; continue; }
        if (t < scene.stir) continue;
        if (!w.path.length) { // there: watch, stagger while the ground moves, step back when the sky tears
          const dx = n.x - spot.x, dy = n.y - spot.y, d = Math.hypot(dx, dy) || 1, back = 0.75 * ease(clamp(f.rift * 1.6, 0, 1)) * (1 - 0.6 * f.portal), sway = calm ? 0 : f.quake * 0.09;
          n.px = n.x + dx / d * back + Math.sin(t / 43 + w.x * 7) * sway; n.py = n.y + dy / d * back * 0.6 + Math.sin(t / 57 + w.y * 5) * sway * 0.5;
        }
        face(n, n.x, n.y);
      }
    };
    const tick = () => {
      if (over || !ex) return; const now = performance.now();
      if (frames++ < 3) { last = now; if (frames === 3) $('.cine-black').classList.add('off'); }
      const dt = Math.min(60, now - last) * (o.speed || 1); last = now; if (frames >= 3) t += dt;
      const f = P.riftAt(t); people(f);
      while (scene.sounds[cue]?.[0] <= t) root.AVAudio?.sfx(scene.sounds[cue++][1]);
      const line = scene.captions.find(c => t >= c[0] && t < c[1]); if (line !== said) { said = line; cap.classList.toggle('on', !!line); cap.classList.toggle('place', !!line && !line[2]); if (line) { cap.replaceChildren(); if (line[2]) { const b = document.createElement('b'); b.textContent = line[2]; cap.append(b); } cap.append(line[3]); } }
      if (!open && f.portal > 0) { open = true; if (!calm) $('.cine-flash').classList.add('on'); const mesh = ex.syncObj(o.uid); if (mesh) rift?.portal(mesh); else ex.sparkle(spot.x, spot.y, scene.color); }
      const shake = calm ? 0 : f.quake * 0.11 + f.rift * (1 - f.portal) * 0.035 + (f.burst > 0 && f.burst < 1 ? 0.16 * (1 - f.burst) : 0);
      if (ex.v3?.scene && ex.viewMode !== '2d') {
        const at = V(spot.x + 0.5, 0, spot.y + 0.62); rift ||= new Rift(ex.v3, at, scene.color);
        const s = shotAt(scene, t, at, ex.v3.camera.aspect < 0.8), j = [Math.sin(t / 23) + Math.sin(t / 41), Math.sin(t / 29) + Math.sin(t / 17)]; s.pos.x += j[0] * shake; s.pos.y += j[1] * shake; s.look.x += j[1] * shake * 0.5; ex.shot = s; rift.update(f, t);
      } else { $('.cine-world').style.transform = shake ? `scale(1.03) translate(${Math.sin(t / 23) * shake * 40}px, ${Math.sin(t / 29) * shake * 40}px)` : ''; if (f.energy > 0 && Math.random() < 0.25 + f.rift) ex.sparkle(spot.x, spot.y, scene.color); }
      play.now = { t, ...f, crowd: walkers.filter(w => !w.path.length && !w.n.mv).length, people: walkers.length, view: ex.viewMode }; // for tests
      if (t >= scene.end) finish();
    };
    const noop = () => {};
    requestAnimationFrame(() => setTimeout(() => { // the black screen is painted before the town is built behind it
      if (over) return;
      try {
        ex = new root.AVExplore.Explorer($('.cine-world'), {
          state: { map: scene.map, x: spot.x, y: spot.y + 4, dir: 'up' }, quiet: true, demo: true, dusk: 0.3, viewMode: () => 'centered', graphics: o.graphics,
          partyKeys: () => o.party || [], cleared: () => 0, regionOpen: () => true, gateOpen: () => true, gateText: () => '', isGone: uid => uid === o.uid && !open, isSearched: () => false, caveName: () => 'Cave',
          onMove: noop, onMenu: noop, hud: noop, onEncounter: noop, onStage: noop, onShop: noop, onObject: noop, onFish: noop, onFrame: () => { try { tick(); } catch (e) { console.warn('Portal cinematic stopped', e); finish(); } },
        });
        stage();
      } catch (e) { console.warn('Portal cinematic unavailable', e); finish(); }
    }));
    /** Somebody else takes the screen: stop at once, without calling `done`. */
    const close = () => { if (over !== 'closed') { const quiet = !over; over = 'closed'; clearTimeout(guard); root.removeEventListener('keydown', keys, true); rift?.dispose(); ex?.destroy(); rift = ex = null; if (quiet) cover.remove(); } };
    return { finish, close };
  }
  root.AVPortalCinematic = { play };
})(window);
