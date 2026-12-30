#!/usr/bin/env node
/* Battle dressing (js/battle_dressing.js): every biome's 3D battle has scenery between the fighters and the far landscape,
 * none of it stands in the fight or across the camera's line to it, and the small menu previews stay bare.
 * Serve the repo with python3 -m http.server 8765 first. DRESSING_SCREENSHOTS=<dir> keeps a picture of each. */
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765', SHOTS = process.env.DRESSING_SCREENSHOTS;

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH }), errors = [];
  try {
    const page = await browser.newPage({ viewport: { width: 640, height: 320 } });
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
    await page.goto(URL, { waitUntil: 'load' });
    await page.evaluate(() => {
      window.stage = (biome, site, preview) => {
        window.arena?.destroy(); document.getElementById('dress-box')?.remove();
        const box = document.createElement('div'), canvas = document.createElement('canvas'), E = AVEngine; box.id = 'dress-box';
        box.style.cssText = 'position:fixed;inset:0;z-index:999999'; canvas.style.cssText = 'width:100%;height:100%'; box.append(canvas); document.body.append(box);
        const unit = (name, side) => E.makeUnit(E.createCharacter({ name, cls: 'FIGHTER', element: 'FIRE', level: 5 }), side);
        const B = E.newBattle([unit('A', 'party'), unit('B', 'party'), unit('C', 'party')], [unit('X', 'enemy'), unit('Y', 'enemy'), unit('Z', 'enemy')]);
        window.arena = new AVRender.Battle3D(canvas, B, { biome, site, preview, renderHeight: 200, spriteFor: () => 'cls_FIGHTER' });
        cancelAnimationFrame(arena._raf); // step the look by hand: the checks don't wait for frames
      };
      /** Turn the camera all the way round and list pieces still solid while standing across the line to the fight. */
      window.around = () => {
        const d = arena.dressing, target = { x: 0, y: 0.8, z: 0 }, bad = [];
        for (let i = 0; i < 24; i++) {
          const a = i * Math.PI / 12, position = { x: Math.cos(a) * 15.5, y: 6.8, z: Math.sin(a) * 15.5 };
          for (let k = 0; k < 20; k++) d.look({ position }, target, 1000 + k * 50, 0.05);
          for (const p of d.pieces) {
            const t = 1 - (p.x * position.x + p.z * position.z) / 15.5 / 15.5, side = Math.abs(p.x * position.z - p.z * position.x) / 15.5;
            if (t > 0.05 && t < 0.9 && side < 1 && p.h > 6.8 - 6 * t && p.a > 0.05) bad.push([i, p.h.toFixed(1)]);
          }
        }
        return bad;
      };
    });
    const biomes = await page.evaluate(() => Object.keys(AVRender.BIOMES).filter(k => !k.includes(':')));
    assert.ok(biomes.length >= 15, `${biomes.length} biomes`);
    const jobs = [...biomes.map(b => [b, b === 'cave' || b === 'crypt' ? 'cave' : b === 'marsh' || b === 'coast' ? 'river' : 'wild']), ['outskirts', 'town'], ['storm', 'castle']];
    for (const [biome, site] of jobs) {
      const key = `${biome}:${site}`, s = await page.evaluate(([b, k]) => { stage(b, k); const d = arena.dressing; return { own: !!AVBattleDressing.DRESS[b], pieces: d.pieces.map(p => Math.hypot(p.x, p.z) - p.reach * 0.5), animals: d.animals.length, bad: around() }; }, [biome, site]);
      assert.ok(s.own, `${key}: has a set of its own`); assert.ok(s.pieces.length >= 12, `${key}: ${s.pieces.length} pieces`);
      assert.ok(Math.min(...s.pieces) > 6, `${key}: nothing stands among the fighters`); assert.ok(s.animals >= 1, `${key}: something lives here`);
      assert.deepEqual(s.bad, [], `${key}: the camera sees the fight from every side`);
      if (SHOTS) { await page.evaluate(() => arena.loop()); await page.waitForTimeout(700); await page.screenshot({ path: `${SHOTS}/dressing-${biome}-${site}.png` }); }
    }
    assert.equal(await page.evaluate(() => { stage('outskirts', 'wild', true); return !!arena.dressing; }), false, 'menu previews stay bare');
    // a finished fight leaves nothing behind on the graphics card
    const left = await page.evaluate(() => { stage('grove', 'wild'); arena.renderer.render(arena.scene, arena.camera); const before = arena.renderer.info.memory.geometries, info = arena.renderer.info; arena.destroy(); window.arena = null; return [before, info.memory.geometries]; });
    assert.ok(left[0] > 20 && left[1] === 0, `geometries freed: ${left}`);
    assert.deepEqual(errors, []);
    console.log(`Battle dressing passed: ${jobs.length} scenes.`);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
