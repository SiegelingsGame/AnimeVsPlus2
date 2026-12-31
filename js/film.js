/* ANIME VS+ — plays a film made in the game's own 3D world (presentation only).
 * It covers the screen and runs a scene table in a 3D world: shots, captions, sounds and music by the millisecond.
 * The world is the one the player is standing in when `o.view` lends it (nothing is built), or a small one of its own. Used by the Universe Rift (js/portal_cinematic.js) and the prologue (js/prologue_cinematic.js).
 * Godot: a CanvasLayer over a SubViewport, with one AnimationPlayer per film. */
(function (root) {
  'use strict';
  const T3 = () => root.THREE, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, ease = k => k * k * (3 - 2 * k);
  const V = (x, y, z) => new (T3().Vector3)(x, y, z);
  /** Light that adds to the picture. A new object each time: materials keep what they are given. */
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

  /** Where the camera is at `t`. A shot is [from, until, position, position, look, look, fov], measured from the film's spot `at`. */
  function shotAt(scene, t, at, portrait) {
    const s = scene.shots.findLast(s => t >= s[0]) || scene.shots[0], k = ease(clamp((t - s[0]) / (s[1] - s[0]), 0, 1)), mix = (a, b) => a.map((v, i) => lerp(v, b[i], k));
    const far = portrait ? 1.42 : 1, p = mix(s[2], s[3]), l = mix(s[4], s[5]);
    return { pos: V(at.x + p[0], l[1] + (p[1] - l[1]) * (portrait ? 1.2 : 1), at.z + p[2] * far), look: V(at.x + l[0], l[1], at.z + l[2]), fov: s[6] + (portrait ? 9 : 0) };
  }

  /** Is a box on the ground (x, z, width, depth, height) ever in the picture? Asked while a film's own town is built, so what no
   *  shot shows is left out. For the screen's shape right now, with a little to spare. Godot: not needed, VisualInstances cull themselves. */
  function sight(scene, at) {
    const T = T3(), aspect = root.innerWidth / root.innerHeight, views = [], cam = new T.PerspectiveCamera(30, aspect * 1.1, 0.07, 60);
    for (let t = 0; t <= scene.end; t += 200) {
      const s = shotAt(scene, t, at, aspect < 0.8); cam.fov = s.fov * 1.1; cam.position.copy(s.pos); cam.lookAt(s.look); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
      views.push(new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)));
    }
    const box = new T.Box3(); return (x, z, w, d, h) => { box.min.set(x, 0, z); box.max.set(x + w, h, z + d); return views.some(v => v.intersectsBox(box)); };
  }
  /** Put the player's own world on the film's screen as it is. Returns what puts everything back: people, party, view and HUD. */
  function borrow(ex, screen, onFrame) {
    const { host, npcs, p, paused, o } = ex, home = document.createComment('film'), was = { viewMode: o.viewMode, onFrame: o.onFrame };
    ex.toggleOptions(false); ex.path = []; ex.pendingInteract = null; ex.keys.clear(); ex.stick = { x: 0, y: 0 };
    const people = npcs.map(n => [n, { ...n, mv: null, px: n.x, py: n.y }]), hero = { ...p }, party = ex.party.map(f => ({ ...f })), trail = ex.trail?.slice();
    host.replaceWith(home); screen.append(host); ex.paused = ex.filming = true; // no input, no steps, nobody wanders off; frames keep coming
    o.viewMode = () => 'centered'; o.onFrame = onFrame; ex.sync3D(); ex.resize();
    return () => {
      Object.assign(o, was); ex.shot = ex.camFollow = null; ex.filming = false; ex.paused = paused; ex.npcs = npcs; for (const [n, before] of people) Object.assign(n, before);
      Object.assign(p, hero); ex.party.forEach((f, i) => Object.assign(f, party[i])); ex.trail = trail; ex.keys.clear();
      if (home.isConnected) home.replaceWith(host); else host.remove();
      if (ex._dead) return; ex.sync3D(); ex.resize(); if (ex.v3) { ex.v3.camPos = null; ex.v3.shadowFor = null; }
    };
  }

  /** Words at the bottom: [from, until, speaker, words]. Speaker '' is a place name in big letters, null is the storyteller. */
  function caption(cap, line) {
    cap.classList.toggle('on', !!line); if (!line) return;
    cap.classList.toggle('place', line[2] === ''); cap.classList.toggle('tell', line[2] === null); cap.replaceChildren();
    if (line[2]) { const b = document.createElement('b'); b.textContent = line[2]; cap.append(b); }
    cap.append(line[3]);
  }
  /**
   * Play `o.scene` ({ title, map, shots, captions, sounds, music, end }) around the tile `o.at`.
   * `o.view`: the Explorer the player is in, already on `scene.map`: the film only moves its camera and people, then gives it back.
   * `o.crop`: a world of its own holds only what the shots show. `o.world`: extra Explorer options for it. `o.party`: sprite keys behind the player, or none. `o.start`: begin this many ms in (tests). `o.stay`: the black cover is left up for `done`.
   * `direct`: { stage(ex), tick(t, ex) → { shake, f }, light(v3, at, t) → draw the 3D part, flat(ex), dispose() }.
   * `done({ cover, leave })` runs once, whatever happens.
   */
  function run(o, direct, done) {
    const { scene } = o, calm = root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cover = document.createElement('div'); cover.className = 'cine'; cover.setAttribute('role', 'dialog'); cover.setAttribute('aria-label', scene.title);
    cover.innerHTML = '<div class="cine-world"></div><i class="cine-flash"></i><i class="cine-bar"></i><i class="cine-bar low"></i><p class="cine-cap" aria-live="polite"></p><i class="cine-black"></i><button type="button" class="xskip">Skip ▸▸</button>';
    document.body.append(cover);
    const $ = s => cover.querySelector(s), cap = $('.cine-cap'), at = o.at;
    let ex = null, giveBack = null, frames = 0, t = o.start || 0, last = 0, cue = 0, song = 0, said = null, over = false;
    const leave = () => requestAnimationFrame(() => { cover.classList.add('gone'); setTimeout(() => cover.remove(), 420); });
    /** A borrowed world goes back to the page, without the film's lights and people. */
    const returnView = () => { if (!giveBack) return; const back = giveBack; giveBack = null; direct.dispose?.(); back(); ex = null; };
    const finish = () => {
      if (over) return; over = true; clearTimeout(guard); root.removeEventListener('keydown', keys, true); $('.cine-black').classList.remove('off'); caption(cap, null);
      setTimeout(() => { if (over === 'closed') { cover.remove(); return; } returnView();
        let failed = true; try { done({ cover, leave }); failed = false; } finally { if (failed || !o.stay) leave(); } // an error in the next view must not leave the player behind a black screen
      }, 380); // `done` opens the next view, which closes this one
    };
    const keys = e => { e.stopImmediatePropagation(); if (['Escape', 'Enter', ' '].includes(e.key)) { e.preventDefault(); if (!e.repeat) finish(); } };
    root.addEventListener('keydown', keys, true); $('.xskip').addEventListener('click', finish);
    const guard = setTimeout(() => { if (frames < 3) finish(); }, 12000); // no picture: never keep the player waiting behind a black screen
    const tick = () => {
      if (over || !ex) return; const now = performance.now();
      if (frames++ < 3) { last = now; if (frames === 3) $('.cine-black').classList.add('off'); }
      const dt = Math.min(60, now - last) * (o.speed || 1); last = now; if (frames >= 3) t += dt;
      while (scene.sounds[cue]?.[0] <= t) root.AVAudio?.sfx(scene.sounds[cue++][1]);
      while (Array.isArray(scene.music) && scene.music[song]?.[0] <= t) root.AVAudio?.music(scene.music[song++][1]);
      const line = scene.captions.find(c => t >= c[0] && t < c[1]); if (line !== said) { said = line; caption(cap, line); }
      const { shake: force, now: state } = direct.tick(t, ex), shake = calm ? 0 : force;
      if (ex.v3?.scene && ex.viewMode !== '2d') {
        const spot = V(at[0] + 0.5, 0, at[1] + 0.62);
        const s = shotAt(scene, t, spot, ex.v3.camera.aspect < 0.8), j = [Math.sin(t / 23) + Math.sin(t / 41), Math.sin(t / 29) + Math.sin(t / 17)]; s.pos.x += j[0] * shake; s.pos.y += j[1] * shake; s.look.x += j[1] * shake * 0.5; ex.shot = s;
        direct.light(ex.v3, spot, t);
      } else { $('.cine-world').style.transform = shake ? `scale(1.03) translate(${Math.sin(t / 23) * shake * 40}px, ${Math.sin(t / 29) * shake * 40}px)` : ''; direct.flat?.(ex); }
      run.now = { t, ...state, view: ex.viewMode }; // for tests
      if (t >= scene.end) finish();
    };
    const noop = () => {};
    requestAnimationFrame(() => setTimeout(() => { // the black screen is painted before the place is built behind it
      if (over) return;
      try {
        const onFrame = () => { try { tick(); } catch (e) { console.warn('Film stopped', e); finish(); } };
        if (o.view) { ex = o.view; giveBack = borrow(ex, $('.cine-world'), onFrame); ex.camFollow = { px: at[0], py: at[1] }; direct.stage(ex); return; }
        const crop = o.crop && T3() && sight(scene, V(at[0] + 0.5, 0, at[1] + 0.62));
        ex = new root.AVExplore.Explorer($('.cine-world'), {
          // A spot at the bottom of a town (Willowmere's rift): the explorer still stands on the map.
          state: { map: scene.map, x: Math.floor(at[0]), y: Math.min(Math.floor(at[1]) + 4, (root.AVWorld?.getMap(scene.map)?.h ?? 1e9) - 3), dir: 'up' }, quiet: true, demo: true, dusk: 0.3, viewMode: () => 'centered', graphics: o.graphics,
          partyKeys: () => o.party || [], cleared: () => 0, regionOpen: () => true, gateOpen: () => true, gateText: () => '', isGone: () => false, isSearched: () => false, caveName: () => 'Cave',
          onMove: noop, onMenu: noop, hud: noop, onEncounter: noop, onStage: noop, onShop: noop, onObject: noop, onFish: noop, inSight: crop || null, ...o.world, onFrame,
        });
        ex.camFollow = { px: at[0], py: at[1] }; direct.stage(ex);
      } catch (e) { console.warn('Film unavailable', e); finish(); }
    }));
    const flash = () => { if (calm) return; const i = $('.cine-flash'); i.classList.remove('on'); void i.offsetWidth; i.classList.add('on'); };
    /** Somebody else takes the screen: stop at once, without calling `done`. */
    const close = () => { if (over !== 'closed') { const quiet = !over; over = 'closed'; clearTimeout(guard); root.removeEventListener('keydown', keys, true); if (giveBack) returnView(); else { direct.dispose?.(); ex?.destroy(); ex = null; } if (quiet) cover.remove(); } };
    return { finish, close, flash, cover, calm };
  }
  root.AVFilm = { run, caption, shotAt, V, ADD, clamp, lerp, ease, canvasTex, glowTex, spaceTex };
})(window);
