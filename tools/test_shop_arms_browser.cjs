#!/usr/bin/env node
/** Browser check: Dojo + Arcana sell named arms with AP/slot prices (no slot+element picker). */
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { spawn } = require('node:child_process');

const PORT = 18000 + Math.floor(Math.random() * 1000);
const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'output');
const ART = process.platform === 'win32' ? path.join(OUT, 'shop-artifacts') : '/opt/cursor/artifacts';

async function waitForServer(url, ms = 15000) {
  const start = Date.now();
  while (Date.now() - start < ms) {
    try {
      await new Promise((resolve, reject) => {
        const req = http.get(url, res => { res.resume(); resolve(); });
        req.on('error', reject);
      });
      return;
    } catch {
      await new Promise(r => setTimeout(r, 200));
    }
  }
  throw new Error('server did not start');
}

async function enterWorldAt(page, world) {
  await page.evaluate(world => {
    const key = 'animevs_adventure_save_v1';
    const state = JSON.parse(localStorage.getItem(key));
    if (!state?.roster?.[0]) throw new Error('no save');
    const E = window.AVEngine;
    while (state.roster[0].level < 5) E.gainXp(state.roster[0], 9999);
    E.growthOf(state.roster[0]).askedLv = state.roster[0].level; // skip the level-up growth popup (test_growth_prompt_browser.cjs)
    state.gold = 5000;
    state.shopSeed = 7;
    state.dojoStock = {};
    state.arcana = {};
    state.inDojo = false;
    state.world = world;
    localStorage.setItem(key, JSON.stringify(state));
  }, world);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.locator('[data-m="cont"]').click(); await page.click('#create-path');
  await page.waitForFunction(() => !!document.querySelector('.xa'), null, { timeout: 10000 });
}

async function tapA(page, times = 1) {
  for (let i = 0; i < times; i++) {
    await page.evaluate(() => document.querySelector('.xa')?.click());
    await page.waitForTimeout(200);
  }
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  fs.mkdirSync(ART, { recursive: true });
  const server = spawn(process.platform === 'win32' ? 'python' : 'python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], {
    cwd: ROOT, stdio: 'ignore',
  });
  try {
    await waitForServer(`http://127.0.0.1:${PORT}/`);
    const browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    // the install-as-app guide opens over phone browser tabs and would catch the taps
    await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));

    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => { window.AVIntro = null; AVPrologue.due = () => false; }); // skip the opening music video
    await page.locator('[data-m="new"]').click();
    await page.locator('#create-path').click();
    await page.locator('#look-class').click();
    // step through the creator (Class, Element, Starting trait) to its last page
    for (let i = 0; i < 6 && await page.locator('#step-next').count(); i++) await page.locator('#step-next').click();
    await page.locator('#go').click();
    await page.waitForFunction(() => !!document.querySelector('.xa'), null, { timeout: 10000 });

    await enterWorldAt(page, { map: 'int:0:dojo', x: 7, y: 4, dir: 'up' });
    await tapA(page, 2); // talk to Dojo Master → opens the Dojo tab (Training first)
    if (!(await page.locator('[data-tab="dojo"]').count())) throw new Error('Dojo did not open');
    await page.locator('[data-sub="dojo|arms"]').click(); // arms are on the Dojo's Arms sub-tab
    if (await page.locator('[data-slot]').count()) throw new Error('Dojo still shows slot picker');
    if (await page.locator('[data-el]').count()) throw new Error('Dojo still shows element picker');
    const buyCount = await page.locator('#tab [data-buy]').count();
    if (!buyCount) throw new Error('Dojo has no Buy buttons');
    const dojoNames = await page.locator('#tab .mv b').evaluateAll(nodes => nodes.map(n => n.textContent.trim()));
    if (dojoNames.length < 3) throw new Error(`Expected named arms in Dojo, got ${JSON.stringify(dojoNames)}`);

    const dojoShot = path.join(OUT, 'dojo-named-arms.png');
    await page.screenshot({ path: dojoShot, fullPage: false });
    fs.copyFileSync(dojoShot, path.join(ART, 'dojo-named-arms.png'));
    fs.copyFileSync(dojoShot, path.join(ART, 'dojo-element-flair.png'));

    await page.locator('#tab [data-buy]').first().click();
    await page.waitForTimeout(300);
    if (!(await page.locator('text=Bought').count())) throw new Error('Buy failed');
    await page.locator('#eq').click();
    await page.waitForTimeout(200);

    await enterWorldAt(page, { map: 'int:0:arcana', x: 5, y: 6, dir: 'up' });
    await tapA(page, 2);
    if (!(await page.locator('[data-buy]').count())) throw new Error('Arcana has no Buy buttons');
    const arcanaNames = await page.locator('.mv b').evaluateAll(nodes => nodes.map(n => n.textContent.trim()));
    if (arcanaNames.length < 3) throw new Error(`Expected named arms in Arcana, got ${JSON.stringify(arcanaNames)}`);

    const arcanaShot = path.join(OUT, 'arcana-named-arms.png');
    await page.screenshot({ path: arcanaShot, fullPage: false });
    fs.copyFileSync(arcanaShot, path.join(ART, 'arcana-named-arms.png'));
    fs.copyFileSync(arcanaShot, path.join(ART, 'arcana-element-flair.png'));

    await browser.close();
    if (errors.length) throw new Error(`page errors: ${errors.join(' | ')}`);
    console.log('ok: dojo + arcana named arms', { dojoNames, arcanaNames });
  } finally {
    server.kill('SIGTERM');
  }
})().catch(err => {
  console.error(err);
  process.exit(1);
});
