#!/usr/bin/env node
// Level-up growth choice: roster fighters start on Manual, and every level-up opens the Growth picker once.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs');
const path = require('node:path');
(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/js/game.js*', async route => {
      const source = fs.readFileSync(path.join(__dirname, '..', 'js', 'game.js'), 'utf8');
      const hook = `  window.__t = {
        start() { S = newState(E.createCharacter({ name: 'Hero', cls: 'FIGHTER', element: 'FIRE', isHero: true, universe: 'Naruto' })); hub('party'); },
        level(n) { for (let i = 0; i < n; i++) E.trainLevel(S.roster[0]); hub('party'); },
        hero() { return JSON.parse(JSON.stringify(S.roster[0].growth)); },
      }; titleScreen();
    })();`;
      const body = source.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, hook);
      if (body === source) throw Error('Test hook not installed');
      await route.fulfill({ contentType: 'text/javascript', body });
    });
    await page.goto(process.env.GAME_URL || 'http://127.0.0.1:8765', { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => window.__t.start());
    await page.waitForTimeout(100);
    if (await page.locator('.growth').count()) throw Error('Prompted before any level-up');
    if ((await page.evaluate(() => window.__t.hero())).plan !== 'manual') throw Error('Hero not on Manual');
    await page.evaluate(() => window.__t.level(2));
    await page.locator('.growth .gr-msg', { hasText: 'Level up' }).waitFor();
    if ((await page.locator('.gr-free b').textContent()) !== '2') throw Error('Expected 2 free points');
    await page.locator('[data-grow="atk|1"]').click();
    await page.locator('[data-grow="spd|1"]').click();
    await page.locator('#gr-done').click();
    await page.waitForTimeout(100);
    if (await page.locator('.growth').count()) throw Error('Prompted again for the same level');
    const g = await page.evaluate(() => window.__t.hero());
    if (g.pts.atk !== 1 || g.pts.spd !== 1) throw Error(`Wrong points: ${JSON.stringify(g.pts)}`);
    await page.evaluate(() => window.__t.level(1));
    await page.locator('.growth .gr-msg', { hasText: 'Level up' }).waitFor();
    if (errors.length) throw Error(`Page errors: ${errors.join('; ')}`);
    console.log(JSON.stringify({ ok: true, pts: g.pts }));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
