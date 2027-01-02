#!/usr/bin/env node
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const key = 'animevs_adventure_save_v1';
const hook = `
  window.testArms = {
    seed() {
      const c = E.createCharacter({ name: 'Arm Tester', cls: 'FIGHTER', element: 'FIRE', level: 5 });
      const old = newState(c);
      const catalog = VS.arms.find(a => a.k === 'BASIC');
      old.v = 17;
      old.essence = 500;
      old.wins = 2;
      old.moveArms = [];
      old.gear.arms.push(catalog.n);
      c.gear = { ...STARTER_GEAR, arm: catalog.n };
      old.scrolls = [{ name: 'Legacy Ember', slot: 'basic', element: 'FIRE', ap: 100, learnedAt: 5 }];
      old.settings = { speed: 4, auto: false, cutscenes: 'off' };
      localStorage.setItem(SAVE_KEY, JSON.stringify(old));
    },
    battle() {
      const enemy = E.makeEnemy(D.REGIONS[0].enemies[0], 1, { hpMult: 20 });
      enemy.spd = 1;
      startBattle({ type: 'explore', ri: 0 }, { title: 'Arm Training', enemies: [enemy], flee: true });
    },
    awardDrop() {
      const enemy = E.makeEnemy(D.REGIONS[0].enemies[0], 1, { isBoss: true });
      const B = E.newBattle([E.makeUnit(S.roster[0], 'party')], [enemy]);
      B.winner = 'party';
      B.over = true;
      BT = { B, spec: { type: 'explore', ri: 0 }, enc: { title: 'Arm Reward', enemies: [enemy] } };
      endBattle();
    }
  };
  titleScreen();
})();`;

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--disable-webgl'] });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('dialog', dialog => dialog.accept());
    await page.route('**/js/game.js*', async route => {
      const source = fs.readFileSync(path.join(__dirname, '..', 'js', 'game.js'), 'utf8');
      const body = source.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, hook);
      assert.notEqual(body, source);
      await route.fulfill({ contentType: 'text/javascript', body });
    });
    await page.goto(process.env.GAME_URL || 'http://127.0.0.1:8765', { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => testArms.seed());
    const read = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), key);
    const openGear = async () => {
      // Discard the fixture fight so this gear check starts on the map.
      await page.evaluate(key => {
        const state = JSON.parse(localStorage.getItem(key));
        if (state?.battleCheckpoint) {
          state.battleCheckpoint = null;
          localStorage.setItem(key, JSON.stringify(state));
        }
      }, key);
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.locator('[data-m="cont"]').click();
      await page.locator('#create-path').click();
      await page.locator('.xmenu').click();
      await page.locator('[data-tab="party"]').click();
      await page.locator('[data-open-char]').first().click();
      await page.locator('#party-gear').click();
      await page.locator('[data-sub="gear|arms"]').click();
    };
    await openGear();
    let saved = await read();
    assert.equal(saved.v, 27); // (was 26 until the five worlds became the main story, 2027-01-02) Legacy arms must survive later migrations, including the Capture receipt.
    assert.equal(saved.pendingPokemonCapture, null);
    assert.equal(saved.scrolls, undefined);
    assert.equal(saved.moveArms.length, 2);
    const legacy = saved.moveArms.find(m => m.name === 'Legacy Ember');
    const catalogId = saved.roster[0].gear.arm;
    assert(saved.moveArms.some(m => m.id === catalogId));
    const armEntry = page.locator('.arm-row').filter({ hasText: legacy.name });
    await armEntry.getByRole('button', { name: 'Equip', exact: true }).click();
    await page.evaluate(() => testArms.battle());
    const action = page.locator('[data-act="basic"]').filter({ hasText: legacy.name });
    await action.waitFor();
    assert.equal(await action.getAttribute('title'), 'FIRE');
    if (process.env.ARM_SCREENSHOTS) await page.screenshot({ path: path.join(process.env.ARM_SCREENSHOTS, 'battle.png') });
    await action.click();
    assert.equal((await read()).moveArms.find(m => m.id === legacy.id).armXp, 4);
    await openGear();
    if (process.env.ARM_SCREENSHOTS) await armEntry.screenshot({ path: path.join(process.env.ARM_SCREENSHOTS, 'gear.png') });
    await page.locator(`[data-dismantle-arm="${catalogId}"]`).click();
    assert((await read()).essence > 500);
    // No Essence learning: the arm is learned automatically after MOVE_ARMS.learnUses uses.
    assert.equal(await page.locator('[data-learn-arm]').count(), 0);
    const beforeLearn = (await read()).essence;
    const usesToLearn = await page.evaluate(() => AVData.MOVE_ARMS.learnUses.basic);
    assert.equal((await read()).moveArms.find(m => m.id === legacy.id).armUses, 1);
    await page.evaluate(({ key, id, n }) => {
      const state = JSON.parse(localStorage.getItem(key));
      state.moveArms.find(m => m.id === id).armUses = n - 1;
      localStorage.setItem(key, JSON.stringify(state));
    }, { key, id: legacy.id, n: usesToLearn });
    await openGear();
    await page.evaluate(() => testArms.battle());
    await action.waitFor();
    await action.click();
    assert.equal((await read()).moveArms.find(m => m.id === legacy.id).learned, true);
    await openGear();
    saved = await read();
    assert.equal(saved.essence, beforeLearn);
    assert.equal(saved.roster[0].gear.arm, null);
    assert.equal(saved.moveArms.some(m => m.id === legacy.id), false);
    assert.equal(saved.roster[0].moves.find(m => m.id === legacy.id).armXp, 8);
    assert.equal(saved.roster[0].equipped.basic, legacy.id);
    await page.locator('[data-tab="party"]').click();
    await page.locator('[data-open-char]').first().click();
    await page.locator('[data-manage-move="basic"]').click();
    if (process.env.ARM_SCREENSHOTS) {
      await page.locator(`[data-rearm="${legacy.id}"]`).scrollIntoViewIfNeeded();
      await page.screenshot({ path: path.join(process.env.ARM_SCREENSHOTS, 'learned.png') });
    }
    await page.locator(`[data-rearm="${legacy.id}"]`).click();
    saved = await read();
    assert.equal(saved.roster[0].moves.some(m => m.id === legacy.id), false);
    assert.notEqual(saved.roster[0].equipped.basic, legacy.id);
    assert.equal(saved.moveArms.find(m => m.id === legacy.id).armXp, 8);
    assert.equal(saved.moveArms.find(m => m.id === legacy.id).armUses, 0);
    assert.equal(saved.moveArms.find(m => m.id === legacy.id).learned, false);
    await page.evaluate(() => testArms.awardDrop());
    await page.locator('[data-result-page="Battle results"]').waitFor();
    await page.locator('#result-next').click();
    await page.locator('#result-next').click();
    await page.locator('[data-summary-group="Loot"]').click(); // the summary opens on the fight itself
    const reward = page.locator('.result-report-item small').filter({ hasText: 'Move Arm' });
    const nextLoot = page.locator('[data-summary-offset="1"]:enabled');
    while (!(await reward.count()) && await nextLoot.count()) await nextLoot.click();
    await reward.first().waitFor();
    assert.equal((await read()).moveArms.length, 2);
    await page.evaluate(({ key, id }) => {
      const state = JSON.parse(localStorage.getItem(key));
      const arm = state.moveArms.find(m => m.id === id);
      Object.assign(arm, { slot: 'ultimate', armLevel: 10, armXp: 0, learned: true });
      localStorage.setItem(key, JSON.stringify(state));
    }, { key, id: legacy.id });
    await openGear();
    await page.locator('[data-tab="party"]').click();
    await page.locator('[data-open-char]').first().click();
    await page.locator('[data-manage-move="basic"]').click();
    await page.locator('[data-sub="moves-slot|ultimate"]').click();
    const mastered = page.locator(`[data-equip="${legacy.id}"]`);
    assert.equal(await mastered.count(), 3); // already equipped as its Ultimate on learning; the other three slots are offered
    await mastered.and(page.locator('[data-move-slot="basic"]')).click();
    await openGear();
    assert.equal((await read()).roster[0].equipped.basic, legacy.id);
    await page.evaluate(() => testArms.battle());
    const crossSlot = page.locator('[data-act="basic"]').filter({ hasText: legacy.name });
    assert.equal(await crossSlot.locator('.ah-cost').textContent(), '80');
    await crossSlot.click();
    assert.equal((await read()).roster[0].moves.find(m => m.id === legacy.id).armXp, 0);
    assert.equal(JSON.parse(await page.evaluate(() => render_game_to_text())).moveArms.length, 1);
    const combat = await page.evaluate(() => {
      const E = AVEngine;
      const fighter = E.createCharacter({ name: 'Tester', cls: 'FIGHTER', element: 'FIRE', level: 5 });
      const move = { id: 'mastery', name: 'Mastery', slot: 'ultimate', element: 'FIRE', ap: 300, learnedAt: 5, armLevel: 1, armXp: 0 };
      fighter.moves.push(move);
      const canEquipEarly = E.canEquipMove(fighter, move, 'basic');
      const arm = { n: move.name, k: 'ULTIMATE', move };
      const user = E.makeUnit(fighter, 'party', { gear: { arm } });
      const dummy = E.makeEnemy({ name: 'Dummy', cls: 'FIGHTER', element: 'FIRE' }, 5, { hpMult: 10000 });
      const b = E.newBattle([user], [dummy]);
      for (let i = 0; i < 150; i++) {
        user.stamina = 100;
        E.act(b, user, 'ultimate', dummy.uid);
      }
      fighter.equipped.basic = move.id;
      E.ensureUnlockedMoves(fighter);
      const learned = E.makeUnit(fighter, 'party');
      const mastery = E.actionList(b, learned).find(a => a.action === 'basic');
      const lowSt = E.makeUnit(fighter, 'party', { moves: { basic: mastery.move } });
      lowSt.stamina = 75;
      const focused = E.newBattle([lowSt], [dummy]);
      focused.queue = [lowSt.uid];
      const autoFocused = E.nextTurn(focused).skipped && lowSt.stamina === AVData.FOCUS_RECOVERY;
      const utility = { slot: 'enhancer', name: 'Test Guard', type: 'DEF', ap: 100, armLevel: 10 };
      lowSt.moves = { basic: utility };
      lowSt.stamina = 20;
      focused.queue = [lowSt.uid];
      const usable = !E.nextTurn(focused).skipped;
      const action = E.actionList(focused, lowSt).find(a => a.action === 'basic');
      const before = lowSt.def;
      const cast = E.act(focused, lowSt, 'basic', lowSt.uid);
      return { canEquipEarly, level: move.armLevel, xp: move.armXp, ap: mastery.move.ap, cost: mastery.cost,
        autoFocused, usable, enhancerApplied: cast.ok && lowSt.def >= before * 2 && lowSt.stamina === 0,
        enhancerCost: action.cost, enhancerTarget: action.target };
    });
    assert.deepEqual(combat, { canEquipEarly: false, level: 10, xp: 0, ap: 442, cost: 80,
      autoFocused: true, usable: true, enhancerApplied: true, enhancerCost: 20, enhancerTarget: 'all' });
    await page.evaluate(key => {
      const state = JSON.parse(localStorage.getItem(key));
      state.moveArms = ['FLOG', 'ATK'].map((type, i) => ({
        id: 'preview' + i, name: i ? 'Crew Morale' : 'Copy Technique', slot: 'enhancer',
        type, ap: i ? 19 : 15, learnedAt: 5, armLevel: 1, armXp: 0, universe: i ? 'One Piece' : 'Naruto'
      }));
      state.roster[0].gear.arm = null;
      localStorage.setItem(key, JSON.stringify(state));
    }, key);
    for (const [width, height] of [[390, 844], [375, 667], [320, 568], [844, 390]]) {
      await page.setViewportSize({ width, height });
      await openGear();
      for (const mode of ['gear', 'pick']) {
        if (mode === 'pick') await page.locator('#arm-pick').click();
        for (const [name, label, ap] of [['Copy Technique', 'Attack Steal', '15'], ['Crew Morale', 'Attack Up', '19']]) {
          const row = page.locator('.arm-row').filter({ hasText: name });
          // Short screens paginate the two fixture arms separately.
          if (!await row.count()) await page.locator('[data-pg^="gear-arms|"]:enabled').click();
          const effect = row.locator('.enh-tag.arm-effect');
          await effect.waitFor({ timeout: 4000 });
          assert(await row.locator(".arm-main > *").evaluateAll(items => items.every(item => +getComputedStyle(item).zIndex > 0)), "arm details must paint above the artwork");
          assert.equal(await effect.innerText(), label);
          assert.equal(await row.locator('.arm-ap').innerText(), ap);
          assert(await effect.evaluate(el => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight));
        }
        if (process.env.ARM_SCREENSHOTS) await page.screenshot({ path: path.join(process.env.ARM_SCREENSHOTS, mode + width + '.png') });
      }
    }
    assert.deepEqual(errors, []);
    console.log('Move Arm migration, battle XP, dismantling, learning by use, ReArm and enemy drops passed.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
