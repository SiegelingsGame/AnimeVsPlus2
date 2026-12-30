#!/usr/bin/env node
/* The buttons over the world: the thumb cluster (A, Bag, Menu, Options), the view button by the map and the Options panel.
 * They fit five screens and never meet; A names what it is about to do; Options shows every choice with the current one lit.
 * Serve the repo with python3 -m http.server 8765 first. SHOTS=dir saves pictures. ONLY=390x844 runs one size. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765';
const SHOTS = process.env.SHOTS;

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  try {
    for (const [width, height] of [[390, 844], [375, 667], [844, 390], [667, 375], [320, 568]]) {
      const size = `${width}x${height}`; if (process.env.ONLY && process.env.ONLY !== size) continue;
      const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: SHOTS ? 2 : 1, isMobile: true, hasTouch: true });
      const page = await context.newPage(), errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
      await page.route('**/js/game.js*', route => {
        const source = fs.readFileSync(path.join(__dirname, '../js/game.js'), 'utf8');
        const body = source.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `  AVData.WORLD_HUD.flatView = true; // the parked 2D view
  window.hudTest = {
          start(map, view, at) {
            S = newState(E.createCharacter({ name: 'Nara', cls: 'FIGHTER', element: 'FIRE', isHero: true }));
            S.settings.viewMode = view; S.settings.cutscenes = 'off'; S.ws.tools.music = true;
            S.world = { map, ...WD.getMap(map).spawn, ...at, dir: 'up' }; save(); enterWorld(true);
          },
          settings: () => load().settings,
        }; titleScreen();\n})();`);
        assert.notEqual(body, source, 'fixture installed');
        return route.fulfill({ contentType: 'text/javascript', body });
      });
      const shot = async name => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${size}-${name}.png`) }); };
      const ready = map => page.waitForFunction(id => window.__AVX?.map.id === id && !__AVX.switchingView && !__AVX.paused && !__AVX.dialog, map);
      const start = async (map, view = '2d', at = {}) => { await page.evaluate(a => hudTest.start(...a), [map, view, at]); await ready(map); await page.waitForTimeout(400); };
      const boxes = list => page.evaluate(list => Object.fromEntries(list.map(s => { const r = document.querySelector(s).getBoundingClientRect(); return [s, { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }]; })), list);
      const verb = want => page.waitForFunction(w => { const v = document.querySelector('.xa-verb'); return (v.hidden ? '' : v.textContent) === w; }, want, { timeout: 8000 })
        .catch(async () => { throw Error(`${size}: A should say "${want}", it says "${await page.locator('.xa-verb').textContent()}"`); });

      await page.goto(URL, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => window.hudTest);
      for (const view of ['2d', 'centered', 'first']) {
        await start('town:0', view);
        const hud = await boxes(['.xa', '.xbag', '.xmenu', '.xset', '.xview', '.xmini', '.xgold', '.xparty', '.xstick-base']), all = Object.entries(hud);
        for (const [s, r] of all) assert(r.l >= 0 && r.t >= 0 && r.r <= width && r.b <= height, `${size} ${view}: ${s} is on screen`);
        for (const [i, [s, a]] of all.entries()) for (const [o, b] of all.slice(i + 1)) if (width > 320 || o !== '.xstick-base') /* the resting stick is a faint hint, and on the narrowest phones Bag touches its ring */ assert(!(Math.min(a.r, b.r) - Math.max(a.l, b.l) > 1 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 1 && ![s, o].every(x => ['.xa', '.xbag', '.xmenu', '.xset'].includes(x))), `${size} ${view}: ${s} meets ${o}`);
        const mid = s => [(hud[s].l + hud[s].r) / 2, (hud[s].t + hud[s].b) / 2], gap = (a, b) => Math.hypot(mid(a)[0] - mid(b)[0], mid(a)[1] - mid(b)[1]) - (hud[a].w + hud[b].w) / 2;
        for (const s of ['.xbag', '.xmenu', '.xset']) { assert(hud[s].w >= 44, `${size}: ${s} is a full touch target`); assert(Math.abs(gap(s, '.xa') - gap('.xbag', '.xa')) < 1, `${size}: ${s} is as far from A as the others`); }
        assert(gap('.xbag', '.xmenu') > 6 && gap('.xmenu', '.xset') > 6 && gap('.xbag', '.xa') > 6, `${size}: round buttons keep apart`);
        assert.equal(await page.evaluate(() => [...document.querySelectorAll('.xcluster span:not([hidden]), .xs-choices button')].filter(e => e.scrollWidth > e.clientWidth + 1).length), 0, `${size}: words fit`);
        assert.equal(await page.locator('.xview span').textContent(), { '2d': '2D', centered: '3D', first: '1st' }[view], 'the view button shows the view you are in');
        await shot(view);
      }

      // ---- Options: every choice shows, the lit one is the setting, and a tap sets it
      await start('town:0', 'centered');
      const lit = kind => page.locator(`[data-pick="${kind}"] .is-on`).evaluateAll(l => l.map(b => b.dataset.value + b.getAttribute('aria-pressed')).join());
      await page.locator('.xset').click();
      const panel = (await boxes(['.xsettings']))['.xsettings'];
      assert(panel.l >= 0 && panel.t >= 0 && panel.r <= width && panel.b <= height, `${size}: Options is on screen ${JSON.stringify(panel)}`);
      assert.equal(await lit('view'), 'centeredtrue'); assert.equal(await lit('sound'), 'alltrue'); assert.equal(await lit('graphics'), 'sharptrue');
      assert.equal(await page.evaluate(() => [...document.querySelectorAll('.xs-choices button')].filter(e => e.scrollWidth > e.clientWidth + 1 || e.offsetHeight < 44).length), 0, `${size}: every choice fits its button`);
      assert.equal(await page.evaluate(() => { const p = document.querySelector('.xsettings'); return p.scrollHeight - p.clientHeight; }), 0, `${size}: Options does not scroll`);
      await shot('options');
      await page.locator('[data-pick="sound"] [data-value="off"]').click(); assert.equal(await lit('sound'), 'offtrue'); assert.equal(await page.evaluate(() => AVAudio.mode), 'off');
      await page.locator('[data-pick="graphics"] [data-value="retro"]').click(); assert.equal(await lit('graphics'), 'retrotrue');
      for (const view of ['2d', 'first', 'centered', '2d']) { // any view from any view, not only the next one
        await page.locator(`[data-pick="view"] [data-value="${view}"]`).click(); assert.equal(await lit('view'), `${view}true`, 'lit at once');
        await page.waitForFunction(v => __AVX.viewMode === v && !__AVX.switchingView, view, { timeout: 30000 }); assert.equal(await lit('view'), `${view}true`);
      }
      const kept = await page.evaluate(() => hudTest.settings()); assert.equal(kept.graphics, 'retro'); assert.equal(kept.viewMode, '2d');
      await page.keyboard.press('Escape'); assert(await page.locator('.xsettings').isHidden()); assert.equal(await page.evaluate(() => document.activeElement.className.includes('xset')), true, 'focus goes back to Options');

      // ---- A says what it does, and does it
      await start('town:0'); await page.evaluate(() => { __AVX.o.onEncounter = () => {}; for (const n of __AVX.npcs) n.wander = 0; });
      const stand = (x, y, dir) => page.evaluate(([x, y, dir]) => { Object.assign(__AVX.p, { x, y, px: x, py: y, mv: null, dir }); __AVX.path = []; }, [x, y, dir]);
      const who = await page.evaluate(() => { const X = __AVX, n = X.npcs.find(n => !n.act && !n.shop && !X.blocked(n.x, n.y + 1)); return [n.x, n.y + 1]; });
      await stand(...who, 'up'); await verb('Talk'); await shot('talk');
      assert.equal(await page.locator('.xa').getAttribute('aria-label'), 'Talk (Space)');
      await page.locator('.xa').click(); await page.waitForFunction(() => __AVX.dialog); await verb('Next');
      await start('town:0');
      const open = await page.evaluate(() => { const X = __AVX; for (let y = 3; y < X.map.h - 3; y++) for (let x = 3; x < X.map.w - 3; x++) { // a clear spot: nothing within three tiles
        if ([...X.objs, ...X.npcs].some(o => Math.abs(o.x - x) < 4 && Math.abs(o.y - y) < 4 && (o.act || o.site || o.lines || o.name))) continue;
        let clear = true; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) clear &&= !X.blocked(x + i, y + j);
        if (clear) return [x, y]; } return null; });
      if (open) { await stand(...open, 'up'); await verb(''); }
      const water = await page.evaluate(() => { const m = AVWorld.overworld(), K = AVWorld.K; for (let y = 5; y < m.h - 5; y++) for (let x = 5; x < m.w - 5; x++) if (!AVWorld.BLOCKING.has(AVWorld.get(m, x, y)) && !m.objs.some(o => Math.abs(o.x - x) < 4 && Math.abs(o.y - y) < 4) && AVWorld.get(m, x, y - 1) === K.WATER) return { x, y }; });
      if (water) { await start('world', '2d', water); await stand(water.x, water.y, 'up'); await verb('Fish'); }
      const site = await page.evaluate(() => AVWorld.overworld().pois[0].stages[0]);
      await start('world', '2d', { x: site[0], y: site[1] - 2 }); await verb('Fight'); await shot('fight');
      await page.locator('.xa').click(); // the Road Ambush plays its scene first: read it, jump back, then the fight
      await page.waitForFunction(() => { const X = __AVX, d = X.dialog; if (d) { d.shown = 1e4; X.advanceDialog(); } document.querySelector('.xact')?.click(); return document.querySelector('#modal-root .prebattle-body'); }, null, { polling: 100, timeout: 30000 });
      assert.deepEqual(errors, [], `${size}: no page errors`); console.log(`ok ${size}${open ? '' : ' (no clear spot)'}${water ? '' : ' (no water)'}`);
      await context.close();
    }
  } finally { await browser.close(); }
  console.log('World HUD checks passed.');
})().catch(e => { console.error(e); process.exit(1); });
