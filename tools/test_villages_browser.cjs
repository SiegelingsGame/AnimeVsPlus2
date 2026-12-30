// The five villages in a browser, phone size: each gate offers Enter, leads in, its people talk, and the way out ends before the gate. Needs `python3 -m http.server 8765` (or GAME_URL).
'use strict';
const assert = require('assert/strict'), fs = require('fs'), path = require('path');
const { chromium } = (() => { try { return require('playwright'); } catch { return require('/opt/node22/lib/node_modules/playwright'); } })();
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765/';
const source = fs.readFileSync(path.join(__dirname, '../js/game.js'), 'utf8'), body = source.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, () => `  window.villageTest = { start(x, y) { S = newState(E.createCharacter({ name: 'Nara', cls: 'FIGHTER', element: 'FIRE', isHero: true })); S.settings.cutscenes = 'off'; S.world = { map: 'world', x, y, dir: 'up' }; window.AVMapMemory.see(S, WD.overworld(), 275, 275, 999); save(); enterWorld(true); } }; titleScreen();\n})();`);
assert.notEqual(body, source);

(async () => {
  const browser = await chromium.launch({ headless: true, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage(), errors = [];
    page.on('pageerror', e => errors.push(e.message)); await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
    await page.route('**/js/game.js*', r => r.fulfill({ contentType: 'text/javascript', body }));
    await page.goto(URL, { waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => window.villageTest);
    const villages = await page.evaluate(() => { AVWorld.overworld(); return AVWorld.VILLAGES.map(v => ({ id: v.id, name: v.name, at: v.arrival, giver: v.giver })); });
    const on = id => page.waitForFunction(id => window.__AVX?.map.id === id && __AVX.v3?.active && !__AVX.switchingView && !__AVX.paused, id, { timeout: 40000 });
    for (const v of villages) {
      await page.evaluate(([x, y]) => villageTest.start(x, y), v.at); await on('world');
      const chip = page.locator('.xplace'); await page.waitForFunction(name => { const c = document.querySelector('.xplace'); return !c.hidden && c.querySelector('b').textContent === name; }, v.name, { timeout: 15000 });
      assert.equal(await chip.locator('em').textContent(), 'Enter'); assert.equal(await chip.locator('small').textContent(), 'Village · safe'); assert(await page.evaluate(() => !!__AVX.entranceAhead()), `${v.name}: the camera notices the gate`);
      await page.evaluate(() => __AVX.setMapMode('world')); await page.evaluate(() => __AVX.toggleMap(false)); await page.locator('.xmini').click(); // whatever was open last, the map opens close in on the player
      assert.equal(await page.locator('[data-map-mode="local"]').getAttribute('aria-pressed'), 'true', 'the map opens on Local'); assert((await page.locator('.xmap-poi-village b').allTextContents()).includes(v.name), `${v.name} is named on the Local map`);
      await page.evaluate(() => __AVX.setMapMode('region')); assert(await page.locator('.xmap-poi-village.is-place').count() >= 1, `${v.name} is drawn on the map`); await page.evaluate(() => __AVX.toggleMap(false));
      await chip.click(); await on(`village:${v.id}`); assert.match(await page.locator('.xloc').textContent(), /Village · safe/);
      const talk = await page.evaluate(id => { const n = __AVX.npcs.find(n => n.id === `village:${id}:giver`); return { name: n.name, talks: AVTownTalk.has(n.id) }; }, v.id); assert.deepEqual(talk, { name: v.giver, talks: true });
      await page.evaluate(() => { while (__AVX.dialog) __AVX.finishDialog(); const q = __AVX.p; q.mv = null; __AVX.path = []; q.x = q.px = 11; q.y = q.py = __AVX.map.h - 2; __AVX.walkTo(11, __AVX.map.h - 1); });
      await on('world'); assert.deepEqual(await page.evaluate(() => [__AVX.p.x, __AVX.p.y]), v.at, `${v.name}: one comes out before the gate`);
    }
    assert.deepEqual(errors, []); console.log(`Villages browser test passed: ${villages.length} villages`);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
