#!/usr/bin/env node
/* The goal chip's arrow and the goal list both start a quick move, here in one of the five worlds (Sinners, phone and desktop).
 * Needs `python3 -m http.server 8765`. SHOTS=<dir> keeps pictures. */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), assert = require('assert');
(async () => {
  const src = fs.readFileSync(path.join(__dirname, '../js/game.js'), 'utf8');
  const body = src.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, () => `window.qmTest = { start(w, keys) { S = newState(E.createCharacter({ name: 'Nara', cls: 'FIGHTER', element: 'FIRE', isHero: true, level: 10 })); S.settings.cutscenes = 'off'; Object.assign(S.ws.keys, { 'beat:arrive:0': 1, 'beat:letter': 1 }, keys); S.world = w; save(); enterWorld(true); }, follow: () => S.follow };\ntitleScreen();\n})();`);
  assert.notEqual(body, src);
  const browser = await chromium.launch();
  try {
    for (const [width, height, phone] of [[390, 844, true], [1100, 700, false]]) {
      const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: process.env.SHOTS ? 2 : 1, hasTouch: phone, isMobile: phone }), errors = []; page.on('pageerror', e => errors.push(e.message)); page.setDefaultTimeout(60000);
      await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
      await page.route('**/js/game.js*', r => r.fulfill({ contentType: 'text/javascript', body }));
      const shot = n => process.env.SHOTS && page.screenshot({ path: path.join(process.env.SHOTS, `quick_${width}_${n}.png`) });
      const press = s => phone ? page.locator(s).tap() : page.locator(s).click();
      const quiet = async () => { for (let i = 0; i < 10; i++) { await page.evaluate(() => { while (__AVX.dialog) __AVX.finishDialog(); }); await page.waitForTimeout(120); } };
      const fast = on => page.evaluate(on => { clearInterval(window.qmT); if (on) window.qmT = setInterval(() => { for (let i = 0; i < 30; i++) if (__AVX.marching && !__AVX.paused) __AVX.movePlayer(50); }, 12); }, on); // software rendering is slow: walk on between frames
      await page.goto('http://127.0.0.1:8765', { waitUntil: 'domcontentloaded' });
      await page.evaluate(() => { const w = AVFiveWorlds.worlds.find(w => w.key === 'sinners'), s = AVWorld.getMap('five:sinners').spawn; qmTest.start({ map: 'five:sinners', x: s.x, y: s.y, dir: 'down' }, Object.fromEntries([...AVFiveWorlds.idsOf(w).map(id => ['five:intro:' + id, 1]), ...w.level.steps.slice(0, 3).map(s => [`five:sinners:did:${s.k}`, 1])])); });
      await page.waitForFunction(() => window.__AVX?.v3?.active && !__AVX.switchingView); await page.waitForTimeout(1200); await quiet(); await shot('chip');

      // the words open the list; the arrow sets out, and pressed again it stops
      const box = await page.locator('.xgoal-go').boundingBox(); assert(box.width >= 44 && box.height >= 40, `the arrow is big enough for a thumb: ${JSON.stringify(box)}`);
      await press('.xgoal-open'); await page.waitForSelector('.goal-picker'); await shot('list');
      for (const b of await page.locator('.goal-go').all()) { const r = await b.boundingBox(); assert(r.x >= 0 && r.x + r.width <= width && r.width >= 44 && r.height >= 44); }
      assert.equal(await page.locator('.goal-go').count(), await page.locator('.goal-row').count(), 'every goal can be walked to');
      await press('.goal-close'); await page.waitForSelector('.goal-picker', { state: 'detached' });
      const from = await page.evaluate(() => __AVX.state()); await press('.xgoal-go');
      assert(await page.evaluate(() => !!__AVX.marching), 'the arrow sets out'); assert(!(await page.locator('.goal-picker').count()));
      await page.waitForFunction(f => Math.hypot(__AVX.p.x - f.x, __AVX.p.y - f.y) >= 2, from); await press('.xgoal-go'); assert(!(await page.evaluate(() => !!__AVX.marching)), 'pressed again it stops'); await quiet();
      await fast(true); let inside = false;
      for (let i = 0; i < 12 && !inside; i++) { // places found on the way have something to say, which stops the party
        await quiet(); if (await page.evaluate(() => !__AVX.marching && !__AVX.map.id.includes(':cave:'))) await press('.xgoal-go');
        await page.waitForFunction(() => !__AVX.marching && !__AVX.paused || __AVX.map.id.includes(':cave:'), null, { timeout: 30000 }).catch(async e => { await shot('stuck'); console.error(await page.evaluate(() => [__AVX.state(), !!__AVX.marching, __AVX.paused, __AVX.path.length, !!__AVX.dialog])); throw e; }); inside = await page.evaluate(() => __AVX.map.id === 'five:sinners:cave:vaults'); }
      assert(inside, 'through the door of the Policy Vaults'); await fast(false); await page.waitForFunction(() => !__AVX.paused); await quiet(); await shot('vaults');

      // back outside: a goal nobody was following, straight from the list
      await page.evaluate(() => { const s = AVWorld.getMap('five:sinners').spawn; __AVX.load('five:sinners', s.x, s.y, 'down', false); }); await page.waitForTimeout(500); await quiet();
      await press('.xgoal-open'); await press('[data-go="five:sinners:places"]'); assert(!(await page.locator('.goal-picker').count()), 'the list closes');
      assert.equal(await page.evaluate(() => qmTest.follow()), 'five:sinners:places', 'and the goal is followed'); assert(await page.evaluate(() => !!__AVX.marching), 'and the party sets out');
      const at = await page.evaluate(() => __AVX.state()); await page.waitForFunction(f => Math.hypot(__AVX.p.x - f.x, __AVX.p.y - f.y) >= 2, at); await page.evaluate(() => { __AVX.marching = null; __AVX.path = []; });
      assert.deepEqual(errors, []); await page.close(); console.log(`ok    ${phone ? 'phone' : 'desktop'}: arrow, list, through a door`);
    }
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
