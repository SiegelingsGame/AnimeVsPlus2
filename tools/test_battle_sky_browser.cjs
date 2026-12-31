#!/usr/bin/env node
/* Battle skies, light and weather (js/battle_sky.js): every biome has an hour of its own, a battle location gets one sky, one sun and haze
 * the colour of its horizon, strong devices get cast shadows (drawn once, then reused), middling ones a smaller map and the weakest none, undergrowth stays off the field and sinks away from the
 * lens, lightning does not flash with reduced effects, previews, story areas and cities keep their own light, and nothing is left behind.
 * Serve the repo with python3 -m http.server 8765 first. */
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765';
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH }), errors = [];
  const open = async cores => {
    const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(n => { localStorage.setItem('animevsInstallGuideDismissed.v1', '1'); for (const k of ['hardwareConcurrency', 'deviceMemory']) Object.defineProperty(navigator, k, { get: () => n }); }, cores);
    await page.goto(URL, { waitUntil: 'load' });
    await page.evaluate(() => {
      window.stage = (biome, site, extra = {}) => {
        window.arena?.destroy(); document.getElementById('sky-box')?.remove();
        const box = document.createElement('div'), canvas = document.createElement('canvas'), E = AVEngine; box.id = 'sky-box';
        box.style.cssText = 'position:fixed;inset:0;z-index:999999'; canvas.style.cssText = 'width:100%;height:100%'; box.append(canvas); document.body.append(box);
        const unit = (name, side) => E.makeUnit(E.createCharacter({ name, cls: 'FIGHTER', element: 'FIRE', level: 5 }), side);
        window.arena = new AVRender.Battle3D(canvas, E.newBattle([unit('A', 'party')], [unit('X', 'enemy')]), { biome, site, view: 'vs', renderHeight: 360, spriteFor: () => 'cls_FIGHTER', ...extra }); cancelAnimationFrame(arena._raf);
      };
      window.lights = () => { const n = { sun: 0, hemi: 0 }; arena.scene.traverse(o => { if (o.isDirectionalLight) n.sun++; if (o.isHemisphereLight) n.hemi++; }); return n; };
    });
    return page;
  };
  try {
    const weak = await open(2), strong = await open(8), middle = await open(4);
    const { biomes, moods } = await weak.evaluate(() => ({ biomes: Object.keys(AVRender.BIOMES).filter(k => !k.includes(':')), moods: AVBattleSky.MOODS }));
    assert.deepEqual(biomes.filter(b => !moods[b]), [], 'every biome has an hour of its own');
    assert.ok(new Set(Object.values(moods).map(m => m.hour)).size === Object.keys(moods).length, 'no two hours are the same');
    for (const [biome, site] of [...biomes.map(b => [b, 'wild']), ['ember', 'town'], ['frost', 'castle']]) {
      const key = `${biome}:${site}`, s = await weak.evaluate(([b, k]) => {
        stage(b, k); const M = AVBattleSky.MOODS[b], sky = arena.sky, cam = { position: new THREE.Vector3(0, 5, 15) };
        for (let i = 0; i < 40; i++) sky.tick(1000 + i * 50, 0.05, cam);
        const near = arena.location.fill[0]; if (near) for (let i = 0; i < 20; i++) arena.location.look({ position: new THREE.Vector3(near.x + 1, 2, near.z) }, new THREE.Vector3(0, 0.8, 0), 3000 + i * 50, 0.05);
        return { hour: arena.landscape.hour, want: M.hour, fog: '#' + arena.scene.fog.color.getHexString(), haze: M.haze, lights: lights(), up: sky.sun.position.y / sky.sun.position.length(), shadows: arena.renderer.shadowMap.enabled,
          fill: arena.location.fill.map(f => Math.hypot(f.x, f.z)), sunk: near ? near.k : 0 };
      }, [biome, site]);
      assert.equal(s.hour, s.want, `${key}: the hour of the place`); assert.equal(s.fog, s.haze, `${key}: haze the colour of the horizon`);
      assert.deepEqual(s.lights, { sun: 1, hemi: 1 }, `${key}: one sun and one sky light`);
      assert.ok(s.up > 0.46, `${key}: sunlight comes in steep enough to light the ground (${s.up.toFixed(2)})`);
      assert.equal(s.shadows, false, `${key}: no cast shadows on a weak device`);
      assert.ok(s.fill.every(r => r > 9.7), `${key}: undergrowth stays off the field`); if (site === 'wild') assert.ok(s.fill.length >= 12, `${key}: ${s.fill.length} bits of undergrowth`);
      assert.equal(s.sunk, 0, `${key}: undergrowth sinks away from the lens`);
    }
    // strong devices: real shadows, cast by what stands there onto the ground (the draw count only includes the shadow pass when it is reset by hand)
    const cast = await strong.evaluate(() => { stage('ember', 'wild'); const info = arena.renderer.info, baked = !arena.renderer.shadowMap.autoUpdate && !!arena.sky.sun.shadow.map; info.autoReset = false; info.reset(); arena.renderer.render(arena.scene, arena.camera); const still = info.render.calls; arena.renderer.shadowMap.needsUpdate = true; info.reset(); arena.renderer.render(arena.scene, arena.camera); const redrawn = info.render.calls; info.autoReset = true; let casters = 0, takers = 0; arena.scene.traverse(o => { if (o.castShadow && o.isMesh) casters++; if (o.receiveShadow) takers++; }); return { baked, still, redrawn, on: arena.renderer.shadowMap.enabled, sun: arena.sky.sun.castShadow, map: !!arena.sky.sun.shadow.map, size: arena.sky.sun.shadow.mapSize.x, casters, takers }; });
    assert.ok(cast.on && cast.sun && cast.map && cast.size >= 1024 && cast.casters > 20 && cast.takers > 2, `shadows on a strong device: ${JSON.stringify(cast)}`);
    assert.ok(cast.baked && cast.redrawn > cast.still + 15, `shadows are drawn once and reused, not every frame: ${JSON.stringify(cast)}`);
    const mid = await middle.evaluate(() => { stage('outskirts', 'wild'); return { on: arena.renderer.shadowMap.enabled, size: arena.sky.sun.shadow.mapSize.x, soft: arena.renderer.shadowMap.type === THREE.PCFSoftShadowMap, baked: !arena.renderer.shadowMap.autoUpdate }; });
    assert.deepEqual(mid, { on: true, size: 1024, soft: false, baked: true }, 'a 4-core, 4 GB device gets the smaller, plainer shadows');
    // lightning: it flashes the sky light, but not with reduced effects
    const flash = await weak.evaluate(() => { const run = mode => { window.AVEffectsMode = mode; stage('storm', 'wild'); const cam = { position: new THREE.Vector3(0, 5, 15) }, base = arena.sky.hemi.intensity; let peak = base; for (let t = 0; t < 30000; t += 16) { arena.sky.tick(t, 0.016, cam); peak = Math.max(peak, arena.sky.hemi.intensity); } return peak - base; }; const out = { full: run('full'), reduced: run('reduced') }; window.AVEffectsMode = 'full'; return out; });
    assert.ok(flash.full > 0.05 && flash.reduced === 0, // how bright the sampled peak is depends on where the 16 ms steps land in the flicker
      `lightning flashes only with full effects: ${JSON.stringify(flash)}`);
    // previews, cities keep their own light
    for (const [name, extra] of [['preview', { preview: true }], ['city', { city: true }]]) { const o = await weak.evaluate(extra => { stage('outskirts', 'wild', extra); return { sky: !!arena.sky, ...lights() }; }, extra); assert.ok(!o.sky && o.sun === 1 && o.hemi === 1, `${name} keeps its own light: ${JSON.stringify(o)}`); }
    const left = await strong.evaluate(() => { stage('frost', 'wild'); arena.renderer.render(arena.scene, arena.camera); const info = arena.renderer.info, before = info.memory.textures; arena.destroy(); window.arena = null; return { before, textures: info.memory.textures, geometries: info.memory.geometries }; });
    assert.ok(left.before > 4 && left.geometries === 0 && left.textures === 0, `sky freed: ${JSON.stringify(left)}`);
    assert.deepEqual(errors, []);
    console.log(`Battle skies passed: ${biomes.length} hours, shadows ${cast.size}px with ${cast.casters} casters, lightning +${flash.full.toFixed(2)}.`);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
