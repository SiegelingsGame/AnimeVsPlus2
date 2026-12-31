// The Abyss map must point one way: stops, crossings, camera and painted chasm share an axis at every window shape.
// Run with `python3 -m http.server 8765` up. SHOTS=<folder> saves pictures.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');

const SIZES = [[1920, 1080, true], [1366, 768, true], [2560, 1080, true], [1024, 768, true], [844, 390, true], [390, 844, false], [768, 1024, false]];

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, reducedMotion: 'reduce' });
    page.setDefaultTimeout(60000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
    await page.goto(process.env.GAME_URL || 'http://127.0.0.1:8765', { waitUntil: 'domcontentloaded' });

    // Where every stop is, in % of the world, beside where the painter was told to put it.
    const read = () => page.evaluate(() => {
      const map = document.querySelector('#abyss-map'), view = map.querySelector('.abyss-viewport');
      const world = map.querySelector('.abyss-world').getBoundingClientRect(), v = view.getBoundingClientRect();
      const wide = map.classList.contains('is-wide');
      const at = el => {
        const r = el.getBoundingClientRect(), s = el.style, n = k => +s.getPropertyValue(k);
        const x = (r.x + r.width / 2 - world.x) / world.width * 100, y = (r.y + r.height / 2 - world.y) / world.height * 100;
        return { x, y, off: Math.hypot((x - n(wide ? '--lx' : '--px')) * world.width / 100, (y - n(wide ? '--ly' : '--py')) * world.height / 100) };
      };
      const now = (map.querySelector('.abyss-mid.current') || map.querySelector('.abyss-point.is-now, .abyss-point.is-next')).getBoundingClientRect();
      return {
        wide, stops: [...map.querySelectorAll('.abyss-point')].map(at),
        mids: [...map.querySelectorAll('.abyss-mid:not([hidden])')].map(at),
        seen: now.left >= v.left && now.right <= v.right && now.top >= v.top && now.bottom <= v.bottom,
        ratio: world.width / v.width, tall: world.height / v.height, worldW: world.width,
      };
    });
    const check = async (tag, wide) => {
      await page.waitForTimeout(250);
      const m = await read();
      assert.equal(m.wide, wide, `${tag}: map direction`);
      for (const p of [...m.stops, ...m.mids]) assert(p.off < 1.5, `${tag}: a stop is ${p.off.toFixed(1)}px off the painted path`);
      const axis = m.stops.map(p => wide ? p.x : p.y);
      assert(axis.every((v, i) => !i || v > axis[i - 1]), `${tag}: floors run along the map`);
      assert(m.seen, `${tag}: the current stop is on screen`);
      assert(wide ? m.tall < 1.01 : m.ratio < 1.01, `${tag}: only the long way scrolls`);
      if (wide) assert(m.worldW <= Math.max(2801, page.viewportSize().width), `${tag}: painted sharp`);
      if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/wide-${tag.replace(/\W+/g, '-')}.png` });
    };

    for (const [name, depth, crossing] of [['layer 1', 0, false], ['crossing', 1, true], ['layer 2', 17, false], ['finale', 95, false]]) {
      await page.evaluate(({ depth, crossing }) => {
        const r = AVAbyss.begin(AVAbyss.newRun(17));
        r.depth = depth;
        r.room = { resolved: crossing };
        if (depth > 11) r.layer1Revealed = true;
        if (depth > 93) r.finaleRevealed = true;
        localStorage.setItem('animevs_abyss_run_v1', JSON.stringify(r));
      }, { depth, crossing });
      await page.setViewportSize({ width: 1920, height: 1080 });
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.click('[data-m="abyss"]');
      await page.click('.abyss-intro .xskip');
      await page.waitForSelector('#abyss-map');
      for (const [width, height, wide] of SIZES) {
        await page.setViewportSize({ width, height }); // the same open map, turned and resized
        for (const zoom of ['close', 'full']) {
          if ((await page.locator('#abyss-map.is-full').count() ? 'full' : 'close') !== zoom) await page.click('#abyss-zoom');
          await check(`${name} ${width}x${height} ${zoom}`, wide);
        }
      }
      console.log(name, 'lines up at', SIZES.length, 'sizes');
    }
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
