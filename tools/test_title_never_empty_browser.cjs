#!/usr/bin/env node
/**
 * The title always shows a town: while the game loads, while or after the sprite sheet fails, and when the phone takes
 * the graphics away. Also checks that leaving the title gives its graphics back (a phone allows only a few).
 *
 *   python3 -m http.server 8765 &   node tools/test_title_never_empty_browser.cjs [case …]
 */
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const url = process.env.GAME_URL || 'http://127.0.0.1:8765';
const only = process.argv.slice(2), W = 402, H = 817;

let browser;
async function open({ route, load = true } = {}) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage(); page.errors = [];
  page.on('pageerror', e => page.errors.push(e.message));
  await page.addInitScript(() => {
    localStorage.setItem('animevsInstallGuideDismissed.v1', '1');
    window.gl = []; window.draws = 0;
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
      const c = get.call(this, type, ...rest);
      if (/webgl/.test(type) && c && !gl.includes(c)) { gl.push(c); const d = c.drawElements; c.drawElements = function () { draws++; return d.apply(this, arguments); }; }
      return c;
    };
    window.alive = () => gl.filter(c => !c.isContextLost());
  });
  if (route) await route(page);
  await page.goto(url, { waitUntil: 'commit' });
  if (load) await page.waitForSelector('[data-m="new"]', { timeout: 60000 });
  return page;
}
/** Average brightness (0 to 255) of the strip of town between the logo and the menu. */
async function brightness(page) {
  const shot = await page.screenshot({ clip: { x: 0, y: 290, width: W, height: 130 } });
  return page.evaluate(async src => {
    const img = new Image(); img.src = src; await img.decode();
    const c = document.createElement('canvas'); c.width = 40; c.height = 20;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0, 40, 20);
    const d = g.getImageData(0, 0, 40, 20).data; let sum = 0;
    for (let i = 0; i < d.length; i += 4) sum += d[i] + d[i + 1] + d[i + 2];
    return sum / 2400;
  }, `data:image/png;base64,${shot.toString('base64')}`);
}
async function bright(page, when) { const b = await brightness(page); assert.ok(b > 15, `${when}: the title is empty (brightness ${b.toFixed(1)})`); return b.toFixed(0); }
const live = page => page.waitForFunction(() => document.querySelector('.title-town.live') && gl.length, null, { timeout: 30000 });
const lose = page => page.evaluate(() => { const c = alive().at(-1); window.taken = c.getExtension('WEBGL_lose_context'); taken.loseContext(); });
const said = page => page.locator('#cap-what').textContent();

const cases = {
  async 'first paint'() {
    const page = await open({ load: false, route: p => p.route('**/js/game.js*', () => {}) }); // never answered
    await page.waitForTimeout(1500);
    const b = await bright(page, 'before the game has loaded');
    assert.ok(await page.locator('.lp-title-logo').isVisible(), 'the logo is up while the game loads');
    assert.ok(await page.getByText('Loading…').isVisible());
    return b;
  },
  async 'slow sprite sheet'() {
    const page = await open({ route: p => p.route('**/assets/sprites.png*', async r => { await new Promise(f => setTimeout(f, 6000)); r.continue().catch(() => {}); }) });
    await page.waitForTimeout(1500);
    const b = await bright(page, 'while the sheet is on its way');
    assert.equal(await said(page), 'Opening the gates…', 'nobody is said to be about before anyone can be seen');
    await live(page); await page.waitForTimeout(600); await bright(page, 'once the sheet is in');
    assert.deepEqual(page.errors, []);
    return b;
  },
  async 'one failed sheet'() {
    let asked = 0;
    const page = await open({ route: p => p.route('**/assets/sprites.png*', r => ++asked <= 1 ? r.abort() : r.continue()) });
    await live(page); return `${await bright(page, 'after a second try')}, asked ${asked} times`;
  },
  async 'no sprite sheet'() {
    const page = await open({ route: p => p.route('**/assets/sprites.png*', r => r.abort()) });
    await page.waitForTimeout(2500); return bright(page, 'without the sheet');
  },
  async 'graphics taken and given back'() {
    const page = await open(); await live(page); await page.waitForTimeout(500);
    await lose(page); await page.waitForTimeout(600);
    const b = await bright(page, 'without graphics');
    await page.evaluate(() => taken.restoreContext()); await live(page); await page.waitForTimeout(500);
    await bright(page, 'with graphics again'); assert.deepEqual(page.errors, []);
    return b;
  },
  async 'graphics taken for good'() {
    const page = await open(); await live(page);
    for (let i = 0; i < 2; i++) { // a new canvas is made, twice at most
      await lose(page); await page.waitForTimeout(500); await bright(page, 'without graphics');
      await live(page); await page.waitForTimeout(400); await bright(page, 'on a new canvas');
    }
    await lose(page); await page.waitForTimeout(4000);
    const b = await bright(page, 'after giving up'); assert.equal(await said(page), 'All quiet tonight');
    assert.deepEqual(page.errors, []);
    return b;
  },
  async 'no 3D at all'() {
    await browser.close(); browser = await chromium.launch({ args: ['--disable-webgl', '--disable-gpu'] });
    const page = await open(); await page.waitForTimeout(2500);
    const b = await bright(page, 'with the flat town'); assert.deepEqual(page.errors, []);
    await browser.close(); browser = await start(); return b;
  },
  async 'ten visits'() {
    const page = await open(); await live(page);
    await page.evaluate(() => { window.AVIntro = null; });
    for (let i = 0; i < 10; i++) {
      await page.locator('[data-m="new"]').click(); await page.locator('#back').click(); await live(page);
    }
    const n = await page.evaluate(() => alive().length);
    assert.ok(n <= 3, `${n} sets of graphics are still held after ten visits`);
    await bright(page, 'on the eleventh visit'); assert.deepEqual(page.errors, []);
    return `${n} still held`;
  },
  async 'guide over the title'() {
    const page = await open(); await live(page);
    await page.locator('[data-m="rules"]').click(); await page.waitForTimeout(300);
    const drawn = () => page.evaluate(async () => { const n = draws; await new Promise(f => setTimeout(f, 700)); return draws - n; });
    assert.equal(await drawn(), 0, 'the town rests under How to Play');
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('.guide-modal').count(), 0, 'Escape closes How to Play');
    assert.ok(await drawn() > 0, 'the town moves again');
    return 'rests and wakes';
  },
};
const start = () => chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
(async () => {
  browser = await start(); const failed = [];
  for (const [name, run] of Object.entries(cases)) {
    if (only.length && !only.some(o => name.includes(o))) continue;
    try { console.log(`ok    ${name}: ${await run()}`); } catch (e) { failed.push(name); console.log(`FAIL  ${name}: ${e.message.split('\n')[0]}`); }
    for (const c of browser.contexts()) await c.close();
  }
  if (failed.length) { console.error(`${failed.length} failed`); process.exit(1); }
  console.log('The title is never empty.'); process.exit(0);
})();
