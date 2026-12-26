// Dragging, pinching and wheeling the big map, with real touches. Needs `python3 -m http.server 8765` (or GAME_URL). SHOTS=dir keeps pictures.
'use strict';
const assert = require('assert/strict'), fs = require('fs'), path = require('path');
const { chromium } = (() => { try { return require('playwright'); } catch { return require('/opt/node22/lib/node_modules/playwright'); } })();
const URL = process.env.GAME_URL || process.env.ANIME_VS_URL || 'http://127.0.0.1:8765/', SHOTS = process.env.SHOTS;
(async () => {
  const browser = await chromium.launch({ headless: true, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    for (const [width, height, hasTouch] of [[390, 844, true], [844, 390, true], [1280, 800, false]]) {
      if (process.env.ONLY && process.env.ONLY !== `${width}x${height}`) continue;
      const size = `${width}x${height}`, page = await (await browser.newContext({ viewport: { width, height }, isMobile: hasTouch, hasTouch })).newPage(), errors = []; page.on('pageerror', e => errors.push(e.message));
      await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
      await page.route('**/js/game.js*', route => {
        const source = fs.readFileSync(path.join(__dirname, '../js/game.js'), 'utf8');
        const body = source.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `  window.handTest = { start(map, o) { S = newState(E.createCharacter({ name: 'Nara', cls: 'FIGHTER', element: 'FIRE', isHero: true })); S.settings.viewMode = o.view; S.settings.graphics = 'retro'; S.settings.cutscenes = 'off'; S.world = { map, x: o.x, y: o.y, dir: 'down' }; window.AVMapMemory.see(S, WD.overworld(), 275, 275, 999); save(); enterWorld(true); } }; titleScreen();\n})();`);
        assert.notEqual(body, source); return route.fulfill({ contentType: 'text/javascript', body });
      });
      await page.goto(URL, { waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => window.handTest);
      await page.evaluate(() => handTest.start('world', { x: 257, y: 320 })); await page.waitForFunction(() => window.__AVX?.map.id === 'world' && !__AVX.switchingView);
      const cdp = await page.context().newCDPSession(page), shot = async n => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${size}-${n}.png`) }); };
      const cam = () => page.evaluate(() => { const c = __AVX.mapCam; return c && { x: c.x, y: c.y, w: c.w, h: c.h, mode: __AVX.mapMode }; });
      const box = () => page.locator('.xmap-image').boundingBox();
      /** Fingers from one list of points to another, in steps. */
      const fingers = async (from, to, steps = 8) => {
        const at = k => from.map((p, i) => ({ x: p[0] + (to[i][0] - p[0]) * k, y: p[1] + (to[i][1] - p[1]) * k, id: i }));
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(0) });
        for (let i = 1; i <= steps; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(i / steps) });
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await page.waitForTimeout(120);
      };
      /** Two taps 120 ms apart by the finger's own clock: waiting for a frame in between makes them two single taps when 3D is drawn in software. */
      const doubleTap = async (x, y) => {
        const t0 = Date.now() / 1000, touch = (type, at) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchStart' ? [{ x, y, id: 0 }] : [], timestamp: t0 + at });
        await Promise.all([touch('touchStart', 0), touch('touchEnd', 0.04), touch('touchStart', 0.12), touch('touchEnd', 0.16)]);
      };
      const open = async () => { await page.locator('.xmini').click(); await page.locator('.xmap-close').waitFor(); };
      /** A pin's middle is where the camera says its tile is (pins may step a little aside for a name). */
      const fits = async why => {
        const r = await page.evaluate(() => { const c = __AVX.mapCam, b = document.querySelector('.xmap-image').getBoundingClientRect(), p = document.querySelector('.xmap-player'), q = p.getBoundingClientRect(), i = document.querySelector('.xmap-image'), W = i.clientWidth, H = i.clientHeight;
          return { x: q.left + q.width / 2 - b.left - i.clientLeft - (parseFloat(p.style.marginLeft) || 0) / 1, y: q.top + q.height / 2 - b.top - i.clientTop - (parseFloat(p.style.marginTop) || 0), X: (__AVX.p.x + 0.5 - c.x) / c.w * W, Y: (__AVX.p.y + 0.5 - c.y) / c.h * H, W, H, w: c.w, h: c.h }; });
        assert(Math.hypot(r.x - r.X, r.y - r.Y) < 4, `${size} ${why}: the player's badge is at the true spot ${JSON.stringify(r)}`); assert(Math.abs(r.W / r.H - r.w / r.h) < 0.03, `${size} ${why}: the map is not stretched ${JSON.stringify(r)}`);
      };
      const mid = async () => { const b = await box(); return [b.x + b.width / 2, b.y + b.height / 2, b]; };

      await page.evaluate(() => __AVX.setMapMode('world')); assert.equal(await cam(), null, 'the usual map to begin with'); await shot('0-world');
      let [x, y] = await mid();
      if (hasTouch) await fingers([[x - 30, y], [x + 30, y]], [[x - 100, y], [x + 100, y]]);
      else { await page.mouse.move(x, y); for (let i = 0; i < 6; i++) { await page.mouse.wheel(0, -100); await page.waitForTimeout(20); } await page.waitForTimeout(260); }
      let a = await cam(); assert(a && a.w < 200 && a.w > 100, `${size}: zoomed in (${JSON.stringify(a)})`); assert.equal(a.mode, 'region', 'closer shows the finer map'); assert(Math.abs(a.x + a.w / 2 - 247.5) < 12, `${size}: round the fingers ${JSON.stringify(a)}`); await fits('pinch'); await shot('1-pinched');
      assert(await page.locator('[data-map-mode="region"].active').count(), 'the buttons follow');

      // one finger (or the mouse) drags; the ground follows it one to one
      [x, y] = await mid(); const drag = async (dx, dy) => { if (hasTouch) return fingers([[x, y]], [[x + dx, y + dy]]); await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + dx, y + dy, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(120); };
      const wide = (await box()).width; await drag(-80, -60); let b = await cam();
      assert(Math.abs((b.x - a.x) - 80 / wide * a.w) < a.w * 0.05, `${size}: the ground follows the finger (${b.x - a.x})`); assert(b.y > a.y && b.w === a.w); assert(await page.locator('.xmap.is-open').count(), 'letting go does not close the map'); await fits('drag'); await shot('2-dragged');
      const cost = await page.evaluate(() => { const c = __AVX.mapCam, ms = []; for (let i = 0; i < 3; i++) { __AVX.grabMap(); c.x += 40; c.w *= 0.9; c.h *= 0.9; const t = performance.now(); __AVX.dropMap(); ms.push(Math.round(performance.now() - t)); } return ms; });
      console.log(`  letting go draws in ${cost.join(', ')} ms`); assert(Math.min(...cost) < 600, 'letting go is quick'); b = await cam();
      // it survives the redraws of the frame loop, and stays on the sheet
      await page.waitForTimeout(500); assert.deepEqual(await cam(), b, 'it stays where it was put'); { const q = await box(); for (let i = 0; i < 15; i++) await drag(q.width * 0.4, q.height * 0.4); } b = await cam(); assert(b.x === 0 && b.y === 0, `${size}: held at the corner ${JSON.stringify(b)}`); await shot('3-corner');

      // double-tap goes closer; + and − work; ◎ goes back to the player
      const before = (await cam()).w; if (hasTouch) await doubleTap(x, y); else await page.mouse.dblclick(x, y); await page.waitForTimeout(120); assert(Math.abs((await cam()).w - before / 2) < 1, `${size}: double-tap doubles`);
      await page.locator('[data-map-zoom="out"]').click(); assert((await cam()).w > before / 2 * 1.5); await page.locator('[data-map-zoom="me"]').click(); assert.equal(await cam(), null); await page.locator('[data-map-zoom="in"]').click(); assert(await cam());
      // all the way in is the Local map, all the way out the World map
      for (let i = 0; i < 9; i++) await page.locator('[data-map-zoom="in"]').click(); b = await cam(); assert.equal(b.mode, 'local'); assert.equal(Math.round(b.w), 16); await page.waitForTimeout(120); await fits('closest'); await shot('4-closest');
      for (let i = 0; i < 12; i++) await page.locator('[data-map-zoom="out"]').click(); b = await cam(); assert.equal(b.mode, 'world'); assert(Math.abs(b.w - 495) < 1 && b.x === 0 && b.y === 0, JSON.stringify(b)); await page.waitForTimeout(120); await fits('furthest'); await shot('5-furthest');

      // a tap on a pin still names it
      await page.locator('[data-map-mode="world"]').click(); assert.equal(await cam(), null, 'a scale button starts afresh'); const pin = page.locator('.xmap-poi-town').first(), title = await pin.getAttribute('title'); if (hasTouch) await pin.tap(); else await pin.click(); await page.waitForTimeout(200); assert.match(await page.locator('.xmap-caption').textContent(), new RegExp(title.split(' ·')[0]));
      // keys, then closing: the corner map is itself again
      await page.keyboard.press('+'); await page.keyboard.press('+'); a = await cam(); await page.keyboard.press('ArrowRight'); assert((await cam()).x > a.x);
      const corner = await page.evaluate(() => { __AVX.toggleMap(false); __AVX.drawMinimap([]); const c = document.querySelector('.xmini').getBoundingClientRect(); return { w: c.width, h: c.height, cam: __AVX.mapCam, under: document.querySelector('.xmap-under').hidden, buttons: document.querySelector('.xmap-zoom').hidden, names: document.querySelectorAll('.xmap-name').length }; });
      assert(corner.w < 200 && Math.abs(corner.w - corner.h) < 8 && !corner.cam && corner.under && corner.buttons && !corner.names, JSON.stringify(corner)); await shot('6-corner');
      await open(); assert.equal(await cam(), null);
      // a small place: it can be looked at closely too
      await page.evaluate(() => { __AVX.toggleMap(false); handTest.start('town:0', { x: 15, y: 15 }); }); await page.waitForFunction(() => window.__AVX?.map.id === 'town:0' && !__AVX.switchingView); await page.evaluate(() => __AVX.setMapMode('local')); await page.locator('[data-map-zoom="in"]').click(); await page.waitForTimeout(120); b = await cam(); assert.equal(b.mode, 'local'); await fits('town'); await shot('7-town');
      // ---- the sea chart: the same hands, and a tap still lands on the square or island under it
      await page.evaluate(() => { __AVX.toggleMap(false); handTest.start('journey:anime:pennywharf', { x: 20, y: 20 }); }); await page.waitForFunction(() => window.__AVX?.map.id === 'journey:anime:pennywharf' && !__AVX.switchingView); await page.evaluate(() => __AVX.toggleMap(true));
      await page.locator('.xmap-areas').click(); await page.locator('.sea-modal .sea-isle').first().waitFor(); await page.waitForTimeout(300);
      const sea = () => page.evaluate(() => { const w = document.querySelector('.sea-water').getBoundingClientRect(), z = document.querySelector('.sea-zoom').getBoundingClientRect(), cols = document.querySelectorAll('.sea-sheet .col'); return { x: w.x, y: w.y, w: w.width, h: w.height, k: z.width / w.width, l: z.x - w.x, t: z.y - w.y, r: z.right - w.right, b: z.bottom - w.bottom, cols: [...cols].filter(c => !c.hidden).map(c => c.textContent).join('') }; });
      let q = await sea(); assert(Math.abs(q.k - 1) < 0.03); assert.equal(q.cols, 'ABCDEF'); [x, y] = [q.x + q.w / 2, q.y + q.h / 2]; await shot('8-sea');
      if (hasTouch) await fingers([[x - 30, y], [x + 30, y]], [[x - 75, y], [x + 75, y]]); else { await page.mouse.move(x, y); for (let i = 0; i < 4; i++) await page.mouse.wheel(0, -100); }
      q = await sea(); assert(q.k > 2 && q.k < 3, `${size}: the chart grows (${q.k})`); assert(q.cols.length < 6 && q.cols.length > 1, `${size}: the letters follow (${q.cols})`); const log = await page.locator('.sea-log').textContent();
      await drag(-70, -50); const r = await sea(); assert(Math.abs(r.l - q.l + 70) < 4 && Math.abs(r.t - q.t + 50) < 4, `${size}: the chart follows the finger ${JSON.stringify([q, r])}`); assert.equal(await page.locator('.sea-log').textContent(), log, 'a drag looks at no square'); await shot('9-sea-close');
      const isle = await page.evaluate(() => { const w = document.querySelector('.sea-water').getBoundingClientRect(); return [...document.querySelectorAll('.sea-isle')].filter(e => { const b = e.getBoundingClientRect(), x = b.x + b.width / 2, y = b.y + b.height / 2; return x > w.x + 5 && x < w.right - 5 && y > w.y + 5 && y < w.bottom - 5; }).map(e => e.dataset.isle)[0]; });
      if (isle) { await page.locator(`[data-isle="${isle}"]`).click(); assert(await page.locator(`[data-isle="${isle}"].picked`).count(), 'an island can still be tapped'); }
      for (let i = 0; i < 12; i++) await drag(q.w * 0.4, q.h * 0.4); q = await sea(); assert(Math.abs(q.l) < 3 && Math.abs(q.t) < 3, `${size}: the paper has an edge ${JSON.stringify(q)}`);
      assert.deepEqual(errors, []); console.log(`ok ${size}`); await page.context().close();
    }
    console.log('Map hand browser checks passed.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
