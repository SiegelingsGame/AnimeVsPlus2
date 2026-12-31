#!/usr/bin/env node
// Serve the repo with python3 -m http.server 8765 first.
// The Solo Leveling campaign: the Universe Rift teleports to the Hunter Association, every map draws in 2D and 3D
// without errors, each fight builds its foe from its card with its stand-in sprite, and the Statue of God's boss
// battle starts. Screenshots go to output/solo-leveling-*.png.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, devices } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765';
const OUT = path.join(__dirname, '..', 'output');
const AREAS = ['hunterhq', 'doubledungeon', 'cartenon'];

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
  window.sl = {
        start(universe) {
          E.seed(1);
          S = newState(E.createCharacter({ name: 'Hunter', cls: 'FIGHTER', element: 'DARK', isHero: true, universe }));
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
              return { key: f.key, title: enc.title, enemy: enc.enemies[0].card || enc.enemies[0].name, /* the card id: the shown name is the original roster's */ sprite: spriteForUnit(enc.enemies[0]), boss: enc.boss };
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
      assert.notEqual(body, hooked, 'Solo Leveling fixture installed');
      return route.fulfill({ contentType: 'text/javascript', body });
    });
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.sl);

    // 1. Portal → Solo Leveling → Teleport lands at the Hunter Association.
    await page.evaluate(() => { sl.start('Solo Leveling'); sl.world(); });
    await page.waitForFunction(() => window.__exp?.map?.id === 'town:0');
    await page.evaluate(() => sl.portal());
    const select = page.locator('#portal-universe');
    await select.waitFor();
    await select.selectOption('Solo Leveling');
    const teleport = page.locator('#portal-teleport');
    assert.equal(await teleport.getAttribute('aria-label'), 'Teleport to Hunter Association', 'The portal offers the Hunter Association');
    await page.screenshot({ path: path.join(OUT, 'solo-leveling-portal.png') });
    await teleport.click();
    await page.waitForFunction(() => window.__exp?.map?.id === window.AVAnimeJourneys.id('hunterhq'), null, { timeout: 10000 });
    console.log('Portal teleport reached the Hunter Association.');

    // 2. Every map draws in 2D and in the 3D centred view.
    for (const mode of ['2d', 'centered']) {
      for (const key of AREAS) {
        await page.evaluate(([k, m]) => sl.enter(k, m), [key, mode]);
        await page.waitForFunction(id => window.__exp?.map?.id === id, await page.evaluate(k => AVAnimeJourneys.id(k), key));
        await page.waitForTimeout(1500);
        const file = path.join(OUT, `solo-leveling-${key}-${mode === '2d' ? '2d' : '3d'}.png`);
        await page.screenshot({ path: file });
        assert.deepEqual(errors, [], `${key} (${mode}) drew without page errors`);
        console.log(`${key} ${mode}: drawn → ${path.relative(process.cwd(), file)}`);
      }
    }
    // Kang Tae Shik's guard post and the Statue of God up close
    for (const [key, at, name] of [['doubledungeon', [16, 9], 'kang'], ['cartenon', [18, 8], 'statue']]) {
      await page.evaluate(([k, a]) => sl.enter(k, '2d', a), [key, at]);
      await page.waitForTimeout(1500);
      await page.screenshot({ path: path.join(OUT, `solo-leveling-${name}-closeup.png`) });
      assert.deepEqual(errors, []);
    }

    // 3. Each fight builds its foe from its card with its borrowed sprite; the Statue of God is the boss.
    const foes = await page.evaluate(() => sl.foes());
    assert.deepEqual(foes.map(f => f.key), ['rankcheck', 'dongsuk', 'cerberus', 'kang', 'architect', 'statue']);
    for (const f of foes) {
      console.log(`fight ${f.key}: ${f.title} (${f.enemy}, ${f.sprite}${f.boss ? ', boss' : ''})`);
      assert.ok(f.sprite && !f.sprite.startsWith('cd_'), `${f.key} has a stand-in sprite`);
    }
    const statue = foes.find(f => f.key === 'statue');
    assert.ok(statue.boss, 'The Statue of God is the boss');
    assert.equal(statue.enemy, 'Statue Of God');
    assert.equal(statue.sprite, 'en_Seraph Sentinel');

    // 4. The Statue of God's battle starts (boss intro, then the battle screen names it).
    await page.evaluate(() => sl.battle('cartenon', 'statue'));
    await page.waitForTimeout(1200);
    await page.screenshot({ path: path.join(OUT, 'solo-leveling-statue-intro.png') });
    await page.waitForTimeout(2500);
    await page.screenshot({ path: path.join(OUT, 'solo-leveling-statue-battle.png') });
    assert.match(await page.locator('#app').innerText(), /Statue/, 'The battle screen names the Statue of God');
    assert.deepEqual(errors, []);
    console.log('Solo Leveling campaign check passed: portal, 3 maps in 2D and 3D, 6 fights, Statue of God battle.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
