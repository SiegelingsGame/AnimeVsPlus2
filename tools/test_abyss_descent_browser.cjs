const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--enable-unsafe-swiftshader'] });
  try {
    for (const [width, height] of [[390, 844], [844, 390]]) {
      const page = await browser.newPage({ viewport: { width, height }, hasTouch: true, reducedMotion: 'reduce' });
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
      page.setDefaultTimeout(45000);
      const url = process.env.GAME_URL || 'http://127.0.0.1:8765';
      await page.goto(url);
      const key = 'animevs_abyss_run_v1';
      const open = async kind => {
        await page.evaluate(({ key, kind }) => {
          const r = AVAbyss.begin(AVAbyss.newRun(17));
          r.rooms[0] = kind === 'crossing' ? 'fight' : kind;
          r.revealed[0] = true;
          r.room.resolved = kind === 'crossing';
          if (kind === 'find') r.find = {
            type:'crystal', title:'MAX HP Soul Crystal', desc:'Permanently raise one fighter’s max HP.',
            offer:{ kind:'upgrade', stat:'hp', amount:80 },
          };
          localStorage.setItem(key, JSON.stringify(r));
        }, { key, kind });
        await resume();
      };
      const resume = async () => {
        await page.reload({waitUntil:'domcontentloaded'});
        await page.click('[data-m="abyss"]');
        await page.click('.abyss-intro .xskip');
        // A run saved on a crossing receipt reopens on the receipt, whose Continue takes the action button's place.
        await page.waitForSelector('#abyss-act, #abyss-roll-go');
      };
      await open('crossing');
      await page.click('#abyss-zoom');
      assert.equal(await page.locator('[data-mid]').count(), 33);
      await page.waitForTimeout(1800);
      if (process.env.SHOTS) await page.screenshot({path:process.env.SHOTS + '/full-' + width + '.png'});
      await page.click('#abyss-zoom');
      for (let i = 0; i < 3; i++) {
        assert.equal(await page.locator('.abyss-mid.current').getAttribute('data-cross-index'), String(i));
        await page.click('#abyss-act');
        if (i === 1) await resume();
        await page.click('#abyss-roll-go');
        const count = await page.evaluate(k => JSON.parse(localStorage.getItem(k)).room.crossingCount, key);
        assert.equal(count, i + 1);
      }
      if (process.env.SHOTS) await page.screenshot({path:process.env.SHOTS + '/trail-' + width + '.png'});
      for (const [kind, selector, button] of [
        ['find', '.abyss-event-spotlight.is-find', '#abyss-find-claim'],
        ['recruit', '.abyss-recruit-build .abyss-stage-view', '#abyss-join'],
        ['fight', '.abyss-event-spotlight.is-foe', '#x'],
      ]) {
        await open(kind);
        await page.click('#abyss-act');
        const card = page.locator(selector).first();
        await card.waitFor();
        if (kind === 'recruit') {
          assert.equal(await card.locator('canvas').count(), 1);
          await page.locator('.abyss-recruit-build [data-cast]').first().click();
          await page.waitForSelector('.abyss-recruit-build .draft-detail-desc');
          await page.click('.abyss-recruit-build [data-detail-back]');
        } else assert.notEqual(await card.evaluate(el => getComputedStyle(el).backgroundImage), 'none');
        await page.waitForTimeout(500);
        const box = await page.locator(button).boundingBox();
        assert(box && box.y >= 0 && box.y + box.height <= height + 1);
        if (process.env.SHOTS) await page.screenshot({path:process.env.SHOTS + '/' + kind + '-' + width + '.png'});
        await page.click(button);
      }
      assert.deepEqual(errors, []);
      console.log(width, height, 'crossings, reload, find, recruitment and fight previews passed');
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
