#!/usr/bin/env node
/* Stat changes float numbers over fighters: FLOG shows "▲ N ATK" on the thief and "▼ N ATK" on the victim,
 * in both the 3D arena and the 2D scene. Needs `python3 -m http.server 8765` in the repo root. */
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs');
const path = require('node:path');

(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1100, height: 680 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/js/game.js*', async route => {
      const source = fs.readFileSync(path.join(__dirname, '..', 'js', 'game.js'), 'utf8');
      const hook = `  window.__statPopTest = (mode) => {
        const hero = E.makeUnit(E.createCharacter({ name: 'Thief', cls: 'ASSASSIN', element: 'FIRE', isHero: true, level: 20 }), 'party');
        const foe = E.makeEnemy(D.REGIONS[0].enemies[0], 20);
        const battle = E.newBattle([hero], [foe]); battle.anims.length = 0; battle.events.length = 0;
        document.body.innerHTML = '<div class="studio-arena" style="position:fixed;inset:0"><canvas id="arena" class="arena"></canvas></div>';
        const Scene = mode === '3d' ? R.Battle3D : R.BattleScene;
        const scene = new Scene(document.getElementById('arena'), battle, { biome: 'outskirts', spriteFor: u => u.side === 'party' ? 'cls_ASSASSIN' : 'en_Hill Bandit' });
        hero.moves.enhancer = { name: 'Power Steal', type: 'FLOG', ap: 20 }; hero.stamina = 100;
        E.act(battle, hero, 'enhancer', foe.uid);
        scene.consume();
        // Hold the numbers on screen for the screenshot (software WebGL can take a while to draw the first frames).
        if (window.__holdPops) { const t = performance.now(); scene.pops.forEach(p => { p.t0 = t; p.dur = 20000; }); scene.callouts.forEach(c => { c.t0 = t; c.dur = 20000; }); }
        return { all: scene.pops.map(p => ({ uid: p.uid, text: p.text, color: p.color })), hero: hero.uid, foe: foe.uid };
      }; titleScreen();
    })();`;
      const body = source.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, hook);
      if (body === source) throw Error('Browser hook was not installed');
      await route.fulfill({ contentType: 'text/javascript', body });
    });
    const url = process.env.GAME_URL || 'http://127.0.0.1:8765';
    for (const mode of ['3d', '2d']) {
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => typeof window.__statPopTest === 'function');
      if (process.env.SHOT_DIR) await page.evaluate(() => { window.__holdPops = true; });
      const r = await page.evaluate(m => window.__statPopTest(m), mode);
      const texts = r.all.map(p => p.text);
      const up = texts.find(t => /^▲ \d+ ATK$/.test(t)), down = texts.find(t => /^▼ \d+ ATK$/.test(t));
      if (!up || !down) throw Error(`${mode}: missing ATK pops, got ${JSON.stringify(texts)}`);
      if (up.slice(2) !== down.slice(2)) throw Error(`${mode}: stolen and gained ATK differ: ${up} / ${down}`);
      if (mode === '3d') {
        if (r.all.find(p => p.text === up).uid !== r.hero || r.all.find(p => p.text === down).uid !== r.foe) throw Error('3d: pops on the wrong fighters');
      }
      await page.waitForTimeout(1500);
      if (process.env.SHOT_DIR) await page.screenshot({ path: path.join(process.env.SHOT_DIR, `stat-pops-${mode}.png`) });
      console.log(`${mode}: ${up} / ${down}`);
    }
    if (errors.length) throw Error(errors.join('\n'));
    console.log('stat pops ok');
  } finally { await browser.close(); }
})().catch(e => { console.error(e.message); process.exit(1); });
