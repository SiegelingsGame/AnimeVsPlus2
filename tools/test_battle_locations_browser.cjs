#!/usr/bin/env node
/* Battle locations (js/battle_locations.js): every biome, town and castle is a composed place. The field and the line-up are clear, cover stands
 * where it can be used, the camera sees the fight from every side, small menu previews stay bare, and nothing is left on the graphics card.
 * Serve the repo with python3 -m http.server 8765 first. SHOTS=<dir> keeps a picture of each. */
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765', SHOTS = process.env.SHOTS;
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH }), errors = [];
  try {
    const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
    await page.goto(URL, { waitUntil: 'load' });
    await page.evaluate(() => {
      window.stage = (biome, site, preview) => {
        window.arena?.destroy(); document.getElementById('place-box')?.remove();
        const box = document.createElement('div'), canvas = document.createElement('canvas'), E = AVEngine; box.id = 'place-box';
        box.style.cssText = 'position:fixed;inset:0;z-index:999999'; canvas.style.cssText = 'width:100%;height:100%'; box.append(canvas); document.body.append(box);
        const unit = (name, side) => E.makeUnit(E.createCharacter({ name, cls: 'FIGHTER', element: 'FIRE', level: 5 }), side);
        const B = E.newBattle(['A', 'B', 'C'].map(n => unit(n, 'party')), ['X', 'Y', 'Z'].map(n => unit(n, 'enemy')));
        window.arena = new AVRender.Battle3D(canvas, B, { biome, site, preview, view: 'vs', renderHeight: 360, spriteFor: () => 'cls_FIGHTER' }); cancelAnimationFrame(arena._raf); // the checks step the look by hand
      };
      /** Turn the camera all the way round and list pieces still solid while standing across the line to the fight. */
      window.around = () => {
        const L = arena.location, target = { x: 0, y: 0.8, z: 0 }, bad = [];
        for (let i = 0; i < 24; i++) for (const far of [15.5, 23]) {
          const a = i * Math.PI / 12, y = far * 0.44, position = { x: Math.cos(a) * far, y, z: Math.sin(a) * far };
          for (let k = 0; k < 20; k++) L.look({ position }, target, 1000 + k * 50, 0.05);
          for (const p of L.pieces) { const t = 1 - (p.x * position.x + p.z * position.z) / far / far, side = Math.abs(p.x * position.z - p.z * position.x) / far; if (t > 0.05 && t < 0.9 && side < 1 && p.h > y - (y - 0.8) * t && p.a > 0.05) bad.push([i, far, p.x, p.z]); }
        }
        return bad;
      };
    });
    const { biomes, tables } = await page.evaluate(() => ({ biomes: Object.keys(AVRender.BIOMES).filter(k => !k.includes(':')), tables: Object.keys(AVBattleLocations.LOCATIONS) }));
    assert.deepEqual(biomes.filter(b => !tables.includes(b)), [], 'every biome has a place of its own');
    const jobs = biomes.flatMap(b => [[b, b === 'cave' || b === 'crypt' ? 'cave' : b === 'marsh' || b === 'coast' ? 'river' : 'wild'], [b, 'town'], [b, 'castle']]), names = new Set();
    for (const [biome, site] of jobs) {
      const key = `${biome}:${site}`, s = await page.evaluate(([b, k]) => {
        stage(b, k); const L = arena.location, homes = [...arena.units.values()].map(x => x.home);
        return { roadside: L.roadside, lamps: L.lamps, name: L.name, pieces: L.pieces.map(p => [p.x, p.z, p.y]), cover: L.cover.map(c => ({ r: c.at.length(), near: Math.min(...homes.map(h => h.distanceTo(c.at))), half: c.half })), bad: around() };
      }, [biome, site]);
      names.add(s.name); assert.ok(s.name && s.pieces.length >= 12, `${key}: ${s.pieces.length} pieces`);
      assert.deepEqual(s.pieces.filter(([x, z]) => Math.hypot(x, z) < 8.6), [], `${key}: nothing but cover stands on the field`);
      assert.ok(s.cover.length >= 2 && s.cover.length <= 3, `${key}: a few things to duck behind, not clutter`);
      for (const c of s.cover) assert.ok(c.r < 6 && c.near > 1.9, `${key}: cover leaves room behind it and is off the line-up (${c.r.toFixed(1)}, ${c.near.toFixed(1)})`);
      if (site !== 'town' && site !== 'castle') assert.ok(s.roadside >= 5 && (s.lamps >= 2 || biome === 'crypt'), `${key}: lamps along the road and things beside it (${s.lamps} lamps, ${s.roadside} in all)`);
      assert.deepEqual(s.bad, [], `${key}: the camera sees the fight from every side`);
      if (SHOTS) { await page.evaluate(() => { arena.loop(); cancelAnimationFrame(arena._raf); }); await page.screenshot({ path: `${SHOTS}/place-${biome}-${site}.png` }); }
    }
    assert.ok(names.size >= 20, `${names.size} different places`);
    assert.equal(await page.evaluate(() => { stage('outskirts', 'wild', true); return !!arena.location; }), false, 'menu previews stay bare');
    const left = await page.evaluate(() => { stage('coast', 'river'); arena.renderer.render(arena.scene, arena.camera); const info = arena.renderer.info, before = info.memory.geometries, calls = info.render.calls; arena.destroy(); window.arena = null; return { before, after: info.memory.geometries, textures: info.memory.textures, calls }; });
    assert.ok(left.before > 20 && left.after === 0, `geometries freed: ${JSON.stringify(left)}`);
    assert.deepEqual(errors, []);
    console.log(`Battle locations passed: ${jobs.length} maps, ${names.size} places, ${left.calls} draw calls on the beach.`);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
