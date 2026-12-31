#!/usr/bin/env node
// Serve the repo with python3 -m http.server 8765 first.
// The Fate campaign: the Universe Rift teleports to Fuyuki City, every map draws in 2D and 3D without errors,
// each fight builds its foe from its Fate card with a stand-in sprite, Gilgamesh is the boss with his portal-boss
// tactics and extra HP, and his battle starts. Screenshots go to output/fate-*.png.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, devices } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765';
const OUT = path.join(__dirname, '..', 'output');
const AREAS = ['fuyuki', 'ryuudou', 'babylon'];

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
      // the first Explorer in game.js is the title demo; hook the one that drives the world
      let body = source.replace(/const ex = new window\.AVExplore\.Explorer\(host, \{(\s*state: S\.world,)/, 'const ex = window.__exp = new window.AVExplore.Explorer(host, {$1');
      assert.notEqual(body, source, 'Explorer hook installed');
      const hooked = body;
      body = body.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `  AVData.WORLD_HUD.flatView = true; // the parked 2D view
  window.fate = {
        start(universe) {
          E.seed(1);
          S = newState(E.createCharacter({ name: 'Master', cls: 'FIGHTER', element: 'DARK', isHero: true, universe }));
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
          return ${JSON.stringify(AREAS)}.flatMap(key => {
            const mapId = AJ.id(key), scene = AJ.scenes.get(mapId);
            return (scene.fights || []).map(f => {
              const enc = buildEncounter({ type: 'animeJourney', mapId, fight: f.key, ri: 0, biome: scene.biome });
              const e = enc.enemies[0];
              return { key: f.key, title: enc.title, enemy: e.card || e.name, /* the card id: the shown name is the original roster's */ sprite: spriteForUnit(e), boss: enc.boss, hp: e.maxHp, mechanics: e.mechanics || [] };
            });
          });
        },
        cleared(key, fight) { return !!S.ws.gone[AJ.uid(AJ.id(key), fight)]; },
        battle(key, fight) {
          const mapId = AJ.id(key), spec = { type: 'animeJourney', mapId, fight, ri: 0, biome: AJ.scenes.get(mapId).biome };
          startBattle(spec, buildEncounter(spec));
        },
      };
      })();`);
      assert.notEqual(body, hooked, 'Fate fixture installed');
      return route.fulfill({ contentType: 'text/javascript', body });
    });
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.fate);

    // 1. Portal → Jujutsu Kaisen → Teleport lands at Tokyo Jujutsu High.
    await page.evaluate(() => { fate.start('Jujutsu Kaisen'); fate.world(); });
    await page.waitForFunction(() => window.__exp?.map?.id === 'town:0');
    await page.evaluate(() => fate.portal());
    const select = page.locator('#portal-universe');
    await select.waitFor();
    await select.selectOption('Fate');
    const teleport = page.locator('#portal-teleport');
    assert.equal(await teleport.getAttribute('aria-label'), 'Teleport to Fuyuki City', 'The portal offers Fuyuki City');
    await page.screenshot({ path: path.join(OUT, 'fate-portal.png') });
    await teleport.click();
    await page.waitForFunction(() => window.__exp?.map?.id === window.AVAnimeJourneys.id('fuyuki'), null, { timeout: 10000 });
    console.log('Portal teleport reached Fuyuki City.');

    // 2. Every map draws in 2D and in the 3D centred view.
    for (const mode of ['2d', 'centered']) {
      for (const key of AREAS) {
        await page.evaluate(([k, m]) => fate.enter(k, m), [key, mode]);
        await page.waitForFunction(id => window.__exp?.map?.id === id, await page.evaluate(k => AVAnimeJourneys.id(k), key));
        await page.waitForTimeout(1500);
        const file = path.join(OUT, `fate-${key}-${mode === '2d' ? '2d' : '3d'}.png`);
        await page.screenshot({ path: file });
        assert.deepEqual(errors, [], `${key} (${mode}) drew without page errors`);
        console.log(`${key} ${mode}: drawn → ${path.relative(process.cwd(), file)}`);
      }
    }
    // Lancer at the temple steps, Medea at the gate and Gilgamesh on his throne, up close
    for (const [key, at, name] of [['fuyuki', [32, 23], 'lancer'], ['ryuudou', [17, 12], 'medea'], ['babylon', [18, 8], 'gilgamesh']]) {
      await page.evaluate(([k, a]) => fate.enter(k, '2d', a), [key, at]);
      await page.waitForTimeout(1500);
      await page.screenshot({ path: path.join(OUT, `fate-${name}-closeup.png`) });
      assert.deepEqual(errors, []);
    }

    // 3. Each fight builds its foe from its Fate card with a stand-in sprite; Gilgamesh is the boss.
    const foes = await page.evaluate(() => fate.foes());
    assert.deepEqual(foes.map(f => f.key), ['spar', 'kirei', 'lancer', 'kojirou', 'medea', 'iskandar', 'lancelot', 'gilgamesh']);
    for (const f of foes) {
      console.log(`fight ${f.key}: ${f.title} (${f.enemy}, ${f.sprite}, ${f.hp} HP${f.boss ? ', boss' : ''})`);
      assert.ok(f.sprite && !f.sprite.startsWith('cd_'), `${f.key} has a stand-in sprite`);
    }
    const gil = foes.find(f => f.key === 'gilgamesh');
    assert.ok(gil.boss, 'Gilgamesh is the boss');
    assert.equal(gil.enemy, 'Gilgamesh');
    assert.deepEqual(gil.mechanics, ['DAMAGE_CHECK', 'ENRAGE', 'OVERWHELMING_POWER'], 'Gilgamesh fights with his portal-boss tactics');

    // 4. Gilgamesh's battle starts (boss intro, then the battle screen names him).
    await page.evaluate(() => fate.battle('babylon', 'gilgamesh'));
    await page.waitForTimeout(1200);
    await page.screenshot({ path: path.join(OUT, 'fate-gilgamesh-intro.png') });
    await page.waitForTimeout(2500);
    await page.screenshot({ path: path.join(OUT, 'fate-gilgamesh-battle.png') });
    assert.match(await page.locator('#app').innerText(), /Gilgamesh/, 'The battle screen names Gilgamesh');
    assert.deepEqual(errors, []);
    console.log('Fate campaign check passed: portal, 3 maps in 2D and 3D, 8 fights, Gilgamesh battle.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
