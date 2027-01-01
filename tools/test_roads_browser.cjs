/* Shops, homes and ruins on the road: they look the part, say what they are, let you in, and stand on the maps as themselves. A phone and a desktop.
 * Needs `python3 -m http.server 8765`. SHOTS=<folder> keeps pictures. */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), assert = require('assert');
(async () => {
  const src = fs.readFileSync(path.join(__dirname, '../js/game.js'), 'utf8');
  const body = src.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, () => `window.roadTest = { start(w, pick) { S = newState(E.createCharacter({ name: 'Nara', cls: 'FIGHTER', element: 'FIRE', isHero: true, level: 9 })); S.settings.cutscenes = 'off'; Object.assign(S.world, w); S.ws.tools.pickaxe = pick; enterWorld(true); }, state: () => S, rest() { S.ws.mined = {}; } };\n})();`);
  assert.notEqual(body, src);
  const browser = await chromium.launch();
  try {
    await Promise.all([[390, 844, true], [1100, 700, false]].map(async ([width, height, phone]) => {
      const page = await browser.newPage({ viewport: { width, height }, hasTouch: phone, isMobile: phone }), errors = []; page.on('pageerror', e => errors.push(e.message)); page.setDefaultTimeout(60000);
      await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
      await page.route('**/js/game.js*', r => r.fulfill({ contentType: 'text/javascript', body }));
      await page.goto(process.env.GAME_URL || 'http://127.0.0.1:8765', { waitUntil: 'domcontentloaded' });
      const settle = () => page.waitForFunction(() => window.__AVX?.v3?.active && !__AVX.switchingView && __AVX.v3.chunks.size > 0 && !__AVX.paused);
      const quiet = () => page.evaluate(() => { for (let i = 0; i < 9 && __AVX.dialog; i++) __AVX.finishDialog(); document.querySelector('#modal .goal-close')?.click(); });
      const shot = async name => { if (process.env.SHOTS) { await page.waitForTimeout(1500); await page.screenshot({ path: `${process.env.SHOTS}/${phone ? 'phone' : 'desktop'}-${name}.png` }); } };
      const at = await page.evaluate(() => { const B = AVWorld.overworld().buildings, one = f => { const b = B.find(b => !b.noDoor && f(b)); return { x: b.door.x, y: b.door.y, name: b.name, theme: b.theme }; }; return { shop: one(b => b.type === 'shop' && b.name === 'Outfitter'), home: one(b => b.type === 'owhouse' && b.w === 5), ruin: one(b => b.ruin === 'archive') }; });
      for (const [kind, note] of [['shop', 'Shop · Tools'], ['home', 'Somebody’s home'], ['ruin', 'Ruins']]) {
        const d = at[kind]; await page.evaluate(([x, y]) => roadTest.start({ map: 'world', x, y, dir: 'up' }, false), [d.x + (kind === 'home' ? 0 : 1), d.y + 1]); await settle(); await quiet();
        await page.waitForFunction(name => { const c = document.querySelector('.xplace'); return !c.hidden && c.querySelector('b').textContent === name; }, d.name);
        assert.deepEqual(await page.locator('.xplace').evaluate(c => [c.querySelector('small').textContent, c.querySelector('em').textContent]), [note, 'Enter']); await page.waitForFunction(() => document.querySelector('.xa-verb').textContent === 'Enter');
        assert.equal(await page.evaluate(name => [...document.querySelectorAll('.xmarker[data-kind="name"]')].some(n => n.lastChild.textContent === name), d.name), false, `${d.name}: nothing floats over it`);
        if (kind === 'shop') assert(await page.evaluate(name => { let n = 0; __AVX.v3.scene.traverse(o => { if (o.isMesh && o.name === name) n++; }); return n; }, d.name), 'its name is on a board');
        await shot(kind); if (kind === 'shop') await page.keyboard.press('Space'); else await page.locator('.xplace').click();
        await page.waitForFunction(() => __AVX.map.id.startsWith('int:'));
      }
      // the maps: every building is drawn as itself; ruins are in the key
      await page.evaluate(([x, y]) => { roadTest.start({ map: 'world', x, y, dir: 'up' }, false); AVMapMemory.see(roadTest.state(), AVWorld.overworld(), 275, 275, 999); }, [at.ruin.x, at.ruin.y + 1]); await settle(); await quiet(); await page.evaluate(() => __AVX.toggleMap(true));
      for (const mode of ['local', 'region']) {
        await page.locator(`.xmap [data-map-mode="${mode}"]`).click(); await page.waitForFunction(() => document.querySelector('.xmap-poi-ruin.is-place')); await page.waitForTimeout(300);
        const seen = await page.evaluate(() => ({ plain: [...document.querySelectorAll('.xmap-pois > .xmap-poi:not(.is-place)')].map(p => p.className).filter(c => /shop|inn|house|ruin|tower|cave|town|village/.test(c)), key: document.querySelector('.xmap-key').textContent })); assert.deepEqual(seen.plain, [], `${mode}: no icons for places`); assert.match(seen.key, /Ruins/); await shot(`map-${mode}`);
      }
      await page.evaluate(() => __AVX.toggleMap(false));
      assert.deepEqual(errors, []); await page.close(); console.log(`ok    ${phone ? 'phone' : 'desktop'}: shop, home, ruin, maps`);
    }));
    const flat = await browser.newPage({ viewport: { width: 1100, height: 700 } }), errors = []; flat.on('pageerror', e => errors.push(e.message)); flat.setDefaultTimeout(40000); // without 3D the same places are drawn flat
    await flat.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1')); await flat.route('**/js/world3d.js*', r => r.abort()); await flat.route('**/js/game.js*', r => r.fulfill({ contentType: 'text/javascript', body })); await flat.goto(process.env.GAME_URL || 'http://127.0.0.1:8765', { waitUntil: 'domcontentloaded' });
    for (const kind of ['house', 'hall', 'archive']) { await flat.evaluate(kind => { const b = AVWorld.overworld().buildings.find(b => b.ruin === kind); roadTest.start({ map: 'world', x: b.door.x, y: b.door.y + 1, dir: 'up' }, false); let n = 0; const X = __AVX, draw = X.drawRuin; X.drawRuin = function (...a) { window.ruins = ++n; return draw.apply(this, a); }; window.ruins = 0; }, kind); await flat.waitForFunction(() => window.ruins > 1); if (process.env.SHOTS) { await flat.waitForTimeout(1200); await flat.screenshot({ path: `${process.env.SHOTS}/flat-${kind}.png` }); } }
    assert.deepEqual(errors, []); console.log('ok    ruins without 3D');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
