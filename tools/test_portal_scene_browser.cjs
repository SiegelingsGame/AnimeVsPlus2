#!/usr/bin/env node
// Serve the repo with python3 -m http.server 8765 first.
// At level 6 the Universe Portal forms in Willowmere in a scene of its own: once, skippable, in 2D, 3D and first person.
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
        start({ level = 6, view = '2d', cutscenes = 'all', keys = {}, at = {} }) {
          E.seed(1); S = newState(E.createCharacter({ name: 'Nara', cls: 'FIGHTER', element: 'FIRE', isHero: true }));
          S.roster[0].level = level; S.settings.viewMode = view; S.settings.cutscenes = cutscenes; unlockChick(S); S.ws.keys = { 'beat:arrive:0': 1, ...keys };
          S.world = { map: 'town:0', x: 16, y: 20, dir: 'up', ...at }; save(); enterWorld(true);
        },
        again: () => enterWorld(true), arriveFrom: id => { VIEW.load(id, null, null, 'down', true); VIEW.load('town:0', 20, 14, 'down', false); },
        state: () => { const ex = VIEW, f = ex.forming; return { on: !!f, t: f?.t, still: !!f?.still, said: ex.dialog?.name || null, there: ex.objs.some(o => o.act === 'universePortal'), solid: ex.blocked(20, 13), paused: ex.paused,
          key: !!load().ws.keys['beat:portal'], hud: getComputedStyle(document.querySelector('.xmenu')).visibility, p: [ex.p.x, ex.p.y], tear: !!ex.v3?.tear, cover: !!document.querySelector('.xscene') }; },
      };\n})();`);
      assert.notEqual(body, source, 'fixture installed'); return route.fulfill({ contentType: 'text/javascript', body });
    });
    await page.goto(URL, { waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => window.sceneTest);
    const state = () => page.evaluate(() => sceneTest.state()), start = o => page.evaluate(o => sceneTest.start(o), o);
    const begun = () => page.waitForFunction(() => sceneTest.state().on), shot = async name => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `scene_${name}.png`) }); };
    const past = ms => page.waitForFunction(ms => { const s = sceneTest.state(); return s.t >= ms || s.still; }, ms, { polling: 30 });
    const talk = async () => { for (let i = 0; i < 12 && (await state()).said; i++) { await page.locator('.xdialog').click({ position: { x: 40, y: 30 } }); await page.waitForTimeout(60); } };

    await start({ level: 5 }); await page.waitForTimeout(1800);
    assert.deepEqual((({ on, there, key }) => ({ on, there, key }))(await state()), { on: false, there: false, key: false }, 'nothing happens at level 5');

    for (const view of ['2d', 'centered', 'first']) {
      const early = await page.evaluate(view => { sceneTest.start({ view }); const there = sceneTest.state().there, p = __AVX.p;
        if (view === 'centered') { p.x = p.px = 20; p.y = p.py = 13; } return there; }, view);   // one of them stands right where it opens
      assert.equal(early, false, `${view}: not there before the scene`);
      await begun(); let s = await state();
      assert(s.paused && s.key && s.hud === 'hidden' && s.cover, `${view}: the player waits, the controls are away, and it is saved`);
      if (view === 'centered') assert.deepEqual(s.p, [20, 14], 'nobody stands inside it');
      for (const [name, ms] of [['gather', 3000], ['open', 4350], ['done', 5700]]) { await past(ms); await shot(`${view}_${name}`); }
      await page.waitForFunction(() => sceneTest.state().said === 'Guard Holt'); s = await state();
      assert(s.there && s.solid && s.still && !s.cover, `${view}: it stands there when Holt speaks`);
      await page.waitForTimeout(900); await shot(`${view}_talk`); await talk(); await page.waitForTimeout(300); s = await state();
      assert.deepEqual([s.on, s.paused, s.hud, s.tear, s.there], [false, false, 'visible', false, true], `${view}: the player is back in control`); await shot(`${view}_after`);
      await page.evaluate(() => sceneTest.again()); await page.waitForTimeout(1600); s = await state();
      assert.deepEqual([s.on, s.there], [false, true], `${view}: it plays once`);
      console.log(`ok    ${view}: the portal forms, Holt speaks, and it plays once`);
    }

    // a tap, the Skip button and a key all jump to the end
    for (const [how, skip] of [['tap', () => page.locator('.xscene').click({ position: { x: 60, y: 300 } })], ['button', () => page.locator('.xscene .xskip').click()], ['Escape', () => page.keyboard.press('Escape')]]) {
      await start({}); await begun(); await skip(); const s = await state();
      assert(s.there && s.solid && s.said === 'Guard Holt' && !s.cover && !s.paused, `${how} skips`);
      await page.locator('.xdialog .xskip').click(); assert.equal((await state()).on, false, `${how}: Holt can be skipped too`);
    }
    // without the scene it is simply there
    for (const [why, o] of [['cutscenes off', { cutscenes: 'off' }], ['been through it already', { keys: { 'wq-seen:Naruto': 1 } }]]) {
      await start(o); await page.waitForTimeout(1600); const s = await state(); assert.deepEqual([s.on, s.there, s.solid, s.key], [false, true, true, true], why);
    }
    assert.deepEqual(errors, []); console.log('Portal scene passed: skippable by tap, button and key, and quiet when it should be.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
