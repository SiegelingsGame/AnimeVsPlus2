/* ANIME VS+: battle skies, light and weather (presentation only). Every battle location (js/battle_locations.js) has an hour and a
 * sky of its own: a painted sky with a sun or moon, clouds that drift, a sun that casts real shadows from where it hangs, haze the
 * colour of the horizon, and the weather of the place (cloud shadows, mist, light shafts, fireflies, birds, rain and lightning, aurora).
 * The looks are data: MOODS below, one per biome. Directions: `az` is degrees from the back of the stage (-z) towards the foes' side
 * (+x), `el` degrees above the horizon. Nothing here touches the battle or the engine's RNG.
 * Godot: one Environment + ProceduralSky/PanoramaSky and DirectionalLight3D per mood; fog = Environment fog; weather = GPUParticles3D;
 * shafts and halos = additive quads (or volumetric fog + glow); lightning = an AnimationPlayer on the light's energy.
 */
(function (root) {
  'use strict';
  const PI = Math.PI, TAU = PI * 2, RAD = PI / 180;
  const TOP = 60, LOW = -9, SPANDEG = TOP - LOW, LOWEST = 28; // the painted band of sky, in degrees above the horizon

  // sky: [zenith, middle, horizon]. sun.disc: sun | moon | red | eclipse. clouds.kind: cumulus | streak | overcast | smoke.
  // fx: cloudShadow, birds, mist, shafts, fireflies, rain, lightning, aurora, nebula. glow: how strong fires and lamps bloom (0..1).
  const MOODS = {
    outskirts: { hour: 'bright morning', sky: ['#2f7fd6', '#7fc0f2', '#d6efff'], haze: '#cfe6ee', fog: [55, 175], sun: { az: -38, el: 44, colour: '#fff1d0', power: 1.15, disc: 'sun', size: 30 }, hemi: ['#d4e8ff', '#7f9a5c', 0.6], clouds: { kind: 'cumulus', n: 24, lit: '#ffffff', body: '#eef3fa', shade: '#b4c6dc' }, fx: ['cloudShadow', 'birds'], glow: 0.22 },
    meadow: { hour: 'golden afternoon', sky: ['#3d86d0', '#9ccbee', '#ffe9c4'], haze: '#f1e3c4', fog: [50, 165], sun: { az: -52, el: 27, colour: '#ffdc9c', power: 1.15, disc: 'sun', size: 34 }, hemi: ['#dce9ff', '#8fa860', 0.6], clouds: { kind: 'cumulus', n: 12, lit: '#fff6e0', body: '#f6e6d2', shade: '#c9b4c0' }, fx: ['cloudShadow', 'birds'], glow: 0.3 },
    grove: { hour: 'green noon under the leaves', sky: ['#4f9a8a', '#9fd0b0', '#e2f3d2'], haze: '#b7d6b4', fog: [30, 120], sun: { az: -30, el: 55, colour: '#f4ffd0', power: 1.0, disc: 'sun', size: 26 }, hemi: ['#c9efcf', '#3f6a48', 0.6], clouds: { kind: 'streak', n: 8, lit: '#ffffff', body: '#f0fff0', shade: '#c0dcc8' }, fx: ['shafts', 'fireflies', 'mist'], mist: '#d8f4d8', glow: 0.5 },
    marsh: { hour: 'misty dawn', sky: ['#6f8f98', '#a9c2bc', '#e9dcc0'], haze: '#b9cabc', fog: [22, 105], sun: { az: -24, el: 13, colour: '#ffe2b0', power: 0.8, disc: 'sun', size: 30 }, hemi: ['#cfe0dc', '#55705c', 0.72], clouds: { kind: 'overcast', n: 34, lit: '#e6ece4', body: '#b8c6c0', shade: '#8a9c9a' }, fx: ['mist', 'fireflies'], mist: '#dfeae0', glow: 0.6 },
    coast: { hour: 'clear noon', sky: ['#1f78d8', '#5fb8ee', '#c9f0f4'], haze: '#c4e8ee', fog: [60, 190], sun: { az: -33, el: 52, colour: '#fff6dc', power: 1.2, disc: 'sun', size: 30 }, hemi: ['#d0ecff', '#c9b780', 0.62], clouds: { kind: 'cumulus', n: 11, lit: '#ffffff', body: '#f2f7fb', shade: '#b8cde0', low: true }, fx: ['cloudShadow', 'birds'], glow: 0.2 },
    highlands: { hour: 'cold late afternoon', sky: ['#4a78b0', '#9ab8d2', '#f0dcc0'], haze: '#d0d4d2', fog: [45, 160], sun: { az: -58, el: 19, colour: '#ffd8a8', power: 1.1, disc: 'sun', size: 30 }, hemi: ['#cfdcec', '#6f8068', 0.62], clouds: { kind: 'streak', n: 18, lit: '#fff0d8', body: '#e8dcd8', shade: '#a8a8bc' }, fx: ['cloudShadow', 'birds'], glow: 0.35 },
    frost: { hour: 'polar dusk', sky: ['#14245a', '#3f5c9c', '#f0b8c0'], haze: '#a9b6d6', fog: [40, 150], sun: { az: -64, el: 7, colour: '#ffc4a8', power: 0.85, disc: 'sun', size: 26 }, hemi: ['#b8c8ff', '#8a9cc0', 0.78], clouds: { kind: 'streak', n: 9, lit: '#ffd0c8', body: '#b0a8cc', shade: '#6a70a0' }, stars: 320, fx: ['aurora'], glow: 0.8 },
    ember: { hour: 'desert sunset', sky: ['#5a3f8a', '#f0884c', '#ffd890'], haze: '#f0b880', fog: [50, 170], sun: { az: -20, el: 11, colour: '#ffb060', power: 1.2, disc: 'sun', size: 44 }, hemi: ['#ffd8b0', '#b0703c', 0.6], clouds: { kind: 'streak', n: 14, lit: '#ffe0a0', body: '#f08a5c', shade: '#8a4a6c' }, stars: 60, fx: ['birds'], glow: 0.55 },
    volcanic: { hour: 'ash-dark day', sky: ['#2a1a1c', '#6a2c22', '#e0763a'], haze: '#6a3a30', fog: [28, 120], sun: { az: -42, el: 24, colour: '#ff9a6a', power: 0.9, disc: 'red', size: 24 }, hemi: ['#c08a78', '#7a3a24', 0.72], clouds: { kind: 'smoke', n: 7, lit: '#a8644a', body: '#4a3432', shade: '#261c1e' }, fx: [], glow: 0.9 },
    storm: { hour: 'thunderstorm', sky: ['#14122c', '#34305c', '#6a6690'], haze: '#4a4a6c', fog: [26, 115], sun: { az: -35, el: 40, colour: '#b8c0ff', power: 0.6, disc: 'moon', size: 0 }, hemi: ['#9aa4d8', '#40445c', 0.84], clouds: { kind: 'overcast', n: 46, lit: '#7c7ca4', body: '#3c3a5c', shade: '#2c2a4a' }, fx: ['rain', 'lightning'], glow: 0.85 },
    abyss: { hour: 'eclipse', sky: ['#07040f', '#22103a', '#5a2460'], haze: '#2c1838', fog: [30, 120], sun: { az: -8, el: 30, colour: '#d8b0ff', power: 0.7, disc: 'eclipse', size: 40 }, hemi: ['#a890d8', '#3c2c50', 0.84], clouds: { kind: 'streak', n: 8, lit: '#8a58b0', body: '#3a2050', shade: '#180c28' }, stars: 260, fx: ['nebula', 'mist'], mist: '#7a4a9a', glow: 0.9 },
    crypt: { hour: 'torchlight', inside: true, sky: ['#1a1624', '#342c45', '#786683'], haze: '#2c2838', fog: [20, 80], sun: { az: -30, el: 62, colour: '#b8c4ff', power: 0.5, disc: null }, hemi: ['#a8a4c8', '#4a4658', 0.86], fx: ['shafts', 'mist'], mist: '#a8a4c0', shaft: '#b8c8ff', glow: 1 },
    rift: { hour: 'between the stars', sky: ['#080630', '#2c1a78', '#8a4ac8'], haze: '#3a2a7c', fog: [36, 140], sun: { az: -48, el: 33, colour: '#e0d0ff', power: 0.8, disc: 'moon', size: 30 }, hemi: ['#b8a8ff', '#3c3478', 0.82], clouds: { kind: 'streak', n: 6, lit: '#c8a0ff', body: '#5a3ca0', shade: '#241a58' }, stars: 520, moon2: { az: 38, el: 18, size: 13, colour: '#ffd8a0' }, fx: ['nebula'], glow: 0.9 },
    ruins: { hour: 'dusty amber afternoon', sky: ['#6a8ab0', '#c8c0a0', '#f4dca8'], haze: '#dccfa8', fog: [38, 150], sun: { az: -46, el: 23, colour: '#ffdc9c', power: 1.15, disc: 'sun', size: 34 }, hemi: ['#e6dcc0', '#8a8468', 0.6], clouds: { kind: 'streak', n: 10, lit: '#fff0c8', body: '#e8d4a8', shade: '#a89c90' }, fx: ['shafts', 'birds'], shaft: '#ffe8b0', glow: 0.35 },
    cave: { hour: 'lamplight underground', inside: true, sky: ['#0a0806', '#1a1410', '#2a1f18'], haze: '#1c1612', fog: [18, 75], sun: { az: -20, el: 66, colour: '#cfe4ff', power: 0.45, disc: null }, hemi: ['#b8a890', '#4a3c30', 0.9], fx: ['shafts'], shaft: '#bfe0ff', glow: 1 },
  };
  const mood = biome => MOODS[biome] || MOODS.outskirts;
  const dirOf = (az, el) => [Math.sin(az * RAD) * Math.cos(el * RAD), Math.sin(el * RAD), -Math.cos(az * RAD) * Math.cos(el * RAD)];

  // ------------------------------------------------------------------ painting
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
  const rgba = (hex, a) => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${a})`;
  /** Where a direction lands on the sky canvas: the sphere's own u (js/vendor/three: x = -cos(phi), z = sin(phi)). */
  const uOf = az => { const [x, , z] = dirOf(az, 0), u = Math.atan2(z, -x) / TAU; return u - Math.floor(u); };
  const yOf = (el, H) => (TOP - el) / SPANDEG * H;
  /** Draw the same thing at x and one turn either side, so nothing is cut at the seam. */
  const around = (W, x, draw) => { for (const o of [-W, 0, W]) draw(x + o); };

  function paintSky(M, W, H, rnd) {
    const [c, g] = canvas(W, H), hy = yOf(0, H) / H, grad = g.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, M.sky[0]); grad.addColorStop(hy * 0.62, M.sky[1]); grad.addColorStop(hy, M.sky[2]); grad.addColorStop(1, M.haze);
    g.fillStyle = grad; g.fillRect(0, 0, W, H);
    for (let i = 0; i < (M.stars || 0); i++) { const y = Math.pow(rnd(), 1.4) * yOf(4, H), s = rnd() < 0.12 ? 2 : 1; g.fillStyle = rgba(['#ffffff', '#ffffff', '#cfe0ff', '#ffe6c0'][i % 4], (0.35 + rnd() * 0.65) * (1 - y / H * 0.8)); g.fillRect(rnd() * W | 0, y | 0, s, s); }
    g.globalCompositeOperation = 'lighter';
    if (M.fx.includes('nebula')) for (let i = 0; i < 9; i++) { const x = rnd() * W, y = yOf(12 + rnd() * 40, H), r = (0.07 + rnd() * 0.1) * W, col = [M.sky[2], '#3a8ad0', M.sun.colour][i % 3]; around(W, x, px => { const n = g.createRadialGradient(px, y, 0, px, y, r); n.addColorStop(0, rgba(col, 0.26)); n.addColorStop(1, rgba(col, 0)); g.fillStyle = n; g.save(); g.translate(px, y); g.scale(1, 0.45); g.translate(-px, -y); g.fillRect(px - r, y - r, r * 2, r * 2); g.restore(); }); }
    if (M.fx.includes('aurora')) for (let k = 0; k < 3; k++) { const x0 = rnd() * W, len = W * (0.22 + rnd() * 0.2), base = yOf(14 + k * 7, H), tall = H * (0.16 + rnd() * 0.08), f = 9 + rnd() * 6, col = ['#5affb0', '#6ad8ff', '#b88aff'][k];
      for (let x = 0; x < len; x += 2) { const edge = Math.sin(x / len * PI), y = base + Math.sin(x / len * f) * H * 0.03 + Math.sin(x / len * f * 2.7) * H * 0.012, a = (0.16 + 0.12 * Math.sin(x * 0.11 + k)) * edge; around(W, x0 + x, px => { const v = g.createLinearGradient(0, y - tall, 0, y + 4); v.addColorStop(0, rgba(col, 0)); v.addColorStop(0.75, rgba(col, a)); v.addColorStop(1, rgba('#ffffff', 0)); g.fillStyle = v; g.fillRect(px, y - tall, 2, tall + 4); }); } }
    // the light of the sun spills along the horizon under it
    if (M.sun.disc) { const sx = uOf(M.sun.az) * W, sy = yOf(Math.max(M.sun.el, 2), H), r = W * (M.sun.el < 20 ? 0.2 : 0.13), a = M.sun.disc === 'sun' ? 0.5 : 0.28; around(W, sx, px => { const n = g.createRadialGradient(px, sy, 0, px, sy, r); n.addColorStop(0, rgba(M.sun.colour, a)); n.addColorStop(0.4, rgba(M.sun.colour, a * 0.4)); n.addColorStop(1, rgba(M.sun.colour, 0)); g.fillStyle = n; g.fillRect(px - r, sy - r, r * 2, r * 2); }); }
    g.globalCompositeOperation = 'source-over';
    return c;
  }

  function paintClouds(M, W, H, rnd) {
    const [c, g] = canvas(W, H), C = M.clouds, hor = yOf(0, H), k = H / 512;
    const puff = (x, base, w, flat) => { // one heap of cloud with a flat bottom: shade, then body, then the sunlit tops
      const n = 6 + (rnd() * 5 | 0), list = Array.from({ length: n }, (_, i) => { const t = (i + rnd() * 0.6) / n - 0.5; return [t * w, (0.16 + rnd() * 0.16) * w * (1 - Math.abs(t) * 1.3) + w * 0.05]; });
      around(W, x, px => { g.save(); g.beginPath(); g.rect(px - w, base - w, w * 2, w + (flat ? 0 : w * 0.05)); g.clip();
        for (const [col, dy, kr] of [[C.shade, 0.06, 1.04], [C.body, -0.02, 1], [C.lit, -0.1, 0.72]]) { g.fillStyle = col; for (const [ox, r] of list) { g.beginPath(); g.arc(px + ox - (kr < 1 ? r * 0.12 : 0), base - r * 0.55 + dy * w, r * kr, 0, TAU); g.fill(); } }
        g.restore(); });
    };
    if (C.kind === 'cumulus') {
      for (let i = 0; i < C.n; i++) { const el = 7 + Math.pow(rnd(), 1.3) * 30, s = 0.45 + el / 30; puff(rnd() * W, yOf(el, H), (46 + rnd() * 60) * s * k, true); }
      for (let i = 0; i < (C.low ? 26 : 12); i++) puff(rnd() * W, yOf(1.5 + rnd() * 4, H), (26 + rnd() * 34) * k, true); // a bank along the horizon
    } else if (C.kind === 'streak') {
      for (let i = 0; i < C.n; i++) { const x = rnd() * W, y = yOf(6 + rnd() * 34, H), w = (70 + rnd() * 150) * k, h = (3 + rnd() * 6) * k, tilt = (rnd() - 0.5) * 0.12; around(W, x, px => { for (const [col, dy, a] of [[C.shade, h * 0.7, 0.5], [C.body, 0, 0.75], [C.lit, -h * 0.5, 0.8]]) { g.fillStyle = rgba(col, a); g.beginPath(); g.ellipse(px, y + dy, w, h, tilt, 0, TAU); g.fill(); g.beginPath(); g.ellipse(px + w * 0.5, y + dy + h * 1.4, w * 0.55, h * 0.7, tilt, 0, TAU); g.fill(); } }); }
    } else if (C.kind === 'overcast') {
      const lid = g.createLinearGradient(0, 0, 0, hor); lid.addColorStop(0, rgba(C.shade, 0.92)); lid.addColorStop(0.7, rgba(C.body, 0.7)); lid.addColorStop(1, rgba(C.body, 0.1)); g.fillStyle = lid; g.fillRect(0, 0, W, hor);
      for (let i = 0; i < C.n; i++) { const el = 5 + rnd() * 44; puff(rnd() * W, yOf(el, H), (60 + rnd() * 90) * (0.5 + el / 40) * k, false); }
    } else if (C.kind === 'smoke') {
      for (let i = 0; i < C.n; i++) { let x = rnd() * W, y = hor + 6 * k; const lean = (rnd() - 0.3) * 1.6; for (let j = 0; j < 26; j++) { const r = (7 + j * 2.6 + rnd() * 6) * k, a = 0.75 - j * 0.02; around(W, x, px => { g.fillStyle = rgba(j < 3 ? C.lit : j % 3 ? C.body : C.shade, a); g.beginPath(); g.arc(px, y, r, 0, TAU); g.fill(); }); x += lean * (2 + j * 0.5) * k + (rnd() - 0.5) * 6 * k; y -= (5 + rnd() * 5) * k; } }
      const lid = g.createLinearGradient(0, 0, 0, hor * 0.7); lid.addColorStop(0, rgba(C.shade, 0.85)); lid.addColorStop(1, rgba(C.body, 0)); g.fillStyle = lid; g.fillRect(0, 0, W, hor * 0.7);
    }
    // clouds near the sun catch its colour
    if (M.sun.disc) { g.globalCompositeOperation = 'source-atop'; const sx = uOf(M.sun.az) * W, sy = yOf(M.sun.el, H), r = W * 0.2; around(W, sx, px => { const n = g.createRadialGradient(px, sy, 0, px, sy, r); n.addColorStop(0, rgba(M.sun.colour, 0.55)); n.addColorStop(1, rgba(M.sun.colour, 0)); g.fillStyle = n; g.fillRect(px - r, sy - r, r * 2, r * 2); }); g.globalCompositeOperation = 'source-over'; }
    return c;
  }

  function paintDisc(kind, colour) {
    const [c, g] = canvas(128, 128), ring = (stops, r = 64) => { const n = g.createRadialGradient(64, 64, 0, 64, 64, r); stops.forEach(([at, col]) => n.addColorStop(at, col)); g.fillStyle = n; g.fillRect(0, 0, 128, 128); };
    if (kind === 'sun') ring([[0, 'rgba(255,255,255,1)'], [0.1, 'rgba(255,255,244,1)'], [0.14, rgba(colour, 0.75)], [0.4, rgba(colour, 0.22)], [1, rgba(colour, 0)]]);
    else if (kind === 'red') ring([[0, 'rgba(255,170,110,1)'], [0.16, 'rgba(255,96,48,1)'], [0.2, 'rgba(255,80,40,.4)'], [0.6, 'rgba(200,60,30,.12)'], [1, 'rgba(200,60,30,0)']]);
    else if (kind === 'eclipse') { ring([[0.2, rgba(colour, 0)], [0.27, 'rgba(255,255,255,1)'], [0.34, rgba(colour, 0.6)], [0.7, rgba(colour, 0.14)], [1, rgba(colour, 0)]]); g.fillStyle = '#05030a'; g.beginPath(); g.arc(64, 64, 17, 0, TAU); g.fill(); }
    else { ring([[0, rgba(colour, 0.5)], [0.45, rgba(colour, 0.16)], [1, rgba(colour, 0)]]); g.fillStyle = '#f4f0ff'; g.beginPath(); g.arc(64, 64, 22, 0, TAU); g.fill(); g.fillStyle = rgba(colour, 0.55); g.beginPath(); g.arc(64, 64, 22, 0, TAU); g.fill(); g.fillStyle = 'rgba(90,80,130,.3)'; for (const [x, y, r] of [[56, 58, 6], [72, 70, 4], [66, 52, 3], [58, 74, 3.5]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } }
    return c;
  }
  const blob = (inner, outer) => { const [c, g] = canvas(64, 64), n = g.createRadialGradient(32, 32, 0, 32, 32, 32); n.addColorStop(0, inner); n.addColorStop(0.5, outer); n.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = n; g.fillRect(0, 0, 64, 64); return c; };

  // ------------------------------------------------------------------ building
  /** Light the scene and hang the sky. `glows`: [x, y, z, colour] of the fires and lamps of the location; `water`: true where a point is wet.
   *  Returns { mood, sun, tick(now, dt, camera) }. `shadows`: the size of the sun's shadow map, 0 for none (needs `renderer.shadowMap.enabled`). */
  function build(THREE, scene, { biome, inside, rnd, lowEnd, reduced, glows = [], shadows }) {
    const M = mood(biome), indoors = inside || M.inside, ticks = [], col = h => new THREE.Color(h), owned = c => { const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t._ownedCanvas = true; return t; };
    const dir = new THREE.Vector3(...dirOf(M.sun.az, M.sun.el)), beam = new THREE.Vector3(...dirOf(M.sun.az, Math.max(M.sun.el, LOWEST))); // the disc may sit on the horizon; its light never comes in flatter than LOWEST, or the ground would go dark
    scene.fog = new THREE.Fog(col(M.haze), M.fog[0], M.fog[1]);

    // ---- light: the sky's own glow, and a sun that shines from where it hangs
    const hemi = new THREE.HemisphereLight(col(M.hemi[0]), col(M.hemi[1]), M.hemi[2]); scene.add(hemi);
    const sun = new THREE.DirectionalLight(col(M.sun.colour), M.sun.power); sun.position.copy(beam).multiplyScalar(60); scene.add(sun); scene.add(sun.target);
    if (shadows) { sun.castShadow = true; const s = sun.shadow, cam = s.camera; s.mapSize.set(shadows, shadows); cam.left = cam.bottom = -30; cam.right = cam.top = 30; cam.near = 5; cam.far = 130; s.bias = -0.0006; s.normalBias = 0.05; s.radius = 2.5; cam.updateProjectionMatrix(); }

    // ---- sky: a painted band with the clouds on a second, turning shell, and the sun or moon between them
    if (!indoors) {
      const W = lowEnd ? 1024 : 2048, H = lowEnd ? 256 : 512, shell = (r, tex, seethrough, order) => { const geo = new THREE.SphereGeometry(r, 48, 10, 0, TAU, (90 - TOP) * RAD, SPANDEG * RAD), mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false, transparent: seethrough })); mesh.renderOrder = order; mesh.frustumCulled = false; scene.add(mesh); return mesh; };
      shell(190, owned(paintSky(M, W, H, rnd)), false, -10);
      const cap = new THREE.Mesh(new THREE.CircleGeometry(190 * Math.cos(TOP * RAD) + 1, 24), new THREE.MeshBasicMaterial({ color: col(M.sky[0]).convertSRGBToLinear(), fog: false, depthWrite: false, side: THREE.DoubleSide })); cap.rotation.x = PI / 2; cap.position.y = 190 * Math.sin(TOP * RAD) - 0.2; cap.renderOrder = -10; scene.add(cap);
      const disc = (kind, at, size, colour) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: owned(paintDisc(kind, colour)), fog: false, depthWrite: false, transparent: true, blending: kind === 'moon' ? THREE.NormalBlending : THREE.AdditiveBlending })); s.position.copy(at).multiplyScalar(178); s.scale.set(size, size, 1); s.renderOrder = -9; scene.add(s); return s; };
      if (M.sun.disc && M.sun.size) disc(M.sun.disc, dir, M.sun.size * (M.sun.disc === 'sun' ? 2.6 : 1.7), M.sun.colour);
      if (M.moon2) disc('moon', new THREE.Vector3(...dirOf(M.moon2.az, M.moon2.el)), M.moon2.size * 1.7, M.moon2.colour);
      if (M.clouds) { const tex = owned(paintClouds(M, W, H, rnd)), clouds = shell(184, tex, true, -8), speed = M.clouds.kind === 'overcast' ? 0.011 : 0.005; clouds.material.opacity = M.clouds.kind === 'smoke' ? 0.95 : 0.97; ticks.push((now, dt) => { clouds.rotation.y += dt * speed; }); }
    }

    // ---- weather and air
    const fx = k => M.fx.includes(k);
    if (fx('cloudShadow') && !lowEnd) { // the shadows of the clouds slide over the ground
      const [c, g] = canvas(128, 128); for (let i = 0; i < 9; i++) { const x = rnd() * 128, y = rnd() * 128, r = 16 + rnd() * 20; for (const ox of [-128, 0, 128]) for (const oy of [-128, 0, 128]) { const n = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r); n.addColorStop(0, 'rgba(10,20,50,.55)'); n.addColorStop(1, 'rgba(10,20,50,0)'); g.fillStyle = n; g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2); } }
      const tex = owned(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(1.6, 1.6);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(170, 170), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.3, depthWrite: false })); m.rotation.x = -PI / 2; m.position.y = 0.012; m.renderOrder = -2; scene.add(m);
      ticks.push((now) => { tex.offset.set(now / 90000 % 1, now / 140000 % 1); });
    }
    if (fx('mist')) { // banks of mist lying low, away from the lens
      const tex = owned(blob(rgba(M.mist || '#ffffff', 0.5), rgba(M.mist || '#ffffff', 0.2))), banks = [];
      for (let i = 0, n = lowEnd ? 7 : 14; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0 })), a = rnd() * TAU, r = 10 + rnd() * 20; s.scale.set(11 + rnd() * 9, 2.2 + rnd() * 1.6, 1); s.center.set(0.5, 0.25); scene.add(s); banks.push({ s, a, r, ph: rnd() * 6, k: 0.5 + rnd() * 0.5 }); }
      ticks.push((now, dt, cam) => { for (const b of banks) { b.a += dt * 0.006 * b.k; const x = Math.cos(b.a) * b.r, z = Math.sin(b.a) * b.r, d = Math.hypot(x - cam.position.x, z - cam.position.z); b.s.position.set(x, 0.1, z); b.s.material.opacity = Math.max(0, Math.min(1, (d - 9) / 8)) * (0.22 + Math.sin(now / 4000 + b.ph) * 0.07) * b.k; } });
    }
    if (fx('shafts')) { // shafts of light slanting down through leaves, broken roofs and cracks in the rock
      const [c, g] = canvas(32, 128), v = g.createLinearGradient(0, 0, 0, 128), h = g.createLinearGradient(0, 0, 32, 0); v.addColorStop(0, 'rgba(255,255,255,.9)'); v.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = v; g.fillRect(0, 0, 32, 128); g.globalCompositeOperation = 'destination-in'; h.addColorStop(0, 'rgba(0,0,0,0)'); h.addColorStop(0.5, 'rgba(0,0,0,1)'); h.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = h; g.fillRect(0, 0, 32, 128);
      const tex = owned(c), mat = new THREE.MeshBasicMaterial({ map: tex, color: col(M.shaft || M.sun.colour), transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }), geo = new THREE.PlaneGeometry(1, 1); geo.translate(0, -0.5, 0);
      const lean = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), beam.clone().setY(Math.max(beam.y, 0.75)).normalize()), group = [];
      for (let i = 0, n = lowEnd ? 4 : 7; i < n; i++) { const a = PI + (rnd() - 0.5) * PI * 1.5, r = 8.5 + rnd() * 11, w = 1.6 + rnd() * 2.4, top = new THREE.Vector3(Math.sin(a) * r, 0, Math.cos(a) * r).addScaledVector(new THREE.Vector3(0, 1, 0).applyQuaternion(lean), 15); for (const turn of [0, PI / 2]) { const m = new THREE.Mesh(geo, mat.clone()); m.position.copy(top); m.quaternion.copy(lean).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn)); m.scale.set(w, 15.5, 1); m.renderOrder = 3; scene.add(m); group.push({ m, ph: i * 1.7 }); } }
      ticks.push((now) => { for (const s of group) s.m.material.opacity = 0.2 + Math.sin(now / 2600 + s.ph) * 0.07; });
    }
    if (fx('fireflies')) {
      const tex = owned(blob('rgba(255,255,220,1)', 'rgba(220,255,120,.5)')), n = lowEnd ? 14 : 30, flies = [];
      for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })), a = rnd() * TAU, r = 6 + rnd() * 16; s.scale.set(0.3, 0.3, 1); scene.add(s); flies.push({ s, x: Math.cos(a) * r, z: Math.sin(a) * r, y: 0.5 + rnd() * 2.2, ph: rnd() * 60 }); }
      ticks.push((now) => { for (const f of flies) { const t = now / 1000 + f.ph; f.s.position.set(f.x + Math.sin(t * 0.37) * 1.4, f.y + Math.sin(t * 0.9) * 0.4, f.z + Math.cos(t * 0.29) * 1.4); f.s.material.opacity = Math.max(0, Math.sin(t * 1.3)) * 0.95; } });
    }
    if (fx('birds') && !indoors) { // a few birds wheeling far off
      const [c, g] = canvas(32, 16); g.strokeStyle = M.sun.el < 15 ? '#2a1c2c' : '#2c3440'; g.lineWidth = 2.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(2, 4); g.quadraticCurveTo(10, 3, 16, 11); g.quadraticCurveTo(22, 3, 30, 4); g.stroke();
      const tex = owned(c), birds = [];
      for (let i = 0; i < 7; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false })); scene.add(s); birds.push({ s, a: rnd() * TAU, r: 70 + (i % 3) * 9 + rnd() * 6, y: 26 + (i % 4) * 2.5, ph: rnd() * 6, cx: (i < 4 ? -30 : 40), cz: -60 }); }
      ticks.push((now, dt) => { for (const b of birds) { b.a += dt * 0.07; b.s.position.set(b.cx + Math.cos(b.a) * (b.r - 50), b.y + Math.sin(b.a * 3 + b.ph), b.cz + Math.sin(b.a) * (b.r - 50) * 0.6); b.s.scale.set(3.2, 1.6 * (0.45 + 0.55 * Math.abs(Math.sin(now / 170 + b.ph))), 1); } });
    }
    if (fx('rain')) {
      const n = lowEnd ? 90 : 220, pos = new Float32Array(n * 6), drops = Array.from({ length: n }, () => [(rnd() - 0.5) * 44, rnd() * 18, (rnd() - 0.5) * 44, 20 + rnd() * 10]), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const lines = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xbcd0ff, transparent: true, opacity: 0.34, depthWrite: false })); lines.frustumCulled = false; scene.add(lines);
      ticks.push((now, dt) => { drops.forEach((d, i) => { d[1] -= d[3] * dt; d[0] += 3.5 * dt; if (d[1] < 0) { d[1] += 18; d[0] -= 3.2; } pos.set([d[0], d[1], d[2], d[0] + 0.12, d[1] + 0.75, d[2]], i * 6); }); geo.attributes.position.needsUpdate = true; });
    }
    if (fx('lightning') && !indoors) { // a far bolt and its flash, now and then (no flash with reduced effects)
      const [c, g] = canvas(64, 128); g.strokeStyle = '#ffffff'; g.shadowColor = '#9ab8ff'; g.shadowBlur = 8; g.lineWidth = 2.2; g.beginPath(); let x = 32; g.moveTo(x, 0); for (let y = 12; y <= 128; y += 12) { x += (rnd() - 0.5) * 22; g.lineTo(x, y); } g.stroke(); g.lineWidth = 1.1; g.beginPath(); g.moveTo(32, 40); g.lineTo(12, 86); g.lineTo(18, 112); g.stroke();
      const bolt = new THREE.Sprite(new THREE.SpriteMaterial({ map: owned(c), transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, opacity: 0 })); bolt.scale.set(26, 52, 1); bolt.renderOrder = -7; scene.add(bolt);
      let next = 2500 + rnd() * 4000, until = 0; const base = hemi.intensity;
      ticks.push((now) => { if (!until && now > next) { const a = (Math.random() - 0.5) * 2.2; bolt.position.set(Math.sin(a) * 150, 30, -Math.cos(a) * 150); bolt.scale.x = Math.random() < 0.5 ? 26 : -26; until = now + 260; next = now + 4500 + Math.random() * 7000; root.AVAudio?.sfx?.('thunder', 350); } // Godot: AudioStreamPlayer 'thunder' (named, silent until it exists)
        if (until) { const k = Math.max(0, Math.min(1, (until - now) / 260)), flick = k * (0.6 + 0.4 * Math.sin(now / 18)); bolt.material.opacity = flick; if (!reduced()) hemi.intensity = base + flick * 0.55; if (k <= 0) { until = 0; hemi.intensity = base; bolt.material.opacity = 0; } } });
    }

    // ---- fires and lamps bloom, and after dark the brightest ones light what stands near
    if (glows.length) {
      const tex = owned(blob('rgba(255,255,255,.9)', 'rgba(255,255,255,.3)')), halos = [];
      glows.slice(0, lowEnd ? 8 : 18).forEach(([x, y, z, colour, lit], i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: col(colour), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: M.glow * 0.7 })), size = 2.2 + M.glow * 1.8; s.position.set(x, y, z); s.scale.set(size, size, 1); scene.add(s); halos.push({ s, ph: rnd() * 6 });
        if (!lit && M.glow > 0.5 && i < (lowEnd ? 2 : 4)) { const p = new THREE.PointLight(col(colour), 0.5 + M.glow * 0.5, 11, 1.6); p.position.set(x, y + 0.4, z); scene.add(p); } });
      ticks.push((now, dt, cam) => { for (const h of halos) { const d = h.s.position.distanceTo(cam.position); h.s.material.opacity = M.glow * (0.6 + Math.sin(now / 130 + h.ph) * 0.05 + Math.sin(now / 47 + h.ph) * 0.03) * Math.min(1, d / 7); } });
    }
    return { mood: M, hour: M.hour, sun, hemi, dir, tick: (now, dt, cam) => { for (const t of ticks) t(now, dt, cam); } };
  }
  root.AVBattleSky = { MOODS, mood, build };
})(window);
