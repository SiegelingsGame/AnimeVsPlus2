#!/usr/bin/env node
/**
 * "Select A Premade" card on the Create Your Fighter screen, on phones. iPhones drew its three fighters as sliced
 * strips of the wrong frames, because the icons scaled the whole sprite sheet up as a CSS background. Now each icon
 * uses its own 16x16 frame image. Checks, on iPhone 13 (390x844, 3x) and iPhone SE (375x667, 2x):
 *  - the card shows the three chosen fighters (Goku, Luffy, Zoro), each as its own frame image, not the whole sheet;
 *  - each frame image is exactly that fighter's atlas cell, and the figure clears both side edges of the cell;
 *  - the fan sits inside the card;
 *  - icons drawn before the sheet finished loading switch to their own frame image once it loads.
 * Saves screenshots to output/premade-card-*.png.
 *
 *   python3 -m http.server 8765 &   node tools/test_premade_card_browser.cjs
 */
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs');
const path = require('node:path');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765';
const EXPECTED = ['cd_Goku', 'cd_Luffy', 'cd_Roronoa Zoro'];

(async () => {
  const browser = await chromium.launch({ headless: true });
  const problems = [], report = {};
  const out = path.join(__dirname, '..', 'output');
  fs.mkdirSync(out, { recursive: true });
  try {
    for (const [label, viewport, dpr] of [['iphone13', { width: 390, height: 844 }, 3], ['iphonese', { width: 375, height: 667 }, 2]]) {
      const page = await browser.newPage({ viewport, deviceScaleFactor: dpr, isMobile: true, hasTouch: true });
      await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1')); page.addInitScript(() => { addEventListener('DOMContentLoaded', () => { if (window.AVData) AVData.PREMADES.source = 'cards'; }); }); // this test is about the old cast's picker: AVData.PREMADES.source 'cards'
      const errors = []; page.on('pageerror', e => errors.push(e.message));
      await page.goto(URL, { waitUntil: 'load' });
      await page.evaluate(() => { window.AVIntro = null; });
      await page.locator('[data-m="new"]').click();
      await page.waitForSelector('#premade-path .trio .pxi');
      await page.waitForTimeout(300);
      const m = await page.evaluate(async () => {
        const meta = window.AVSprites, sheet = new Image();
        sheet.src = meta.url; await sheet.decode();
        const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
        const pixels = (img, sx, sy) => { const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d'); g.drawImage(img, sx, sy, 16, 16, 0, 0, 16, 16); return g.getImageData(0, 0, 16, 16).data; };
        const card = document.getElementById('premade-path').getBoundingClientRect();
        const icons = [];
        for (const el of document.querySelectorAll('#premade-path .trio .pxi')) {
          const key = el.dataset.px, bg = el.style.backgroundImage, r = el.getBoundingClientRect();
          const icon = { key, wholeSheet: /sprites\.png/.test(bg), ownFrame: /^url\("?data:image\/png/.test(bg), box: { x: r.left, y: r.top, r: r.right, b: r.bottom } };
          if (icon.ownFrame) {
            const img = await load(bg.replace(/^url\("?|"?\)$/g, ''));
            icon.size = [img.naturalWidth, img.naturalHeight];
            const f = meta.frames[key], a = pixels(img, 0, 0), b = pixels(sheet, f[0], f[1]);
            icon.matchesAtlas = a.every((v, i) => v === b[i]);
            let left = 16, right = -1;
            for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (a[(y * 16 + x) * 4 + 3] > 0) { left = Math.min(left, x); right = Math.max(right, x); }
            icon.cols = [left, right];
          }
          icons.push(icon);
        }
        const trio = document.querySelector('#premade-path .trio').getBoundingClientRect();
        return { card: { x: card.left, y: card.top, r: card.right, b: card.bottom }, trio: { x: trio.left, y: trio.top, r: trio.right, b: trio.bottom }, icons };
      });
      report[label] = m;
      const keys = m.icons.map(i => i.key);
      if (keys.join('|') !== EXPECTED.join('|')) problems.push(`${label}: card shows ${keys.join(', ')}, expected ${EXPECTED.join(', ')}`);
      for (const i of m.icons) {
        if (i.wholeSheet || !i.ownFrame) problems.push(`${label}: ${i.key} still draws from the whole sprite sheet`);
        if (i.size && (i.size[0] !== 16 || i.size[1] !== 16)) problems.push(`${label}: ${i.key} frame image is ${i.size.join('x')}, not 16x16`);
        if (i.matchesAtlas === false) problems.push(`${label}: ${i.key} frame image differs from its atlas cell`);
        if (i.cols && (i.cols[0] < 1 || i.cols[1] > 14)) problems.push(`${label}: ${i.key} figure touches the cell's side edge (columns ${i.cols.join('-')})`);
      }
      const t = m.trio, c = m.card;
      if (t.x < c.x || t.r > c.r || t.y < c.y || t.b > c.b + 8) problems.push(`${label}: the fan spills outside the card (${JSON.stringify(t)} vs ${JSON.stringify(c)})`);
      await page.screenshot({ path: path.join(out, `premade-card-${label}.png`) });
      await page.locator('#premade-path').screenshot({ path: path.join(out, `premade-card-${label}-card.png`) });
      if (errors.length) problems.push(`${label}: page errors: ${errors.join('; ')}`);
      await page.close();
    }

    // Slow sheet: the menu opens before the sheet loads, then the icons switch to their own frame images.
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
    await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1')); page.addInitScript(() => { addEventListener('DOMContentLoaded', () => { if (window.AVData) AVData.PREMADES.source = 'cards'; }); }); // this test is about the old cast's picker: AVData.PREMADES.source 'cards'
    let release; const gate = new Promise(r => { release = r; });
    await page.route('**/assets/sprites.png*', async route => { await gate; await route.continue(); });
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => { window.AVIntro = null; });
    await page.locator('[data-m="new"]').click();
    await page.waitForSelector('#premade-path .trio .pxi');
    const early = await page.evaluate(() => [...document.querySelectorAll('#premade-path .trio .pxi')].map(e => /sprites\.png/.test(e.style.backgroundImage)));
    release();
    await page.waitForFunction(() => [...document.querySelectorAll('#premade-path .trio .pxi')].every(e => /^url\("?data:/.test(e.style.backgroundImage)), null, { timeout: 8000 })
      .catch(() => problems.push('slow sheet: card icons did not switch to their own frame images after the sheet loaded'));
    report.slowSheet = { drawnBeforeLoadFromSheet: early };
    if (!early.every(Boolean)) report.slowSheet.note = 'sheet loaded before the menu drew; upgrade path not exercised';
    await page.close();
  } finally { await browser.close(); }
  console.log(JSON.stringify({ report, problems }, null, 1));
  if (problems.length) process.exitCode = 1;
})().catch(error => { console.error(error); process.exitCode = 1; });
