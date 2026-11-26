/* ANIME VS+ — protection auras drawn on fighters in the 3D battle view (presentation only).
 *   barrier: wireframe mesh sphere over a see-through bubble shell (each charge nullifies one attack)
 *   shield:  a mesh shield that wraps ~130 degrees around the fighter's front, facing the enemy
 *   parry:   crescent blades orbiting at chest height, one per charge (up to 3), ready to deflect
 *   siphon:  life motes spiralling inward and up into the fighter over a drain sigil (arm SIPHON)
 * The four are designed as nested layers so any combination reads as one defence, not a pile-up:
 *   barrier = inner shell; shield wraps just outside it on the enemy side (or hugs the body without
 *   it); parry blades orbit outside everything, flattening into a ring round the bubble; the siphon
 *   sigil is the outermost ground ring, and with a barrier its motes stop at the bubble and tint it
 *   rose (life pouring through). All layers pulse on one shared clock and ease between radii when a
 *   layer appears or breaks.
 * Shaders quantise alpha with a screen-space Bayer dither so the auras keep the pixel-art look of
 * the low-res, nearest-upscaled battle render instead of smooth gradients.
 * Godot: each aura is a MeshInstance3D with a ShaderMaterial (same maths: fresnel, diamond lattice,
 * head->tail gradient, ordered dither on FRAGCOORD); siphon motes become GPUParticles3D.
 */
(function (root) {
  'use strict';
  const COLORS = { barrier: '#69ddff', shield: '#ffc06c', parry: '#e1a1ff', siphon: '#ff4f7a' };

  // Bayer 8x8 from the recursive 2x2 formula: no lookup tables, works in GLSL ES 1.0 and 3.0.
  const DITHER = `
    float b2(vec2 a) { a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }
    float bayer(vec2 a) { return b2(0.25 * a) * 0.0625 + b2(0.5 * a) * 0.25 + b2(a); }
    float steps(float a, float n) { return clamp(floor(a * n + bayer(gl_FragCoord.xy)) / n, 0.0, 1.0); }
  `;

  const BARRIER_VS = `
    varying vec3 vN; varying vec3 vV; varying vec3 vP;
    void main() {
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vP = position;
      gl_Position = projectionMatrix * mv;
    }`;
  const BARRIER_FS = DITHER + `
    uniform vec3 uColor; uniform float uTime; uniform float uPower; uniform float uFlash; uniform float uFade;
    uniform vec3 uTint; uniform float uTintK;
    varying vec3 vN; varying vec3 vV; varying vec3 vP;
    void main() {
      vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0);
      float facing = abs(dot(n, normalize(vV)));
      float rim = pow(1.0 - facing, 2.2);
      // sheen band sweeping up the bubble, plus a fixed specular spot so it reads as a sphere
      float band = smoothstep(0.16, 0.0, abs(vP.y - (fract(uTime * 0.00035) * 2.6 - 1.3)));
      float spec = pow(max(dot(n, normalize(vec3(-0.45, 0.6, 0.65))), 0.0), 28.0);
      float back = gl_FrontFacing ? 1.0 : 0.4;
      float a = (0.05 + rim * 0.95 + band * 0.22) * uPower * back + spec * 0.9 * back + uFlash;
      a = steps(a * uFade, 4.0);
      if (a <= 0.0) discard;
      // siphon flowing through the bubble washes its lower half rose
      vec3 base = mix(uColor, uTint, uTintK * smoothstep(0.4, -0.8, vP.y));
      vec3 c = mix(base, vec3(1.0), clamp(spec * 1.5 + rim * 0.35 + band * 0.3, 0.0, 1.0));
      gl_FragColor = vec4(c, a * 0.85);
    }`;

  const WALL_VS = `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
  const BLADE_FS = DITHER + `
    uniform vec3 uColor; uniform float uFade; varying vec2 vUv;
    void main() {
      // torus uv.x runs along the arc: dim tail -> white-hot leading edge, like a sword trail
      float k = vUv.x;
      float a = steps(pow(k, 1.6) * uFade, 4.0);
      if (a <= 0.0) discard;
      gl_FragColor = vec4(mix(uColor, vec3(1.0), smoothstep(0.75, 1.0, k)), a);
    }`;

  const POINTS_VS = `
    attribute float aAlpha; varying float vA; uniform float uSize;
    void main() { vA = aAlpha; gl_PointSize = uSize; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
  const POINTS_FS = DITHER + `
    uniform vec3 uColor; uniform float uFade; varying float vA;
    void main() { float a = steps(vA * uFade, 3.0); if (a <= 0.0) discard; gl_FragColor = vec4(mix(uColor, vec3(1.0), vA * 0.5), a); }`;

  const SIGIL_FS = DITHER + `
    uniform vec3 uColor; uniform float uTime; uniform float uFade; varying vec2 vUv;
    void main() {
      // RingGeometry uv: polar angle from uv around the centre; dashed rotating runes
      vec2 p = vUv - 0.5; float ang = atan(p.y, p.x);
      float dash = step(0.45, fract(ang * 3.183 + uTime * 0.0006));
      float a = steps((0.55 * dash + 0.15) * uFade, 3.0);
      if (a <= 0.0) discard;
      gl_FragColor = vec4(uColor, a * 0.8);
    }`;

  const MOTES = 22, PARRY_MAX = 3;

  /** Shared geometry, built once per scene. */
  function geometry(THREE) {
    // Shield: the badge outline wrapped onto a unit cylinder around the fighter (+z = enemy side),
    // bulging slightly outward mid-height. Built as a ring-subdivided fan so the curve stays smooth.
    const profile = (root.AVRender && root.AVRender.SHIELD_PROFILE) || [[-0.55, 0.52], [0, 0.64], [0.55, 0.52], [0.48, -0.15], [0.29, -0.44], [0, -0.62], [-0.29, -0.44], [-0.48, -0.15]];
    const WRAP = 2.05; // radians per profile unit: the 1.1-wide outline covers ~130 degrees
    const SUB = 5, RINGS = 6, outline = [];
    profile.forEach((p, i) => { const q = profile[(i + 1) % profile.length]; for (let k = 0; k < SUB; k++) outline.push([p[0] + (q[0] - p[0]) * k / SUB, p[1] + (q[1] - p[1]) * k / SUB]); });
    const wrapPt = (x, y, lift) => { const r = (1 + 0.07 * (1 - y * y / 0.42)) * (lift || 1); return [Math.sin(x * WRAP) * r, y, Math.cos(x * WRAP) * r]; };
    const face = [];
    outline.forEach((a, i) => {
      const b = outline[(i + 1) % outline.length];
      for (let j = 0; j < RINGS; j++) {
        const k0 = j / RINGS, k1 = (j + 1) / RINGS;
        const p00 = wrapPt(a[0] * k0, a[1] * k0), p01 = wrapPt(a[0] * k1, a[1] * k1), p10 = wrapPt(b[0] * k0, b[1] * k0), p11 = wrapPt(b[0] * k1, b[1] * k1);
        face.push(...p00, ...p01, ...p11);
        if (j > 0) face.push(...p00, ...p11, ...p10);
      }
    });
    const shieldFace = new THREE.BufferGeometry();
    shieldFace.setAttribute('position', new THREE.Float32BufferAttribute(face, 3));
    const rim = outline.map(([x, y]) => new THREE.Vector3(...wrapPt(x, y, 1.01)));
    // Grid lines clipped to the outline (instead of the fan's wireframe, which reads as a web).
    const span = (axis, v) => { // [min, max] of the outline along the other axis at axis-coordinate v
      let lo = Infinity, hi = -Infinity;
      profile.forEach((p, i) => {
        const q = profile[(i + 1) % profile.length], a0 = p[axis], a1 = q[axis];
        if ((v - a0) * (v - a1) > 0 || a0 === a1) return;
        const w = p[1 - axis] + (q[1 - axis] - p[1 - axis]) * (v - a0) / (a1 - a0);
        lo = Math.min(lo, w); hi = Math.max(hi, w);
      });
      return lo < hi ? [lo, hi] : null;
    };
    const grid = [], seg = (pts) => { for (let i = 1; i < pts.length; i++) grid.push(...pts[i - 1], ...pts[i]); };
    for (let y = -0.5; y < 0.62; y += 0.14) { const r = span(1, y); if (r) seg(Array.from({ length: 13 }, (_, k) => wrapPt(r[0] + (r[1] - r[0]) * k / 12, y, 1.005))); }
    for (let x = -0.44; x <= 0.45; x += 0.11) { const r = span(0, x); if (r) seg(Array.from({ length: 9 }, (_, k) => wrapPt(x, r[0] + (r[1] - r[0]) * k / 8, 1.005))); }
    const shieldGrid = new THREE.BufferGeometry();
    shieldGrid.setAttribute('position', new THREE.Float32BufferAttribute(grid, 3));
    return {
      bubble: new THREE.SphereGeometry(1, 36, 22),
      mesh: new THREE.IcosahedronGeometry(1, 1),
      shieldFace, shieldGrid,
      shieldRim: new THREE.BufferGeometry().setFromPoints(rim),
      blade: new THREE.TorusGeometry(1, 0.045, 3, 28, 1.9),
      sigil: (() => { const g = new THREE.RingGeometry(0.55, 0.72, 48, 1); g.rotateX(-Math.PI / 2); return g; })()
    };
  }

  /** One fighter's auras. size = sprite height in world units. */
  function make(THREE, G, size) {
    const col = c => new THREE.Color(c);
    const shader = (vs, fs, color, extra) => new THREE.ShaderMaterial({
      vertexShader: vs, fragmentShader: fs, transparent: true, depthWrite: false,
      uniforms: Object.assign({ uColor: { value: col(color) }, uTime: { value: 0 }, uPower: { value: 1 }, uFade: { value: 1 } }, extra || {})
    });

    const barrier = new THREE.Group();
    const shell = new THREE.Mesh(G.bubble, shader(BARRIER_VS, BARRIER_FS, COLORS.barrier, { uFlash: { value: 0 }, uTint: { value: col(COLORS.siphon) }, uTintK: { value: 0 } }));
    shell.material.side = THREE.DoubleSide;
    const lattice = new THREE.Mesh(G.mesh, new THREE.MeshBasicMaterial({ color: col(COLORS.barrier), wireframe: true, transparent: true, opacity: 0.5, depthWrite: false }));
    lattice.scale.setScalar(1.05);
    barrier.add(shell, lattice);
    barrier.position.y = size * 0.5;
    barrier.scale.set(size * 0.62, size * 0.66, size * 0.62);

    const shield = new THREE.Group();
    const shieldFace = new THREE.Mesh(G.shieldFace, new THREE.MeshBasicMaterial({ color: col(COLORS.shield), transparent: true, opacity: 0.44, side: THREE.DoubleSide, depthWrite: false }));
    const shieldRim = new THREE.LineLoop(G.shieldRim, new THREE.LineBasicMaterial({ color: col(COLORS.shield), transparent: true, depthWrite: false }));
    // wireframe overlay speaks the barrier's mesh language, so the two read as one set
    const shieldWire = new THREE.LineSegments(G.shieldGrid, new THREE.LineBasicMaterial({ color: col(COLORS.shield), transparent: true, opacity: 0.4, depthWrite: false }));
    shield.add(shieldFace, shieldWire, shieldRim);
    shield.position.y = size * 0.5;

    const parry = new THREE.Group(), blades = [];
    for (let i = 0; i < PARRY_MAX; i++) {
      const pivot = new THREE.Group();
      const blade = new THREE.Mesh(G.blade, new THREE.ShaderMaterial({
        vertexShader: WALL_VS, fragmentShader: BLADE_FS, transparent: true, depthWrite: false, side: THREE.DoubleSide,
        uniforms: { uColor: { value: col(COLORS.parry) }, uFade: { value: 1 } }
      }));
      blade.rotation.x = Math.PI / 2; // lie the arc flat so it orbits around the fighter
      pivot.add(blade);
      // tilt each blade differently so stacked charges read as separate guards
      pivot.rotation.set([0.18, -0.35, 0.5][i], i * 2.1, [0.1, 0.3, -0.25][i]);
      parry.add(pivot); blades.push(pivot);
    }
    const glints = new THREE.Points(new THREE.BufferGeometry(), shader(POINTS_VS, POINTS_FS, '#ffffff', { uSize: { value: 3 } }));
    glints.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(PARRY_MAX * 3), 3));
    glints.geometry.setAttribute('aAlpha', new THREE.BufferAttribute(new Float32Array(PARRY_MAX), 1));
    parry.add(glints);
    parry.position.y = size * 0.5;

    const siphon = new THREE.Group();
    const sigil = new THREE.Mesh(G.sigil, shader(WALL_VS, SIGIL_FS, COLORS.siphon));
    sigil.position.y = 0.05; sigil.scale.setScalar(size * 0.9);
    const motes = new THREE.Points(new THREE.BufferGeometry(), shader(POINTS_VS, POINTS_FS, COLORS.siphon, { uSize: { value: 4 } }));
    motes.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MOTES * 3), 3));
    motes.geometry.setAttribute('aAlpha', new THREE.BufferAttribute(new Float32Array(MOTES), 1));
    motes.frustumCulled = false; glints.frustumCulled = false;
    siphon.add(sigil, motes);

    for (const o of [barrier, shield, parry, siphon]) { o.visible = false; o.renderOrder = 4; }
    const shell0 = { barrierR: 0.62, shieldR: 0.5, parryR: 0.58, flat: 0, sigilR: 0.9, tint: 0 };
    blades.forEach((b, i) => { b.userData.tilt = [b.rotation.x, b.rotation.z]; });
    return { barrier, shield, parry, siphon, shell, lattice, shieldFace, shieldWire, shieldRim, blades, glints, sigil, motes, size, cur: Object.assign({}, shell0) };
  }

  /**
   * Per-frame update. p: { barrier, shield, parry, siphon, dead, fade } (counts/amounts; fade = 0..1 opacity), t: ms,
   * forward: unit vector (x,z) from the fighter toward the enemy team.
   */
  function update(d, p, t, forward) {
    const live = !p.dead, fade = p.fade == null ? 1 : p.fade;
    // Match the sprite's near-camera fade so a close fighter's aura never fills the screen.
    for (const m of [d.shell, d.sigil, d.motes, d.glints]) m.material.uniforms.uFade.value = fade;
    for (const b of d.blades) b.children[0].material.uniforms.uFade.value = fade;
    d.barrier.visible = live && p.barrier > 0;
    d.shield.visible = live && p.shield > 0;
    d.parry.visible = live && p.parry > 0;
    d.siphon.visible = live && p.siphon > 0;

    // Layer layout (radii in sprite heights). Targets depend on which other layers are up, and
    // the current values ease toward them so layers slide into place instead of popping.
    const B = d.barrier.visible, Sh = d.shield.visible, c = d.cur, ease = 0.12;
    const target = {
      shieldR: B ? 0.74 : 0.5,
      parryR: B ? (Sh ? 0.92 : 0.84) : Sh ? 0.7 : 0.58,
      flat: B ? 1 : 0,
      sigilR: B || Sh ? 1.1 : 0.9,
      tint: B && d.siphon.visible ? 1 : 0
    };
    for (const k in target) c[k] += (target[k] - c[k]) * ease;
    const s = d.size, pulse = Math.sin(t / 350); // one clock for every layer

    if (B) {
      const u = d.shell.material.uniforms;
      u.uTime.value = t;
      u.uPower.value = Math.min(1.25, 0.75 + 0.15 * p.barrier);
      u.uTintK.value = c.tint * (0.8 + 0.2 * pulse);
      d.lattice.rotation.y = t / 2700;
      d.lattice.material.opacity = (0.48 + pulse * 0.1 + Math.min(0.15, 0.05 * (p.barrier - 1))) * fade;
    }
    if (Sh) {
      // wraps the fighter's front at chest height, centred on the direction of the enemy team
      d.shield.scale.set(s * c.shieldR, s * 0.82, s * c.shieldR);
      d.shield.rotation.y = Math.atan2(forward.x, forward.z);
      d.shieldFace.material.opacity = (0.16 + 0.04 * pulse) * fade;
      d.shieldWire.material.opacity = (0.38 + 0.1 * pulse) * fade;
      d.shieldRim.material.opacity = fade;
    }
    if (d.parry.visible) {
      const n = Math.min(PARRY_MAX, p.parry), pos = d.glints.geometry.attributes.position, al = d.glints.geometry.attributes.aAlpha;
      d.parry.scale.setScalar(s * c.parryR);
      d.parry.rotation.y = -t / 380; // negative spin so the bright uv.x = 1 end leads
      d.blades.forEach((b, i) => {
        b.visible = i < n;
        // around a bubble the blades settle into a near-flat ring, like a planet's
        const keep = 1 - 0.75 * c.flat;
        b.rotation.x = b.userData.tilt[0] * keep; b.rotation.z = b.userData.tilt[1] * keep;
        // the glint rides each blade's leading tip and flickers like light catching steel
        const tip = new (b.position.constructor)(Math.cos(1.9), 0, Math.sin(1.9)).applyEuler(b.rotation);
        pos.setXYZ(i, tip.x, tip.y, tip.z);
        al.setX(i, i < n ? 0.6 + 0.4 * Math.sin(t / 90 + i * 2) : 0);
      });
      pos.needsUpdate = true; al.needsUpdate = true;
    }
    if (d.siphon.visible) {
      const pos = d.motes.geometry.attributes.position, al = d.motes.geometry.attributes.aAlpha;
      d.sigil.material.uniforms.uTime.value = t;
      d.sigil.rotation.y = -t / 2600;
      d.sigil.scale.setScalar(s * c.sigilR * (1 + 0.02 * pulse));
      // with a barrier the motes end on the bubble's surface instead of the fighter's chest
      const endR = c.tint * c.barrierR * s * 0.95, startR = s * c.sigilR * 0.75;
      for (let i = 0; i < MOTES; i++) {
        const ph = (t / 1500 + i / MOTES) % 1, ang = i * 2.399 + ph * 4.2, r = endR + (1 - ph) * (startR - endR) + 0.06;
        pos.setXYZ(i, Math.cos(ang) * r, 0.1 + ph * s * 0.55, Math.sin(ang) * r);
        al.setX(i, Math.min(1, 1.4 * Math.sin(Math.PI * ph)));
      }
      pos.needsUpdate = true; al.needsUpdate = true;
    }
  }

  /** Brief brightening of the barrier when it absorbs a hit (k: 0..1 decay). */
  function flashBarrier(d, k) { d.shell.material.uniforms.uFlash.value = Math.max(0, k) * 0.6; }

  root.AVDefenseFx = { COLORS, geometry, make, update, flashBarrier };
})(typeof window !== 'undefined' ? window : globalThis);
