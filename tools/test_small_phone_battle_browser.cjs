/* Upright phones in battle: the arena gets the room, not the buttons. No stat strip under the dock, compact buttons on
 * short screens, and every move still readable and big enough to press. SHOTS=<folder> saves a picture of each case. */
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
// [width, height, the most of the screen the buttons may take]
const SCREENS = [[320, 568, 0.4], [375, 667, 0.35], [390, 664, 0.35], [393, 800, 0.36]];
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH });
  const run = async ([width, height, most]) => {
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' }), errors = [], at = `${width}x${height}`;
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
    await page.route('**/js/game.js*', async route => {
      const source = fs.readFileSync(path.join(__dirname, '..', 'js', 'game.js'), 'utf8');
      const body = source.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `  window.__small = size => {
        S = newState(E.charFromCard(E.findCard('E Rank Jin Woo'), { isHero: true, level: 5, gear: { ...STARTER_GEAR } })); unlockChick(S);
        Object.assign(S.settings, { ultMeter: true, showFoeCards: true, cutscenes: 'off' });
        for (const cls of ['MAGE', 'TANK'].slice(0, size - 1)) { const c = E.createCharacter({ name: cls, cls, element: 'FIRE', level: 5, gear: { ...STARTER_GEAR } }); S.roster.push(c); S.party.push(c.id); }
        const spec = { type: 'stage', ri: 0, si: size > 1 ? 2 : 0 }; startBattle(spec, buildEncounter(spec));
      }; titleScreen();\n})();`);
      if (body === source) throw Error('Battle hook not installed');
      await route.fulfill({ contentType: 'text/javascript', body });
    });
    await page.goto(process.env.GAME_URL || 'http://127.0.0.1:8765', { timeout: 60000 }); await page.waitForFunction(() => window.__small);
    for (const size of [1, 3]) {
      await page.evaluate(n => __small(n), size); await page.locator('.ah-deck.waiting').waitFor({ timeout: 60000 }); await page.waitForTimeout(900);
      if (process.env.SHOTS) await page.screenshot({ path: path.join(process.env.SHOTS, `small-${at}-${size}.png`) });
      const r = await page.evaluate(() => {
        const box = e => e.getBoundingClientRect(), stage = box(document.querySelector('.ah-stage')), buttons = [...document.querySelectorAll('.ah-stage button')].filter(b => box(b).height);
        return { share: stage.height / innerHeight, strip: getComputedStyle(document.querySelector('.ah-statline')).display, moves: document.querySelectorAll('.ah-deck button').length,
          small: buttons.filter(b => box(b).height < 32).map(b => b.textContent), off: buttons.filter(b => box(b).left < 0 || box(b).right > innerWidth + 1 || box(b).bottom > innerHeight).map(b => b.textContent),
          over: buttons.flatMap(b => { const c = b.querySelector('.ah-cost'), n = b.querySelector('.ah-name'); if (!c || !n) return []; const t = document.createRange(); t.selectNodeContents(n); return box(c).top + 4 < box(t).bottom && box(c).left < Math.min(box(t).right, box(n).right) && innerHeight <= 720 ? [n.textContent] : []; }),
          chips: [...document.querySelectorAll('.ah-party .bp.up .bp-stats [data-term]')].map(e => e.dataset.term) };
      });
      assert.ok(r.share <= most, `${at}: the buttons take ${Math.round(r.share * 100)}% of the screen`);
      assert.equal(r.strip, 'none', at); assert.ok(r.moves >= 5, `${at}: ${r.moves} buttons`);
      for (const k of ['small', 'off', 'over']) assert.deepEqual(r[k], [], `${at}, party of ${size}: ${k}`);
      for (const term of ['atk', 'def', 'spd']) assert.ok(r.chips.includes(term), `${at}: ${term} is on the raised card (${r.chips})`);
    }
    assert.deepEqual(errors, []); await page.close(); console.log(`ok ${at}`);
  };
  try { for (let i = 0; i < SCREENS.length; i += 2) await Promise.all(SCREENS.slice(i, i + 2).map(run)); } finally { await browser.close(); }
  console.log('Small phone battle layout passed.');
})().catch(e => { console.error(e); process.exitCode = 1; });
