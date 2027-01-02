#!/usr/bin/env node
/**
 * Guards the paper-arcade look (see the theme tokens at the end of css/style.css) against regressions.
 * Opens How to Play (Start), the Vs Guide, the character studio, the sprite builder and the battle results, and checks the computed styles of their key
 * parts: light "paper" cards, thick ink outlines, hard ink drop shadows and the pink / yellow buttons.
 *
 *   python3 -m http.server 8765 &   node tools/test_arcade_style_browser.cjs
 *
 * On a small touch phone it also opens the typing screen (search and name), Full details on every studio step and the
 * new-game question, and checks that nothing is cut off, that the words can be read and that Cancel leaves the save alone.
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

/** Words in `sel` that go past the side of the panel or have too little contrast with the card they are on. */
const unreadable = (page, sel) => page.evaluate(sel => {
  const root = document.querySelector(sel), box = root.getBoundingClientRect(), out = [];
  if (root.scrollWidth > root.clientWidth + 1) out.push(`scrolls sideways (${root.scrollWidth} in ${root.clientWidth})`);
  const nums = c => (c.match(/[\d.]+/g) || []).map(Number);
  const lum = c => c.slice(0, 3).map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((n, v, i) => n + v * [.2126, .7152, .0722][i], 0);
  const back = e => { for (; e; e = e.parentElement) { const cs = getComputedStyle(e), c = nums(cs.backgroundColor); if (c.length === 3 || c[3] > .9) return c; const g = cs.backgroundImage.match(/rgba?\([^)]*\)/); if (g) return nums(g[0]); } return [255, 255, 255]; };
  for (const e of root.querySelectorAll('*')) {
    if (![...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()) || !e.getClientRects().length) continue;
    const r = e.getBoundingClientRect(), a = lum(nums(getComputedStyle(e).color)), b = lum(back(e)), ratio = (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
    if (r.right > box.right + 1 || r.left < box.left - 1) out.push(`"${e.textContent.trim()}" is cut off`);
    if (ratio < 4.5 && !e.matches('.primary')) out.push(`"${e.textContent.trim()}" has contrast ${ratio.toFixed(1)}`);
  }
  return out;
}, sel);

async function phoneScreens(browser, errors) {
  const say = (screen, list) => list.forEach(t => problems.push(`${screen}: ${t}`)), is = (screen, ok, text) => { if (!ok) problems.push(`${screen}: ${text}`); };
  const ctx = await browser.newContext({ viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true }), page = await ctx.newPage();
  page.setDefaultTimeout(30000); page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
  await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 }); await page.waitForSelector('[data-m="new"]', { timeout: 60000 });
  // the typing screen is reached from the old cast's universe search: AVData.PREMADES.source 'cards'
  await page.evaluate(() => { window.AVIntro = null; AVPrologue.due = () => false; AVData.PREMADES.source = 'cards'; });
  await page.tap('[data-m="new"]'); await page.tap('#premade-path');

  await page.tap('#universe-query'); await page.waitForSelector('.text-entry-overlay');
  is('typing screen', (await look(page, '.text-entry-overlay')).bgImage === await page.evaluate(() => getComputedStyle(document.querySelector('.setup-shell')).backgroundImage), 'the stage is not the one of the menus');
  await expect(page, 'typing screen', '.text-entry-field', { paper: true, ink: true });
  await expect(page, 'typing screen', '.text-entry-result', { paper: true, ink: true, shadow: true });
  await expect(page, 'typing screen', '.text-entry-close', { paper: true, ink: true, shadow: true });
  await expect(page, 'typing screen', '[data-text-cancel]', { paper: true, ink: true, shadow: true });
  await expect(page, 'typing screen', '[data-text-done]', { fill: PINK, ink: true, shadow: true });
  const past = () => page.evaluate(() => [...document.querySelectorAll('.text-entry-overlay *')].filter(e => e.getClientRects().length && e.getBoundingClientRect().right > innerWidth + 1).map(e => `${e.className || e.tagName} goes past the right edge`));
  const count = () => page.locator('.text-entry-summary').textContent();
  await page.fill('#text-entry-input', 'gale high'); say('typing screen', await past()); // a chapter of the original roster; borrowed names find nothing
  is('typing screen', /^1 universe found/.test(await count()), await count());
  await page.fill('#text-entry-input', 'zzz');
  is('typing screen', await count() === '0 universes found', await count()); await expect(page, 'typing screen', '.text-entry-empty', { paper: true, ink: true, shadow: true });
  // on its side with the keyboard up
  await page.fill('#text-entry-input', ''); await page.setViewportSize({ width: 667, height: 190 }); await page.waitForTimeout(200);
  const whole = await page.evaluate(() => { const list = document.querySelector('.text-entry-results').getBoundingClientRect(), r = document.querySelector('.text-entry-result').getBoundingClientRect(); return r.top >= list.top && r.bottom <= Math.min(list.bottom, innerHeight); });
  is('typing screen', whole, 'no whole result over the keyboard at 667×190'); say('typing screen', await past());
  is('typing screen', await page.locator('[data-text-done]').isVisible() && await page.locator('.text-entry-close').isVisible(), 'Done or Close is missing at 667×190');
  await page.tap('.text-entry-close'); await page.setViewportSize({ width: 320, height: 568 });

  await page.waitForTimeout(400); await page.tap('#back'); await page.waitForTimeout(400); await page.tap('#create-path'); await page.waitForTimeout(400); await page.tap('#look-class');
  // side by side on a wider phone: the ultimate paths stay clear of the subclass name and its element
  for (const width of [402, 320]) {
    await page.setViewportSize({ width, height: 700 }); await page.tap('#studio-more'); await page.waitForSelector('.profile-branch');
    say(`full details at ${width}`, await page.evaluate(() => [...document.querySelectorAll('.profile-branch')].flatMap(b => {
      const box = e => e.getBoundingClientRect(), hit = (a, c) => a.left < c.right - 1 && a.right > c.left + 1 && a.top < c.bottom - 1 && a.bottom > c.top + 1, card = box(b);
      const right = [...b.querySelectorAll('li, li span, .profile-ultimate-label')];
      return [...b.querySelectorAll('h4, .tag')].flatMap(l => right.filter(r => hit(box(l), box(r))).map(r => `"${r.textContent.trim()}" is over "${l.textContent.trim()}"`)).concat([...b.querySelectorAll('*')].filter(e => box(e).right > card.right).map(e => `"${e.textContent.trim()}" leaves its card`));
    })));
    await page.waitForTimeout(400); await page.tap('#close-studio-detail'); await page.waitForTimeout(400);
  }
  await page.setViewportSize({ width: 320, height: 568 });
  for (const step of ['class', 'element', 'trait']) {
    await page.tap('#studio-more'); await page.waitForSelector('.studio-guide-modal');
    await expect(page, `full details, ${step}`, '.studio-guide-modal', { paper: true, ink: true, shadow: true });
    say(`full details, ${step}`, await unreadable(page, '.studio-guide-modal'));
    await page.waitForTimeout(400); await page.tap('#close-studio-detail'); await page.waitForTimeout(400); // slower than a double tap
    if (step !== 'trait') { await page.tap('#step-next'); await page.waitForTimeout(400); }
  }
  // starting over asks first, and Cancel changes nothing
  const KEY = 'animevs_adventure_save_v1', SAVE = '{"v":1, "gold": 77}';
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [KEY, SAVE]);
  await page.tap('#go'); await page.waitForSelector('.quit-confirm');
  await expect(page, 'new game', '.menu-panel', { paper: true, ink: true, shadow: true });
  await expect(page, 'new game', '#newgame-stay', { paper: true, ink: true, shadow: true });
  await expect(page, 'new game', '#newgame-go', { fill: PINK, ink: true, shadow: true });
  is('new game', await page.evaluate(() => document.activeElement.id) === 'newgame-stay', 'Cancel is not in focus');
  say('new game', await unreadable(page, '.menu-panel'));
  await page.waitForTimeout(400); await page.tap('#newgame-stay');
  is('new game', !await page.locator('.menu-panel').count() && await page.locator('.custom-studio').count() === 1, 'Cancel does not go back to the studio');
  is('new game', await page.evaluate(k => localStorage.getItem(k), KEY) === SAVE, 'Cancel changed the save');
  await ctx.close();
}

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH });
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
    await page.evaluate(() => { window.AVIntro = null; AVPrologue.due = () => false; });
    await page.click('[data-m="new"]');
    // the setup screens before it: Create Your Fighter, Settings, Select A Universe, Choose Your Look
    await expect(page, 'fighter start', '#create-path', { paper: true, ink: true, shadow: true });
    await expect(page, 'fighter start', '#back', { paper: true, ink: true, shadow: true });
    await page.click('#settings-path');
    await expect(page, 'settings', '[data-setting="speed"]', { paper: true, ink: true, shadow: true });
    await expect(page, 'settings', '#done', { fill: YELLOW, ink: true, shadow: true });
    await page.click('#done'); await page.click('#premade-path');
    // Select A Premade offers the people who can be recruited: six tiles (five worlds and Unbound), then a world's ten
    await expect(page, 'worlds', '.world-tile', { ink: true, shadow: true });
    await expect(page, 'worlds', '.world-lead', { paper: true, ink: true, shadow: true });
    if (await page.locator('.world-tile').count() !== 6) problems.push('worlds: not six world tiles');
    await page.click('.world-tile'); await page.waitForSelector('.premade-recruit .ten-chip');
    await expect(page, 'world heroes', '.premade-recruit .studio-detail', { paper: true, ink: true, shadow: true });
    await expect(page, 'world heroes', '.ten-chip:not(.on)', { paper: true, ink: true, shadow: true });
    await expect(page, 'world heroes', '.ten-chip.on', { fill: YELLOW, ink: true, shadow: true });
    await expect(page, 'world heroes', '.premade-recruit .studio-footer .btn.primary', { fill: PINK, ink: true, shadow: true });
    (await unreadable(page, '.premade-recruit .studio-detail')).forEach(t => problems.push(`world heroes: ${t}`));
    // the Siegelings tile's second group (its animated creatures): two pills and a pager over the same ten chips
    await expect(page, 'world heroes', '.ten-group.on', { fill: YELLOW, ink: true });
    await expect(page, 'world heroes', '.ten-group:not(.on)', { paper: true, ink: true });
    await page.click('[data-ten-group="creatures"]'); await page.waitForSelector('.premade-creature .ten-chip.on');
    await expect(page, 'creature heroes', '.premade-creature .studio-detail', { paper: true, ink: true, shadow: true });
    await expect(page, 'creature heroes', '.ten-chip.on', { fill: YELLOW, ink: true, shadow: true });
    await expect(page, 'creature heroes', '.ten-page:not(:disabled)', { fill: PINK, ink: true });
    (await unreadable(page, '.premade-creature .studio-detail')).forEach(t => problems.push(`creature heroes: ${t}`));
    await page.click('#back'); await page.waitForSelector('.world-tile'); await page.click('#back');
    // the old cast's picker is one value away (AVData.PREMADES.source 'cards') and keeps its look
    await page.evaluate(() => { AVData.PREMADES.source = 'cards'; }); await page.click('#premade-path');
    await expect(page, 'universes', '.uni-tile', { ink: true, shadow: true });
    await expect(page, 'universes', '.arc-input', { paper: true, ink: true });
    await expect(page, 'universes', '#uni-random', { fill: YELLOW, ink: true, shadow: true });
    await page.click('#back'); await page.evaluate(() => { AVData.PREMADES.source = 'recruits'; }); await page.click('#create-path');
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
    await page.click('#look-custom'); await page.waitForSelector('.sb-tab .sb-thumb');
    await expect(page, 'sprite builder', '.sb-tab', { paper: true, ink: true, inkSide: 'right', shadow: true });
    await expect(page, 'sprite builder', '.sb-stage', { ink: true, shadow: true });
    await expect(page, 'sprite builder', '.sb-dice', { fill: YELLOW, ink: true, shadow: true });
    await expect(page, 'sprite builder', '.sb-tabbtn:not(.sel)', { paper: true, ink: true, shadow: true });
    await expect(page, 'sprite builder', '.sb-foot .btn.primary', { fill: PINK, ink: true, shadow: true });
    await expect(page, 'sprite builder', '.sb-foot #sb-done', { paper: true, ink: true, shadow: true });
    await expect(page, 'sprite builder', '.sb-thumb:not(.sel)', { paper: true, ink: true, shadow: true });
    await expect(page, 'sprite builder', '.sb-arrow', { fill: YELLOW, ink: true, shadow: true });

    // full screen: the stage covers the page and Back is a paper button
    await page.click('#sb-canvas'); await page.waitForSelector('#sb-unzoom', { state: 'visible' });
    await expect(page, 'sprite full screen', '.sb-unzoom', { paper: true, ink: true, shadow: true });
    await page.waitForTimeout(400); await page.click('#sb-unzoom');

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

    // Close the first page before opening phoneScreens so the Sprite Builder WebGL loop doesn't starve SwiftShader.
    await page.close();

    // 2c. Typing screen, Full details and the new-game question, on the smallest phone
    await phoneScreens(browser, errors);

    if (errors.length) problems.push(`page errors: ${errors.join('; ')}`);
    if (problems.length) { console.error('Paper-arcade style check FAILED:\n  ' + problems.join('\n  ')); process.exitCode = 1; }
    else console.log('Paper-arcade style check passed: how to play, guide, fighter start, settings, universes, look choice, typing screen, studio, full details, new-game question, sprite builder and battle results.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
