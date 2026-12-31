// Tapping a shop item opens its preview in the dock tray, shows what the purchase changes, and buys from there.
// Run with `python3 -m http.server 8765` up. SHOTS=<folder> saves pictures.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--enable-unsafe-swiftshader'] });
  const errors = [];
  try {
    for (const [width, height] of [[393, 852], [375, 667], [844, 390], [1440, 900]]) {
      const page = await browser.newPage({ viewport: { width, height } });
      page.setDefaultTimeout(60000);
      page.on('pageerror', e => errors.push(e.message));
      await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
      const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('animevs_abyss_run_v1')));
      const shot = async name => { if (process.env.SHOTS) { await page.waitForTimeout(350); await page.screenshot({ path: `${process.env.SHOTS}/shop-${width}-${name}.png` }); } };
      const open = async full => {
        await page.goto(process.env.GAME_URL || 'http://127.0.0.1:8765', { waitUntil: 'domcontentloaded' });
        await page.evaluate(full => {
          const r = AVAbyss.begin(AVAbyss.newRun(42));
          while (full && r.party.length < AVData.ABYSS.partyMax) {
            r.recruit = null; r.room = {}; r.rooms[0] = 'recruit';
            AVAbyss.offerRecruit(r); AVAbyss.takeRecruit(r);
          }
          r.room = {}; r.shop = null; r.rooms[0] = 'shop'; r.revealed[0] = true; r.gold = 5000; r.fighters[0].hp = 40;
          localStorage.setItem('animevs_abyss_run_v1', JSON.stringify(r));
        }, full);
        await page.reload({ waitUntil: 'domcontentloaded' });
        await page.evaluate(() => { window.AVIntro = null; });
        await page.click('[data-m="abyss"]');
        await page.evaluate(() => document.querySelector('.abyss-intro .xskip')?.click());
        await page.waitForSelector('#abyss-act, .shop-stock');
        if (await page.locator('#abyss-act').count()) await page.click('#abyss-act');
        await page.waitForSelector('.shop-stock');
      };
      await open(true);
      await shot('list');
      const clipped = await page.$$eval('.abyss-stock-row', rows => rows.filter(r => r.scrollHeight > r.clientHeight + 1 || r.querySelector('.abyss-stock-desc').getBoundingClientRect().bottom > r.getBoundingClientRect().bottom).length);
      assert.equal(clipped, 0, `${width}: no row is cut off`);

      const stock = (await saved()).shop;
      for (const item of stock) {
        const before = await saved();
        await page.click(`[data-select="${item.id}"]`);
        const card = page.locator('.abyss-tray-card.is-shop');
        await card.waitFor();
        assert.equal(await page.locator('.abyss-tray').isVisible(), true);
        assert.match(await card.innerText(), new RegExp(item.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), `${item.id}: named in the tray`);
        const text = await page.locator('.shop-change').innerText();
        assert.match(text, /→|full/, `${item.id}: shows what changes`);
        const box = await page.evaluate(() => {
          const c = document.querySelector('.abyss-tray-card'), b = document.querySelector('#abyss-buy-sel').getBoundingClientRect();
          return { over: c.scrollWidth - c.clientWidth, top: c.getBoundingClientRect().top, hit: document.elementFromPoint(b.left + 20, b.top + b.height / 2)?.id, fab: document.elementFromPoint(b.left + b.width / 2, b.bottom - 4)?.id };
        });
        assert(box.over <= 1 && box.top >= 0, `${width} ${item.id}: the tray fits ${JSON.stringify(box)}`);
        assert.equal(box.hit, 'abyss-buy-sel', `${width} ${item.id}: Buy is in reach`);
        assert.equal(box.fab, 'abyss-buy-sel', `${width} ${item.id}: the party button covers Buy`);
        await shot(item.id);
        if (item.kind === 'recruit') {
          await card.locator('[data-inspect^="move:"]').first().click();
          await card.locator('[data-detail-back]').click();
          assert.equal(await card.locator(`[data-target="${before.heroId}"]`).count(), 0, 'the hero can’t be replaced');
          await card.locator('[data-target]').last().click();
          assert.match(await page.locator('#abyss-buy-sel').innerText(), /^Replace /i);
        } else if (item.kind !== 'heal') {
          const last = card.locator('[data-target]').last();
          const id = await last.getAttribute('data-target');
          await last.click();
          assert.equal(await card.locator('.abyss-target-chip.is-on').getAttribute('data-target'), id, 'the fighter can be changed in the tray');
        }
        assert.deepEqual(await saved(), before, `${item.id}: looking changes nothing`);
        await page.keyboard.press('Escape');
        assert.equal(await page.locator('.abyss-tray').isVisible(), false);
      }

      // Buying does exactly what the preview said, then marks the row sold.
      await page.click('[data-select="upgrade"]');
      const now = await saved(), up = stock.find(i => i.id === 'upgrade');
      await page.click('#abyss-buy-sel');
      const after = await saved();
      assert.equal(after.gold, now.gold - up.price);
      assert.equal(await page.locator('.abyss-tray').isVisible(), false);
      assert.match(await page.locator('[data-select="upgrade"]').innerText(), /SOLD/);
      await page.click('[data-select="upgrade"]');
      assert.equal(await page.locator('#abyss-buy-sel').isDisabled(), true);
      await page.keyboard.press('Escape');
      const recruit = stock.find(i => i.kind === 'recruit');
      await page.click(`[data-select="${recruit.id}"]`);
      const leaving = await page.locator('.abyss-tray .abyss-target-chip.is-on').getAttribute('data-target');
      await page.click('#abyss-buy-sel');
      const party = (await saved()).party;
      assert(party.includes(recruit.fighter.id) && !party.includes(leaving), 'the recruit takes the chosen ally’s place');

      // Alone: a recruit joins without replacing anyone.
      await open(false);
      await page.click('[data-select^="recruit-"]');
      assert.match(await page.locator('#abyss-buy-sel').innerText(), /^Recruit /i);
      assert.equal(await page.locator('.abyss-tray [data-target]').count(), 0);
      await page.close();
      console.log(`${width}x${height} ok`);
    }
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
