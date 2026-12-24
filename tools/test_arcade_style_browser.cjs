#!/usr/bin/env node
/**
 * Guards the paper-arcade look (see the theme tokens at the end of css/style.css) against regressions.
 * Opens How to Play (Start), the Vs Guide, the character studio, the sprite builder and the battle results, and checks the computed styles of their key
 * parts: light "paper" cards, thick ink outlines, hard ink drop shadows and the pink / yellow buttons.
 *
 *   python3 -m http.server 8765 &   node tools/test_arcade_style_browser.cjs
 *
 * Exits non-zero and lists every part that drifted. Run it after any UI change to these screens.
 */
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs');
const path = require('node:path');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765';

// the theme: what each kind of part must look like
const INK = [42, 15, 74], PINK = [255, 79, 167], YELLOW = [255, 224, 102];
const rgb = s => (s.match(/\d+(\.\d+)?/g) || []).slice(0, 3).map(Number);
const near = (a, b, tol = 18) => a.length === 3 && a.every((v, i) => Math.abs(v - b[i]) <= tol);
const light = c => c.length === 3 && (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255 > 0.82;
const firstColor = s => { const m = s.match(/rgba?\([^)]*\)/); return m ? rgb(m[0]) : []; };

/** Read the computed look of the first element matching `sel`. */
async function look(page, sel) {
  return page.evaluate(sel => {
    const e = document.querySelector(sel); if (!e) return null;
    const cs = getComputedStyle(e);
    return { bg: cs.backgroundColor, bgImage: cs.backgroundImage, shadow: cs.boxShadow,
      sides: Object.fromEntries(['Top', 'Right', 'Bottom', 'Left'].map(k => [k.toLowerCase(), [cs[`border${k}Color`], parseFloat(cs[`border${k}Width`])]])) };
  }, sel);
}

const problems = [];
async function expect(page, screen, sel, rules) {
  const l = await look(page, sel);
  if (!l) { problems.push(`${screen}: ${sel} not found`); return; }
  const fill = l.bg !== 'rgba(0, 0, 0, 0)' ? rgb(l.bg) : firstColor(l.bgImage);
  if (rules.paper && !light(fill)) problems.push(`${screen}: ${sel} is not a light paper card (fill ${fill})`);
  if (rules.fill && !near(fill, rules.fill)) problems.push(`${screen}: ${sel} fill ${fill}, expected ${rules.fill}`);
  // the ink outline is read on one side (default top; a card with a coloured stripe on top names another side)
  const [bc, bw] = l.sides[rules.inkSide || 'top'];
  if (rules.ink && !(near(rgb(bc), INK) && bw >= 2)) problems.push(`${screen}: ${sel} has no ink outline (${bc} ${bw}px)`);
  if (rules.shadow && !(l.shadow.includes('rgb(42, 15, 74)') && /rgb\(42, 15, 74\) 0px [3-9]px 0px/.test(l.shadow))) problems.push(`${screen}: ${sel} has no hard ink drop shadow (${l.shadow})`);
}

(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    // a hook to open the battle results directly (same as tools/test_level_result_browser.cjs)
    await page.route('**/js/game.js*', async route => {
      const source = fs.readFileSync(path.join(__dirname, '..', 'js', 'game.js'), 'utf8');
      const hook = `  window.__testResult = () => {
        S = newState(E.createCharacter({ name: 'Hero', cls: 'FIGHTER', element: 'FIRE', isHero: true, universe: 'Naruto' }));
        const hero = E.makeUnit(S.roster[0], 'party'), foe = E.makeEnemy(D.REGIONS[0].enemies[0], 1);
        const B = E.newBattle([hero], [foe]); B.winner = 'party'; B.over = true; B.turn = 3;
        BT = { B, spec: { type: 'stage', ri: 0, si: 0 }, enc: { title: 'Road Ambush', enemies: [foe], level: 1 }, ended: false, timer: null };
        endBattle();
      }; titleScreen();
    })();`;
      const body = source.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, hook);
      if (body === source) throw Error('Result hook not installed');
      await route.fulfill({ contentType: 'text/javascript', body });
    });
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.__testResult);

    // 1. Vs Guide (title → How to Play → Vs Guide)
    await page.click('[data-m="rules"]'); await page.waitForSelector('.gd-tab');
    // How to Play opens on the Start pitch: paper tiles and the pink Let's go button, on one page
    await page.waitForSelector('.start-tile');
    await expect(page, 'start', '.start-tile', { paper: true, ink: true, shadow: true });
    await expect(page, 'start', '.start-go', { fill: PINK, ink: true, shadow: true });
    await page.click('.gd-tab[data-gtab="vs"]'); await page.waitForTimeout(200);
    await expect(page, 'guide', '.modal', { paper: true, ink: true, shadow: true });
    await expect(page, 'guide', '.gd-tab.on', { fill: YELLOW, ink: true });
    await page.keyboard.press('Escape'); await page.evaluate(() => document.querySelector('.modal-bg')?.remove());

    // 2. Character studio (New Game → Create → class look)
    await page.evaluate(() => { window.AVIntro = null; });
    await page.click('[data-m="new"]');
    // the setup screens before it: Create Your Fighter, Settings, Select A Universe, Choose Your Look
    await expect(page, 'fighter start', '#create-path', { paper: true, ink: true, shadow: true });
    await expect(page, 'fighter start', '#back', { paper: true, ink: true, shadow: true });
    await page.click('#settings-path');
    await expect(page, 'settings', '[data-setting="speed"]', { paper: true, ink: true, shadow: true });
    await expect(page, 'settings', '#done', { fill: YELLOW, ink: true, shadow: true });
    await page.click('#done'); await page.click('#premade-path');
    await expect(page, 'universes', '.uni-tile', { ink: true, shadow: true });
    await expect(page, 'universes', '.arc-input', { paper: true, ink: true });
    await expect(page, 'universes', '#uni-random', { fill: YELLOW, ink: true, shadow: true });
    await page.click('#back'); await page.click('#create-path');
    await expect(page, 'look', '#look-class', { paper: true, ink: true, shadow: true });
    await expect(page, 'look', '#look-custom', { paper: true, ink: true, shadow: true });
    await page.click('#look-class');
    await page.waitForSelector('.custom-studio .studio-detail');
    await expect(page, 'studio', '.custom-studio .studio-detail', { paper: true, ink: true, shadow: true });
    await expect(page, 'studio', '.custom-studio .create-head #back', { paper: true, ink: true, shadow: true });
    await expect(page, 'studio', '.custom-studio .studio-arrow', { fill: YELLOW, ink: true, shadow: true });
    await expect(page, 'studio', '.custom-studio .studio-namebar .guide-btn', { fill: YELLOW, ink: true, shadow: true });
    await expect(page, 'studio', '.custom-studio .studio-namebar .studio-sound', { paper: true, ink: true, shadow: true });
    await expect(page, 'studio', '.custom-studio .studio-namebar .name-input', { paper: true, ink: true, shadow: true });
    await expect(page, 'studio', '.custom-studio .studio-current', { paper: true, ink: true, shadow: true });
    await expect(page, 'studio', '.custom-studio .studio-footer .btn.primary', { fill: PINK, ink: true, shadow: true });

    // 2b. Sprite builder (fighter menu → Create → Design your sprite)
    await page.click('#back'); // Back from the class look goes to Choose Your Look now, one step instead of two
    await page.click('#look-custom'); await page.waitForSelector('.sb-tab .sb-group');
    await expect(page, 'sprite builder', '.sb-tab', { paper: true, ink: true, inkSide: 'right', shadow: true });
    await expect(page, 'sprite builder', '.sb-stage', { ink: true, shadow: true });
    await expect(page, 'sprite builder', '.sb-dice', { fill: YELLOW, ink: true, shadow: true });
    await expect(page, 'sprite builder', '.sb-tabbtn:not(.sel)', { paper: true, ink: true, shadow: true });
    await expect(page, 'sprite builder', '.sb-foot .btn.primary', { fill: PINK, ink: true, shadow: true });

    // 3. Battle results (victory wizard)
    await page.evaluate(() => window.__testResult());
    await page.waitForSelector('[data-result-page="Battle results"]');
    await expect(page, 'results', '.modal.battle-results-modal', { paper: true, ink: true, shadow: true });
    await expect(page, 'results', '.results-header', { fill: PINK, ink: true, shadow: true });
    await expect(page, 'results', '.result-combat-stats > div', { paper: true, ink: true, shadow: true });
    await expect(page, 'results', '.result-mvp', { fill: YELLOW, ink: true, shadow: true });
    await expect(page, 'results', '.results-actions .btn.primary', { fill: PINK, ink: true, shadow: true });
    await page.click('#result-next'); await page.waitForSelector('[data-result-page="Party XP"]');
    await expect(page, 'results', '.result-fighter', { paper: true, ink: true, shadow: true });

    if (errors.length) problems.push(`page errors: ${errors.join('; ')}`);
    if (problems.length) { console.error('Paper-arcade style check FAILED:\n  ' + problems.join('\n  ')); process.exitCode = 1; }
    else console.log('Paper-arcade style check passed: how to play, guide, fighter start, settings, universes, look choice, studio, sprite builder and battle results.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
