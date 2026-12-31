#!/usr/bin/env node
// Serve the repo with python3 -m http.server 8765 first.
// The One Piece campaign: the Universe Rift teleports to Loguetown, every map draws in 2D and 3D
// without errors, every boat crossing draws, and each fight builds its foe (Kaido's battle starts).
// Screenshots go to output/one-piece-*.png.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, devices } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765';
const OUT = path.join(__dirname, '..', 'output');
const AREAS = ['loguetown', 'merry', 'wano', 'onigashima'];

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
  window.onePiece = {
        start(universe) {
          E.seed(1);
          S = newState(E.createCharacter({ name: 'Straw Hat', cls: 'FIGHTER', element: 'FIRE', isHero: true, universe }));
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
          return AJ.campaigns.find(c => c.universe === 'One Piece') && ${JSON.stringify(AREAS)}.flatMap(key => {
            const mapId = AJ.id(key), scene = AJ.scenes.get(mapId);
            return (scene.fights || []).map(f => {
              const enc = buildEncounter({ type: 'animeJourney', mapId, fight: f.key, ri: 0, biome: scene.biome });
              return { key: f.key, title: enc.title, enemy: enc.enemies[0].card || enc.enemies[0].name, /* the card id: the shown name is the original roster's */ sprite: enc.enemies[0].sprite || null, boss: enc.boss };
            });
          });
        },
        battle(key, fight) {
          const mapId = AJ.id(key), spec = { type: 'animeJourney', mapId, fight, ri: 0, biome: AJ.scenes.get(mapId).biome };
          startBattle(spec, buildEncounter(spec));
        },
      };
      })();`);
      assert.notEqual(body, hooked, 'One Piece fixture installed');
      return route.fulfill({ contentType: 'text/javascript', body });
    });
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.onePiece);

    // 1. Portal → One Piece → Teleport lands in Loguetown.
    await page.evaluate(() => { onePiece.start('One Piece'); onePiece.world(); });
    await page.waitForFunction(() => window.__exp?.map?.id === 'town:0');
    await page.evaluate(() => onePiece.portal());
    const select = page.locator('#portal-universe');
    await select.waitFor();
    await select.selectOption('One Piece');
    const teleport = page.locator('#portal-teleport');
    assert.equal(await teleport.getAttribute('aria-label'), 'Teleport to Loguetown', 'The portal offers Loguetown');
    await teleport.click();
    await page.waitForFunction(() => window.__exp?.map?.id === window.AVAnimeJourneys.id('loguetown'), null, { timeout: 10000 });
    console.log('Portal teleport reached Loguetown.');

    // 2. Every map draws in 2D and in the 3D centred view.
    for (const mode of ['2d', 'centered']) {
      for (const key of AREAS) {
        await page.evaluate(([k, m]) => onePiece.enter(k, m), [key, mode]);
        await page.waitForFunction(id => window.__exp?.map?.id === id, await page.evaluate(k => AVAnimeJourneys.id(k), key));
        await page.waitForTimeout(1500);
        const file = path.join(OUT, `one-piece-${key}-${mode === '2d' ? '2d' : '3d'}.png`);
        await page.screenshot({ path: file });
        assert.deepEqual(errors, [], `${key} (${mode}) drew without page errors`);
        console.log(`${key} ${mode}: drawn → ${path.relative(process.cwd(), file)}`);
      }
    }

    // 3. Every crossing is by boat: stand beside each dock, helm and ferry in both views.
    const BOATS = [['loguetown', 31, 13, 'pier'], ['merry', 9, 4, 'bow-helm'], ['merry', 9, 27, 'stern-helm'],
      ['wano', 7, 25, 'landing'], ['wano', 34, 26, 'ferry'], ['onigashima', 18, 28, 'dock']];
    for (const mode of ['2d', 'centered']) {
      for (const [key, x, y, spot] of BOATS) {
        await page.evaluate(([k, m, at]) => onePiece.enter(k, m, at), [key, mode, [x, y]]);
        await page.waitForFunction(([id, x, y]) => window.__exp?.map?.id === id, [await page.evaluate(k => AVAnimeJourneys.id(k), key), x, y]);
        await page.waitForTimeout(1500);
        const file = path.join(OUT, `one-piece-boat-${key}-${spot}-${mode === '2d' ? '2d' : '3d'}.png`);
        await page.screenshot({ path: file });
        assert.deepEqual(errors, [], `${key} ${spot} (${mode}) drew without page errors`);
        console.log(`${key} ${spot} ${mode}: drawn → ${path.relative(process.cwd(), file)}`);
      }
    }

    // 4. Each fight builds its foe; Kaido is the boss and his battle starts.
    const foes = await page.evaluate(() => onePiece.foes());
    assert.deepEqual(foes.map(f => f.key), ['buggy', 'krieg', 'arlong', 'orochi', 'queen', 'jack', 'king', 'kaido']);
    for (const f of foes) console.log(`fight ${f.key}: ${f.title} (${f.enemy}${f.boss ? ', boss' : ''})`);
    assert.ok(foes.find(f => f.key === 'kaido').boss, 'Kaido is the boss');
    await page.evaluate(() => onePiece.battle('onigashima', 'kaido'));
    await page.waitForTimeout(2500);
    await page.screenshot({ path: path.join(OUT, 'one-piece-kaido-battle.png') });
    assert.match(await page.locator('#app').innerText(), /Kaido/, 'The battle screen names Kaido');
    assert.deepEqual(errors, []);
    console.log('One Piece campaign check passed: portal, 4 maps and 6 boat crossings in 2D and 3D, 8 fights, Kaido battle.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
