#!/usr/bin/env node
// Lv 4 speciality looks: the picker shows each speciality's own LPC variant (three different sheets), choosing one
// gives the fighter that look, and it survives a reload. Serve the repo first (python3 -m http.server 8765).
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs');
const path = require('node:path');
(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/js/game.js', async route => {
      const source = fs.readFileSync(path.join(__dirname, '..', 'js', 'game.js'), 'utf8');
      const hook = `  window.__spec = () => {
        const c = E.createCharacter({ name: 'Mira', cls: 'SUMMONER', element: 'PSYCHIC', level: 4, isHero: true, universe: 'Naruto' });
        c.subclass = { element: 'PSYCHIC', name: 'Mindbinder' }; c.sprite = D.SUBCLASS_SPRITES.SUMMONER.PSYCHIC;
        delete c.speciality; c.pendingChoices = ['ultimate'];
        S = newState(c);
        const hero = E.makeUnit(S.roster[0], 'party'), foe = E.makeEnemy(D.REGIONS[0].enemies[0], 1);
        const B = E.newBattle([hero], [foe]); B.winner = 'party'; B.over = true; B.turn = 3;
        S.settings.cutscenes = 'off';
        BT = { B, spec: { type: 'stage', ri: 0, si: 0 }, enc: { title: 'Road Ambush', enemies: [foe], level: 1 }, ended: false, timer: null };
        endBattle();
      };
      window.__look = () => spriteForChar(S.roster[0]); titleScreen();
    })();`;
      const body = source.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, hook);
      if (body === source) throw Error('Speciality hook not installed');
      await route.fulfill({ contentType: 'text/javascript', body });
    });
    await page.goto(process.env.GAME_URL || 'http://127.0.0.1:8765', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.__spec && window.AVLpc);
    await page.evaluate(() => window.__spec());
    await page.locator('#result-choice [data-choice]').first().waitFor();
    const options = await page.locator('#result-choice [data-choice]').evaluateAll(bs => bs.map(b => ({ el: b.dataset.choice, img: (b.querySelector('.pxi')?.getAttribute('style') || '').match(/assets\/lpc\/([a-z_]+)\.png/)?.[1] })));
    const sheets = new Set(options.map(o => o.img));
    if (options.length !== 3 || sheets.size !== 3 || ![...sheets].every(s => /^spec_mindbinder_/.test(s || ''))) throw Error(`Options do not show three speciality looks: ${JSON.stringify(options)}`);
    const out = path.join(__dirname, '..', 'output');
    fs.mkdirSync(out, { recursive: true });
    await page.locator('[data-choice="DRACONIC"]').click();
    await page.waitForTimeout(400);
    if (!process.env.SKIP_SCREENSHOT) await page.screenshot({ path: path.join(out, 'speciality-picker.png') });
    await page.evaluate(() => document.querySelector('#confirm-path').click());
    const look = await page.evaluate(() => window.__look());
    if (look !== 'lpc:SPEC_mindbinder_DRACONIC_draconic') throw Error(`Wrong look after choosing Dragon Caller: ${look}`);
    // the save keeps the subclass sprite + speciality; the look is derived, so it survives a reload
    const saved = await page.evaluate(() => { const c = JSON.parse(localStorage.getItem('animevs_adventure_save_v1')).roster[0]; return { sprite: c.sprite, speciality: c.speciality }; });
    if (saved.sprite !== 'sc_mindbinder' || saved.speciality?.element !== 'DRACONIC') throw Error(`Unexpected save: ${JSON.stringify(saved)}`);
    if (errors.length) throw Error(`Page errors: ${errors.join('; ')}`);
    console.log(JSON.stringify({ options, look, saved }));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
