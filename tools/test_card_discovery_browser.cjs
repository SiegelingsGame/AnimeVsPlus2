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
      await page.evaluate(() => { window.AVIntro = null; AVData.PREMADES.source = 'cards'; }); // this test is about the old cast's picker: AVData.PREMADES.source 'cards'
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
    // The original roster: the universe reads as its chapter and Denji by his new name. The ids ('Chainsawman', 'Denji') stay.
    const [chapter, denjiName] = await page.evaluate(() => [AVData.universeName('Chainsawman'), AVEngine.cardName('Denji', 'Chainsawman')]);
    check(chapter === 'Pardon' && denjiName !== 'Denji', `Chainsawman reads as Pardon and Denji is renamed: ${chapter}, ${denjiName}`);
    check(before === `${chapter}, 4 fighters, 22 to find`, `fresh note is "${chapter}, 4 fighters, 22 to find", got "${before}"`);
    const list = await fighters();
    check(list.length === 4 && !list.some(n => n.name === denjiName || n.name === 'Denji'), `fresh picker lists 4 fighters without ${denjiName}: ${list.map(n => n.name)}`);

    // 2. Meeting a hidden fighter stores it in the profile.
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.__testFind);
    // The toast lasts 2.6 s and a busy machine can miss it, so its text is recorded as it appears.
    await page.evaluate(() => { window.__toasts = []; new MutationObserver(list => { for (const m of list) for (const n of m.addedNodes) if (n.classList?.contains('toast')) window.__toasts.push(n.textContent); }).observe(document.body, { childList: true, subtree: true }); });
    const stored = await page.evaluate(() => window.__testFind('Denji'));
    check(JSON.stringify(stored) === JSON.stringify(['Chainsawman|Denji']), `profile stores the found fighter: ${JSON.stringify(stored)}`);
    await page.waitForFunction(() => window.__toasts.length);
    const toastText = await page.evaluate(() => window.__toasts[0]);
    check(toastText.includes(denjiName) && !/Denji/.test(toastText) && /selectable/.test(toastText), `a toast announces the find: "${toastText}"`);
    const again = await page.evaluate(() => window.__testFind('Denji'));
    check(again.length === 1, 'meeting the same fighter twice stores it once');
    const boss = await page.evaluate(() => window.__testFind('Makima'));
    check(!boss.includes('Chainsawman|Makima'), 'a boss card is never stored');

    // 3. After a reload the fighter is selectable and marked as found.
    await page.evaluate(() => localStorage.removeItem('animevs_adventure_save_v1')); // the test fight left a save, which turns New Game into Continue; the profile is kept
    const after = await openPicker();
    check(after === `${chapter}, 5 fighters, 21 to find`, `note after the find is "${chapter}, 5 fighters, 21 to find", got "${after}"`);
    const listAfter = await fighters();
    const denji = listAfter.find(n => n.name === denjiName);
    check(listAfter.length === 5 && denji && denji.found, `${denjiName} is selectable and tagged Found: ${JSON.stringify(listAfter)}`);

    if (errors.length) problems.push(`page errors: ${errors.join('; ')}`);
    if (problems.length) { console.error('Card discovery browser check FAILED:\n  ' + problems.join('\n  ')); process.exitCode = 1; }
    else console.log('Card discovery browser check passed: counts, the found toast, the stored profile and the picker after a reload.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
