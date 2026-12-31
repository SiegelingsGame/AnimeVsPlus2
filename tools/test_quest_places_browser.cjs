#!/usr/bin/env node
/* The Road Ambush springs before the ring, plays to its fight, waits until the party has left before it springs again, and stays quiet once won;
 * every story battle's place has a picture for the map and the 2D view. Serve the repo on port 8765. SHOTS=<folder> keeps pictures, VIEW=phone or desktop picks one. */
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright');
const URL = process.env.BASE_URL || 'http://127.0.0.1:8765', SHOTS = process.env.SHOTS, views = process.env.VIEW ? [process.env.VIEW] : ['phone', 'desktop'];
const source = fs.readFileSync(path.join(__dirname, '../js/game.js'), 'utf8').replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, () => `
  window.placeTest = { start(x, y, view, won, map = 'world') { S = newState(E.createCharacter({ name: 'Nara', cls: 'FIGHTER', element: 'FIRE', isHero: true })); S.settings.viewMode = 'centered'; S.settings.cutscenes = 'off'; for (let i = 0; i < 6; i++) S.ws.keys['beat:arrive:' + i] = 1; if (won) S.progress[D.REGIONS[0].id] = 1; S.world = { map, x, y, dir: 'up' }; window.AVMapMemory.see(S, WD.overworld(), 275, 275, 999); save(); enterWorld(true); } }; titleScreen();\n})();`);
(async () => {
  const browser = await chromium.launch(), errors = [];
  await Promise.all(views.map(async view => {
    const phone = view === 'phone', page = await browser.newPage({ viewport: phone ? { width: 390, height: 844 } : { width: 1000, height: 640 }, hasTouch: phone, isMobile: phone, deviceScaleFactor: SHOTS ? 2 : 1 });
    page.on('pageerror', e => errors.push(`${view}: ${e.message}`));
    await page.addInitScript(() => { if (localStorage.getItem('animevsInstallGuideDismissed.v1') == null) localStorage.setItem('animevsInstallGuideDismissed.v1', '1'); });
    await page.route('**/js/game.js*', r => r.fulfill({ contentType: 'text/javascript', body: source }));
    await page.goto(URL, { waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => window.placeTest);
    const shot = async name => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${view}_${name}.png`) }); };
    const start = async (x, y, won, map = 'world') => { await page.evaluate(o => placeTest.start(...o), [x, y, view, won, map]); await page.waitForFunction(() => ['world', 'town'].includes(window.__AVX?.map.kind) && !__AVX.switchingView && __AVX.v3?.active, null, { timeout: 30000 }); };
    const line = () => page.evaluate(() => { const d = __AVX.dialog; if (d) { d.shown = 1e4; __AVX.advanceDialog(); } });
    const state = () => page.evaluate(() => ({ scene: !!__AVX.sceneFocus, cast: __AVX.npcs.filter(n => n.scene).length, fight: !!document.querySelector('.prebattle'), x: __AVX.p.x, y: __AVX.p.y }));
    const walk = async (x, y) => { await page.evaluate(([x, y]) => __AVX.walkTo(x, y), [x, y]); };
    const ring = await page.evaluate(() => AVWorld.overworld().pois[0].stages[0]);

    // pictures
    const blank = await page.evaluate(() => AVWorld.overworld().places.filter(p => { const c = AVCustom.source(p.key); if (!c) return true; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n < c.width * c.height * 0.06; }).map(p => p.key));
    assert.deepEqual(blank, [], 'every place has a picture');

    // the camera leans in at a door, not for somebody walking past, and lets go again
    const door = await page.evaluate(() => { const m = AVWorld.getMap('town:0'), free = (x, y) => !m.bmask?.[y * m.w + x] && !AVWorld.BLOCKING.has(AVWorld.get(m, x, y)) && !m.objs.some(o => o.block && o.x === x && o.y === y); const b = m.buildings.find(b => b.door && m.warps[AVWorld.key(b.door.x, b.door.y)] && [-2, -1, 0, 1, 2].every(i => free(b.door.x + i, b.door.y + 1) && free(b.door.x + i, b.door.y + 2))); return [b.door.x, b.door.y]; });
    await start(door[0], door[1] + 2, true, 'town:0'); const lean = () => page.evaluate(() => __AVX.v3.lean?.w || 0);
    await page.waitForFunction(() => { while (__AVX.dialog) __AVX.finishDialog(); return __AVX.v3.lean?.w > 0.9; }, null, { timeout: 20000 }); await shot('door');
    assert.deepEqual(await page.evaluate(() => { const e = __AVX.entranceAhead(), p = __AVX.p, was = [p.dir, p.mv]; Object.assign(p, { dir: 'left', mv: {} }); const past = __AVX.entranceAhead(); [p.dir, p.mv] = was; return [e.x, e.y, past]; }), [...door, null], `${view}: a door, and only for somebody who stands there`);
    await page.evaluate(() => { __AVX.entranceAhead = () => null; }); await page.waitForFunction(() => __AVX.v3.lean.w < 0.05, null, { timeout: 20000 }); assert(await lean() < 0.05, `${view}: it lets go`);
    const towns = await page.evaluate(() => AVWorld.overworld().pois.map(p => [p.outside.x, p.outside.y])); await start(...towns[0], true);
    await page.waitForFunction(() => { while (__AVX.dialog) __AVX.finishDialog(); return __AVX.v3.lean?.w > 0.9; }, null, { timeout: 20000 }); await shot('town');

    // the ambush
    await start(ring[0], ring[1] + 6);
    await page.evaluate(() => __AVX.toggleMap(true)); await page.waitForFunction(() => document.querySelector('.xmap-goal')?.classList.contains('is-place'), null, { timeout: 5000 }); await page.evaluate(() => __AVX.toggleMap(false)); // the goal's pin is the cart
    await page.waitForTimeout(SHOTS ? 1200 : 200); await shot('cart');
    if (SHOTS) { await page.evaluate(() => __AVX.toggleMap(true)); for (const mode of ['world', 'region', 'local']) { await page.evaluate(m => __AVX.setMapMode(m), mode); await page.waitForTimeout(4200); await shot(`map_${mode}`); } await page.evaluate(() => __AVX.toggleMap(false)); }
    await walk(...ring); await page.waitForFunction(() => __AVX.dialog, null, { timeout: 30000 });
    let now = await state(); assert(now.scene && Math.max(Math.abs(now.x - ring[0]), Math.abs(now.y - ring[1])) === 3, `${view}: it springs three tiles out, at ${now.x},${now.y}`);
    // the prompt is short: press it as it appears, however slow the machine is
    await page.evaluate(wait => new MutationObserver((_, o) => { const b = document.querySelector('.xact'); if (b) { o.disconnect(); setTimeout(() => { b.click(); window.jumped = true; }, wait); } }).observe(document.body, { childList: true, subtree: true }), SHOTS ? 900 : 0);
    await line(); await page.waitForFunction(() => __AVX.npcs.some(n => n.scene)); await shot('spring'); if (SHOTS) { await page.waitForSelector('.xact'); await shot('jump'); }
    await page.waitForFunction(() => window.jumped, null, { timeout: 25000 });
    await page.waitForFunction(() => { const d = __AVX.dialog; if (d) { d.shown = 1e4; __AVX.advanceDialog(); } return document.querySelector('.prebattle'); }, null, { polling: 80, timeout: 25000 });
    assert(/off guard/.test(await page.locator('.prebattle').innerText()), `${view}: a good jump gives the first blow`); await page.waitForTimeout(SHOTS ? 400 : 0); await shot('fight');
    // no backing out: only a run, with the chance on the button, and a tap beside the panel does nothing
    assert.equal(await page.locator('.prebattle #x').count(), 0, `${view}: no Cancel`); assert.match(await page.locator('.prebattle #run').innerText(), /^Run · 50%$/);
    await page.evaluate(() => document.querySelector('.modal-bg').click()); assert((await state()).fight, `${view}: a tap outside is no way out`);
    await page.evaluate(() => { AVEngine.rollRun = () => true; document.querySelector('#run').click(); }); await page.waitForTimeout(120);
    now = await state(); assert(!now.fight && !now.scene && !now.cast, `${view}: a run that works gives the map back`);
    await walk(now.x, now.y + 1); await page.waitForTimeout(600); assert(!(await state()).scene, `${view}: it does not spring again on the next step`);

    // caught: the fight starts, and in it a failed run costs the turn while a good one leads back to the map
    await start(ring[0], ring[1] + 6); await walk(...ring);
    await page.waitForFunction(() => { const d = __AVX.dialog; if (d) { d.shown = 1e4; __AVX.advanceDialog(); } document.querySelector('.xact')?.click(); return document.querySelector('.prebattle'); }, null, { polling: 80, timeout: 30000 });
    await page.evaluate(() => { AVEngine.rollRun = () => false; document.querySelector('#run').click(); });
    const mine = () => page.waitForFunction(() => document.querySelector('#ah-dock [data-act]:not(:disabled)'), null, { timeout: 60000 });
    const runNow = async good => { await mine(); await page.evaluate(g => { AVEngine.rollRun = () => g; document.querySelector('#menubtn').click(); }, good); const says = await page.locator('#flee').innerText(); if (!good) await shot('run_menu'); await page.evaluate(() => document.querySelector('#flee').click()); return says; };
    assert.match(await runNow(false), /Run\s+60% · costs a turn/, `${view}: a second try is easier`);
    assert(await page.locator('.battle').count(), `${view}: still in the fight`); await page.waitForFunction(() => /cost your turn/.test(document.body.textContent), null, { timeout: 5000 });
    await page.waitForFunction(() => !document.querySelector('#ah-dock [data-act]:not(:disabled)'), null, { timeout: 5000 }).catch(() => {});
    assert.match(await runNow(true), /70%/); await page.waitForFunction(() => !document.querySelector('.battle') && window.__AVX?.map.kind === 'world', null, { timeout: 30000 });

    // won once, it stays quiet
    await start(ring[0], ring[1] + 5, true); await walk(ring[0], ring[1] + 2); await page.waitForTimeout(1200); assert(!(await state()).scene, `${view}: a won ambush stays quiet`);
    await page.close();
  }));
  await browser.close(); assert.deepEqual(errors, []);
  console.log(`quest places browser OK (${views.join(', ')})`);
})().catch(e => { console.error(e); process.exit(1); });
