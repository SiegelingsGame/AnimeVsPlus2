#!/usr/bin/env node
// Serve the repo with python3 -m http.server 8765 first.
// The One Punch Man campaign: the Universe Rift teleports to Hero Association HQ, every map draws in 2D
// and 3D without errors, and each fight builds its foe (Lord Boros's battle starts with his own sprite,
// baked from sprite builder parts in js/lpc_named_data.js). Screenshots go to output/one-punch-man-*.png.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, devices } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765';
const OUT = path.join(__dirname, '..', 'output');
const AREAS = ['herohq', 'acity', 'mothership'];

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
      // The first Explorer in game.js is the title-screen demo; hook the world one (it starts with `state: S.world`).
      let body = source.replace(/const ex = new window\.AVExplore\.Explorer\(host, \{(\s*state: S\.world,)/, 'const ex = window.__exp = new window.AVExplore.Explorer(host, {$1');
      assert.notEqual(body, source, 'Explorer hook installed');
      const hooked = body;
      body = body.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `  AVData.WORLD_HUD.flatView = true; // the parked 2D view
  window.opm = {
        start(universe) {
          E.seed(1);
          S = newState(E.createCharacter({ name: 'Caped Rookie', cls: 'FIGHTER', element: 'FIRE', isHero: true, universe }));
          S.roster[0].level = 25; S.ws.keys['beat:rift'] = 1; // the portal's cinematic has already played
        },
        enter(key, mode) {
          const w = AJ.warp(key);
          S.world = { map: w.to, x: w.x, y: w.y, dir: w.dir || 'up' };
          S.settings.viewMode = mode;
          enterWorld(true);
        },
        world() { enterWorld(true); },
        portal() { universePortal(window.__exp); },
        foes() {
          return AJ.campaigns.find(c => c.universe === 'One Punch Man') && ${JSON.stringify(AREAS)}.flatMap(key => {
            const mapId = AJ.id(key), scene = AJ.scenes.get(mapId);
            return (scene.fights || []).map(f => {
              const enc = buildEncounter({ type: 'animeJourney', mapId, fight: f.key, ri: 0, biome: scene.biome });
              return { key: f.key, title: enc.title, enemy: enc.enemies[0].card || enc.enemies[0].name, /* the card id: the shown name is the original roster's */ boss: enc.boss, marker: f.sprite || 'cd_' + f.card, shown: spriteForUnit(enc.enemies[0]) };
            });
          });
        },
        battle(key, fight) {
          const mapId = AJ.id(key), spec = { type: 'animeJourney', mapId, fight, ri: 0, biome: AJ.scenes.get(mapId).biome };
          startBattle(spec, buildEncounter(spec));
        },
      };
      })();`);
      assert.notEqual(body, hooked, 'One Punch Man fixture installed');
      return route.fulfill({ contentType: 'text/javascript', body });
    });
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.opm);

    // 1. Portal → One Punch Man → Teleport lands at Hero Association HQ.
    await page.evaluate(() => { opm.start('One Punch Man'); opm.world(); });
    await page.waitForFunction(() => window.__exp?.map?.id === 'town:0');
    await page.evaluate(() => opm.portal());
    const select = page.locator('#portal-universe');
    await select.waitFor();
    await select.selectOption('One Punch Man');
    const teleport = page.locator('#portal-teleport');
    assert.equal(await teleport.getAttribute('aria-label'), 'Teleport to Hero Association HQ', 'The portal offers Hero Association HQ');
    await teleport.click();
    await page.waitForFunction(() => window.__exp?.map?.id === window.AVAnimeJourneys.id('herohq'), null, { timeout: 10000 });
    console.log('Portal teleport reached Hero Association HQ.');

    // 2. Every map draws in 2D and in the 3D centred view.
    for (const mode of ['2d', 'centered']) {
      for (const key of AREAS) {
        await page.evaluate(([k, m]) => opm.enter(k, m), [key, mode]);
        await page.waitForFunction(id => window.__exp?.map?.id === id, await page.evaluate(k => AVAnimeJourneys.id(k), key));
        await page.waitForTimeout(1500);
        const file = path.join(OUT, `one-punch-man-${key}-${mode === '2d' ? '2d' : '3d'}.png`);
        await page.screenshot({ path: file });
        assert.deepEqual(errors, [], `${key} (${mode}) drew without page errors`);
        console.log(`${key} ${mode}: drawn → ${path.relative(process.cwd(), file)}`);
      }
    }

    // 3. Each fight builds its foe; Lord Boros is the boss and his battle starts.
    const foes = await page.evaluate(() => opm.foes());
    assert.deepEqual(foes.map(f => f.key), ['raider', 'melzargard', 'geryuganshoop', 'boros']);
    for (const f of foes) {
      console.log(`fight ${f.key}: ${f.title} (${f.enemy}${f.boss ? ', boss' : ''}, sprite ${f.shown})`);
      assert.equal(f.shown, f.marker, `${f.key}: the battle shows the same sprite as the map marker`);
    }
    assert.equal(foes.find(f => f.key === 'boros').shown, 'cd_Lord Boros', 'Lord Boros uses his own sprite');
    assert.ok(foes.find(f => f.key === 'boros').boss, 'Lord Boros is the boss');
    await page.evaluate(() => opm.battle('mothership', 'boros'));
    await page.waitForTimeout(2500);
    await page.screenshot({ path: path.join(OUT, 'one-punch-man-boros-battle.png') });
    assert.match(await page.locator('#app').innerText(), /Lord Boros/, 'The battle screen names Lord Boros');
    assert.deepEqual(errors, []);
    console.log('One Punch Man campaign check passed: portal, 3 maps in 2D and 3D, 4 fights, Lord Boros battle.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
