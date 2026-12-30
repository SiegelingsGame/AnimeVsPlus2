#!/usr/bin/env node
// Scratch only: Willowmere's title stills, people hidden, first live frame, 547x720 and 1872x720.
const fs = require('node:fs'), path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765', OUT = process.env.OUT || 'out';
fs.mkdirSync(OUT, { recursive: true });
const log = (...a) => { console.log(...a); fs.appendFileSync(path.join(OUT, 'log.txt'), a.join(' ') + '\n'); };
(async () => {
  const browser = await chromium.launch({ headless: true, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const [w, h, tag] of [[547, 720, 'tall'], [1872, 720, 'wide']]) {
    try {
      const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
      const page = await context.newPage();
      await page.addInitScript(() => {
        localStorage.setItem('animevsInstallGuideDismissed.v1', '1');
        const hide = () => { const V = window.AVWorld3D; if (V?.prototype?.placeActor && !V.prototype.placeActor.hidden) { const real = V.prototype.placeActor; const f = function (id, ...rest) { const r = real.call(this, id, ...rest); const a = this.actors?.get(id); if (a) a.seen = false; return r; }; f.hidden = true; V.prototype.placeActor = f; } };
        const t = setInterval(hide, 5); setTimeout(() => clearInterval(t), 60000);
      });
      await page.goto(URL, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => document.querySelector('#attract-host.live'), null, { timeout: 90000, polling: 16 });
      await page.addStyleTag({ content: 'body *:not(#attract-host):not(#attract-host *) { visibility: hidden !important; } #attract-host, #attract-host * { visibility: visible !important; }' });
      let last = 0;
      for (const ms of [150, 700, 1500, 2500]) { await page.waitForTimeout(ms - last); last = ms; await page.locator('#attract-host').screenshot({ path: path.join(OUT, `title-${tag}-${ms}.png`) }); }
      log('ok', tag, JSON.stringify(await page.evaluate(() => { const r = document.querySelector('#attract-host').getBoundingClientRect(); return [r.width, r.height, !!window.AVWorld3D?.prototype?.placeActor?.hidden]; })));
      await context.close();
    } catch (e) { log('FAIL', tag, e.message.split('\n')[0]); }
  }
  await browser.close();
})().catch(e => { log('CRASH', e.stack); process.exitCode = 1; });
