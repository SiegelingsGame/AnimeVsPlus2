#!/usr/bin/env node
/* Auto battle's own camera: turning auto on swaps to Action, taking control brings the player's camera back, a camera picked during
 * auto battle is remembered for auto battle only, and a switch made mid-action waits for the next turn.
 * Serve the folder first: python3 -m http.server 8765. SHOT=file.png saves a picture of the Action camera on auto. */
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765/';
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH });
  try {
    const page = await browser.newPage({ viewport: { width: 900, height: 600 } }), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
    await page.route('**/js/game.js*', route => {
      const src = fs.readFileSync(path.join(__dirname, '../js/game.js'), 'utf8');
      const body = src.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `  { const P = R.Battle3D.prototype, init = P.initialize; if (!${!!process.env.SHOT}) P.initialize = function (...a) { init.apply(this, a); this.renderer.render = () => {}; }; } // drawing in software is slow
      window.camTest = {
        fight(auto) {
          E.seed(3);
          S = newState(E.createCharacter({ name: 'Kaede', cls: 'SWORDSMAN', element: 'SWORD', level: 60, isHero: true }));
          Object.assign(S.settings, { cutscenes: 'off', auto, battleView: 'classic', speed: 4 }); S.wins = 3; S.world.map = 'world';
          const F = D.REGIONS[0].enemies;
          startBattle({ type: 'wild', biome: 'outskirts' }, { title: 'Test', level: 12, enemies: [F[1], F[2]].map(f => E.makeEnemy(f, 12, { hpMult: 9 })) });
        },
        state: () => ({ view: BT.view, turn: BT.B.turn, waiting: BT.waiting, auto: S.settings.auto, manual: S.settings.battleView, own: S.settings.autoView, label: document.querySelector('#viewbtn small').textContent }),
      };\n})();`);
      assert.notEqual(body, src); return route.fulfill({ contentType: 'text/javascript', body });
    });
    await page.clock.install(); await page.goto(URL); await page.waitForFunction(() => window.camTest);
    const state = () => page.evaluate(() => camTest.state()), press = id => page.evaluate(i => document.getElementById(i).click(), id);
    const until = async (test, arg) => { for (let i = 0; i < 900; i++) { if (await page.evaluate(test, arg)) return; await page.clock.runFor(100); } throw new Error('never happened: ' + test); };
    const waiting = () => until(() => camTest.state().waiting);

    await page.evaluate(() => camTest.fight(false)); await waiting();
    let s = await state(); assert.equal(s.view, 'classic'); const turn = s.turn;
    await press('auto'); s = await state();
    assert.equal(s.view, 'action', 'auto battle swaps to Action'); assert.equal(s.label, 'Action'); assert.equal(s.manual, 'classic', 'the player’s camera is kept');
    await until(t => camTest.state().turn > t + 1, turn); // the fight goes on
    if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT });
    await press('autochip'); s = await state();
    assert.equal(s.auto, false); assert.equal(s.view, 'action', 'mid-action the switch waits');
    await waiting(); assert.equal((await state()).view, 'classic', 'taking control brings the camera back');

    await press('auto'); await press('viewbtn'); s = await state();
    assert.deepEqual([s.view, s.own, s.manual], ['classic', 'classic', 'classic'], 'a camera picked on auto is saved for auto');
    await press('viewbtn'); s = await state(); assert.deepEqual([s.view, s.own, s.manual], ['vs', 'vs', 'classic']);

    await page.evaluate(() => camTest.fight(true)); s = await state();
    assert.equal(s.view, 'action', 'a battle that starts on auto starts on Action');
    assert.deepEqual(errors, []);
    console.log('Auto battle camera: swaps to Action, gives the player’s camera back, remembers its own.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
