/* ANIME VS+ — Party "training room" (presentation only).
 * A fighter's sprite stands in a digital wireframe room while the camera slowly orbits it. Everything in the room is
 * white; only the floor tile creases and the wireframe edges carry colour (cyan, pink and violet arcade accents, with
 * the fighter's element on the floor pad).
 * Godot: a SubViewportContainer + SubViewport holding a small 3D scene: unshaded/white StandardMaterial3D surfaces,
 * wireframe edges as an ImmediateMesh / line MeshInstance3D, a Sprite3D billboard fed by the fighter's SpriteFrames,
 * and a Camera3D orbit (Tween or _process rotation). Cycle the SpriteFrames clips locally in the preview.
 * The floor creases are a tiled texture or a grid shader.
 */
(function (root) {
  'use strict';
  const THREE = root.THREE;
  const WIRE = { cyan: 0x3be8ff, pink: 0xff4fa7, violet: 0xa45cff };
  const ROOM = { w: 12, h: 5.5, d: 12 };
  const REDUCED = () => root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function supported() {
    return !!THREE && !!root.AVWorld3D?.supported();
  }

  /** White tiles with coloured creases: thin violet seams, every 4th seam cyan. */
  function floorTexture() {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i <= 8; i++) {
      const p = i * 32, major = i % 4 === 0;
      g.fillStyle = major ? '#3be8ff' : '#cbbcf5';
      const w = major ? 3 : 2;
      g.fillRect(p - w / 2, 0, w, 256); g.fillRect(0, p - w / 2, 256, w);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(ROOM.w / 4, ROOM.d / 4);
    t.anisotropy = 4; t.encoding = THREE.sRGBEncoding;
    return t;
  }

  /** Grid of lines on a wall plane (a,b span the wall; n is the normal offset), as one LineSegments. */
  function wallGrid(width, height, step, color, opacity) {
    const pts = [];
    for (let x = -width / 2; x <= width / 2 + 1e-6; x += step) pts.push(x, 0, 0, x, height, 0);
    for (let y = 0; y <= height + 1e-6; y += step) pts.push(-width / 2, y, 0, width / 2, y, 0);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    return new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color, transparent: true, opacity }));
  }
  const edges = (geo, color, opacity = 1) => new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color, transparent: opacity < 1, opacity }));
  function ring(radius, color, opacity, seg = 64) {
    const pts = [];
    for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2; pts.push(Math.cos(a) * radius, 0, Math.sin(a) * radius); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    return new THREE.Line(geo, new THREE.LineBasicMaterial({ color, transparent: true, opacity }));
  }

  // Reuse each sprite's authored clips and timing. This is a menu preview, not a battle action.
  function fighterPreview(key) {
    const lpc = root.AVLpc, id = lpc?.resolve(key);
    const lpcClips = id && lpc.sheet(id)?.clips;
    const meta = root.AVSprites, species = meta?.pokemonAnimationFor?.[key];
    const atlasClips = root.AVSpriteAnim && meta?.pokemonAnimations?.[species];
    const clips = [];
    let total = 0;
    const add = (name, length, loop) => {
      if (!Number.isFinite(length) || length <= 0) return;
      total += Math.max(length + (loop ? 0 : 160), name === 'idle' ? 900 : 500);
      clips.push({ name, length, loop, end: total });
    };
    if (lpcClips) {
      for (const [name, clip] of Object.entries(lpcClips)) {
        // the empty-handed gun stance only shows with a drawn pistol (GUN moves below)
        if (name === 'gun') continue;
        const frames = Math.max(clip.left?.n || 0, clip.right?.n || 0);
        add(name, 1000 * frames / clip.fps, clip.loop);
      }
    } else if (atlasClips) {
      for (const [name, dirs] of Object.entries(atlasClips)) {
        const length = Math.max(0, ...Object.values(dirs).map(clip => clip.durations.reduce((sum, ms) => sum + ms, 0)));
        add(name, length, ['idle', 'walk', 'move'].includes(name));
      }
    }
    const frame = (time, flip, pose) => {
      const t = total && !REDUCED() ? time % total : 0;
      const index = clips.findIndex(clip => t < clip.end);
      const clip = clips[index], elapsed = pose ? pose.time : t - (clips[index - 1]?.end || 0);
      const fallback = pose?.clip === 'cast' ? 'attack' : 'idle';
      const authored = lpcClips || atlasClips || {};
      const requested = atlasClips && !lpcClips && pose?.clip === 'move' ? 'walk' : pose?.clip;
      const name = pose ? (authored[requested] ? requested : authored[fallback] ? fallback : 'idle') : clip?.name || 'idle';
      if (atlasClips && !lpcClips) {
        const art = root.AVSpriteAnim.frame(key, name, elapsed, flip ? 'left' : 'right', pose ? name !== 'idle' && name !== 'walk' : !clip?.loop);
        return { key: art, opt: { flip: art === key && flip } };
      }
      return { key, opt: { clip: name, time: elapsed, progress: pose ? pose.progress : clip ? Math.min(1, elapsed / clip.length) : 0, flip } };
    };
    return { frame, duration: total };
  }

  const clamp = x => Math.max(0, Math.min(1, x));
  const ease = x => { const k = clamp(x); return k * k * (3 - 2 * k); };
  const INTRO_MS = 720;
  // Resolve the same weapon styles and authored effects used in battle, without a battle state or timers.
  function equippedPreviews(opts) {
    const D = root.AVData, fx = D?.FX;
    if (!fx) return [];
    return (opts.moves || []).map(move => {
      const enhancer = move.slot === 'enhancer';
      const style = enhancer ? { clip: 'cast' } : root.AVAttackStyle?.of(opts.key, move.element, move.slot, opts.cls, opts.fightStyle) || { clip: 'attack', melee: true };
      const target = !enhancer || ['enemy', 'any'].includes(D.ENHANCERS[move.type]?.target);
      const assets = [];
      const add = (id, at, t, span, size = 1) => {
        const asset = root.AVFX?.[id];
        if (asset) assets.push({ id, asset, at, t, span: span || asset.n / asset.fps * 1000, size });
      };
      const ready = 320, release = ready + 580 * (style.release ?? 0.56);
      const weapon = style.projectile;
      const hit = style.melee ? release : release + 300;
      // A worn Move Arm charges up first in its element (same cue as battle3d's anim.arm), then plays its own element's cues.
      if (move.arm && !enhancer) add(fx.elements[move.element]?.cast, 'actor', 40, undefined, 1.5);
      if (enhancer) {
        add(fx.classEnhancers?.[opts.cls]?.[move.type] || fx.enhancers[move.type] || fx.events[target ? 'debuff' : 'buff'], target ? 'target' : 'actor', 490);
      } else {
        const element = fx.elements[move.element] || {};
        add(move.slot === 'ultimate' && element.castUlt || element.cast, 'actor', release - 95);
        if (!style.melee && !weapon) add(element.proj, 'travel', release, hit - release, 0.72);
        add(move.slot === 'ultimate' && element.ult || move.slot === 'special' && element.special || element.hit, 'target', hit - 75);
        add(element.after, 'target', hit + 260, undefined, 0.72);
        if (move.element === 'DRACONIC') {
          for (const [i, src] of (opts.moves || []).filter(m => ['basic', 'special'].includes(m.slot) && m.element !== 'DRACONIC').entries()) {
            add(fx.elements[src.element]?.hit, 'target', hit + 60 + i * 130, undefined, 0.74);
          }
        }
      }
      return { move, target, style, assets, ready, release, hit,
        duration: Math.max(hit + 620, ...assets.map(a => a.t + a.span + 100)) };
    });
  }

  // Godot: an AnimatedSprite3D per active cue, with the authored pivot and the same target path.
  function moveEffects(scene, plan, tag, genericMs) {
    const textures = new Map();
    const makeSprite = () => {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false }));
      sprite.visible = false; sprite.renderOrder = 3; scene.add(sprite);
      return sprite;
    };
    const texture = (key, make) => {
      if (!textures.has(key)) {
        const t = make();
        t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.encoding = THREE.sRGBEncoding;
        textures.set(key, t);
      }
      return textures.get(key);
    };
    const moves = plan.map(p => ({ ...p, assets: p.assets.map(a => ({ ...a,
      tex: texture(a.id, () => new THREE.TextureLoader().load(a.asset.img)) })) }));
    const pool = Array.from({ length: Math.max(0, ...moves.map(x => x.assets.length)) }, makeSprite);
    const shot = makeSprite(), prop = makeSprite(), prop2 = makeSprite();
    const art = kind => root.AVAttackStyle?.projectile(kind);
    const weaponTexture = kind => { const canvas = art(kind); return canvas ? texture('weapon:' + kind, () => new THREE.CanvasTexture(canvas)) : null; };
    const setMap = (sprite, tex) => {
      if (sprite.material.map !== tex) { sprite.material.map = tex; sprite.material.needsUpdate = true; }
    };
    const drawAt = (sprite, from, to, height, progress) => {
      sprite.position.copy(from).lerp(to, progress); sprite.position.y += height;
    };
    const v = new THREE.Vector3();
    let last = null;
    const showMoves = moves.reduce((sum, m) => sum + m.duration, 0);
    const length = INTRO_MS + showMoves + Math.max(1200, genericMs);
    const cycle = time => {
      if (REDUCED()) return { move: null, genericTime: 0 };
      if (!moves.length) return { move: null, genericTime: time };
      const afterIntro = time % length - INTRO_MS;
      if (afterIntro >= showMoves) return { move: null, genericTime: afterIntro - showMoves };
      if (afterIntro < 0) return { move: null, genericTime: 0 };
      let t = afterIntro;
      for (const info of moves) {
        if (t < info.duration) return { move: { info, t }, genericTime: 0 };
        t -= info.duration;
      }
    };
    function draw(state, actor, target) {
      pool.forEach(s => { s.visible = false; }); shot.visible = prop.visible = prop2.visible = false;
      const info = state?.info;
      if (info !== last) {
        last = info;
        if (tag) {
          tag.textContent = info ? `${info.move.arm ? '🦾 ' : ''}${root.AVData.SLOT_LABEL[info.move.slot]}${info.move.arm ? ' Arm' : ''} · ${info.move.name}` : 'Training room';
          tag.title = info?.move.name || '';
          if (info) tag.dataset.move = info.move.slot; else delete tag.dataset.move;
          if (info?.move.arm) tag.dataset.arm = ''; else delete tag.dataset.arm;
        }
      }
      if (!info) return;
      const t = state.t;
      info.assets.forEach(({ asset: m, t: start, span, tex, size, at }, i) => {
        if (t < start || t >= start + span || !tex.image?.naturalWidth) return;
        const sprite = pool[i], elapsed = t - start, rows = Math.ceil(m.n / m.cols);
        const f = Math.min(m.n - 1, Math.floor(elapsed * m.fps / 1000));
        const frame = m.loop ? Math.floor(elapsed * m.fps / 1000) % m.n : f;
        // Each pool sprite has its own atlas UVs, even when two cues share a sheet.
        const mapKey = `slot:${i}:${tex.image.src}`;
        const map = texture(mapKey, () => tex.clone());
        if (!map.userData.ready) { map.image = tex.image; map.needsUpdate = true; map.userData.ready = true; }
        map.repeat.set(1 / m.cols, 1 / rows);
        map.offset.set(frame % m.cols / m.cols, 1 - (Math.floor(frame / m.cols) + 1) / rows);
        setMap(sprite, map);
        sprite.center.set(m.px / m.fw, 1 - m.py / m.fh);
        sprite.scale.set(m.fw * 0.034 * size, m.fh * 0.034 * size, 1);
        if (at === 'travel') drawAt(sprite, actor, target, 0.98, clamp(elapsed / span));
        else {
          const ground = m.ground || root.AVData.FX.ground.includes(info.assets[i].id);
          sprite.position.copy(at === 'actor' ? actor : target);
          sprite.position.y += ground ? 0.035 : 1.02;
        }
        sprite.visible = true;
      });
      const weapon = info.style.projectile;
      if (weapon && t >= info.release && t < info.hit && info.hit > info.release) {
        const tex = weaponTexture(weapon.kind);
        if (tex) {
          const k = clamp((t - info.release) / (info.hit - info.release));
          setMap(shot, tex);
          drawAt(shot, actor, target, 0.98 + Math.sin(k * Math.PI) * (weapon.arc || 0) * 0.35, k);
          shot.material.rotation = (weapon.spin || 0) * k;
          shot.scale.setScalar(0.72 * weapon.size); shot.visible = true;
        }
      }
      if (info.style.prop && t > info.ready && t < info.hit) {
        const tex = weaponTexture(info.style.prop);
        if (tex) {
          setMap(prop, tex); prop.scale.set(0.62, 0.62, 1);
          v.copy(target).sub(actor).normalize().multiplyScalar(0.55).add(actor);
          prop.position.copy(v).setY(actor.y + 0.96); prop.visible = true;
          // a two-weapon set draws a second pistol, nearer the body
          if (info.style.guns > 1) {
            setMap(prop2, tex); prop2.scale.set(0.56, 0.56, 1); prop2.material.color.set(0xc4c8d0); prop2.renderOrder = 2;
            v.copy(target).sub(actor).normalize().multiplyScalar(0.3).add(actor);
            prop2.position.copy(v).setY(actor.y + 0.84); prop2.visible = true;
          }
        }
      }
    }
    return { cycle, draw, destroy: () => {
      [...pool, shot, prop, prop2].forEach(s => { s.material.map = null; });
      textures.forEach(t => t.dispose());
    } };
  }

  /**
   * Mount the room into `box` (an element with a size). opts:
   *   key        sprite key of the fighter
   *   draw(ctx, key, x, y, scale, opt)  draws the sprite bottom-centred at (x, y) (AVRender.drawSprite)
   *   moves      available equipped slots (read-only records from the Party screen; arm: true = the worn Move Arm)
   *   accent     CSS colour for the floor pad (the fighter's element)
   * Returns { destroy } or null when WebGL is unavailable.
   */
  function mount(box, opts) {
    if (!supported() || !box) return null;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(2, root.devicePixelRatio || 1));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.domElement.className = 'tr-canvas';
    box.prepend(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xffffff);
    scene.fog = new THREE.Fog(0xffffff, 10, 22);
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 60);
    scene.add(new THREE.HemisphereLight(0xffffff, 0xe6e0f4, 0.95));
    const sun = new THREE.DirectionalLight(0xffffff, 0.35); sun.position.set(3, 7, 4); scene.add(sun);

    // ---- the room: white surfaces, coloured creases and wireframe
    const white = new THREE.MeshLambertMaterial({ color: 0xffffff });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM.w, ROOM.d), new THREE.MeshLambertMaterial({ map: floorTexture() }));
    floor.rotation.x = -Math.PI / 2; scene.add(floor);
    const shell = new THREE.Mesh(new THREE.BoxGeometry(ROOM.w, ROOM.h, ROOM.d), new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.BackSide }));
    shell.position.y = ROOM.h / 2; scene.add(shell);
    const shellEdges = edges(shell.geometry, WIRE.cyan); shellEdges.position.copy(shell.position); scene.add(shellEdges);
    // faint violet grid on all four walls and the ceiling
    for (let i = 0; i < 4; i++) {
      const gw = wallGrid(ROOM.w, ROOM.h, 1, WIRE.violet, 0.28), a = i * Math.PI / 2;
      gw.rotation.y = a; gw.position.set(Math.sin(a) * -(ROOM.d / 2 - 0.01), 0, Math.cos(a) * -(ROOM.d / 2 - 0.01));
      scene.add(gw);
    }
    const ceil = wallGrid(ROOM.w, ROOM.d, 1, WIRE.violet, 0.2); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, ROOM.h - 0.01, -ROOM.d / 2); scene.add(ceil);
    // white pillars with pink edges, and two training blocks
    const disposables = [];
    const pillarGeo = new THREE.BoxGeometry(0.6, ROOM.h, 0.6);
    for (const [x, z] of [[-4.2, -4.2], [4.2, -4.2], [-4.2, 4.2], [4.2, 4.2]]) {
      const p = new THREE.Mesh(pillarGeo, white); p.position.set(x, ROOM.h / 2, z); scene.add(p);
      const e = edges(pillarGeo, WIRE.pink); e.position.copy(p.position); scene.add(e);
    }
    for (const [x, z, s] of [[-2.8, -1.6, 0.9], [2.9, 1.2, 0.7]]) {
      const geo = new THREE.BoxGeometry(s, s, s); disposables.push(geo);
      const b = new THREE.Mesh(geo, white); b.position.set(x, s / 2, z); scene.add(b);
      const e = edges(geo, WIRE.cyan); e.position.copy(b.position); scene.add(e);
    }
    // floating wireframe shapes
    const ico = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 0), new THREE.MeshBasicMaterial({ color: WIRE.violet, wireframe: true }));
    ico.position.set(-2.6, 3.4, -3); scene.add(ico);
    const oct = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), new THREE.MeshBasicMaterial({ color: WIRE.pink, wireframe: true }));
    oct.position.set(2.8, 3, -2.4); scene.add(oct);

    // ---- the fighter: a billboard drawn from the game's own sprite renderer
    const accent = new THREE.Color(opts.accent || '#3be8ff');
    const padOuter = ring(1.05, accent, 0.9), padInner = ring(0.7, WIRE.pink, 0.75), scan = ring(0.85, WIRE.cyan, 0.6);
    padOuter.position.y = padInner.position.y = 0.02; scene.add(padOuter, padInner, scan);
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.55, 32), new THREE.MeshBasicMaterial({ color: 0x2a0f4a, transparent: true, opacity: 0.16, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.015; scene.add(shadow);
    // Leave space around the feet for wide attack/cast frames without shrinking the fighter in the room.
    const SPR = 256, SCALE = 3, FEET = 192;
    const sc = document.createElement('canvas'); sc.width = sc.height = SPR;
    const sg = sc.getContext('2d'); sg.imageSmoothingEnabled = false;
    const stex = new THREE.CanvasTexture(sc); stex.magFilter = stex.minFilter = THREE.NearestFilter; stex.generateMipmaps = false; stex.encoding = THREE.sRGBEncoding;
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: stex, alphaTest: 0.5, transparent: true }));
    const tall = 2.1;                                   // world height of the character
    spr.center.set(0.5, (SPR - FEET) / SPR); spr.scale.set(tall * SPR / (16 * SCALE), tall * SPR / (16 * SCALE), 1);
    scene.add(spr);
    const preview = fighterPreview(opts.key);
    const fx = moveEffects(scene, equippedPreviews(opts), box.querySelector('.tr-tag'), preview.duration);
    const dummy = new THREE.Group();
    const dummyWood = new THREE.MeshLambertMaterial({ color: 0xffe5fa });
    const dummyMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.4, 1.25, 7), dummyWood);
    dummyMesh.position.y = 0.62;
    const dummyEdges = edges(dummyMesh.geometry, WIRE.violet); dummyEdges.position.copy(dummyMesh.position);
    const bullseye = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 6), new THREE.MeshLambertMaterial({ color: WIRE.pink }));
    bullseye.position.y = 1.16; dummy.add(dummyMesh, dummyEdges, bullseye); scene.add(dummy); dummy.visible = false;
    const across = new THREE.Vector3();
    let lastDraw = -Infinity, lastFlip = null;
    const drawFighter = (now, flip, pose, genericTime) => {
      if (now - lastDraw < 32 && flip === lastFlip) return;
      lastDraw = now; lastFlip = flip;
      sg.clearRect(0, 0, SPR, SPR);
      const art = preview.frame(genericTime, flip, pose);
      try { opts.draw(sg, art.key, SPR / 2, FEET, SCALE, art.opt); } catch (e) { /* sprite not ready yet */ }
      stex.needsUpdate = true;
    };

    // ---- sizing, orbit and loop
    let raf = 0, alive = true;
    const resize = () => {
      const w = Math.max(40, box.clientWidth), h = Math.max(40, box.clientHeight);
      renderer.setSize(w, h, false);
      camera.aspect = w / h; camera.updateProjectionMatrix();
    };
    const ro = root.ResizeObserver ? new ResizeObserver(resize) : null;
    if (ro) ro.observe(box); resize();
    const t0 = performance.now();
    const frame = now => {
      if (!alive) return;
      raf = requestAnimationFrame(frame);
      if (!box.isConnected) return destroy();
      const t = now - t0, a = t * (REDUCED() ? 0.00008 : 0.00028);
      // Keep the slim phone strip close enough to read, with space for raised weapons.
      const wide = camera.aspect > 2.6, r = camera.aspect < 1 ? 5.6 : wide ? 4.05 : 4.4;
      camera.position.set(Math.sin(a) * r, wide ? 1.35 : 1.75, Math.cos(a) * r);
      camera.lookAt(0, wide ? 1.10 : 1.05, 0);
      const { move, genericTime } = fx.cycle(t);
      let pose = null;
      across.set(Math.cos(a), 0, -Math.sin(a));
      dummy.visible = !!move?.info.target;
      if (move) {
        const { info, t: elapsed } = move;
        const staging = ease(elapsed / 185) * ease((info.duration - elapsed) / 185);
        const approach = info.style.melee ? ease(elapsed / info.ready) * ease((info.hit + 560 - elapsed) / 390) : 0;
        spr.position.copy(across).multiplyScalar(info.target ? -0.74 * staging + 1.15 * approach : 0);
        shadow.position.copy(spr.position).setY(0.015);
        dummy.position.copy(across).multiplyScalar(1.36 * staging);
        dummy.scale.setScalar(staging);
        const impact = elapsed - info.hit;
        dummy.rotation.z = impact > 0 && impact < 300 ? -0.19 * Math.sin(impact / 300 * Math.PI) : 0;
        const acting = elapsed >= info.ready && elapsed < info.hit + 260;
        const playTime = Math.max(0, elapsed - info.ready);
        pose = { clip: acting ? info.style.clip : approach > 0.04 ? 'move' : 'idle',
          time: playTime, progress: clamp(playTime / 570) };
        // a GUN move: the weapon is put away and the fighter aims the drawn pistol(s) from empty hands, as in battle
        const id = info.style.holster && acting && root.AVLpc?.resolve(opts.key);
        const aim = id && root.AVAttackStyle.gunPose(root.AVLpc.sheet(id), info.style.guns, (elapsed - info.ready) / (info.hit + 260 - info.ready), id);
        if (aim) { pose.clip = aim.clip; pose.progress = aim.progress; }
      } else {
        spr.position.set(0, 0, 0); shadow.position.set(0, 0.015, 0);
      }
      drawFighter(t, move?.info.target ? false : Math.sin(a) < 0, pose, genericTime);
      fx.draw(move, spr.position, dummy.position);
      ico.rotation.set(t / 2300, t / 1700, 0); oct.rotation.set(0, t / 1500, t / 2600);
      scan.position.y = 0.1 + (0.5 + 0.5 * Math.sin(t / 900)) * 2.1;
      scan.material.opacity = 0.25 + 0.4 * (0.5 + 0.5 * Math.cos(t / 900));
      padOuter.material.opacity = 0.65 + 0.3 * Math.sin(t / 420);
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(frame);

    function destroy() {
      if (!alive) return;
      alive = false; cancelAnimationFrame(raf); if (ro) ro.disconnect();
      fx.destroy();
      scene.traverse(o => {
        if (o.geometry) o.geometry.dispose();
        const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach(x => { if (x.map) x.map.dispose(); x.dispose(); });
      });
      disposables.forEach(g => g.dispose());
      renderer.dispose(); renderer.forceContextLoss && renderer.forceContextLoss();
      renderer.domElement.remove();
    }
    let paused = false;
    function pause(covered) {
      if (!alive || paused === covered) return;
      paused = covered;
      if (paused) cancelAnimationFrame(raf);
      else raf = requestAnimationFrame(frame);
    }
    return { destroy, pause };
  }

  root.AVTrainingRoom = { supported, mount };
})(typeof window !== 'undefined' ? window : globalThis);
