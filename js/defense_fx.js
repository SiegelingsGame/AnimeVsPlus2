/* ANIME VS+ — protection auras drawn on fighters in the 3D battle view (presentation only).
 *   barrier: see-through bubble with a geodesic lattice (each charge nullifies one attack)
 *   shield:  heater-shaped chain-link energy shield in front of the fighter, turned toward the enemy
 *   parry:   crescent blades orbiting at chest height, one per charge (up to 3), ready to deflect
 *   siphon:  life motes spiralling inward and up into the fighter over a drain sigil (arm SIPHON)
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
      vec3 c = mix(uColor, vec3(1.0), clamp(spec * 1.5 + rim * 0.35 + band * 0.3, 0.0, 1.0));
      gl_FragColor = vec4(c, a * 0.85);
    }`;

  const WALL_VS = `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
  const WALL_FS = DITHER + `
    uniform vec3 uColor; uniform float uTime; uniform float uPower; uniform float uFade;
    varying vec2 vUv;
    float line(float x, float w) { float f = abs(fract(x) - 0.5); return smoothstep(w, 0.0, 0.5 - f); }
    void main() {
      // Heater-shield silhouette in uv space: x in [-1,1], y up. Upper sides are straight,
      // the lower 58% curve in to a point, and the top edge arches slightly.
      float x = vUv.x * 2.0 - 1.0, y = vUv.y;
      float halfW = y >= 0.58 ? 1.0 : 1.0 - pow(1.0 - y / 0.58, 1.7);
      float top = 0.93 + 0.06 * (1.0 - x * x);
      float side = (halfW - abs(x)) * 0.5, cap = top - y;
      float edge = min(side, cap);
      if (edge < 0.0) discard;
      float rim = step(edge, 0.035);
      float inner = step(edge, 0.075) * (1.0 - rim);
      // chain-link diamond lattice inside, a boss at the centre and a scan line rising through it
      vec2 g = vec2(vUv.x * 9.0, vUv.y * 8.0);
      float mesh = max(line(g.x + g.y, 0.08), line(g.x - g.y, 0.08));
      float boss = step(length(vec2(x * 0.55, y - 0.6)), 0.075);
      float scan = smoothstep(0.06, 0.0, abs(y - fract(uTime * 0.0006)));
      float a = (0.10 + mesh * 0.7 + scan * 0.45) * uPower + rim + inner * 0.35 + boss * 0.8;
      a = steps(a * uFade, 4.0);
      if (a <= 0.0) discard;
      vec3 c = mix(uColor, vec3(1.0, 0.97, 0.85), clamp(rim + boss + scan * 0.8 + mesh * 0.25, 0.0, 1.0));
      gl_FragColor = vec4(c, a * 0.9);
    }`;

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
    const wall = new THREE.CylinderGeometry(1, 1, 1, 28, 1, true, -0.62, 1.24);
    wall.translate(0, 0.5, 0);
    return {
      bubble: new THREE.SphereGeometry(1, 36, 22),
      lattice: new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1.01, 2)),
      wall,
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
    const shell = new THREE.Mesh(G.bubble, shader(BARRIER_VS, BARRIER_FS, COLORS.barrier, { uFlash: { value: 0 } }));
    shell.material.side = THREE.DoubleSide;
    const lattice = new THREE.LineSegments(G.lattice, new THREE.LineBasicMaterial({ color: col(COLORS.barrier), transparent: true, opacity: 0.22, depthWrite: false }));
    barrier.add(shell, lattice);
    barrier.position.y = size * 0.5;
    barrier.scale.set(size * 0.62, size * 0.66, size * 0.62);

    const shield = new THREE.Mesh(G.wall, shader(WALL_VS, WALL_FS, COLORS.shield));
    shield.material.side = THREE.DoubleSide;
    // held off the ground at the fighter's front; ~0.9 x 0.95 of the sprite like a tower shield
    shield.scale.set(size * 0.74, size * 0.92, size * 0.74);
    shield.position.y = size * 0.08;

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
    parry.scale.setScalar(size * 0.58);

    const siphon = new THREE.Group();
    const sigil = new THREE.Mesh(G.sigil, shader(WALL_VS, SIGIL_FS, COLORS.siphon));
    sigil.position.y = 0.05; sigil.scale.setScalar(size * 0.9);
    const motes = new THREE.Points(new THREE.BufferGeometry(), shader(POINTS_VS, POINTS_FS, COLORS.siphon, { uSize: { value: 4 } }));
    motes.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MOTES * 3), 3));
    motes.geometry.setAttribute('aAlpha', new THREE.BufferAttribute(new Float32Array(MOTES), 1));
    motes.frustumCulled = false; glints.frustumCulled = false;
    siphon.add(sigil, motes);

    for (const o of [barrier, shield, parry, siphon]) { o.visible = false; o.renderOrder = 4; }
    return { barrier, shield, parry, siphon, shell, lattice, blades, glints, sigil, motes, size };
  }

  /**
   * Per-frame update. p: { barrier, shield, parry, siphon, dead, fade } (counts/amounts; fade = 0..1 opacity), t: ms,
   * forward: unit vector (x,z) from the fighter toward the enemy team.
   */
  function update(d, p, t, forward) {
    const live = !p.dead, fade = p.fade == null ? 1 : p.fade;
    // Match the sprite's near-camera fade so a close fighter's aura never fills the screen.
    for (const m of [d.shell, d.shield, d.sigil, d.motes, d.glints]) m.material.uniforms.uFade.value = fade;
    for (const b of d.blades) b.children[0].material.uniforms.uFade.value = fade;
    d.barrier.visible = live && p.barrier > 0;
    d.shield.visible = live && p.shield > 0;
    d.parry.visible = live && p.parry > 0;
    d.siphon.visible = live && p.siphon > 0;

    if (d.barrier.visible) {
      const u = d.shell.material.uniforms;
      u.uTime.value = t;
      u.uPower.value = Math.min(1.25, 0.75 + 0.15 * p.barrier);
      d.lattice.rotation.y = t / 5200;
      d.lattice.material.opacity = (0.16 + 0.08 * Math.sin(t / 420) + Math.min(0.12, 0.04 * p.barrier)) * fade;
    }
    if (d.shield.visible) {
      d.shield.material.uniforms.uTime.value = t;
      d.shield.rotation.y = Math.atan2(forward.x, forward.z);
    }
    if (d.parry.visible) {
      const n = Math.min(PARRY_MAX, p.parry), pos = d.glints.geometry.attributes.position, al = d.glints.geometry.attributes.aAlpha;
      d.parry.rotation.y = -t / 380; // negative spin so the bright uv.x = 1 end leads
      d.blades.forEach((b, i) => {
        b.visible = i < n;
        // the glint rides each blade's leading tip and flickers like light catching steel
        const tip = new (b.position.constructor)(Math.cos(1.9), 0, Math.sin(1.9)).applyEuler(b.rotation);
        pos.setXYZ(i, tip.x, tip.y, tip.z);
        al.setX(i, i < n ? 0.6 + 0.4 * Math.sin(t / 90 + i * 2) : 0);
      });
      pos.needsUpdate = true; al.needsUpdate = true;
    }
    if (d.siphon.visible) {
      const pos = d.motes.geometry.attributes.position, al = d.motes.geometry.attributes.aAlpha, s = d.size;
      d.sigil.material.uniforms.uTime.value = t;
      d.sigil.rotation.y = -t / 2600;
      for (let i = 0; i < MOTES; i++) {
        // each mote starts wide and low, then spirals inward and up into the fighter's chest
        const ph = (t / 1500 + i / MOTES) % 1, ang = i * 2.399 + ph * 4.2, r = (1 - ph) * s * 0.75 + 0.06;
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
