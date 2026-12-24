#!/usr/bin/env node
/**
 * Hidden fighters in the browser: a fresh profile shows only the flagged fighters of a universe plus a "to find"
 * count; meeting one in battle stores it in the profile's found list and makes it selectable after a reload.
 *
 *   python3 -m http.server 8765 &   node tools/test_card_discovery_browser.cjs
 */
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs');
const path = require('node:path');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765';

const problems = [];
const check = (ok, message) => { if (!ok) problems.push(message); };

(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/js/game.js*', async route => {
      const source = fs.readFileSync(path.join(__dirname, '..', 'js', 'game.js'), 'utf8');
      const hook = `  window.__testFind = card => {
        S = newState(E.createCharacter({ name: 'Hero', cls: 'FIGHTER', element: 'FIRE', isHero: true, universe: 'Naruto' }));
        const foe = E.makeEnemy({ card }, 5);
        startBattle({ type: 'stage', ri: 0, si: 0 }, { title: 'Test', enemies: [foe], level: 5 });
        return JSON.parse(localStorage.getItem('animevs_profile_v1')).found;
      }; titleScreen();
    })();`;
      const body = source.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, hook);
      if (body === source) throw Error('Discovery hook not installed');
      await route.fulfill({ contentType: 'text/javascript', body });
    });

    const openPicker = async () => {
      await page.goto(URL, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => window.__testFind);
      await page.evaluate(() => { window.AVIntro = null; });
      await page.click('[data-m="new"]'); await page.click('#premade-path');
      await page.waitForSelector('[data-preset-uni="Chainsawman"]');
      // the count is a pill and the rest a small line on the tile now, so read the whole sentence from its label
      return page.evaluate(() => document.querySelector('[data-preset-uni="Chainsawman"]').getAttribute('aria-label'));
    };
    const fighters = async () => {
      await page.click('[data-preset-uni="Chainsawman"]');
      await page.waitForSelector('#premade-arena');
      const names = [];
      for (let i = 0; i < 40; i++) {
        const name = await page.evaluate(() => document.querySelector('.studio-detail-title h2')?.textContent || '');
        const found = await page.evaluate(() => !!document.querySelector('.premade-tags .tag[title*="Hidden until"]'));
        if (names.some(n => n.name === name)) break;
        names.push({ name, found });
        await page.click('#choice-next');
      }
      return names;
    };

    // 1. A fresh profile: four fighters, the rest still to find.
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => localStorage.clear());
    const before = await openPicker();
    check(/^Chainsaw Man, 4 fighters, 22 to find$/.test(before), `fresh Chainsaw Man note is "Chainsaw Man, 4 fighters, 22 to find", got "${before}"`);
    const list = await fighters();
    check(list.length === 4 && !list.some(n => n.name === 'Denji'), `fresh picker lists 4 fighters without Denji: ${list.map(n => n.name)}`);

    // 2. Meeting a hidden fighter stores it in the profile.
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.__testFind);
    const stored = await page.evaluate(() => window.__testFind('Denji'));
    check(JSON.stringify(stored) === JSON.stringify(['Chainsawman|Denji']), `profile stores the found fighter: ${JSON.stringify(stored)}`);
    await page.waitForSelector('.toast');
    const toastText = await page.evaluate(() => document.querySelector('.toast').textContent);
    check(/Denji/.test(toastText) && /selectable/.test(toastText), `a toast announces the find: "${toastText}"`);
    const again = await page.evaluate(() => window.__testFind('Denji'));
    check(again.length === 1, 'meeting the same fighter twice stores it once');
    const boss = await page.evaluate(() => window.__testFind('Makima'));
    check(!boss.includes('Chainsawman|Makima'), 'a boss card is never stored');

    // 3. After a reload the fighter is selectable and marked as found.
    const after = await openPicker();
    check(/^Chainsaw Man, 5 fighters, 21 to find$/.test(after), `Chainsaw Man note after the find is "Chainsaw Man, 5 fighters, 21 to find", got "${after}"`);
    const listAfter = await fighters();
    const denji = listAfter.find(n => n.name === 'Denji');
    check(listAfter.length === 5 && denji && denji.found, `Denji is selectable and tagged Found: ${JSON.stringify(listAfter)}`);

    if (errors.length) problems.push(`page errors: ${errors.join('; ')}`);
    if (problems.length) { console.error('Card discovery browser check FAILED:\n  ' + problems.join('\n  ')); process.exitCode = 1; }
    else console.log('Card discovery browser check passed: counts, the found toast, the stored profile and the picker after a reload.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
