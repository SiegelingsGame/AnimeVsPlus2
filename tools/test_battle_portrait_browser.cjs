#!/usr/bin/env node
/** Portrait mobile battle HUD: right-hand lower-right moves + bottom utils. */
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { spawn } = require('node:child_process');

const PORT = 19000 + Math.floor(Math.random() * 1000);
const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'output');
const ART = '/opt/cursor/artifacts';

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

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  fs.mkdirSync(ART, { recursive: true });
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], {
    cwd: ROOT, stdio: 'ignore',
  });
  try {
    await waitForServer(`http://127.0.0.1:${PORT}/`);
    const browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));

    await page.route('**/js/game.js', async route => {
      const source = fs.readFileSync(path.join(ROOT, 'js', 'game.js'), 'utf8');
      const hook = `  window.__portraitFight = {
        start() {
          S = newState(E.createCharacter({ name: 'Kaito', cls: 'FIGHTER', element: 'FIRE', level: 8, isHero: true, universe: 'Naruto' }));
          S.settings.auto = false; S.settings.speed = 1; S.settings.cutscenes = 'off';
          const foe = E.makeEnemy(D.REGIONS[0].enemies[0], 2);
          startBattle({ type: 'stage', ri: 0, si: 0 }, { title: 'Road Ambush', enemies: [foe], level: 2, flee: true });
        },
        ready() {
          return !!(BT && BT.waiting && document.querySelectorAll('.act-moves .act').length);
        }
      }; titleScreen();
    })();`;
      const body = source.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, hook);
      if (body === source) throw new Error('portrait fight hook not installed');
      await route.fulfill({ contentType: 'text/javascript', body });
    });

    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.__portraitFight, null, { timeout: 10000 });
    await page.evaluate(() => window.__portraitFight.start());

    // Skip entry splash / enemy turns until player actions appear.
    for (let i = 0; i < 40; i++) {
      if (await page.evaluate(() => window.__portraitFight.ready())) break;
      const entry = page.locator('.battle-entry');
      if (await entry.count()) await entry.dispatchEvent('pointerdown').catch(() => {});
      await page.waitForTimeout(250);
    }
    if (!(await page.evaluate(() => window.__portraitFight.ready()))) {
      throw new Error('player action pad never appeared');
    }

    const layout = await page.evaluate(() => {
      const moves = document.querySelector('.act-moves');
      const utils = document.querySelector('.act-utils');
      const log = document.querySelector('.fight-console .log');
      const box = document.querySelector('.battle.full');
      const b = box.getBoundingClientRect();
      const m = moves.getBoundingClientRect();
      const u = utils.getBoundingClientRect();
      const l = log.getBoundingClientRect();
      return {
        movesRight: m.left > b.width * 0.42,
        movesBottom: m.bottom > b.height * 0.55,
        utilsBottom: u.top > b.height * 0.72,
        logLeftOfMoves: l.right <= m.left + 12,
        moveCount: moves.querySelectorAll('.act').length,
        utilCount: utils.querySelectorAll('.act').length,
        midX: (m.left + m.right) / 2 / b.width,
      };
    });
    if (!layout.movesRight) throw new Error(`moves not on right: ${JSON.stringify(layout)}`);
    if (!layout.movesBottom) throw new Error(`moves not lower: ${JSON.stringify(layout)}`);
    if (!layout.utilsBottom) throw new Error(`utils not near bottom: ${JSON.stringify(layout)}`);
    if (!layout.logLeftOfMoves) throw new Error(`log not left of moves: ${JSON.stringify(layout)}`);
    if (layout.moveCount < 2) throw new Error(`expected move pad, got ${layout.moveCount}`);
    if (layout.utilCount < 2) throw new Error(`expected util strip, got ${layout.utilCount}`);

    const shot = path.join(OUT, 'battle-portrait-righthand.png');
    await page.screenshot({ path: shot, fullPage: false });
    fs.copyFileSync(shot, path.join(ART, 'battle-portrait-righthand.png'));

    await browser.close();
    if (errors.length) throw new Error(`page errors: ${errors.join(' | ')}`);
    console.log('ok: portrait right-hand battle dock', layout);
  } finally {
    server.kill('SIGTERM');
  }
})().catch(err => {
  console.error(err);
  process.exit(1);
});
