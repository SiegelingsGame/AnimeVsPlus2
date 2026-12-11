#!/usr/bin/env node
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs');
const path = require('node:path');
(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    // The install-as-app guide opens over phone browser tabs and would catch the taps below;
    // dismiss it as the other phone tests do (test_install_guide_browser.cjs covers the guide itself).
    await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
    await page.route('**/js/game.js*', async route => {
      const source = fs.readFileSync(path.join(__dirname, '..', 'js', 'game.js'), 'utf8');
      const hook = `  window.__testResult = () => {
        S = newState(E.createCharacter({ name: 'Hero', cls: 'FIGHTER', element: 'FIRE', isHero: true, universe: 'Naruto' }));
        const hero = E.makeUnit(S.roster[0], 'party'), foe = E.makeEnemy(D.REGIONS[0].enemies[0], 1);
        const B = E.newBattle([hero], [foe]); B.winner = 'party'; B.over = true; B.turn = 3;
        BT = { B, spec: { type: 'stage', ri: 0, si: 0 }, enc: { title: 'Road Ambush', enemies: [foe], level: 1 }, ended: false, timer: null };
        endBattle();
      }; titleScreen();
    })();`;
      const body = source.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, hook);
      if (body === source) throw Error('Result hook not installed');
      await route.fulfill({ contentType: 'text/javascript', body });
    });
    await page.goto(process.env.GAME_URL || 'http://127.0.0.1:8765', { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => window.__testResult());
    await page.locator('[data-result-page="Battle results"]').waitFor();
    await page.locator('#result-next').click();
    await page.locator('[data-result-page="Party XP"] [role="progressbar"]').waitFor();
    await page.locator('#result-next').click();
    if (await page.locator('#x').count()) throw Error('Continue appeared before choosing');
    const choices = JSON.parse(await page.locator('#result-choice').getAttribute('data-choice-options'));
    if (choices.join(',') !== 'ATK,RAGE') throw Error(`Wrong choices: ${choices}`);
    const before = await page.locator('.level-choice-caption').textContent();
    await page.locator('[data-choice-offset="1"]').click();
    const selected = await page.locator('.level-choice-selected').getAttribute('data-choice');
    if (await page.locator('.level-choice-caption').textContent() === before) throw Error('Preview caption did not change');
    const file = path.join(__dirname, '..', 'output', 'enhancer-results.png');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    if (!process.env.SKIP_SCREENSHOT) await page.screenshot({ path: file, timeout: 20000 });
    await page.evaluate(() => document.querySelector('#confirm-path').click());
    const chosen = await page.evaluate(() => { const c = JSON.parse(localStorage.getItem('animevs_adventure_save_v1')).roster[0]; return c.moves.find(m => m.id === c.equipped.enhancer)?.type; });
    if (chosen !== selected) throw Error(`Wrong saved enhancer: ${chosen}`);
    await page.locator('[data-result-page="Summary"]').waitFor();
    if (!await page.locator('#x').isEnabled()) throw Error('Continue stayed disabled');
    if (errors.length) throw Error(`Page errors: ${errors.join('; ')}`);
    fs.writeFileSync(path.join(__dirname, '..', 'output', 'enhancer-results-test.json'), JSON.stringify({ choices, chosen, errors }));
    console.log(JSON.stringify({ choices, chosen, screenshot: file }));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
