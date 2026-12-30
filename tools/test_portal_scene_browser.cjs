#!/usr/bin/env node
// Serve the repo with python3 -m http.server 8765 first.
// Gorran falls, Boggrin comes out of his cage and walks along, and at the Old Arch he opens the way: once, skippable, and back to the same spot.
// ONLY=film|rest runs one half.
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
        start({ level = 5, won = 5, view = 'centered', cutscenes = 'all', keys = {}, at = {} }) {
          E.seed(1); S = newState(E.createCharacter({ name: 'Nara', cls: 'FIGHTER', element: 'FIRE', isHero: true }));
          S.roster[0].level = level; S.settings.viewMode = view; S.settings.cutscenes = cutscenes; unlockChick(S); S.ws.keys = { 'beat:arrive:0': 1, 'beat:after:0': 1, ...keys }; S.progress.outskirts = won;
          S.world = { map: 'town:0', x: 16, y: 20, dir: 'up', ...at }; save(); enterWorld(true);
        },
        read() { const d = VIEW.dialog; for (let i = 0; i < 40 && d && VIEW.dialog === d; i++) { VIEW.dialog.shown = 1e4; VIEW.advanceDialog(); } }, says: () => VIEW?.dialog && { name: VIEW.dialog.name, lines: VIEW.dialog.lines }, party: () => VIEW.o.partyKeys(), caged: () => [VIEW.npcs.some(n => n.name === 'Boggrin'), VIEW.objs.some(o => o.uid === AVBastion.CAGE.uid)], follow: () => S.follow, again: () => enterWorld(true), leave: () => titleScreen(),
        state: () => { const ex = VIEW?.p ? VIEW : null, cover = document.querySelector('.cine:not(.gone)'), now = cover && AVFilm.run.now; return { on: !!cover, ...now, map: ex?.map.id, p: ex && [ex.p.x, ex.p.y],
          there: !!ex?.objs.some(o => o.uid === AVUniverseProgression.PORTAL.uid), solid: !!ex && ex.map.id === 'town:0' && !!ex.portal && !ex.blocked(ex.portal.x, ex.portal.y) && ex.blocked(ex.portal.x - 1, ex.portal.y), banner: document.querySelector('.xbanner')?.textContent || '', key: !!load().ws.keys['beat:rift'], cap: document.querySelector('.cine-cap.on')?.textContent || '' }; },
      };\n})();`);
      assert.notEqual(body, source, 'fixture installed'); return route.fulfill({ contentType: 'text/javascript', body });
    });
    await page.goto(URL, { waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => window.sceneTest);
    const state = () => page.evaluate(() => sceneTest.state()), start = async o => { await page.evaluate(() => { AVFilm.run.now = null; }); await page.evaluate(o => sceneTest.start(o), o); };
    const begun = () => page.waitForFunction(() => sceneTest.state().t > 0), over = () => page.waitForFunction(() => { const s = sceneTest.state(); return !s.on && s.map; }, null, { timeout: 180000 });
    const past = ms => page.waitForFunction(ms => { const s = sceneTest.state(); return s.t >= ms || !s.on; }, ms, { polling: 30, timeout: 180000 });

    const speech = name => page.waitForFunction(n => sceneTest.says()?.name === n, name, { timeout: 60000 }), read = () => page.evaluate(() => sceneTest.read()), freed = { 'bastion:freed': 1 }, door = { x: 15, y: 27, dir: 'down' };
    const camp = await page.evaluate(() => { AVWorld.overworld(); return { map: 'world', x: AVBastion.CAGE.x - 1, y: AVBastion.CAGE.y + 1 }; }); let s;
    if (process.env.ONLY !== 'film') {
      await start({ level: 30, won: 4, at: door }); await page.waitForTimeout(1800); s = await state(); assert.deepEqual([s.on, s.there, s.key], [false, false, false], 'nothing happens until Gorran is beaten, at any level');
      await start({ won: 4, at: camp }); await page.waitForTimeout(1800); assert.equal(await page.evaluate(() => sceneTest.says()), null); assert.deepEqual(await page.evaluate(() => sceneTest.caged()), [true, true], 'he is in the cage');
      await start({ at: camp }); await speech('Boggrin'); assert.match((await page.evaluate(() => sceneTest.says())).lines[0], /That was you/); if (SHOTS) { await page.waitForTimeout(900); await page.screenshot({ path: path.join(SHOTS, 'cage.png') }); }
      await read(); assert.deepEqual(await page.evaluate(() => sceneTest.caged()), [false, false], 'the cage is empty and gone'); assert.deepEqual(await page.evaluate(() => [sceneTest.party().length, sceneTest.follow()]), [2, 'bastion'], 'he walks along, and the way home is followed');
      await page.evaluate(() => sceneTest.again()); await page.waitForTimeout(1500); assert.equal(await page.evaluate(() => sceneTest.says()), null, 'said once'); assert.equal(await page.evaluate(() => sceneTest.party().length), 2);
      await start({}); await speech('Boggrin'); assert.match((await page.evaluate(() => sceneTest.says())).lines[0], /catch you up/, 'a save that beat Gorran long ago meets him in town'); await read();
      console.log('ok    Gorran, the cage, and Boggrin walks along');
    }
    if (process.env.ONLY !== 'rest') {
      await page.setViewportSize({ width: 844, height: 390 }); await start({ keys: freed }); await page.waitForTimeout(1500); assert.equal(await page.evaluate(() => sceneTest.says()), null, 'the middle of town is not the door');
      await start({ keys: freed, at: door }); const before = await state(); await speech('Boggrin'); await read(); await begun(); s = await state(); assert(s.on && s.key, 'it plays, and it is saved');
      assert.equal(s.view, 'centered', 'drawn in 3D'); assert.equal(s.people, 11, 'Boggrin and the hero are in the crowd');
      for (const [n, ms] of [['2', 5200], ['3', 8400], ['5', 12500], ['8', 18000]]) {
        await past(ms); s = await state(); if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `film_${n}.png`) });
        if (n === '3') { assert.equal(s.crowd, s.people, 'everybody has gathered'); assert.match(s.cap, /Guard Holt/); }
        if (n === '5') assert(s.rift > 0.9 && !s.portal, 'the rift is open before the portal');
        if (n === '8') { assert.equal(s.portal, 1, 'the portal stands'); assert.match(s.cap, /Boggrin/); }
      }
      await over(); s = await state(); assert.deepEqual([s.map, s.p], [before.map, before.p], 'back where they stood'); assert(s.banner.includes('The way to the Bastion is open'), s.banner); assert(s.there && s.solid, 'the portal is in the arch'); assert.equal(await page.evaluate(() => sceneTest.party().length), 1, 'Boggrin has gone in');
      await page.waitForTimeout(600); assert.equal(await page.locator('.cine').count(), 0); await page.evaluate(() => sceneTest.again()); await page.waitForTimeout(1600); assert.equal((await state()).on, false, 'it plays once');
      console.log('ok    the film: the crowd gathers, the rift opens, the portal stands, and the hero is back where they were');
    }
    await page.setViewportSize({ width: 390, height: 844 });
    if (process.env.ONLY !== 'film') {
      for (const [how, skip] of [['button', () => page.locator('.cine > .xskip').click()], ['Escape', () => page.keyboard.press('Escape')]]) {
        await start({ keys: freed, at: door }); await speech('Boggrin'); await read(); await begun(); await skip(); await over(); s = await state(); assert(s.there && s.solid && s.key, `${how} skips to the end`);
      }
      await start({ keys: freed, at: door }); await speech('Boggrin'); await read(); await begun(); await page.evaluate(() => sceneTest.leave()); await page.waitForTimeout(900);
      assert.deepEqual([await page.locator('.cine').count(), (await state()).map], [0, undefined], 'another screen ends it');
      await start({ keys: freed, at: door, cutscenes: 'off' }); await speech('Boggrin'); await read(); await speech(''); assert.match((await page.evaluate(() => sceneTest.says())).lines[0], /three times with his hammer/); await read(); await speech('Boggrin'); await read(); s = await state(); assert.deepEqual([s.on, s.there, s.solid, s.key], [false, true, true, true], 'cutscenes off: told in words');
      await start({ won: 0, keys: { 'wq-seen:Naruto': 1 } }); await page.waitForTimeout(1600); s = await state(); assert.deepEqual([s.on, s.there, s.solid, s.key], [false, true, true, true], 'an older save that has been through already keeps its portal');
    }
    assert.deepEqual(errors, []); console.log('Portal cinematic passed.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
