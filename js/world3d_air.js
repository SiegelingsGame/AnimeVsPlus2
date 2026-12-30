/* ANIME VS+ Adventure — what is in the air of the 3D world: weather (AVData.WORLD_WEATHER) and pickup sparkles.
 * The graphics card moves every drop and flake by itself from one clock, so a frame costs three small draw calls and no uploads.
 * Godot: GPUParticles3D that follow the camera (one per weather, local_coords off) and a one-shot GPUParticles3D for a sparkle. */
(function (root) {
  'use strict';
  const THREE = root.THREE; if (!THREE) return;
  const BOX = [18, 9, 18];             // tiles round the party that hold weather
  const FADE = 900;                    // ms for one weather to give way to the next
  const PER = 14, BURSTS = 8, LIFE = 0.9; // sparks a pickup, pickups at once, seconds

  // A drop keeps its place in the world and wraps round the box, so walking goes through the weather instead of dragging it along.
  const FALL = `
    attribute vec4 seed; uniform float time, scale, sway; uniform vec3 centre, box, vel; varying float vSeed; varying float vEdge;
    vec3 at(float back) {
      vec3 p = seed.xyz * box + vel * (0.8 + 0.4 * seed.w) * time;
      p.x += sin(time * 1.6 + seed.w * 40.0) * sway; p.z += cos(time * 1.1 + seed.w * 23.0) * sway;
      vec3 low = centre - box * 0.5; p = low + mod(p - low, box);
      vec3 d = abs(p - centre) / (box * 0.5); vEdge = 1.0 - smoothstep(0.7, 1.0, max(d.x, d.z)); vSeed = seed.w;
      return p - vel * back;
    }`;
  const COLOUR = 'uniform vec3 ca, cb; uniform float alpha, twinkle, time; varying float vSeed; varying float vEdge;';
  const TINT = 'gl_FragColor = vec4(mix(ca, cb, step(0.5, fract(vSeed * 7.0))), alpha * vEdge * mix(1.0, 0.5 + 0.5 * sin(time * 5.0 + vSeed * 50.0), twinkle));';
  const uniforms = () => ({ time: { value: 0 }, scale: { value: 100 }, size: { value: 0.1 }, sway: { value: 0 }, alpha: { value: 0 }, twinkle: { value: 0 },
    centre: { value: new THREE.Vector3() }, box: { value: new THREE.Vector3(...BOX) }, vel: { value: new THREE.Vector3() }, ca: { value: new THREE.Color() }, cb: { value: new THREE.Color() } });

  class Air {
    /** `most`: the largest number of drops any weather asks for. */
    constructor(scene, most) {
      const seeds = Array.from({ length: most }, () => [Math.random(), Math.random(), Math.random(), Math.random()]);
      const mesh = (Kind, geometry, shader) => { const m = new Kind(geometry, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, ...shader })); m.frustumCulled = false; m.visible = false; scene.add(m); return m; };
      const dots = new THREE.BufferGeometry();
      dots.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(most * 3), 3)); dots.setAttribute('seed', new THREE.Float32BufferAttribute(seeds.flat(), 4));
      this.dots = mesh(THREE.Points, dots, { uniforms: uniforms(), fragmentShader: `${COLOUR} void main() { ${TINT} }`,
        vertexShader: `${FALL} uniform float size; void main() { vec4 v = viewMatrix * vec4(at(0.0), 1.0); gl_Position = projectionMatrix * v; gl_PointSize = clamp(size * (0.7 + 0.6 * fract(seed.w * 3.0)) * scale / -v.z, 1.0, 9.0); }` });
      const lines = new THREE.BufferGeometry(); // rain: each drop is a short stroke along its fall
      lines.setAttribute('position', new THREE.Float32BufferAttribute(seeds.flatMap(() => [0, 0, 0, 1, 0, 0]), 3)); lines.setAttribute('seed', new THREE.Float32BufferAttribute(seeds.flatMap(s => [...s, ...s]), 4));
      this.lines = mesh(THREE.LineSegments, lines, { uniforms: uniforms(), fragmentShader: `${COLOUR} void main() { ${TINT} }`,
        vertexShader: `${FALL} uniform float size; void main() { gl_Position = projectionMatrix * viewMatrix * vec4(at(position.x * size), 1.0); }` });
      const n = PER * BURSTS, sparks = new THREE.BufferGeometry(), kept = (name, size) => sparks.setAttribute(name, new THREE.Float32BufferAttribute(new Float32Array(n * size), size));
      kept('position', 3); kept('vel', 3); kept('tint', 3); kept('born', 1); sparks.attributes.born.array.fill(-99);
      this.sparks = mesh(THREE.Points, sparks, { uniforms: { time: { value: 0 }, scale: { value: 100 } },
        fragmentShader: 'varying vec3 vTint; varying float vAge; void main() { if (vAge >= 1.0) discard; vec2 p = abs(gl_PointCoord - 0.5); if (min(p.x, p.y) > 0.17) discard; gl_FragColor = vec4(mix(vTint, vec3(1.0), 0.75 * step(max(p.x, p.y), 0.2)), 1.0 - vAge * vAge); }',
        vertexShader: `attribute vec3 vel, tint; attribute float born; uniform float time, scale; varying vec3 vTint; varying float vAge;
          void main() { float t = time - born; vAge = t / ${LIFE.toFixed(1)}; vTint = tint; vec4 v = viewMatrix * vec4(position + vel * t - vec3(0.0, 1.6 * t * t, 0.0), 1.0);
          gl_Position = vAge < 1.0 ? projectionMatrix * v : vec4(9.0); gl_PointSize = clamp(0.36 * (1.0 - 0.5 * vAge) * scale / -v.z, 3.0, 40.0); }` });
      this.next = 0; this.until = 0; this.kind = null; this.shown = 0; this.start = performance.now();
    }
    get clock() { return (performance.now() - this.start) / 1000; }
    /** `W`: an entry of AVData.WORLD_WEATHER or null for a clear sky. `share` (0..1): the Graphics setting's part of the drops. */
    update(W, share, at, height, fov) {
      const now = this.clock, dt = Math.min(0.1, now - (this.last ?? now)); this.last = now;
      const scale = height / (2 * Math.tan(fov * Math.PI / 360));
      if (W !== this.kind) { this.shown = Math.max(0, this.shown - dt * 1000 / FADE); if (!this.shown) this.change(W); } else if (W) this.shown = Math.min(1, this.shown + dt * 1000 / FADE);
      const K = this.kind, mesh = K && (K.streak ? this.lines : this.dots);
      this.dots.visible = !!K && !K.streak; this.lines.visible = !!K?.streak;
      if (mesh) {
        const u = mesh.material.uniforms; u.time.value = now; u.scale.value = scale; u.alpha.value = K.alpha * this.shown;
        u.centre.value.set(at.x, BOX[1] / 2 - 0.2, at.z - 1.5); mesh.geometry.setDrawRange(0, Math.round(K.count * share) * (K.streak ? 2 : 1));
      }
      this.sparks.visible = now < this.until; this.sparks.material.uniforms.time.value = now; this.sparks.material.uniforms.scale.value = scale;
    }
    change(W) {
      this.kind = W; if (!W) return;
      const u = (W.streak ? this.lines : this.dots).material.uniforms;
      u.vel.value.set(...W.wind); u.size.value = W.streak || W.size; u.sway.value = W.sway || 0; u.twinkle.value = W.twinkle ? 1 : 0; u.ca.value.set(W.colors[0]); u.cb.value.set(W.colors[1] || W.colors[0]);
    }
    /** A handful of sparks jumping up from a tile. */
    sparkle(x, y, z, color) {
      const a = this.sparks.geometry.attributes, tint = new THREE.Color(color), now = this.clock;
      for (let k = 0; k < PER; k++) {
        const i = this.next++ % (PER * BURSTS), turn = Math.random() * Math.PI * 2, out = 0.4 + Math.random() * 0.8;
        a.position.setXYZ(i, x, y + 0.45, z); a.vel.setXYZ(i, Math.cos(turn) * out, 1.4 + Math.random() * 1.4, Math.sin(turn) * out); a.tint.setXYZ(i, tint.r, tint.g, tint.b); a.born.setX(i, now + Math.random() * 0.12);
      }
      for (const k of ['position', 'vel', 'tint', 'born']) a[k].needsUpdate = true;
      this.until = now + LIFE + 0.2;
    }
  }
  /** The weather over the party: by the land's look, none in a room, and only dust underground. */
  function weatherFor(map, look) {
    const all = root.AVData.WORLD_WEATHER;
    if (map.air) return all[map.air] || null; // a village with weather of its own
    if (map.kind === 'interior') return null;
    if (map.kind === 'cave') return all[look === 'crypt' ? 'crypt' : 'cave'];
    if (look === 'storm' && map.cityTime && map.cityTime !== 'night') return null; // the city's rain comes at night
    return all[look] || null;
  }
  root.AVWorld3DAir = { Air, weatherFor };
})(window);
