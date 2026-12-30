#!/usr/bin/env node
/* After a battle: Skip, the quick setting, combat stats, before and after numbers, and spending growth points on the
 * summary. Serve the repo on port 8765 first. SHOTS=dir saves pictures. */
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../js/game.js'), 'utf8');
const body = source.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `
  window.win = (level, settings = {}, near = true) => {
    closeModal(); S = newState(E.createCharacter({ name: 'Hero', cls: 'HEALER', element: 'FIRE', isHero: true, level }));
    S.wins = 5; Object.assign(S.settings, { cutscenes: 'off' }, settings);
    const hero = S.roster[0]; hero.pendingChoices = []; hero.xp = near ? E.xpToNext(level) - 5 : 0;
    const u = E.makeUnit(hero, 'party'), foe = E.makeEnemy(D.REGIONS[0].enemies[0], 1), B = E.newBattle([u], [foe]);
    Object.assign(u.stats, { dealt: 1234, mended: 321, taken: 87 }); B.winner = 'party'; B.over = true; B.turn = 3;
    BT = { B, spec: { type: 'wild', ri: 0 }, enc: { title: 'Test', enemies: [foe], level: 1 }, ended: false, timer: null };
    endBattle();
  };
  window.hero = () => { const c = S.roster[0]; return { pts: { ...E.growthOf(c).pts }, free: E.growthFree(c), asked: E.growthOf(c).askedLv, level: c.level, atk: E.charStats(c).atk }; };
  titleScreen();
})();`);
assert.notEqual(body, source, 'hook installed');
(async () => {
  const browser = await chromium.launch();
  try {
    await Promise.all([[390, 844], [375, 667], [844, 390], [1280, 800]].map(async ([width, height]) => {
      const page = await browser.newPage({ viewport: { width, height } }), errors = [], at = `${width}x${height}`;
      page.on('pageerror', e => errors.push(e.message));
      await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
      await page.route('**/js/game.js*', r => r.fulfill({ contentType: 'text/javascript', body }));
      await page.goto(process.env.GAME_URL || 'http://127.0.0.1:8765', { waitUntil: 'domcontentloaded' });
      const stage = name => page.waitForSelector(`[data-result-page="${name}"]`);
      const shot = async name => { if (process.env.SHOTS) { await page.waitForTimeout(700); await page.screenshot({ path: path.join(process.env.SHOTS, `${at}_${name}.png`) }); } };
      const fits = async what => { const [h, H, w, W] = await page.$eval(".result-page", e => [e.scrollHeight, e.clientHeight, e.scrollWidth, e.clientWidth]); assert.ok(h <= H + 1 && w <= W + 1, `${at}: ${what} fits (${h} in ${H}, ${w} in ${W})`); };

      // Skip goes to the summary, which opens on the level-up page.
      await page.evaluate(() => win(6)); await stage('Battle results'); await page.click('#result-skip'); await stage('Summary');
      const start = await page.evaluate(() => hero());
      assert.equal(start.level, 7); assert.ok(start.free > 0, 'a new fighter’s points wait'); assert.equal(start.asked, 7, 'the party menu will not ask again');
      assert.match(await page.textContent('.result-grow'), /Lv 6 → 7/);
      await page.click('[data-result-grow="atk"]');
      const spent = await page.evaluate(() => hero());
      assert.equal(spent.free, start.free - 1); assert.ok(spent.atk > start.atk);
      assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('animevs_adventure_save_v1')).roster[0].growth.pts.atk), spent.pts.atk, 'saved at once');
      await fits('level up'); await shot('levelup');
      await page.click('#result-grow-undo'); assert.deepEqual(await page.evaluate(() => hero()), start);
      await page.click('[data-summary-group="Battle"]');
      assert.deepEqual(await page.$$eval('.result-fight td b', els => els.map(e => e.textContent)), ['1,234', '321', '87']);
      await fits('battle stats'); await shot('stats');

      // A move choice still stops a skip; the summary follows once it is made.
      await page.evaluate(() => win(2)); await stage('Battle results'); await page.click('#result-skip'); await stage('Level rewards');
      await page.waitForSelector('#confirm-path'); assert.equal(await page.$('#result-skip'), null);
      await page.evaluate(() => document.querySelector('#confirm-path').click()); await stage('Summary');

      // The quick setting starts on the summary; without it the report starts at the beginning.
      await page.evaluate(() => win(6, { results: 'quick' }, false)); await stage('Summary');
      await page.evaluate(() => win(6, {}, false)); await stage('Battle results');
      assert.deepEqual(errors, [], at); await page.close();
    }));
    console.log('battle summary OK');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
