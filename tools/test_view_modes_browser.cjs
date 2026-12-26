#!/usr/bin/env node
/* The world as players get it, with the 2D map off (AVData.WORLD_HUD.flatView): new and old saves open in 3D, the view button,
 * V and Options offer 3D and first person only, 3D can draw every map in the game, and a phone without WebGL still gets a picture.
 * Serve the repo with python3 -m http.server 8765 first. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765';

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const open = async (webgl = true) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const page = await context.newPage(), errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(webgl => {
      localStorage.setItem('animevsInstallGuideDismissed.v1', '1');
      if (webgl) return;
      const real = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (kind, ...a) { return /webgl/.test(kind) ? null : real.call(this, kind, ...a); };
    }, webgl);
    await page.route('**/js/game.js*', route => {
      const source = fs.readFileSync(path.join(__dirname, '../js/game.js'), 'utf8');
      const body = source.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `  window.viewTest = {
          start(map, settings) {
            S = newState(E.createCharacter({ name: 'Nara', cls: 'FIGHTER', element: 'FIRE', isHero: true }));
            delete S.settings.viewMode; Object.assign(S.settings, { cutscenes: 'off' }, settings); S = migrate(JSON.parse(JSON.stringify(S)));
            S.world = { map, ...WD.getMap(map).spawn, dir: 'up' }; save(); enterWorld(true);
          },
          saved: () => load().settings.viewMode,
        }; titleScreen();\n})();`);
      assert.notEqual(body, source, 'fixture installed');
      return route.fulfill({ contentType: 'text/javascript', body });
    });
    await page.goto(URL, { waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => window.viewTest);
    const start = async (map, settings = {}) => {
      await page.evaluate(() => { window.__AVX = null; }); await page.evaluate(a => viewTest.start(...a), [map, settings]);
      await page.waitForFunction(id => window.__AVX?.map.id === id && !__AVX.paused && !__AVX.dialog && __AVX.t > 0, map, { timeout: 60000 });
    };
    const now = () => page.evaluate(() => __AVX.viewMode), settled = v => page.waitForFunction(v => __AVX.viewMode === v && !__AVX.switchingView, v, { timeout: 60000 });
    return { context, page, errors, start, now, settled };
  };
  try {
    const { context, page, errors, start, now, settled } = await open();
    // ---- whatever the save says, the world opens in 3D; first person stays chosen
    for (const map of ['world', 'town:0']) for (const [settings, want] of [[{}, 'centered'], [{ viewMode: '2d' }, 'centered'], [{ view3d: false }, 'centered'], [{ viewMode: 'offset' }, 'centered'], [{ viewMode: 'first' }, 'first']]) {
      await start(map, settings); assert.equal(await now(), want, `${map} ${JSON.stringify(settings)}`);
      assert.equal(await page.evaluate(() => !!__AVX.v3?.active && __AVX.canvas.style.visibility === 'hidden'), true, 'the 3D picture is the one on screen');
    }
    // ---- the button, V and Options go between 3D and first person
    await page.evaluate(() => { __AVX.flatDraws = 0; const draw = __AVX.draw2D; __AVX.draw2D = function (...a) { this.flatDraws++; return draw.apply(this, a); }; });
    await page.locator('.xview').click(); await settled('centered');
    assert.match(await page.locator('.xview').getAttribute('aria-label'), /1st Person/);
    await page.keyboard.press('v'); await settled('first'); assert.match(await page.locator('.xview').getAttribute('aria-label'), /3D/);
    await page.keyboard.press('v'); await settled('centered');
    await page.locator('.xset').click();
    assert.deepEqual(await page.locator('[data-pick="view"] button').evaluateAll(l => l.map(b => b.dataset.value)), ['centered', 'first']);
    await page.locator('[data-pick="view"] [data-value="first"]').click(); await settled('first'); assert.equal(await page.evaluate(() => viewTest.saved()), 'first');
    await page.keyboard.press('Escape');
    await page.evaluate(() => __AVX.changeView('2d')); await page.waitForTimeout(300); assert.equal(await now(), 'first', '2D is not taken');
    assert.equal(await page.evaluate(() => __AVX.flatDraws), 0, 'the 2D painter never ran');
    // ---- 3D can draw every map: walk every door from the start, the portal worlds, the areas and the shops
    const maps = await page.evaluate(() => {
      const W = AVWorld, seen = new Set(), bad = [], todo = ['world', ...W.TOWNS.map((_, i) => `town:${i}`), ...AVAnimeJourneys.scenes.keys(), ...AVWorldAreas.byMap.keys(), ...AVRegionServices.rooms.keys(),
        ...AVRegionServices.records.keys(), AVDigital.id, AVDigital.caveId, AVWallMaria.id, AVShinobi.id, AVPrologue.MAP, AVReunion.MAP];
      while (todo.length) {
        const id = todo.pop(); if (!id || seen.has(id)) continue; seen.add(id);
        const m = W.getMap(id); if (!m) { bad.push(`${id}: no map`); continue; }
        if (!AVWorld3D.handles(m)) bad.push(`${id}: ${m.kind}`);
        for (const w of [...Object.values(m.warps || {}), ...Object.values(m.triggers || {})]) if (typeof w.to === 'string') todo.push(w.to);
      }
      return { count: seen.size, bad };
    });
    assert.deepEqual(maps.bad, [], '3D draws every map'); assert(maps.count > 100, `${maps.count} maps`);
    assert.deepEqual(errors, []); await context.close();
    console.log(`ok    old saves, the view button, V and Options: 3D and first person only; 3D takes all ${maps.count} maps`);

    // ---- no WebGL: the 2D map is the safety net, and there is no view to choose
    const flat = await open(false); await flat.start('town:0');
    assert.equal(await flat.now(), '2d'); assert.equal(await flat.page.locator('.xview').isHidden(), true);
    assert.equal(await flat.page.evaluate(() => { const c = document.createElement('canvas'); c.width = c.height = 1; const g = c.getContext('2d'); g.drawImage(__AVX.canvas, 0, 0, 1, 1); return __AVX.canvas.style.visibility !== 'hidden' && g.getImageData(0, 0, 1, 1).data[3]; }), 255, 'something is drawn');
    assert.deepEqual(flat.errors, []); await flat.context.close();
    console.log('ok    without WebGL the world still draws, in 2D');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
