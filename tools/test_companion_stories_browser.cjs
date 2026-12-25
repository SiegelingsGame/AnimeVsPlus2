/* Serve on port 8765. Seed the final quest objective and a Boar Den victory,
 * then use the real quest, report, companion and Party controls. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--disable-webgl'] });
  try {
    for (const [width, height] of [[390, 844], [375, 667], [667, 375], [320, 568]]) {
      const page = await browser.newPage({ viewport: { width, height }, isMobile: true, hasTouch: true });
      const errors = [];
      page.on('pageerror', e => { errors.push(e.message); console.error(e.message); });
      page.setDefaultTimeout(6000);
      await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
      await page.route('**/js/game.js*', route => {
        const source = fs.readFileSync(path.join(__dirname, '../js/game.js'), 'utf8');
        const body = source.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `  window.cardTest = {
          start() {
            S = newState(E.createCharacter({ name: 'Nara', cls: 'FIGHTER', element: 'FIRE', isHero: true, level: 10 }));
            S.settings.viewMode = '2d'; S.settings.cutscenes = 'off';
            S.world = { map: 'town:0', ...WD.getMap('town:0').spawn, dir: 'up' };
            S.quests['a-place-on-the-team'] = { visited: [0], done: false };
            enterWorld(true);
          },
          report() {
            const id = 'a-place-on-the-team';
            discussQuest(WQ.givers.tracker, VIEW, id, WQ.quests[id]);
          },
          win() {
            const spec = { type:'stage', ri: 0, si: D.REGIONS[0].stages.findIndex(s => s.recruit === 'kaede') };
            const enc = buildEncounter(spec);
            const B = E.newBattle(partyChars().map(c => E.makeUnit(c, 'party')), enc.enemies);
            B.winner = 'party'; B.over = true; BT = { B, spec, enc }; endBattle();
          },
          remaining() {
            for (const id of Object.keys(D.RECRUITS)) grantRecruit(id);
            UB.remember(S, 'origin'); UB.remember(S, 'summon');
            save(); this.reload();
          },
          reload() { S = migrate(JSON.parse(localStorage.getItem(SAVE_KEY))); enterWorld(true); },
          state: () => S,
          party() { UI.partyView = 'list'; hub('party'); }
        }; titleScreen();\n})();`);
        assert.notEqual(body, source);
        return route.fulfill({ contentType: 'text/javascript', body });
      });
      await page.goto(process.env.GAME_URL || 'http://127.0.0.1:8765');
      await page.waitForFunction(() => window.cardTest && document.querySelector('.landing'));
      const stories = await page.evaluate(() => AVCompanionStories.stories);
      const recruits = await page.evaluate(() => AVData.RECRUITS);
      assert.deepEqual(Object.keys(stories).sort(), Object.keys(recruits).sort());
      const shot = async name => {
        if (width === 390 && process.env.SHOTS) await page.screenshot({ path: path.join(process.env.SHOTS, `companion_${name}.png`), animations: 'disabled' });
      };
      const card = async (id, replay = false) => {
        const story = stories[id];
        assert.equal(await page.innerText('.companion-card h2'), recruits[id].name);
        assert.equal(await page.textContent('.companion-card p'), story.intro);
        assert.equal(await page.locator('[data-ask]').count(), 2);
        const fit = async () => {
          const geometry = await page.locator('.companion-card').evaluate(p => {
            const r = p.getBoundingClientRect();
            return [p.scrollHeight - p.clientHeight, p.scrollWidth - p.clientWidth,
              [...p.querySelectorAll('button')].every(b => b.getBoundingClientRect().bottom <= r.bottom && b.getBoundingClientRect().right <= r.right),
              r.top >= 0 && r.bottom <= innerHeight, getComputedStyle(p.querySelector('.pxi')).backgroundImage !== 'none'];
          });
          assert(geometry[0] <= 1 && geometry[1] <= 1 && geometry.slice(2).every(Boolean), `${id} ${width}: ${geometry}`);
        };
        await fit();
        if (id === 'tessa' && !replay) await shot('tessa');
        for (const i of [1, 0]) {
          const button = page.locator(`[data-ask="${i}"]`);
          await button.click();
          assert.equal(await page.textContent('.companion-card p'), story.questions[i][1]);
          assert.equal(await button.getAttribute('aria-pressed'), 'true');
          await page.waitForFunction(() => {
            const button = document.querySelector('[data-ask][aria-pressed="true"]');
            return getComputedStyle(button).backgroundColor === 'rgb(123, 224, 168)'; // paper-arcade mint, even on hover
          });
          await fit();
          if (id === 'seren' && i === 1 && !replay) await shot('seren');
        }
        await page.click('[data-ask="0"]');
        assert.equal(await page.textContent('.companion-card p'), story.intro);
        if (replay) await page.keyboard.press('Escape');
        else await page.click('.story-done');
      };
      const read = () => page.evaluate(() => {
        for (let i = 0; i < 12 && __AVX.dialog; i++) {
          const d = __AVX.dialog; d.shown = d.lines[d.i].length; __AVX.tickDialog(0);
          if (d.choices && d.i === d.lines.length - 1) break;
          __AVX.advanceDialog();
        }
      });
      await page.evaluate(() => cardTest.start());
      await page.waitForFunction(() => !__AVX.switchingView && !__AVX.paused);
      await page.evaluate(() => cardTest.report());
      await read();
      await page.getByRole('button', { name: /Report back/ }).click();
      await read();
      await card('tessa');
      await page.evaluate(() => cardTest.win());
      for (let i = 0; i < 8 && await page.locator('#result-next').count(); i++) await page.click('#result-next');
      await page.click(width === 375 ? '.results-actions #menu2' : '.results-actions #x');
      await card('kaede');
      if (width === 375) assert.equal(await page.locator('.hub-shell').count(), 1);
      await page.evaluate(() => cardTest.remaining());
      for (const id of Object.keys(recruits).filter(id => !['tessa', 'kaede'].includes(id))) await card(id);
      assert.equal(await page.locator('.story-next').count(), 1, 'pending Unbound moment follows introductions');
      await page.click('.story-skip');
      await page.evaluate(() => cardTest.reload());
      assert.equal(await page.locator('.story-panel').count(), 0, 'existing roster opens quietly');
      if (height > width) {
        await page.evaluate(() => cardTest.party());
        const state = await page.evaluate(() => cardTest.state());
        assert.equal(state.recruited.length, Object.keys(recruits).length);
        const member = id => state.roster.find(c => c.recruitId === id).id;
        await page.click(`[data-open-char="${member('tessa')}"]`);
        await page.click('.companion-talk');
        await card('tessa', true);
        assert(await page.evaluate(() => document.activeElement.matches('.companion-talk')));
        await page.click('.party-back');
        await page.click('#bench-open');
        await page.click(`[data-view="${member('seren')}"]`);
        await page.click('.companion-talk');
        await card('seren', true);
        const after = await page.evaluate(() => cardTest.state());
        for (const key of ['party', 'quests', 'gold', 'recruited']) assert.deepEqual(after[key], state[key]);
      }
      assert.deepEqual(errors, []);
      console.log(`${width}×${height}: all introductions, replies and story handoff passed`);
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
