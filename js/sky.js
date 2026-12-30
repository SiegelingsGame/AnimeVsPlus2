/* ANIME VS+ — the sky (presentation only): a dome round the camera with a gradient, drifting clouds, a low sun, stars after dark and,
 * where asked for, two lines of far hills. It takes its colours from the scene's background and fog on every frame, so whatever
 * darkens those (a film, the hour, the land you walk into) darkens the sky with them.
 * Godot: a WorldEnvironment with a sky ShaderMaterial; the same function of the view direction.
 */
(function (root) {
  'use strict';
  const vertexShader = 'varying vec3 dir; void main() { dir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }'; // always the furthest thing
  const fragmentShader = `
    varying vec3 dir; uniform vec3 base, haze, sunColor, sunDir, land; uniform float night, time, hills, clouds;
    float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
    float fluff(vec2 p) { return noise(p) * 0.55 + noise(p * 2.1 + 7.0) * 0.28 + noise(p * 4.3 + 3.0) * 0.17; }
    float ridge(float a, float n, float seed) { float x = a * n; return noise(vec2(cos(a) * n, sin(a) * n) + seed) * 0.7 + noise(vec2(cos(a), sin(a)) * n * 3.1 + seed) * 0.3; }
    void main() {
      vec3 d = normalize(dir); float up = d.y, bright = dot(base, vec3(0.3, 0.59, 0.11));
      vec3 high = mix(mix(base * vec3(0.56, 0.68, 0.96), vec3(0.36, 0.44, 1.0) * bright * 1.2, 0.78), base * 0.55, night); // deeper and bluer overhead
      vec3 c = mix(haze * 1.06, base, smoothstep(0.0, 0.16, up)); c = mix(c, high, smoothstep(0.06, 0.6, up));
      float s = max(0.0, dot(d, sunDir)), day = 1.0 - night;
      c += sunColor * bright * (pow(s, 7.0) * 0.28 + pow(s, 60.0) * 0.35) * (0.35 + 0.65 * day);
      c = mix(c, vec3(1.25, 1.18, 1.0) * max(bright, 0.12) * 1.5, smoothstep(0.9982, 0.9987, s) * smoothstep(0.05, 0.3, bright));
      if (up > 0.0 && night > 0.4) { vec2 g = d.xz / (up + 0.55) * 60.0; float r = hash(floor(g)); c += step(0.975, r) * smoothstep(0.32, 0.05, length(fract(g) - 0.5)) * (0.5 + 0.5 * sin(time * 2.0 + r * 900.0)) * smoothstep(0.02, 0.3, up) * (night - 0.4) * 1.3; }
      if (up > 0.015) { // three flat steps to a cloud, like cut paper
        vec2 q = d.xz / (up + 0.22) * 1.55 + vec2(time * 0.006, time * 0.002); float n = fluff(q), lit = fluff(q + sunDir.xz * 0.12);
        float body = smoothstep(0.53, 0.56, n) * smoothstep(0.015, 0.1, up) * clouds, edge = step(0.6, n) * 0.5 + step(0.68, n) * 0.5;
        vec3 white = mix(base, vec3(1.0, 0.97, 0.93) * max(bright, 0.02) * 1.32, 0.72), shade = mix(base, haze, 0.5) * vec3(0.97, 0.94, 1.0);
        c = mix(c, mix(white, mix(shade, white, 0.35), edge * step(lit, n + 0.02)), body * 0.86);
      }
      if (hills > 0.0) { float a = atan(d.z, d.x);
        float far = 0.03 + ridge(a, 2.6, 11.0) * 0.13, near = 0.004 + ridge(a, 4.2, 37.0) * 0.085;
        c = mix(c, mix(haze, land, 0.3) * mix(vec3(0.9, 0.93, 1.06), vec3(1.0), smoothstep(far, far - 0.09, up)), step(up, far));
        c = mix(c, mix(mix(haze, land, 0.56), haze, smoothstep(near, near - 0.09, up) * 0.6), step(up, near));
      }
      c = mix(c, haze, smoothstep(0.0, -0.03, up));                                      // below the horizon: what the ground fades into
      gl_FragColor = vec4(c, 1.0);
    }`;
  /** `land`: the colour of the hills, or nothing for open sky. `sun`: which way the sun stands. */
  function dome(THREE, { land = null, sun = [-0.62, 0.2, -0.76], clouds = 1, night = () => 0, light = null } = {}) {
    const u = { base: { value: new THREE.Color() }, haze: { value: new THREE.Color() }, sunColor: { value: new THREE.Color('#ffe2b0') }, sunDir: { value: new THREE.Vector3(...sun).normalize() }, land: { value: new THREE.Color(land || '#000') },
      night: { value: 0 }, time: { value: 0 }, hills: { value: land ? 1 : 0 }, clouds: { value: clouds } };
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(100, 24, 16), new THREE.ShaderMaterial({ uniforms: u, vertexShader, fragmentShader, side: THREE.BackSide, depthWrite: false, fog: false }));
    mesh.name = 'sky'; mesh.frustumCulled = false; mesh.renderOrder = 50; // after everything solid, so only the open sky is worked out
    mesh.onBeforeRender = (renderer, scene, camera) => {
      if (scene.background?.isColor) u.base.value.copy(scene.background); u.haze.value.copy(scene.fog ? scene.fog.color : u.base.value);
      if (light) u.sunColor.value.copy(light.color); u.night.value = night(); u.time.value = performance.now() / 1000 % 3600;
      mesh.matrixWorld.makeTranslation(camera.matrixWorld.elements[12], camera.matrixWorld.elements[13], camera.matrixWorld.elements[14]); mesh.modelViewMatrix.multiplyMatrices(camera.matrixWorldInverse, mesh.matrixWorld);
    };
    return mesh;
  }
  root.AVSky = { dome };
})(window);
