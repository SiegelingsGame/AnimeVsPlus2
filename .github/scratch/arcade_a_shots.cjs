// Temporary: pictures of the Create Your Fighter arcade room, before (main) and after (claude/arcade-a-grade).
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs');
const out = process.env.SHOTS; fs.mkdirSync(out, { recursive: true });
// name, ref, width, height, touch, notch
const sizes = [
  ['small-phone-667x375', 667, 375, true, false],
  ['iphone-14-844x390', 844, 390, true, true],
  ['iphone-pro-max-932x430', 932, 430, true, true],
  ['android-800x360', 800, 360, true, false],
  ['ipad-1180x820', 1180, 820, true, false],
  ['desktop-1366x768', 1366, 768, false, false],
  ['desktop-1920x1080', 1920, 1080, false, false],
];
const url = { before: 'http://127.0.0.1:8766/', after: 'http://127.0.0.1:8765/' };
(async () => {
  const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const report = [];
  async function open(ref, w, h, touch, notch) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, ...(touch ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { deviceScaleFactor: 1 }) });
    const p = await ctx.newPage(), errors = [];
    p.on('pageerror', e => errors.push(e.message));
    if (notch) {
      const cdp = await ctx.newCDPSession(p);
      await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 0, bottom: 21, left: 59, right: 59 } });
    }
    await p.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
    await p.goto(url[ref], { waitUntil: 'domcontentloaded', timeout: 60000 });
    await p.waitForSelector('[data-m=new]', { timeout: 60000 });
    await p.waitForTimeout(1200);
    if (touch) await p.locator('[data-m=new]').tap(); else await p.locator('[data-m=new]').click();
    await p.locator('.intro-skip').click({ timeout: 6000 }).catch(() => {});
    await p.waitForSelector('#create-path', { timeout: 20000 });
    if (!touch) await p.mouse.move(w - 2, h - 2);
    await p.waitForTimeout(6000);
    return { ctx, p, errors };
  }
  const measure = p => p.evaluate(() => {
    const r = s => { const b = document.querySelector(s)?.getBoundingClientRect(); return b && [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)]; };
    const room = document.querySelector('.fighter-start');
    const hit = s => { const el = document.querySelector(s); if (!el) return null; const b = el.getBoundingClientRect(); const top = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return !!top && (top === el || el.contains(top)); };
    const smallShown = [...document.querySelectorAll('.fighter-cards small')].map(s => getComputedStyle(s).display !== 'none' && s.getBoundingClientRect().height > 0);
    return {
      deck: room?.classList.contains('arcade-deck'), narrow: room?.classList.contains('deck-narrow'), chipOn: room?.classList.contains('bb-chip-on'),
      create: r('#create-path'), premade: r('#premade-path'), settings: r('#settings-path'), deckBox: r('.fighter-cards'), chip: r('.bb-chip'), back: r('#back'),
      hints: smallShown, chipText: document.querySelector('.bb-chip')?.textContent.trim(),
      turboStickReachable: hit('.turbo-stick'), turboKeyReachable: hit('.turbo-key.key-1'), createReachable: hit('#create-path'), settingsReachable: hit('#settings-path'),
      scrolls: document.scrollingElement.scrollHeight > innerHeight + 1,
    };
  });
  for (const ref of ['after', 'before']) for (const [name, w, h, touch, notch] of sizes) {
    if (ref === 'before' && /pro-max|android|1920/.test(name)) continue;
    try {
      const { ctx, p, errors } = await open(ref, w, h, touch, notch);
      await p.screenshot({ path: `${out}/${ref}-${name}.png` });
      report.push({ name: `${ref}-${name}`, ...(await measure(p)), errors });
      await ctx.close();
    } catch (e) { report.push({ name: `${ref}-${name}`, failed: e.message.split('\n')[0] }); }
  }
  // Tap the boombox label on a phone: the boombox zooms in to full size.
  try {
    const { ctx, p, errors } = await open('after', 844, 390, true, true);
    await p.locator('.bb-chip').tap();
    await p.waitForTimeout(1400);
    await p.screenshot({ path: `${out}/after-iphone-14-boombox-open.png` });
    const focused = await p.evaluate(() => document.querySelector('.fighter-start').classList.contains('bb-focused'));
    await p.locator('.bb-return').tap(); await p.waitForTimeout(900);
    const back = await p.evaluate(() => !document.querySelector('.fighter-start').classList.contains('bb-focused') && document.querySelector('.fighter-start').classList.contains('arcade-deck'));
    report.push({ name: 'boombox-chip', focused, back, errors });
    await ctx.close();
  } catch (e) { report.push({ name: 'boombox-chip', failed: e.message.split('\n')[0] }); }
  // Tap Create on a phone: the zoom into the cabinet still plays (mid-zoom picture), then Back returns to the deck.
  try {
    const { ctx, p, errors } = await open('after', 844, 390, true, true);
    await p.locator('#create-path').tap();
    await p.waitForTimeout(1100);
    await p.screenshot({ path: `${out}/after-iphone-14-tap-create-zoom.png` });
    await p.waitForSelector('.departing', { state: 'detached', timeout: 10000 });
    const look = await p.locator('.look-choice').count();
    await p.locator('#back').tap();
    await p.waitForSelector('.arcade-lounge', { timeout: 8000 });
    await p.waitForTimeout(3500);
    await p.screenshot({ path: `${out}/after-iphone-14-after-back.png` });
    report.push({ name: 'tap-create-and-back', look, ...(await measure(p)), errors });
    await ctx.close();
  } catch (e) { report.push({ name: 'tap-create-and-back', failed: e.message.split('\n')[0] }); }
  fs.writeFileSync(`${out}/report.json`, JSON.stringify(report, null, 1));
  console.log(JSON.stringify(report, null, 1));
  await browser.close();
})();
