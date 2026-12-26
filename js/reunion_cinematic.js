/* ANIME VS+ — draws the two films of the reunion (presentation only). What happens when is data: films and at() in js/reunion.js.
 * The circle, the light and the sister are the prologue's own (js/prologue_cinematic.js), so the player knows them again.
 * Godot: one AnimationPlayer scene per film, the same circle and column materials, a Line3D for the cord. */
(function (root) {
  'use strict';
  const T3 = () => root.THREE, F = root.AVFilm, { V, ADD, clamp, lerp, ease, glowTex, spaceTex } = F;
  const SMALL = 0.72, WRIST = { hero: [0.16, 0.6], sister: [-0.2, 0.62] };

  /** Light, sky, circles and the cord. */
  class Between {
    constructor(v3, at, scene) {
      const T = T3(), S = v3.scene, G = this.group = new T.Group(), { circleTex, columnTex } = root.AVPrologueCinematic; this.v3 = v3; this.at = at; this.scene = scene; S.add(G); G.position.copy(at);
      const own = this.textures = [], tex = t => { own.push(t); return t; }, glow = tex(glowTex()), ring = tex(circleTex()), column = tex(columnTex());
      const add = m => { G.add(m); return m; }, halo = c => { const s = add(new T.Sprite(new T.SpriteMaterial({ map: glow, color: c, ...ADD() }))); s.visible = false; return s; };
      const tube = (r, c) => { const m = add(new T.Mesh(new T.CylinderGeometry(r, r, 1, 20, 1, true), new T.MeshBasicMaterial({ map: column, color: c, side: T.DoubleSide, ...ADD() }))); m.visible = false; return m; };
      // nothing but stars on every side: a big sphere seen from inside, and points in front of it
      const space = tex(spaceTex()); space.wrapS = space.wrapT = T.RepeatWrapping; space.repeat.set(5, 2);
      this.sky = add(new T.Mesh(new T.SphereGeometry(70, 24, 16), new T.MeshBasicMaterial({ map: space, color: '#8f86c9', side: T.BackSide, fog: false, depthWrite: false }))); this.sky.renderOrder = -10; this.sky.frustumCulled = false;
      const n = 260, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, d = 12 + Math.random() * 26; p.set([Math.cos(a) * d, Math.random() * 26 - 9, Math.sin(a) * d - 4], i * 3); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); this.stars = add(new T.Points(g, new T.PointsMaterial({ color: '#cfd6ff', size: 0.14, ...ADD() }))); this.stars.frustumCulled = false;
      // the scar in the sky, which Oracle Lys drew as the Traveler: a bright thread
      this.scar = [0.5, 0.14].map((w, i) => { const m = add(new T.Mesh(new T.PlaneGeometry(w, 15), new T.MeshBasicMaterial({ color: i ? '#fff2fb' : '#ff7ab8', ...ADD(), opacity: i ? 0.9 : 0.3 }))); m.position.set(3.5, 9, -16); m.rotation.z = -0.35; return m; });
      const flat = new T.PlaneGeometry(1, 1); flat.rotateX(-Math.PI / 2); const circle = () => { const m = add(new T.Mesh(flat, new T.MeshBasicMaterial({ map: ring, color: '#7df0ff', ...ADD() }))); m.position.y = 0.05; m.visible = false; return m; };
      this.circle = circle(); this.beam = tube(1.05, '#a8f4ff'); this.aura = halo('#ffb52e'); this.column = tube(0.85, '#ffc845'); this.flash = halo('#ffffff');
      // the pieces of the circle when it breaks
      this.bits = Array.from({ length: 26 }, (_, i) => { const m = halo(i % 3 ? '#7df0ff' : '#ff5a8f'); m.userData = { a: i / 26 * Math.PI * 2 + Math.random() * 0.3, v: 2 + Math.random() * 3, up: 1 + Math.random() * 2.6 }; return m; });
      this.cord = [0, 0.018].map(() => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(17 * 3), 3)); const l = add(new T.Line(g, new T.LineBasicMaterial({ color: '#ff2d46', fog: false }))); l.frustumCulled = false; return l; });
      this.lamp = v3.spareLamps?.pop(); if (this.lamp) { this.lamp.distance = 15; this.lamp.decay = 1.2; }
      S.background = new T.Color('#07040f'); S.fog.color.set('#0d0820');
      S.traverse(o => { if (o.geometry?.parameters?.width === 220) o.visible = false; }); // the endless ground outside a village
    }
    update(f, t, cast) {
      const flick = 0.94 + Math.sin(t / 47) * 0.04 + Math.sin(t / 19) * 0.02, { scene } = this, boy = scene.boy != null;
      this.sky.rotation.y = t / 90000; this.stars.rotation.y = -t / 60000;
      // the circle: under the boy's rescuer in the first film, under her in the second
      const cx = boy ? scene.boy - 1.5 : cast.sister.x, open = ease(f.call), over = boy ? 1 - clamp((t - scene.parts.answer[1] - 1600) / 1800, 0, 1) : 1 - clamp(f.burst * 5, 0, 1), on = open > 0 && over > 0;
      this.circle.visible = this.beam.visible = on; this.circle.position.x = this.beam.position.x = cx;
      if (on) { const ray = 7 * clamp((f.call - 0.4) / 0.6, 0, 1); this.circle.scale.setScalar(3.2 * open || 0.01); this.circle.rotation.y = -t / 1300; this.circle.material.opacity = over * flick; this.beam.scale.set(1, ray || 0.01, 1); this.beam.position.y = ray / 2; this.beam.rotation.y = t / 900; this.beam.material.opacity = (0.3 + f.lift * 0.25) * over; }
      const out = f.burst; this.flash.visible = out > 0 && out < 1; this.flash.position.set(cx, 0.7, 0.2); this.flash.scale.setScalar(1 + out * 9); this.flash.material.opacity = 1 - out;
      for (const m of this.bits) { const d = m.userData, k = out; m.visible = k > 0 && k < 1; m.position.set(cx + Math.cos(d.a) * d.v * k, 0.1 + d.up * k * (1.7 - k), Math.sin(d.a) * d.v * k); m.scale.setScalar(0.34 * (1 - k) || 0.01); }
      const gold = f.gold, high = gold * 3 * flick; this.aura.visible = this.column.visible = gold > 0.01; this.aura.position.set(cast.sister.x, 0.8, -0.15); this.aura.scale.setScalar(gold * 3.4 * flick || 0.01); this.aura.material.opacity = 0.5 * gold;
      this.column.position.set(cast.sister.x, high / 2, 0); this.column.scale.set(0.95, high || 0.01, 0.95); this.column.rotation.y = -t / 700; this.column.material.opacity = 0.45 * gold;
      if (this.lamp) { const blue = on ? open * over : 0; this.lamp.color.set(gold > 0.1 ? '#ffc352' : blue > 0.1 ? '#8cecff' : '#ffd9b8'); this.lamp.position.set(this.at.x + (blue ? cx : 0.2), 2, this.at.z + 1.6); this.lamp.intensity = Math.max(0.75, blue * 1.6, gold * 1.7) * flick; }
      // the cord runs from wrist to wrist. It hangs loose, and goes tight as a rail while the hero holds on.
      const a = [cast.hero.x + WRIST.hero[0], WRIST.hero[1]], b = [cast.sister.x + WRIST.sister[0], WRIST.sister[1] * cast.sister.low + cast.sister.lift], sag = Math.max(0.02, (0.34 + Math.sin(t / 900) * 0.02) * (1 - f.taut) * (1 - f.tug));
      this.cord.forEach((line, n) => { const p = line.geometry.attributes.position; for (let i = 0; i < 17; i++) { const k = i / 16, hum = f.taut ? Math.sin(t / 16 + i) * 0.008 : 0; p.setXYZ(i, lerp(a[0], b[0], k), Math.max(0.05, lerp(a[1], b[1], k) - Math.sin(k * Math.PI) * sag + n * 0.018 + hum), 0.24); } p.needsUpdate = true; });
      const cam = this.v3.camera.position, people = new Set([...this.v3.actors.values()].map(a => a.mesh)); // lamps in front of a low camera step out of the shot
      for (const m of this.v3.cutouts) if (!people.has(m)) m.visible = !(m.position.z > this.at.z + 0.8 && Math.abs(m.position.x - cam.x) < 4 && cam.y < 3);
    }
    dispose() { this.v3.scene?.remove(this.group); this.v3.disposeObjects(this.group); for (const t of this.textures) t.dispose(); }
  }

  /** Play a film of js/reunion.js. `o`: { scene, hero, sister, boy, mother (sprite keys), name (the hero's), graphics, speed, start }. */
  function play(o, done) {
    const R = root.AVReunion, table = o.scene === R.films.table, scene = { ...o.scene, captions: o.scene.captions.map(c => c[2] === o.scene.you ? [c[0], c[1], o.name, c[3]] : c) }, [ax, ay] = scene.at;
    let world = null, f = R.at(o.scene, 0), hero, sister, boy, mother, caller, flashed = 0;
    const person = (id, key, x, dir) => ({ id, name: '', key, x, y: ay, px: x, py: ay, dir, mv: null, wander: false, next: Infinity, pose: { dir, lift: 0 } });
    const stage = ex => {
      hero = person('hero', o.hero, ax + scene.hero[0], 'right'); sister = person('sister', o.sister, ax + scene.sister, 'left'); ex.npcs = [hero, sister];
      if (scene.boy != null) { const x = ax + scene.boy; boy = person('boy', o.boy, x, 'left'); mother = person('mother', o.mother, x + 0.95, 'left'); caller = person('caller', o.sister, x - 1.5, 'right'); ex.npcs.push(boy, mother, caller); }
    };
    const act = t => {
      const step = f.walk > 0 && f.walk < 1; hero.px = ax + lerp(scene.hero[0], scene.hero[1], table ? f.walk : ease(f.walk));
      hero.pose = { dir: 'right', lift: 0, clip: step ? 'move' : f.taut || f.tug ? 'cast' : 'idle', ...(f.taut || f.tug ? { at: 0.72 } : {}) };
      if (table) sister.pose = { lift: 0, dir: t < scene.parts.walk[1] + 400 ? 'right' : 'left', clip: f.gold > 0 ? 'cast' : 'idle', ...(f.gold > 0 ? { at: 0.7 } : {}) };
      else { const down = 1 - f.rise, up = ease(f.lift) * 0.5 * (1 - ease(clamp(f.burst * 2, 0, 1))); sister.pose = { lift: up + (f.taut ? Math.sin(t / 60) * 0.02 : 0), dir: 'left', ...(down > 0 ? { clip: 'ko', at: down * 0.5 } : f.call > 0 && f.burst < 0.6 ? { clip: 'cast', at: 0.6 } : { clip: 'idle' }) }; }
      if (boy) { boy.pose = { dir: f.answer > 0.5 ? 'left' : 'right', lift: 0, clip: 'idle' }; mother.pose = { dir: 'left', lift: 0, clip: 'ko', at: 0.55 }; caller.px = f.answer > 0 ? ax + scene.boy - 1.5 : -40; caller.pose = { dir: 'right', lift: 0, clip: 'idle' }; }
    };
    const beats = table ? [scene.parts.answer[0], scene.parts.gold[0] + 1200] : [scene.parts.burst[0]];
    const tick = t => { f = R.at(o.scene, t); act(t); for (const at of beats) if (t >= at && flashed < at) { flashed = at; film.flash(); } return { shake: f.quake * 0.075, now: f }; };
    const light = (v3, at, t) => {
      world ||= new Between(v3, at, scene);
      const kid = v3.actors.get('npcboy'), her = v3.actors.get('npccaller');
      if (kid && !kid.small) { kid.small = true; kid.mesh.scale.multiplyScalar(SMALL); if (kid.baseSize) kid.baseSize *= SMALL; if (kid.lpc) { kid.baseSize ||= kid.mesh.scale.y; kid.frameKey = ''; } kid.shadow.scale.setScalar(SMALL); }
      if (her) { her.mesh.material.opacity = ease(f.answer); her.mesh.material.alphaTest = 0.02 + 0.48 * f.answer; }
      world.update(f, t, { hero: { x: hero.px - ax }, sister: { x: sister.px - ax, lift: sister.pose.lift, low: 1 - (table ? 0 : (1 - f.rise) * 0.35) } });
    };
    const film = F.run({ scene, at: scene.at, graphics: o.graphics, speed: o.speed, start: o.start, stay: true }, { stage, tick, light, dispose: () => { world?.dispose(); world = null; } }, done);
    return film;
  }
  root.AVReunionCinematic = { play };
})(window);
