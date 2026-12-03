#!/usr/bin/env node
// Checks the "play as an app" install guide (js/install-guide.js): shown once on a phone
// browser tab, never on desktop or when launched from the Home Screen, and reopenable from
// Settings. Needs `python3 -m http.server 8765` running. SHOTS=dir saves screenshots.
const { chromium, devices } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765';
const SHOTS = process.env.SHOTS;

async function visit(browser, name, device, { standalone = false, reload = false } = {}) {
  const ctx = await browser.newContext(device);
  if (standalone) await ctx.addInitScript(() => Object.defineProperty(navigator, 'standalone', { get: () => true }));
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(URL, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1900);
  const shown = await page.evaluate(() => !!document.querySelector('#installGuide.ig-open'));
  let shownAgain = null, text = '';
  if (shown) {
    text = await page.locator('#installGuide .ig-card').innerText();
    const fit = await page.evaluate(() => {
      const r = document.querySelector('#installGuide .ig-card').getBoundingClientRect(), b = document.querySelector('#installGuide .ig-actions').getBoundingClientRect();
      return r.top >= 0 && b.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth;
    });
    if (!fit) throw Error(`${name}: guide card or its buttons run off the screen`);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/install-${name}.png` });
  }
  if (reload) {
    if (shown) await page.click('#installGuide [data-ig-dismiss].ig-btn');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1900);
    shownAgain = await page.evaluate(() => !!document.querySelector('#installGuide.ig-open'));
  }
  if (errors.length) throw Error(`${name}: page errors: ${errors.join(' | ')}`);
  return { ctx, page, shown, shownAgain, text };
}

(async () => {
  const browser = await chromium.launch();
  try {
    const ios = await visit(browser, 'iphone', devices['iPhone 13'], { reload: true });
    if (!ios.shown) throw Error('iPhone browser tab: guide did not show');
    if (!/Add to Home Screen/.test(ios.text) || !/Share/.test(ios.text)) throw Error('iPhone: Share → Add to Home Screen steps missing');
    if (ios.shownAgain) throw Error('iPhone: guide showed again after dismissing');
    await ios.ctx.close();

    const android = await visit(browser, 'android', devices['Pixel 7']);
    if (!android.shown) throw Error('Android browser tab: guide did not show');
    if (!/Install app|Add to Home screen/.test(android.text)) throw Error('Android: install steps missing');
    await android.ctx.close();

    const desktop = await visit(browser, 'desktop', { viewport: { width: 1280, height: 800 } });
    if (desktop.shown) throw Error('Desktop: guide should not auto-show');
    await desktop.ctx.close();

    const home = await visit(browser, 'standalone', devices['iPhone 13'], { standalone: true });
    if (home.shown) throw Error('Home Screen app: guide should not show');
    await home.ctx.close();

    // Settings card reopens it (fresh desktop visit, where it never auto-shows).
    const s = await visit(browser, 'settings', { viewport: { width: 1280, height: 800 } });
    await s.page.evaluate(() => { window.AVIntro = null; });
    await s.page.click('button[data-m="new"]');
    await s.page.waitForTimeout(400);
    await s.page.click('#settings-path');
    await s.page.click('#install-guide');
    if (!(await s.page.evaluate(() => !!document.querySelector('#installGuide.ig-open')))) throw Error('Settings: Show install steps did not open the guide');
    if (SHOTS) await s.page.screenshot({ path: `${SHOTS}/install-settings-desktop.png` });
    await s.page.keyboard.press('Escape');
    if (await s.page.evaluate(() => !!document.querySelector('#installGuide.ig-open'))) throw Error('Escape did not close the guide');
    await s.ctx.close();
    console.log('Install guide check passed: iPhone, Android, desktop, Home Screen app, Settings.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e.message); process.exit(1); });
