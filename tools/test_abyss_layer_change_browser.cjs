// Claiming a layer's award must move the map to the next layer: arrival card, crossings on the way in, nothing left behind.
// Run with `python3 -m http.server 8765` up. SHOTS=<folder> saves pictures.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--enable-unsafe-swiftshader'] });
  const errors = [];
  try {
    for (const [width, height] of [[393, 852], [375, 667], [844, 390], [1440, 900]]) {
      for (const [depth, next] of [[11, 1], [23, 2], [93, 8]]) {
        const tag = `${width}x${height} floor ${depth + 1}`;
        const page = await browser.newPage({ viewport: { width, height } });
        page.setDefaultTimeout(60000);
        page.on('pageerror', e => errors.push(e.message));
        await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
        await page.goto(process.env.GAME_URL || 'http://127.0.0.1:8765', { waitUntil: 'domcontentloaded' });
        await page.evaluate(depth => {
          const r = AVAbyss.begin(AVAbyss.newRun(17));
          r.depth = depth; r.room = {}; r.layer1Revealed = depth > 11;
          const f = r.fighters.map(c => ({ id: c.id, hp: c.hp, level: c.level, xp: c.xp }));
          AVAbyss.finishFight(r, true, f);
          localStorage.setItem('animevs_abyss_run_v1', JSON.stringify(r));
        }, depth);
        await page.reload({ waitUntil: 'domcontentloaded' });
        await page.evaluate(() => { AVAbyssIntro.playLayerReveal = AVAbyssIntro.playFinaleReveal = done => done(); });
        await page.click('[data-m="abyss"]');
        await page.click('.abyss-intro .xskip');
        assert.equal(await page.locator('.abyss-stock-row.is-relic').count(), 3, `${tag}: an Abyss-only title, move and summon`);
        await page.click('#abyss-award-claim');
        await page.waitForSelector('#abyss-map.is-arriving .abyss-arrival');
        if (process.env.SHOTS) { await page.waitForTimeout(1000); await page.screenshot({ path: `${process.env.SHOTS}/layer-${width}-${depth + 1}-arrive.png` }); }
        await page.waitForSelector('.abyss-arrival', { state: 'detached' });

        for (const zoom of ['close', 'full']) {
          if (zoom === 'full') await page.click('#abyss-zoom');
          await page.waitForTimeout(400);
          const m = await page.evaluate(() => {
            const map = document.querySelector('#abyss-map'), box = e => { const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, l: r.left, r: r.right, t: r.top, b: r.bottom }; };
            return { layer: +map.dataset.layer, wide: map.classList.contains('is-wide'), view: box(map), now: box(map.querySelector('.abyss-mid.current')),
              tools: [...map.querySelectorAll('.abyss-map-tools > *')].map(box),
              mids: [...map.querySelectorAll('.abyss-mid')].slice(0, 3).map(box), first: box(map.querySelector('.abyss-point')), pawns: map.querySelectorAll('.abyss-pawn').length };
          });
          if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/layer-${width}-${depth + 1}-${zoom}.png` });
          assert.equal(m.layer, next, `${tag} ${zoom}: the map shows the next layer`);
          assert.equal(m.pawns, 1, `${tag} ${zoom}: one player marker`);
          const axis = [...m.mids, m.first].map(p => m.wide ? p.x : p.y);
          assert(axis.every((v, i) => !i || v > axis[i - 1]), `${tag} ${zoom}: the crossings lead on to the first floor`);
          assert(m.now.l >= m.view.l && m.now.r <= m.view.r && m.now.t >= m.view.t && m.now.b <= m.view.b, `${tag} ${zoom}: the crossing is on screen`);
          for (const t of m.tools) assert(m.now.r < t.l || m.now.l > t.r || m.now.b < t.t || m.now.t > t.b, `${tag} ${zoom}: the map buttons cover the crossing`);
        }
        // The layer above can still be looked at, with no crossings trailing off its last floor.
        await page.click('#abyss-layer-prev');
        assert.equal(await page.locator('#abyss-map').getAttribute('data-layer'), String(next - 1));
        assert.equal(await page.locator(`[data-mid="${depth}"]`).count(), 0, `${tag}: no crossings after the last floor`);
        await page.evaluate(() => { document.querySelector('#abyss-layer-next').click(); });
        assert.equal(await page.locator('.abyss-arrival').count(), 0, `${tag}: the arrival plays once`);
        // With all three crossed, the marker stands on that layer's first floor.
        await page.evaluate(() => {
          const r = JSON.parse(localStorage.getItem('animevs_abyss_run_v1'));
          r.room.crossingCount = AVData.ABYSS.crossingStops;
          localStorage.setItem('animevs_abyss_run_v1', JSON.stringify(r));
        });
        await page.reload({ waitUntil: 'domcontentloaded' });
        await page.click('[data-m="abyss"]');
        await page.click('.abyss-intro .xskip');
        await page.waitForSelector(`#abyss-map[data-layer="${next}"] .abyss-point[data-floor="${depth + 1}"] .abyss-pawn`);
        await page.close();
      }
      console.log(`${width}x${height} ok`);
    }
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
