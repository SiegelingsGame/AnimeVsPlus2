#!/usr/bin/env node
// Serve the repo with python3 -m http.server 8765 first.
// Playtest traits: equip one in Gear, take Zero Point into a full-party battle and Resolve. The copy joins as a fourth
// fighter in the arena and the HUD, and the saved fighter keeps its own trait and HP.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, devices } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765';
const SHOTS = process.env.TRAIT_SCREENSHOTS;

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH });
  const errors = [];
  try {
    const page = await browser.newPage({ ...devices['iPhone 13'] });
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
    await page.route('**/js/game.js*', route => {
      const source = fs.readFileSync(path.join(__dirname, '..', 'js', 'game.js'), 'utf8');
      const body = source.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `  window.traitFixture = () => {
        E.seed(1);
        S = newState(E.createCharacter({ name: 'Hero', cls: 'FIGHTER', element: 'FIRE', isHero: true, universe: 'Naruto' }));
        for (const [name, cls, element] of [['Kaede', 'SWORDSMAN', 'SWORD'], ['Brakk', 'TANK', 'EARTH']]) {
          const c = E.createCharacter({ name, cls, element, universe: 'Naruto' }); S.roster.push(c); S.party.push(c.id);
        }
        for (const c of S.roster) c.level = 25;
        const kit = E.createCharacter({ name: 'Kit', cls: 'FIGHTER', element: 'FIRE', level: 25, universe: 'Naruto' });
        Object.assign(S.roster[0], { moves: kit.moves, equipped: kit.equipped });
        S.settings.cutscenes = 'off';
        enterWorld(true); UI.gear = 'newtraits'; hub('gear');
      };
      window.traitHero = () => ({ testTrait: S.roster[0].testTrait || null, universe: S.roster[0].universe, hp: S.roster[0].hp ?? null });
      window.traitFight = () => {
        const foe = E.makeEnemy({ name: 'Hill Bandit', cls: 'FIGHTER', element: 'EARTH' }, 25);
        foe.maxHp = foe.hp = 1e6;
        startBattle({ type: 'test', ri: 0 }, { title: 'Trait test', enemies: [foe] });
      };
      window.traitMine = () => { // hold the battle on the hero's turn, ready to Resolve
        clearTimeout(BT.timer); BT.entering = false; document.querySelector('.battle-entry')?.remove(); document.querySelector('.battle .hud').inert = false;
        const u = BT.B.units[0]; u.focusCount = 1; u.stamina = 80; BT.B.current = u.uid; BT.waiting = true; renderBattle();
      };
      window.traitState = () => ({ units: BT.B.units.filter(u => u.side === 'party').map(u => [u.name, u.stamina, u.hp]), drawn: BT.scene.units.size,
        homes: [...BT.scene.units.values()].map(x => [x.home.x, x.home.z].join()), waiting: BT.waiting, copyTurn: E.byUid(BT.B, BT.B.current)?.tr.copyOf != null });
      window.traitWin = () => { clearTimeout(BT.timer); BT.B.units.filter(u => u.side === 'enemy').forEach(f => { f.hp = 0; f.dead = true; });
        const copy = BT.B.units.find(u => u.tr.copyOf); copy.dead = true; copy.hp = 0; copy.stats.dealt = 1e9; BT.B.over = true; BT.B.winner = 'party'; writeBackHp(BT.B); };
      })();`);
      assert.notEqual(body, source, 'Trait fixture installed');
      return route.fulfill({ contentType: 'text/javascript', body });
    });
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.traitFixture);
    await page.evaluate(() => traitFixture());

    // Gear: every trait can be reached, and swapping is free and reversible.
    await page.locator('#new-traits').waitFor();
    if (SHOTS) { await page.waitForTimeout(500); await page.screenshot({ path: `${SHOTS}/traits_gear.png` }); }
    const seen = new Set();
    for (let i = 0; i < 10; i++) {
      for (const name of await page.locator('[data-newtrait]').evaluateAll(l => l.map(b => b.dataset.newtrait))) if (name) seen.add(name);
      const next = page.locator('[data-page^="gear-newtraits"], .pager button').last();
      if (seen.has('Zero Point') && !(await page.locator('[data-newtrait="Zero Point"]').count())) break;
      if (await page.locator('[data-newtrait="Zero Point"]').count() || !(await next.count()) || await next.isDisabled()) break;
      await next.click();
    }
    await page.locator('[data-newtrait="Zero Point"]').click();
    const own = 'Unbound'; // a created hero starts Unbound
    assert.deepEqual(await page.evaluate(() => traitHero()), { testTrait: 'Zero Point', universe: own, hp: null });
    await page.locator('[data-newtrait=""]').click();
    assert.equal((await page.evaluate(() => traitHero())).testTrait, null);
    await page.locator('[data-newtrait="Zero Point"]').click();

    // Battle: Resolve adds the copy to the state, the arena and the HUD, in its own spot.
    await page.evaluate(() => traitFight());
    await page.waitForFunction(() => document.querySelector('.battle .hud'));
    await page.evaluate(() => traitMine());
    await page.locator('[data-act="resolve"]').click();
    await page.waitForFunction(() => traitState().units.length === 4);
    const st = await page.evaluate(() => traitState());
    assert.deepEqual([st.units[0][1], st.units[3]], [0, ["Hero's copy", 80, 1]]);
    assert.equal(st.drawn, 5, 'three fighters, the copy and the foe are drawn');
    assert.equal(new Set(st.homes).size, 5, 'nobody shares a spot');
    assert.equal(await page.locator('#side-party > *').count(), 4);
    // The copy gets a turn the player controls, with its moves and no Blitz, Resolve or summon.
    await page.waitForFunction(() => { const s = traitState(); if (s.waiting && !s.copyTurn) document.querySelector('[data-act="block"]:not(:disabled), [data-act="basic"]:not(:disabled)')?.click(); return s.waiting && s.copyTurn; }, null, { timeout: 40000, polling: 400 });
    if (SHOTS) { await page.waitForTimeout(700); await page.screenshot({ path: `${SHOTS}/traits_copy.png` }); }
    assert(await page.locator('.ah-move[data-act="ultimate"]:not(:disabled)').count(), 'the copy has the full moveset');
    assert.equal(await page.locator('[data-act="blitz"]:not(:disabled), [data-act="resolve"]:not(:disabled), [data-act="summon"]:not(:disabled)').count(), 0);

    // After the battle the copy's fall changes nothing on the real fighter.
    const alive = (await page.evaluate(() => traitState())).units[0][2];
    await page.evaluate(() => traitWin());
    const hero = await page.evaluate(() => traitHero());
    assert(hero.hp === null || hero.hp === alive, `hero HP ${hero.hp}`); assert.equal(hero.universe, own);
    assert.deepEqual(errors, []);
    console.log('New traits browser passed.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
