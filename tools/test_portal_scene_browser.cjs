#!/usr/bin/env node
// Serve the repo with python3 -m http.server 8765 first.
// Gorran falls, Boggrin comes out of his cage and walks along, and at the Old Arch the hero's cord opens the way: once, skippable, and back to the same spot.
// ONLY=film|meet|rest runs one part.
// SHOTS=<dir> keeps pictures of each step.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const part = name => !process.env.ONLY || process.env.ONLY === name;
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
        mark: () => { window.kept = { ex: VIEW, scene: VIEW.v3?.scene, sky: VIEW.v3?.scene.background.getHex(), sun: VIEW.v3?.sun.intensity, lamps: VIEW.v3?.spareLamps.length, people: VIEW.npcs.length }; },
        kept: () => { const v = VIEW.v3, k = window.kept; return { town: VIEW === k.ex, scene: v?.scene === k.scene, sky: v?.scene.background.getHex() === k.sky, sun: v?.sun.intensity === k.sun, people: VIEW.npcs.length === k.people, guest: VIEW.npcs.some(n => n.name === 'Boggrin'), still: VIEW.npcs.filter(n => n.wander === false && n.home && Math.hypot(n.x - n.home.x, n.y - n.home.y) > 4).length, shot: !!VIEW.shot, paused: VIEW.paused, home: VIEW.host.isConnected && !VIEW.host.closest('.cine'), hidden: v ? v.cutouts.filter(c => !c.visible && ![...v.actors.values()].some(a => a.mesh === c)).length : 0, contexts: document.querySelectorAll('canvas.x3d').length }; },
        state: () => { const ex = VIEW?.p ? VIEW : null, cover = document.querySelector('.cine:not(.gone)'), now = cover && AVFilm.run.now; return { on: !!cover, ...now, map: ex?.map.id, p: ex && [ex.p.x, ex.p.y],
          saved: [load().world.x, load().world.y], there: !!ex?.objs.some(o => o.uid === AVUniverseProgression.PORTAL.uid), solid: !!ex && ex.map.id === 'town:0' && !!ex.portal && !ex.blocked(ex.portal.x, ex.portal.y) && ex.blocked(ex.portal.x - 1, ex.portal.y), banner: document.querySelector('.xbanner')?.textContent || '', key: !!load().ws.keys['beat:rift'], cap: document.querySelector('.cine-cap.on')?.textContent || '' }; },
      };\n})();`);
      assert.notEqual(body, source, 'fixture installed'); return route.fulfill({ contentType: 'text/javascript', body });
    });
    await page.goto(URL, { waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => window.sceneTest);
    const state = () => page.evaluate(() => sceneTest.state()), start = async o => { await page.evaluate(() => { AVFilm.run.now = null; }); await page.evaluate(o => sceneTest.start(o), o); };
    const begun = () => page.waitForFunction(() => sceneTest.state().t > 0), over = () => page.waitForFunction(() => { const s = sceneTest.state(); return !s.on && s.map; }, null, { timeout: 180000 });
    const past = ms => page.waitForFunction(ms => { const s = sceneTest.state(); return s.t >= ms || !s.on; }, ms, { polling: 30, timeout: 180000 });

    const speech = name => page.waitForFunction(n => sceneTest.says()?.name === n, name, { timeout: 60000 }), read = () => page.evaluate(() => sceneTest.read()), freed = { 'bastion:freed': 1 }, door = { x: 15, y: 27, dir: 'down' };
    const camp = await page.evaluate(() => { AVWorld.overworld(); return { map: 'world', x: AVBastion.CAGE.x - 1, y: AVBastion.CAGE.y + 1 }; }); let s;
    if (part('rest')) {
      await start({ level: 30, won: 4, at: door }); await page.waitForTimeout(1800); s = await state(); assert.deepEqual([s.on, s.there, s.key], [false, false, false], 'nothing happens until Gorran is beaten, at any level');
      await start({ won: 4, at: camp }); await page.waitForTimeout(1800); assert.equal(await page.evaluate(() => sceneTest.says()), null); assert.deepEqual(await page.evaluate(() => sceneTest.caged()), [true, true], 'he is in the cage');
      await start({ at: camp }); await speech('Boggrin'); assert.match((await page.evaluate(() => sceneTest.says())).lines[0], /That was you/); if (SHOTS) { await page.waitForTimeout(900); await page.screenshot({ path: path.join(SHOTS, 'cage.png') }); }
      await read(); assert.deepEqual(await page.evaluate(() => sceneTest.caged()), [false, false], 'the cage is empty and gone'); assert.deepEqual(await page.evaluate(() => [sceneTest.party().length, sceneTest.follow()]), [2, 'bastion'], 'he walks along, and the way home is followed');
      await page.evaluate(() => sceneTest.again()); await page.waitForTimeout(1500); assert.equal(await page.evaluate(() => sceneTest.says()), null, 'said once'); assert.equal(await page.evaluate(() => sceneTest.party().length), 2);
      await start({}); await speech('Boggrin'); assert.match((await page.evaluate(() => sceneTest.says())).lines[0], /catch you up/, 'a save that beat Gorran long ago meets him in town'); await read();
      console.log('ok    Gorran, the cage, and Boggrin walks along');
    }
    if (part('film')) {
      await page.setViewportSize({ width: 844, height: 390 }); await start({ keys: freed }); await page.waitForTimeout(1500); assert.equal(await page.evaluate(() => sceneTest.says()), null, 'the middle of town is not the door');
      await start({ keys: freed, at: door }); const before = await state(); await page.evaluate(() => sceneTest.mark()); await speech('Boggrin'); await read(); await begun(); s = await state(); assert(s.on && s.key, 'it plays, and it is saved'); await past(4600); if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'film_1.png') }); assert((await state()).cord > 0.8, 'the cord lights up first');
      assert.equal(s.view, 'centered', 'drawn in 3D'); assert.equal(s.people, 11, 'Boggrin and the hero are in the crowd');
      assert.deepEqual(await page.evaluate(() => [document.querySelectorAll('canvas.x3d').length, !!kept.ex.host.closest('.cine'), kept.ex.npcs.some(n => n.name === 'Boggrin')]), [1, true, true], 'it plays in the town that was already there, with Boggrin brought in as a guest');
      for (const [n, ms] of [['2', 5200], ['3', 8400], ['5', 12500], ['8', 18000]]) {
        await past(ms); s = await state(); if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `film_${n}.png`) });
        if (n === '3') { assert.equal(s.crowd, s.people, 'everybody has gathered'); assert.match(s.cap, /Guard Holt/); }
        if (n === '5') assert(Math.abs(await page.evaluate(() => kept.ex.p.px) - 18) < 1.5, 'the hero steps back from the rift, and stays in the crowd');
        if (n === '5') assert(s.rift > 0.9 && !s.portal, 'the rift is open before the portal');
        if (n === '5' || n === '8') assert.deepEqual(await page.evaluate(() => { const ex = kept.ex; return [ex.party.length, ex.party.filter(f => f.px !== ex.p.px || f.py !== ex.p.py).length, ex.npcs.filter(n => n.name === 'Boggrin').length]; }), [2, 0, 1], 'Boggrin is in the picture once: the one who walks behind the hero is not drawn apart from them');
        if (n === '8') { assert.equal(s.portal, 1, 'the portal stands'); assert(Math.abs(s.hero[0] - 18) < 1.5 && Math.abs(s.hero[1] - 28) < 1.5, `the hero stays by the arch: ${s.hero}`); assert.match(s.cap, /Boggrin/); }
      }
      await over(); s = await state(); assert.deepEqual([s.map, s.p], [before.map, before.p], 'back where they stood'); assert(s.banner.includes('The way to the Bastion is open'), s.banner); assert(s.there && s.solid, 'the portal is in the arch'); assert.equal(await page.evaluate(() => sceneTest.party().length), 2, 'Boggrin is still beside them');
      assert.deepEqual(await page.evaluate(() => sceneTest.kept()), { town: true, scene: true, sky: true, sun: true, people: true, guest: false, still: 0, shot: false, paused: false, home: true, hidden: 0, contexts: 1 }, 'the film used the town that was there and left it as it was');
      assert.deepEqual(s.saved, before.p, 'the save still has the hero where they stood');
      await speech('Boggrin'); assert.match((await page.evaluate(() => sceneTest.says())).lines[1], /know that cord/); assert.deepEqual(await page.evaluate(() => { const k = sceneTest.kept(); return [k.town, k.paused, k.home]; }), [true, false, true], 'and the story goes on in that same town: Boggrin speaks at once');
      await page.waitForTimeout(600); assert.equal(await page.locator('.cine').count(), 0); await page.evaluate(() => sceneTest.again()); await page.waitForTimeout(1600); assert.equal((await state()).on, false, 'it plays once');
      console.log('ok    the film: the crowd gathers, the rift opens, the portal stands, and the hero is back where they were');
    }
    if (part('meet')) { // what follows the film: he knows the cord, and takes the hero in to Domminus
      const shot = n => SHOTS ? page.screenshot({ path: path.join(SHOTS, n + '.png') }) : null, says = () => page.evaluate(() => sceneTest.says());
      await start({ keys: { ...freed, 'beat:rift': 1 }, at: door }); await speech('Boggrin'); assert.match((await says()).lines[1], /know that cord/); await page.waitForTimeout(700); await shot('stops'); await read(); await speech(''); await read(); await speech('Boggrin'); await read();
      await page.waitForFunction(() => __AVX?.map.id === 'bastion:hall'); assert.equal(await page.evaluate(() => __AVX.npcs.some(n => n.name === 'Boggrin')), false, 'he is walking with the party'); await page.waitForTimeout(2600); assert.equal(await says(), null, 'nobody else speaks on the way in'); await shot('inside');
      const said = []; await speech('Boggrin'); await page.waitForTimeout(900); await shot('meeting'); while (await says()) { said.push(await says()); await read(); await page.waitForTimeout(60); }
      assert.deepEqual(said.map(d => d.name), ['Boggrin', 'Domminus', 'Boggrin', 'Domminus', 'Boggrin', 'Domminus', 'Boggrin']); assert.equal(await page.evaluate(() => sceneTest.party().length), 1);
      await page.waitForFunction(() => { const n = __AVX.npcs.find(n => n.name === 'Boggrin'); return n.x === n.home.x && n.y === n.home.y; }, null, { timeout: 60000 }); assert.equal(await says(), null, 'and he is back at his forge');
      await page.evaluate(() => __AVX.walkTo(21, 15)); await speech('Xia'); await page.waitForTimeout(700); await shot('chair'); await read(); await page.waitForTimeout(800); assert.equal(await says(), null, 'said once');
      console.log('ok    Boggrin knows the cord, Domminus is met, and the empty chair is next');
    }
    await page.setViewportSize({ width: 390, height: 844 });
    if (part('rest')) {
      for (const [how, skip] of [['button', () => page.locator('.cine > .xskip').click()], ['Escape', () => page.keyboard.press('Escape')]]) {
        await start({ keys: freed, at: door }); await speech('Boggrin'); await read(); await begun(); await skip(); await over(); s = await state(); assert(s.there && s.solid && s.key, `${how} skips to the end`);
      }
      // a phone short of memory takes the graphics away in the middle: the film still ends, in 2D, and 3D is back when they are
      await start({ keys: freed, at: door }); await speech('Boggrin'); await read(); await begun(); await page.evaluate(() => { window.gone = document.querySelector('.cine canvas.x3d').getContext('webgl2').getExtension('WEBGL_lose_context'); gone.loseContext(); });
      await page.waitForTimeout(400); await page.locator('.cine > .xskip').click(); await over(); s = await state(); await page.waitForTimeout(900);
      assert(s.there && s.solid, 'graphics lost: the portal stands'); assert.equal(await page.locator('.cine').count(), 0, 'graphics lost: no black screen is left');
      await page.evaluate(() => gone.restoreContext()); await page.waitForFunction(() => __AVX.v3?.active && __AVX.v3.modelRifts.length > 0);
      await start({ keys: freed, at: door }); await speech('Boggrin'); await read(); await begun(); await page.evaluate(() => sceneTest.leave()); await page.waitForTimeout(900);
      assert.deepEqual([await page.locator('.cine').count(), (await state()).map], [0, undefined], 'another screen ends it');
      await start({ keys: freed, at: door, cutscenes: 'off' }); await speech('Boggrin'); await read(); await speech(''); assert.match((await page.evaluate(() => sceneTest.says())).lines[0], /red cord on your wrist starts to glow/); await read(); s = await state(); assert.deepEqual([s.on, s.there, s.solid, s.key], [false, true, true, true], 'cutscenes off: told in words');
      await start({ won: 0, keys: { 'wq-seen:Naruto': 1 } }); await page.waitForTimeout(1600); s = await state(); assert.deepEqual([s.on, s.there, s.solid, s.key], [false, true, true, true], 'an older save that has been through already keeps its portal');
    }
    assert.deepEqual(errors, []); console.log('Portal cinematic passed.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
