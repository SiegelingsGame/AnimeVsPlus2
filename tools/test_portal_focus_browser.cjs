#!/usr/bin/env node
// Serve the repo with python3 -m http.server 8765 first.
// The Universe Rift must not focus its <select> on open: on iOS that pops the native picker before the player taps.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, devices } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765';

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH });
  const errors = [];
  try {
    const page = await browser.newPage({ ...devices['iPhone 13'] });
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
    await page.route('**/js/game.js*', route => {
      const source = fs.readFileSync(path.join(__dirname, '..', 'js', 'game.js'), 'utf8');
      const body = source.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `  window.portalFixture = () => {
        E.seed(1);
        S = newState(E.createCharacter({ name: 'Portal', cls: 'FIGHTER', element: 'FIRE', isHero: true, universe: 'Naruto' }));
        S.roster[0].level = 25; S.ws.keys['beat:rift'] = 1;
        universePortal({ map: { id: 'town:0' } });
      };
      })();`);
      assert.notEqual(body, source, 'Portal fixture installed');
      return route.fulfill({ contentType: 'text/javascript', body });
    });
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.portalFixture);
    await page.evaluate(() => portalFixture());
    const select = page.locator('#portal-universe');
    await select.waitFor();
    assert.equal(await page.evaluate(() => document.activeElement?.id), 'portal-title', 'Opening focuses the title, not the universe picker');
    await select.tap();
    assert.equal(await page.evaluate(() => document.activeElement?.id), 'portal-universe', 'A tap focuses the picker');
    const other = await select.evaluate(s => [...s.options].find(o => o.value !== s.value).value);
    await select.selectOption(other);
    assert.equal(await select.inputValue(), other, 'Choosing a universe still works');
    if (process.env.PORTAL_SCREENSHOT) await page.screenshot({ path: process.env.PORTAL_SCREENSHOT });
    assert.deepEqual(errors, []);
    console.log('Universe Rift focus check passed: no picker on open, tap opens it, selection works.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
