#!/usr/bin/env node
/**
 * Character studio layout on a phone: the top row holds only Back and the title; the name box sits under the rotating
 * 3D preview (right side), with the Vs Guide and sound as icon buttons beside it, above the class card; the floating
 * mute chip is hidden on this screen. Checks portrait (390x844) and a short landscape phone (844x390).
 *
 *   python3 -m http.server 8765 &   node tools/test_studio_layout_browser.cjs
 */
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs');
const path = require('node:path');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765';

(async () => {
  const browser = await chromium.launch({ headless: true });
  const problems = [], report = {};
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => { window.AVIntro = null; });
    await page.locator('[data-m="new"]').click();
    await page.locator('#create-path').click();
    await page.locator('#look-class').click();
    await page.waitForSelector('.custom-studio .studio-namebar #nm');
    await page.waitForTimeout(300);

    const measure = () => page.evaluate(() => {
      const box = sel => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, r: r.right, b: r.bottom }; };
      const chip = document.getElementById('mute-chip');
      return {
        vw: innerWidth, vh: innerHeight,
        head: box('.custom-studio .create-head'), back: box('.create-head #back'), title: box('.create-head .create-title'),
        headKids: [...document.querySelector('.custom-studio .create-head').children].map(e => e.id || e.className),
        preview: box('.studio-preview'), bar: box('.studio-namebar'), name: box('.studio-namebar #nm'),
        guide: box('.studio-namebar .guide-btn'), sound: box('.studio-namebar #studio-sound'), detail: box('.studio-detail'),
        select: box('.studio-select'), footer: box('.studio-footer'),
        chipShown: !!chip && !chip.hidden && getComputedStyle(chip).display !== 'none',
        scroll: document.scrollingElement.scrollHeight - innerHeight,
      };
    });
    const check = (label, m, landscape) => {
      if (m.headKids.some(k => /name-input|guide-btn/.test(k))) problems.push(`${label}: the top row still holds ${m.headKids.join(', ')}`);
      if (!m.back || !m.title) problems.push(`${label}: Back or the title is missing from the top row`);
      else if (Math.abs((m.back.y + m.back.h / 2) - (m.title.y + m.title.h / 2)) > 24) problems.push(`${label}: Back and the title are not on one row`);
      if (m.chipShown) problems.push(`${label}: the floating mute chip still shows`);
      if (!m.name || !m.guide || !m.sound) { problems.push(`${label}: name box, Vs Guide or sound button missing`); return; }
      // guide and sound sit just left of the name box, on its row
      if (!(m.guide.r <= m.sound.x + 1 && m.sound.r <= m.name.x + 1)) problems.push(`${label}: expected Vs Guide, sound, then the name box from left to right`);
      for (const [k, b] of [['guide', m.guide], ['sound', m.sound]]) if (Math.abs((b.y + b.h / 2) - (m.name.y + m.name.h / 2)) > 6) problems.push(`${label}: ${k} button is not on the name box row`);
      if (m.guide.w < 32 || m.guide.w > 50) problems.push(`${label}: Vs Guide is not an icon-size button (${m.guide.w}px)`);
      // name bar below the preview, above the class card; the name box reaches the right edge of that column
      // portrait: under the preview; landscape: the preview is the left column, the bar heads the right column
      if (!landscape && m.bar.y < m.preview.b - 1) problems.push(`${label}: the name bar is not under the 3D preview`);
      if (landscape && m.bar.x < m.preview.r - 1) problems.push(`${label}: the name bar is not in the right column beside the preview`);
      if (m.bar.b > m.detail.y + 1) problems.push(`${label}: the name bar is not above the class card`);
      if (Math.abs(m.name.r - m.detail.r) > 6) problems.push(`${label}: the name box is not on the right (ends ${m.name.r}, card ends ${m.detail.r})`);
      if (!landscape && m.preview.y > m.head.b + 60) problems.push(`${label}: the 3D preview does not start near the top (${m.preview.y})`);
      if (m.footer.b > m.vh + 1 || m.scroll > 1) problems.push(`${label}: the screen no longer fits (footer ends ${m.footer.b}, scroll ${m.scroll})`);
    };

    const portrait = await measure(); check('portrait', portrait, false); report.portrait = portrait;
    const out = path.join(__dirname, '..', 'output');
    fs.mkdirSync(out, { recursive: true });
    await page.screenshot({ path: path.join(out, 'studio-layout-portrait.png') });

    // the sound button toggles mute and shows it
    const before = await page.evaluate(() => document.getElementById('studio-sound').getAttribute('aria-pressed'));
    await page.locator('#studio-sound').click();
    const after = await page.evaluate(() => document.getElementById('studio-sound').getAttribute('aria-pressed'));
    if (before === after) problems.push('sound button did not toggle mute');
    await page.locator('#studio-sound').click();
    // the Vs Guide icon opens the guide on the current step
    await page.locator('.studio-namebar .guide-btn').click();
    await page.waitForSelector('.gd-tab', { timeout: 4000 }).catch(() => problems.push('Vs Guide button did not open the guide'));
    await page.keyboard.press('Escape'); await page.evaluate(() => document.querySelector('.modal-bg')?.remove());

    // every step keeps the layout
    for (let i = 0; i < 6 && await page.locator('#step-next').count(); i++) {
      await page.locator('#step-next').click(); await page.waitForTimeout(150);
      check(`portrait step ${i + 2}`, await measure(), false);
    }
    await page.setViewportSize({ width: 844, height: 390 }); await page.waitForTimeout(300);
    const landscape = await measure(); check('landscape', landscape, true); report.landscape = landscape;
    await page.screenshot({ path: path.join(out, 'studio-layout-landscape.png') });

    // leaving the studio brings the floating mute chip back
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('#back').click(); await page.waitForTimeout(200);
    if (!await page.evaluate(() => { const c = document.getElementById('mute-chip'); return !!c && !c.hidden; })) problems.push('mute chip did not come back after leaving the studio');
    if (errors.length) problems.push(`page errors: ${errors.join('; ')}`);
  } finally { await browser.close(); }
  console.log(JSON.stringify({ preview: { portrait: report.portrait?.preview?.h, landscape: report.landscape?.preview?.h }, problems }, null, 1));
  if (problems.length) process.exitCode = 1;
})().catch(error => { console.error(error); process.exitCode = 1; });
