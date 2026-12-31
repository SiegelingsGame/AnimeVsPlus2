#!/usr/bin/env node
// Serve the repo with python3 -m http.server 8765 first.
// The Black Clover campaign: the Universe Rift teleports to the Clover Royal Capital, every map draws in 2D
// and 3D without errors, the travel points draw, and each fight builds its foe (Zagred's battle starts).
// Zagred absorbs physical hits: the palace armory opens, sells only Move Arms in elements he takes damage from,
// and beating Langris always drops his Ultimate as a Move Arm.
// Screenshots go to output/black-clover-*.png.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, devices } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765';
const OUT = path.join(__dirname, '..', 'output');
const AREAS = ['clovercapital', 'forsaken', 'shadowpalace'];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH });
  const errors = [];
  try {
    const page = await browser.newPage({ ...devices['iPhone 13'] });
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
    await page.route('**/js/game.js*', route => {
      const source = fs.readFileSync(path.join(__dirname, '..', 'js', 'game.js'), 'utf8');
      let body = source.replace(/const ex = new window\.AVExplore\.Explorer\(host, \{(\s*state: S\.world,)/, 'const ex = window.__exp = new window.AVExplore.Explorer(host, {$1');
      assert.notEqual(body, source, 'Explorer hook installed');
      const hooked = body;
      body = body.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `  AVData.WORLD_HUD.flatView = true; // the parked 2D view
  window.blackClover = {
        start(universe) {
          E.seed(1);
          S = newState(E.createCharacter({ name: 'Clover Knight', cls: 'MAGE', element: 'WIND', isHero: true, universe }));
          S.roster[0].level = 25; S.ws.keys['beat:rift'] = 1; // the portal's cinematic has already played
        },
        enter(key, mode, at) {
          const w = AJ.warp(key, at);
          S.world = { map: w.to, x: w.x, y: w.y, dir: w.dir || 'up' };
          S.settings.viewMode = mode;
          enterWorld(true);
        },
        world() { enterWorld(true); },
        portal() { universePortal(window.__exp); },
        foes() {
          return AJ.campaigns.find(c => c.universe === 'Black Clover') && ${JSON.stringify(AREAS)}.flatMap(key => {
            const mapId = AJ.id(key), scene = AJ.scenes.get(mapId);
            return (scene.fights || []).map(f => {
              const enc = buildEncounter({ type: 'animeJourney', mapId, fight: f.key, ri: 0, biome: scene.biome });
              return { key: f.key, title: enc.title, enemy: enc.enemies[0].card || enc.enemies[0].name, /* the card id: the shown name is the original roster's */ boss: enc.boss };
            });
          });
        },
        battle(key, fight) {
          const mapId = AJ.id(key), spec = { type: 'animeJourney', mapId, fight, ri: 0, biome: AJ.scenes.get(mapId).biome };
          startBattle(spec, buildEncounter(spec));
        },
        armory() {
          S.gold = 5000;
          const npc = window.__exp.map.npcs.find(n => n.act === 'journey_armory');
          openJourneyArmory(window.__exp);
          return { npc: npc && npc.name, elements: AJ.scenes.get(window.__exp.map.id).armory.elements, stock: S.journeyArmory.stock.map(m => ({ name: m.name, slot: m.slot, element: m.element, price: m.price })) };
        },
        arms() { return S.moveArms.map(m => ({ name: m.name, slot: m.slot, element: m.element })); },
        winFight(key, fight) {
          S.settings.cutscenes = 'off';
          const mapId = AJ.id(key), spec = { type: 'animeJourney', mapId, fight, ri: 0, biome: AJ.scenes.get(mapId).biome };
          const enc = buildEncounter(spec), B = E.newBattle(partyChars().map(c => E.makeUnit(c, 'party')), enc.enemies);
          B.winner = 'party'; B.over = true;
          BT = { B, spec, enc };
          endBattle();
          return enc.enemies[0].moves.ultimate.name;
        },
      };
      })();`);
      assert.notEqual(body, hooked, 'Black Clover fixture installed');
      return route.fulfill({ contentType: 'text/javascript', body });
    });
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.blackClover);

    // 1. Portal → Black Clover → Teleport lands in the Royal Capital.
    await page.evaluate(() => { blackClover.start('Black Clover'); blackClover.world(); });
    await page.waitForFunction(() => window.__exp?.map?.id === 'town:0');
    await page.evaluate(() => blackClover.portal());
    const select = page.locator('#portal-universe');
    await select.waitFor();
    await select.selectOption('Black Clover');
    const teleport = page.locator('#portal-teleport');
    assert.equal(await teleport.getAttribute('aria-label'), 'Teleport to Clover Royal Capital', 'The portal offers the Royal Capital');
    await teleport.click();
    await page.waitForFunction(() => window.__exp?.map?.id === window.AVAnimeJourneys.id('clovercapital'), null, { timeout: 10000 });
    console.log('Portal teleport reached the Clover Royal Capital.');

    // 2. Every map draws in 2D and in the 3D centred view.
    for (const mode of ['2d', 'centered']) {
      for (const key of AREAS) {
        await page.evaluate(([k, m]) => blackClover.enter(k, m), [key, mode]);
        await page.waitForFunction(id => window.__exp?.map?.id === id, await page.evaluate(k => AVAnimeJourneys.id(k), key));
        await page.waitForTimeout(1500);
        const file = path.join(OUT, `black-clover-${key}-${mode === '2d' ? '2d' : '3d'}.png`);
        await page.screenshot({ path: file });
        assert.deepEqual(errors, [], `${key} (${mode}) drew without page errors`);
        console.log(`${key} ${mode}: drawn → ${path.relative(process.cwd(), file)}`);
      }
    }

    // 3. Stand beside each travel point in both views: east road obelisk, palace gate, palace exit.
    const STOPS = [['clovercapital', 32, 17, 'east-road'], ['forsaken', 31, 6, 'palace-gate'], ['shadowpalace', 18, 27, 'palace-exit']];
    for (const mode of ['2d', 'centered']) {
      for (const [key, x, y, spot] of STOPS) {
        await page.evaluate(([k, m, at]) => blackClover.enter(k, m, at), [key, mode, [x, y]]);
        await page.waitForFunction(id => window.__exp?.map?.id === id, await page.evaluate(k => AVAnimeJourneys.id(k), key));
        await page.waitForTimeout(1500);
        const file = path.join(OUT, `black-clover-stop-${key}-${spot}-${mode === '2d' ? '2d' : '3d'}.png`);
        await page.screenshot({ path: file });
        assert.deepEqual(errors, [], `${key} ${spot} (${mode}) drew without page errors`);
        console.log(`${key} ${spot} ${mode}: drawn → ${path.relative(process.cwd(), file)}`);
      }
    }

    // 4. Zagred absorbs physical hits. The palace armory sells only Move Arms in elements he takes damage from,
    //    and beating Langris always drops his Ultimate as a Move Arm.
    await page.evaluate(() => blackClover.enter('shadowpalace', '2d'));
    await page.waitForTimeout(800);
    const armory = await page.evaluate(() => blackClover.armory());
    assert.equal(armory.npc, 'Finral Roulacase', 'Finral runs the palace armory');
    assert.ok(armory.stock.length >= 5, 'the armory has stock');
    assert.ok(armory.stock.filter(m => m.slot === 'ultimate').length >= 2, 'the armory stocks Ultimate Move Arms');
    for (const m of armory.stock) assert.ok(armory.elements.includes(m.element) && !['PHYSICAL', 'RECKLESS'].includes(m.element), `${m.name} (${m.element}) is not absorbed by Zagred`);
    await page.locator('.modal').getByText('Black Bull Armory').waitFor();
    await page.screenshot({ path: path.join(OUT, 'black-clover-armory.png') });
    const before = (await page.evaluate(() => blackClover.arms())).length;
    await page.locator('.modal [data-buy="0"]').click();
    const bought = await page.evaluate(() => blackClover.arms());
    assert.equal(bought.length, before + 1, 'buying adds a Move Arm');
    assert.equal(bought.at(-1).name, armory.stock[0].name, 'the bought arm is the first listing');
    await page.locator('.modal #x').click();
    console.log(`armory: ${armory.stock.map(m => `${m.name} (${m.slot}, ${m.element}, ${m.price}g)`).join('; ')}`);
    const langrisUlt = await page.evaluate(() => blackClover.winFight('shadowpalace', 'langris'));
    const afterLangris = await page.evaluate(() => blackClover.arms());
    assert.ok(afterLangris.some(m => m.name === langrisUlt && m.slot === 'ultimate'), `beating Langris drops ${langrisUlt} as a Move Arm`);
    assert.deepEqual(errors, [], 'armory and Langris drop ran without page errors');
    await page.evaluate(() => blackClover.world());

    // 5. Each fight builds its foe; Zagred is the boss and his battle starts.
    const foes = await page.evaluate(() => blackClover.foes());
    assert.deepEqual(foes.map(f => f.key), ['exam', 'bandit', 'fana', 'langris', 'zagred']);
    for (const f of foes) console.log(`fight ${f.key}: ${f.title} (${f.enemy}${f.boss ? ', boss' : ''})`);
    assert.ok(foes.find(f => f.key === 'zagred').boss, 'Zagred is the boss');
    await page.evaluate(() => blackClover.battle('shadowpalace', 'zagred'));
    await page.waitForTimeout(2500);
    await page.screenshot({ path: path.join(OUT, 'black-clover-zagred-battle.png') });
    assert.match(await page.locator('#app').innerText(), /Zagred/, 'The battle screen names Zagred');
    assert.deepEqual(errors, []);
    console.log('Black Clover campaign check passed: portal, 3 maps and 3 travel points in 2D and 3D, 5 fights, Zagred battle.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
