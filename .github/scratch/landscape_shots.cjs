// Temporary: pictures of Create Your Fighter on sideways phones (before = main, after = the PR branch).
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs');
const out = process.env.SHOTS; fs.mkdirSync(out, { recursive: true });
const sizes = [
  ['after-iphone-se-667x375', 'after', 667, 375, true],
  ['after-iphone-14-844x390', 'after', 844, 390, true],
  ['after-iphone-pro-max-932x430', 'after', 932, 430, true],
  ['after-android-800x360', 'after', 800, 360, true],
  ['after-ipad-1180x820', 'after', 1180, 820, true],
  ['after-upright-390x844', 'after', 390, 844, true],
  ['after-desktop-1366x768', 'after', 1366, 768, false],
  ['before-iphone-14-844x390', 'before', 844, 390, true],
];
const url = { before: 'http://127.0.0.1:8766/', after: 'http://127.0.0.1:8765/' };
(async () => {
  const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
  const report = [];
  async function open(ref, w, h, touch) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, ...(touch ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
    const p = await ctx.newPage(), errors = [];
    p.on('pageerror', e => errors.push(e.message));
    await p.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
    await p.goto(url[ref], { waitUntil: 'domcontentloaded', timeout: 60000 });
    await p.waitForSelector('[data-m=new]', { timeout: 60000 });
    await p.waitForTimeout(1200);
    await p.locator('[data-m=new]').click();
    await p.locator('.intro-skip').click({ timeout: 6000 }).catch(() => {});
    await p.waitForSelector('#create-path', { timeout: 20000 });
    await p.waitForTimeout(4500);
    return { ctx, p, errors };
  }
  const measure = p => p.evaluate(() => {
    const r = s => { const b = document.querySelector(s)?.getBoundingClientRect(); return b && [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)]; };
    return { lounge: !!document.querySelector('.arcade-lounge'), coarse: matchMedia('(pointer: coarse)').matches, back: r('#back'), create: r('#create-path'), premade: r('#premade-path'), settings: r('#settings-path'), mute: r('#mute-chip'), stage: r('.fighter-start-inner'), scrolls: document.scrollingElement.scrollHeight > innerHeight + 1 };
  });
  for (const [name, ref, w, h, touch] of sizes) {
    try {
      const { ctx, p, errors } = await open(ref, w, h, touch);
      await p.screenshot({ path: `${out}/${name}.png` });
      report.push({ name, ...(await measure(p)), errors });
      await ctx.close();
    } catch (e) { report.push({ name, failed: e.message.split('\n')[0] }); }
  }
  // A notched iPhone held sideways: the room keeps clear of the notch, and Back is bigger.
  try {
    const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    const p = await ctx.newPage(), errors = []; p.on('pageerror', e => errors.push(e.message));
    const cdp = await ctx.newCDPSession(p);
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 0, bottom: 21, left: 47, right: 47 } });
    await p.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
    await p.goto(url.after, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await p.waitForSelector('[data-m=new]', { timeout: 60000 }); await p.waitForTimeout(1200);
    await p.locator('[data-m=new]').click(); await p.locator('.intro-skip').click({ timeout: 6000 }).catch(() => {});
    await p.waitForSelector('#create-path', { timeout: 20000 }); await p.waitForTimeout(4500);
    await p.screenshot({ path: `${out}/after-iphone-14-with-notch.png` });
    report.push({ name: 'after-iphone-14-with-notch', ...(await measure(p)), errors });
    await ctx.close();
  } catch (e) { report.push({ name: 'notch', failed: e.message.split('\n')[0] }); }
  // Tap Create on a sideways phone: the zoom into the cabinet screen still plays and lands on Choose Your Look.
  try {
    const { ctx, p, errors } = await open('after', 844, 390, true);
    await p.locator('#create-path').tap();
    await p.waitForTimeout(1300);
    await p.screenshot({ path: `${out}/after-iphone-14-tap-create-zoom.png` });
    await p.waitForSelector('.departing', { state: 'detached', timeout: 8000 });
    await p.waitForTimeout(500);
    await p.screenshot({ path: `${out}/after-iphone-14-tap-create-done.png` });
    const look = await p.locator('.look-choice').count();
    await p.locator('#back').tap();
    await p.waitForSelector('.arcade-lounge', { timeout: 8000 });
    report.push({ name: 'tap-create-and-back', look, backToRoom: true, errors });
    await ctx.close();
  } catch (e) { report.push({ name: 'tap-create-and-back', failed: e.message.split('\n')[0] }); }
  // Turning the phone while the screen is up.
  try {
    const { ctx, p, errors } = await open('after', 390, 844, true);
    const upright = await p.locator('.arcade-lounge').count();
    await p.setViewportSize({ width: 844, height: 390 }); await p.waitForTimeout(2500);
    const sideways = await p.locator('.arcade-lounge').count();
    await p.screenshot({ path: `${out}/after-turned-sideways.png` });
    await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(1500);
    const back = await p.locator('.arcade-lounge').count();
    report.push({ name: 'rotate', upright, sideways, uprightAgain: back, errors });
    await ctx.close();
  } catch (e) { report.push({ name: 'rotate', failed: e.message.split('\n')[0] }); }
  // Mock only: what the arcade room would look like on an upright phone, by forcing the room on.
  for (const [w, h] of [[390, 844], [430, 932]]) {
    try {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
      const p = await ctx.newPage(), errors = []; p.on('pageerror', e => errors.push(e.message));
      await p.route('**/js/game.js*', async r => {
        const res = await r.fetch(), src = await res.text();
        const body = src.replace(/const arcadeRoomFits = \(\) => [^;]+;/, 'const arcadeRoomFits = () => true;');
        if (body === src) throw Error('no arcadeRoomFits to force');
        return r.fulfill({ response: res, body });
      });
      await p.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
      await p.goto(url.after, { waitUntil: 'domcontentloaded', timeout: 60000 });
      await p.waitForSelector('[data-m=new]', { timeout: 60000 }); await p.waitForTimeout(1200);
      await p.locator('[data-m=new]').click(); await p.locator('.intro-skip').click({ timeout: 6000 }).catch(() => {});
      await p.waitForSelector('#create-path', { timeout: 20000 }); await p.waitForTimeout(4500);
      await p.screenshot({ path: `${out}/mock-upright-room-${w}x${h}.png` });
      report.push({ name: `mock-upright-${w}x${h}`, ...(await measure(p)), errors });
      await ctx.close();
    } catch (e) { report.push({ name: `mock-upright-${w}x${h}`, failed: e.message.split('\n')[0] }); }
  }
  fs.writeFileSync(`${out}/report.json`, JSON.stringify(report, null, 1));
  console.log(JSON.stringify(report, null, 1));
  await browser.close();
})();
