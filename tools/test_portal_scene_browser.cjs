#!/usr/bin/env node
// Serve the repo with python3 -m http.server 8765 first.
// At level 6 the cinematic of the Universe Rift opening plays wherever the hero is: once, skippable, and back to the same spot.
// SHOTS=<dir> keeps pictures of each step.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765', SHOTS = process.env.SHOTS;

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }), errors = [];
    page.setDefaultTimeout(30000); page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
    await page.route('**/js/game.js*', route => {
      const source = fs.readFileSync(path.join(__dirname, '../js/game.js'), 'utf8');
      const body = source.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `  window.sceneTest = {
        start({ level = 6, view = 'centered', cutscenes = 'all', keys = {}, at = {} }) {
          E.seed(1); S = newState(E.createCharacter({ name: 'Nara', cls: 'FIGHTER', element: 'FIRE', isHero: true }));
          S.roster[0].level = level; S.settings.viewMode = view; S.settings.cutscenes = cutscenes; unlockChick(S); S.ws.keys = { 'beat:arrive:0': 1, ...keys };
          S.world = { map: 'town:0', x: 16, y: 20, dir: 'up', ...at }; save(); enterWorld(true);
        },
        mark: () => { window.kept = { ex: VIEW, scene: VIEW.v3?.scene, sky: VIEW.v3?.scene.background.getHex(), sun: VIEW.v3?.sun.intensity, lamps: VIEW.v3?.spareLamps.length, people: VIEW.npcs.length }; },
        kept: () => { const v = VIEW.v3, k = window.kept; return { town: VIEW === k.ex, scene: v?.scene === k.scene, sky: v?.scene.background.getHex() === k.sky, sun: v?.sun.intensity === k.sun, people: VIEW.npcs.length === k.people, still: VIEW.npcs.filter(n => n.wander === false && n.home && Math.hypot(n.x - n.home.x, n.y - n.home.y) > 4).length, shot: !!VIEW.shot, paused: VIEW.paused, home: VIEW.host.isConnected && !VIEW.host.closest('.cine'), hidden: v ? v.cutouts.filter(c => !c.visible && ![...v.actors.values()].some(a => a.mesh === c)).length : 0, contexts: document.querySelectorAll('canvas.x3d').length }; },
        level: n => { S.roster[0].level = n; }, again: () => enterWorld(true), leave: () => titleScreen(),
        state: () => { const ex = VIEW?.p ? VIEW : null, cover = document.querySelector('.cine:not(.gone)'), now = cover && AVFilm.run.now; return { on: !!cover, ...now, map: ex?.map.id, p: ex && [ex.p.x, ex.p.y],
          saved: [load().world.x, load().world.y], there: !!ex?.objs.some(o => o.act === 'universePortal'), solid: !!ex && ex.map.id === 'town:0' && ex.blocked(AVUniverseProgression.PORTAL.x, AVUniverseProgression.PORTAL.y), banner: document.querySelector('.xbanner')?.textContent || '', key: !!load().ws.keys['beat:rift'], cap: document.querySelector('.cine-cap.on')?.textContent || '' }; },
      };\n})();`);
      assert.notEqual(body, source, 'fixture installed'); return route.fulfill({ contentType: 'text/javascript', body });
    });
    await page.goto(URL, { waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => window.sceneTest);
    const state = () => page.evaluate(() => sceneTest.state()), start = async o => { await page.evaluate(() => { AVFilm.run.now = null; }); await page.evaluate(o => sceneTest.start(o), o); };
    const begun = () => page.waitForFunction(() => sceneTest.state().t > 0), over = () => page.waitForFunction(() => { const s = sceneTest.state(); return !s.on && s.map; }, null, { timeout: 180000 });
    const past = ms => page.waitForFunction(ms => { const s = sceneTest.state(); return s.t >= ms || !s.on; }, ms, { polling: 30, timeout: 180000 });

    await start({ level: 5 }); await page.waitForTimeout(1800); let s = await state();
    assert.deepEqual([s.on, s.there, s.key], [false, false, false], 'nothing happens at level 5');

    // out in the open world: level 6 arrives while walking about, and the whole film plays
    const spot = await page.evaluate(() => { const w = AVWorld.overworld(), [x, y] = w.pois[0].town, p = AVWorld.safeSpot(w, x + 4, y + 4); return { map: 'world', x: p.x, y: p.y }; });
    for (const [name, where, size, want] of [['world', spot, [390, 844], 'It stands open in Willowmere'], ['town', {}, [844, 390], 'The way is open']]) {
      await page.setViewportSize({ width: size[0], height: size[1] });
      await start({ level: 5, at: where }); await page.waitForTimeout(1500); const before = await state(); assert.equal(before.on, false); await page.evaluate(() => sceneTest.mark());
      await page.evaluate(() => sceneTest.level(6)); await begun(); s = await state(); assert(s.on && s.key, `${name}: it plays, and it is saved`);
      assert.equal(s.view, 'centered', 'drawn in 3D'); assert.equal(s.people, name === 'town' ? 10 : 9, `${name}: the hero is in the crowd only when they are in town`);
      for (const [n, ms] of [['1', 1700], ['2', 5200], ['3', 8400], ['4', 10100], ['5', 12500], ['6', 13450], ['7', 14700], ['8', 18000]]) {
        await past(ms); s = await state(); if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `film_${name}_${n}.png`) });
        if (n === '3') { assert.equal(s.crowd, s.people, `${name}: everybody has gathered`); assert.match(s.cap, /Guard Holt/); }
        if (n === '5' && name === 'town') assert(Math.abs(await page.evaluate(() => kept.ex.p.px) - 17) < 1, 'the hero steps back from the rift, and stays in the crowd');
        if (n === '5') assert(s.rift > 0.9 && !s.portal, `${name}: the rift is open before the portal`);
        if (n === '8') assert.equal(s.portal, 1, `${name}: the portal stands`);
      }
      await over(); s = await state(); assert.deepEqual([s.map, s.p], [before.map, before.p], `${name}: back where they stood`); assert(s.banner.includes(want), `${name}: ${s.banner}`);
      if (name === 'town') {
        assert(s.there && s.solid, 'the portal is in the town');
        assert.deepEqual(await page.evaluate(() => sceneTest.kept()), { town: true, scene: true, sky: true, sun: true, people: true, still: 0, shot: false, paused: false, home: true, hidden: 0, contexts: 1 }, 'the film used the town that was there and left it as it was');
        assert.deepEqual(s.saved, before.p, 'the save still has the hero where they stood');
        const from = (await state()).p; await page.keyboard.down('ArrowLeft'); await page.waitForTimeout(1200); await page.keyboard.up('ArrowLeft'); assert.notDeepEqual((await state()).p, from, 'and the hero can walk on');
      }
      await page.waitForTimeout(600); assert.equal(await page.locator('.cine').count(), 0); if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `film_${name}_9.png`) });
      await page.evaluate(() => sceneTest.again()); await page.waitForTimeout(1600); assert.equal((await state()).on, false, `${name}: it plays once`);
      console.log(`ok    ${name}: the crowd gathers, the rift opens, the portal stands, and the hero is back where they were`);
    }
    await page.setViewportSize({ width: 390, height: 844 });
    for (const [how, skip] of [['button', () => page.locator('.cine > .xskip').click()], ['Escape', () => page.keyboard.press('Escape')]]) {
      await start({}); await begun(); await skip(); await over(); s = await state(); assert(s.there && s.solid && s.key, `${how} skips to the end`);
    }
    // a phone short of memory takes the graphics away in the middle: the film still ends, in 2D, and 3D is back when they are
    await start({}); await begun(); await page.evaluate(() => { window.gone = document.querySelector('.cine canvas.x3d').getContext('webgl2').getExtension('WEBGL_lose_context'); gone.loseContext(); });
    await page.waitForTimeout(400); await page.locator('.cine > .xskip').click(); await over(); s = await state(); await page.waitForTimeout(900);
    assert(s.there && s.solid, 'graphics lost: the portal stands'); assert.equal(await page.locator('.cine').count(), 0, 'graphics lost: no black screen is left');
    await page.evaluate(() => gone.restoreContext()); await page.waitForFunction(() => __AVX.v3?.active && __AVX.v3.cutouts.some(c => c.userData.seeThrough));
    await start({}); await begun(); await page.evaluate(() => sceneTest.leave()); await page.waitForTimeout(900);
    assert.deepEqual([await page.locator('.cine').count(), (await state()).map], [0, undefined], 'another screen ends it');
    for (const [why, o] of [['cutscenes off', { cutscenes: 'off' }], ['been through it already', { keys: { 'wq-seen:Naruto': 1 } }]]) {
      await start(o); await page.waitForTimeout(1600); s = await state(); assert.deepEqual([s.on, s.there, s.solid, s.key], [false, true, true, true], why);
    }
    assert.deepEqual(errors, []); console.log('Portal cinematic passed.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
