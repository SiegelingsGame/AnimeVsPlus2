#!/usr/bin/env node
// Serve the repo with python3 -m http.server 8765 first.
// Universe trials offer a 1v1 Duel (one chosen fighter vs the foe at duel strength) or 3v1 vs an empowered foe
// (D.BATTLE_FORMATS). Checks Tales floors and the universe Boss Fight.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, devices } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765';
const SHOTS = process.env.FORMAT_SCREENSHOTS;

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH });
  const errors = [];
  try {
    for (const device of ['iPhone 13', 'iPhone SE']) {
      const page = await browser.newPage({ ...devices[device] });
      page.on('pageerror', e => errors.push(`${device}: ${e.message}`));
      await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
      await page.route('**/js/game.js*', route => {
        const source = fs.readFileSync(path.join(__dirname, '..', 'js', 'game.js'), 'utf8');
        const body = source.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `  window.formatFixture = () => {
          E.seed(1);
          S = newState(E.createCharacter({ name: 'Hero', cls: 'FIGHTER', element: 'FIRE', isHero: true, universe: 'Naruto' }));
          for (const [name, cls, element] of [['Kaede', 'SWORDSMAN', 'SWORD'], ['Brakk', 'TANK', 'EARTH']]) {
            const c = E.createCharacter({ name, cls, element, universe: 'Naruto' }); S.roster.push(c); S.party.push(c.id);
          }
          for (const c of S.roster) c.level = 25;
          S.ws.keys[P.PORTAL_SCENE.key] = 1; // the Universe Rift opens by rescue now, not by level (js/bastion.js)
          S.settings.cutscenes = 'off';
          enterWorld(true);
        };
        window.formatRun = () => [S.universeProgress.run.format, char(S.universeProgress.run.fighter).name];
        window.formatPause = () => { clearTimeout(BT.timer); BT = null; enterWorld(true); universePortal({ map: { id: 'town:0' } }); };
        window.formatState = () => BT && { units: BT.B.units.filter(u => u.side === 'party').map(u => u.name),
          foe: (({ maxHp, atk, def }) => ({ maxHp, atk, def }))(BT.B.units.find(u => u.side === 'enemy')), spec: BT.spec };
        window.formatBase = spec => (({ maxHp, atk, def }) => ({ maxHp, atk, def }))(buildEncounter({ ...spec, format: null }).enemies[0]);
        window.formatPortal = () => universePortal({ map: { id: 'town:0' } });
        window.formatBoss = universe => preBattle({ type: 'traitBoss', universe, ri: 5, biome: 'rift' });
        window.formatWin = () => { const f = BT.B.units.find(u => u.side === 'enemy'); f.hp = 0; f.dead = true; BT.B.over = true; BT.B.winner = 'party'; endBattle(); };
        window.formatQuit = () => { if (BT) clearTimeout(BT.timer); BT = null; S.universeProgress.run = null; enterWorld(true); };
        })();`);
        assert.notEqual(body, source, 'Format fixture installed');
        return route.fulfill({ contentType: 'text/javascript', body });
      });
      await page.goto(URL, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => window.formatFixture);
      await page.evaluate(() => formatFixture());

      // Tales: the floor panel asks for a format; Duel with Kaede puts only Kaede in vs a weakened foe.
      await page.evaluate(() => formatPortal());
      await page.locator('[data-start-tower="tale"]').click();
      await page.locator('.format-pick').waitFor();
      assert.equal(await page.locator('#go').count(), 0, 'No plain Battle! button: a format must be chosen');
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/format_${device.replace(/\W/g, '')}.png` });
      await page.locator('[data-duelist]', { hasText: 'Kaede' }).click();
      await page.locator('[data-format="duel"]').click();
      await page.waitForFunction(() => window.formatState());
      let st = await page.evaluate(() => formatState());
      let base = await page.evaluate(spec => formatBase(spec), st.spec);
      assert.deepEqual(st.units, ['Kaede'], 'Duel: one chosen fighter');
      assert.ok(st.foe.maxHp < base.maxHp * 0.5 && st.foe.atk < base.atk, 'Duel foe is weakened');
      assert.deepEqual(await page.evaluate(() => formatRun()), ['duel', 'Kaede'], 'The run saves its format');
      // Winning the floor: Next floor goes straight into floor 2 with the same format (chosen once per run).
      await page.evaluate(() => formatWin());
      // Step through the result pages (XP, rewards) to the summary.
      for (let i = 0; i < 12 && !(await page.locator('#x', { hasText: 'Next floor' }).count()); i++) {
        const next = page.locator('#result-next, #confirm-path');
        if (await next.count()) await next.first().click(); else await page.waitForTimeout(200);
      }
      await page.locator('#x', { hasText: 'Next floor' }).click();
      await page.waitForFunction(() => window.formatState()?.spec.floor === 2);
      st = await page.evaluate(() => formatState());
      assert.deepEqual(st.units, ['Kaede'], 'Floor 2 keeps the duel');
      assert.equal(await page.locator('.format-pick').count(), 0, 'No format prompt between floors');
      // Pausing and resuming from the portal keeps the duel too.
      await page.evaluate(() => formatPause());
      assert.match(await page.locator('.portal-run small').textContent(), /Duel: Kaede/);
      await page.locator('#resume-tower').click();
      await page.waitForFunction(() => window.formatState());
      assert.deepEqual((await page.evaluate(() => formatState())).units, ['Kaede'], 'Resume keeps the duel');
      await page.evaluate(() => formatQuit());

      // 3v1: the whole team vs an empowered foe.
      await page.evaluate(() => formatPortal());
      await page.locator('[data-start-tower="tale"]').click();
      await page.locator('[data-format="team"]').click();
      await page.waitForFunction(() => window.formatState());
      st = await page.evaluate(() => formatState());
      base = await page.evaluate(spec => formatBase(spec), st.spec);
      assert.deepEqual(st.units, ['Hero', 'Kaede', 'Brakk'], '3v1: whole team');
      assert.ok(st.foe.maxHp > base.maxHp * 1.3 && st.foe.atk > base.atk && st.foe.def > base.def, '3v1 foe is empowered');
      await page.evaluate(() => formatQuit());

      // Boss Fight: same choice.
      await page.evaluate(() => formatBoss('Naruto'));
      await page.locator('.format-pick').waitFor();
      await page.locator('[data-format="duel"]').click();
      await page.waitForFunction(() => window.formatState());
      st = await page.evaluate(() => formatState());
      assert.equal(st.units.length, 1, 'Boss duel: one fighter');
      await page.evaluate(() => formatQuit());
      await page.close();
    }
    assert.deepEqual(errors, []);
    console.log('Battle format check passed: Tales and Boss Fight offer 1v1 Duel and 3v1 Empowered on iPhone 13 and SE.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
