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
    await page.route('**/js/game.js', async route => {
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
    await page.locator('#result-choice').waitFor();
    if (!await page.locator('#x').isDisabled()) throw Error('Continue was enabled before choosing');
    const choices = await page.locator('#result-choice [data-choice]').evaluateAll(nodes => nodes.map(n => n.dataset.choice));
    if (choices.join(',') !== 'PHYSICAL,RECKLESS,SWORD') throw Error(`Wrong choices: ${choices}`);
    await page.locator('[data-choice="RECKLESS"]').click();
    if (!await page.locator('.level-choice-caption').textContent().then(s => s.includes('Vanguard'))) throw Error('Preview caption did not change');
    const file = path.join(__dirname, '..', 'output', 'subclass-results.png');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    if (!process.env.SKIP_SCREENSHOT) await page.screenshot({ path: file, timeout: 20000 });
    await page.evaluate(() => document.querySelector('#confirm-path').click());
    const chosen = await page.evaluate(() => { const c = JSON.parse(localStorage.getItem('animevs_adventure_save_v1')).roster[0]; return { subclass: c.subclass, sprite: c.sprite, special: c.moves.find(m => m.id === c.equipped.special)?.element }; });
    if (chosen.subclass?.name !== 'Vanguard' || chosen.sprite !== 'sc_vanguard' || chosen.special !== 'RECKLESS') throw Error(`Wrong saved choice: ${JSON.stringify(chosen)}`);
    if (await page.locator('#x').isDisabled()) throw Error('Continue stayed disabled');
    if (errors.length) throw Error(`Page errors: ${errors.join('; ')}`);
    fs.writeFileSync(path.join(__dirname, '..', 'output', 'subclass-results-test.json'), JSON.stringify({ choices, chosen, errors }));
    console.log(JSON.stringify({ choices, chosen, screenshot: file }));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
