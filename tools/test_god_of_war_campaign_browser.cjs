#!/usr/bin/env node
// Serve the repo with python3 -m http.server 8765 first.
// The God of War campaign: the Universe Rift teleports to the Aegean Shore, every map draws in 2D and 3D
// without errors, each fight builds its card foe with its own sprite, the stair to Mount Olympus
// stays shut until Hades is beaten, and the Zeus boss battle starts. Screenshots go to output/god-of-war-*.png.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, devices } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765';
const OUT = path.join(__dirname, '..', 'output');
const AREAS = ['aegean', 'mountainpath', 'olympus'];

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
      // The first Explorer in game.js is the title-screen demo; hook the one that carries the saved world.
      let body = source.replace(/const ex = new window\.AVExplore\.Explorer\(host, \{(\s*state: S\.world,)/, 'const ex = window.__exp = new window.AVExplore.Explorer(host, {$1');
      assert.notEqual(body, source, 'Explorer hook installed');
      const hooked = body;
      body = body.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `  AVData.WORLD_HUD.flatView = true; // the parked 2D view
  window.godOfWar = {
        start(universe) {
          E.seed(1);
          S = newState(E.createCharacter({ name: 'Spartan Recruit', cls: 'FIGHTER', element: 'FIRE', isHero: true, universe }));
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
              return { key: f.key, title: enc.title, enemy: enc.enemies[0].card || enc.enemies[0].name, /* the card id: the shown name is the original roster's */ sprite: enc.enemies[0].sprite || null, boss: enc.boss };
            });
          });
        },
        gate() {
          const o = window.__exp.map.objs.find(o => o.act === 'anime_journey' && o.guard);
          return o && { name: o.name, guard: o.guard.key, open: !!S.ws.gone[AJ.uid(o.guard.mapId, o.guard.key)] };
        },
        battle(key, fight) {
          const mapId = AJ.id(key), spec = { type: 'animeJourney', mapId, fight, ri: 0, biome: AJ.scenes.get(mapId).biome };
          startBattle(spec, buildEncounter(spec));
        },
      };
      })();`);
      assert.notEqual(body, hooked, 'God of War fixture installed');
      return route.fulfill({ contentType: 'text/javascript', body });
    });
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.godOfWar);

    // 1. Portal → God of War → Teleport lands on the Aegean Shore.
    await page.evaluate(() => { godOfWar.start('God Of War'); godOfWar.world(); });
    await page.waitForFunction(() => window.__exp?.map?.id === 'town:0');
    await page.evaluate(() => godOfWar.portal());
    const select = page.locator('#portal-universe');
    await select.waitFor();
    await select.selectOption('God Of War');
    const teleport = page.locator('#portal-teleport');
    assert.equal(await teleport.getAttribute('aria-label'), 'Teleport to The Aegean Shore', 'The portal offers the Aegean Shore');
    await page.screenshot({ path: path.join(OUT, 'god-of-war-portal.png') });
    await teleport.click();
    await page.waitForFunction(() => window.__exp?.map?.id === window.AVAnimeJourneys.id('aegean'), null, { timeout: 10000 });
    console.log('Portal teleport reached the Aegean Shore.');

    // 2. Every map draws in 2D and in the 3D centred view.
    for (const mode of ['2d', 'centered']) {
      for (const key of AREAS) {
        await page.evaluate(([k, m]) => godOfWar.enter(k, m), [key, mode]);
        await page.waitForFunction(id => window.__exp?.map?.id === id, await page.evaluate(k => AVAnimeJourneys.id(k), key));
        await page.waitForTimeout(1500);
        const file = path.join(OUT, `god-of-war-${key}-${mode === '2d' ? '2d' : '3d'}.png`);
        await page.screenshot({ path: file });
        assert.deepEqual(errors, [], `${key} (${mode}) drew without page errors`);
        console.log(`${key} ${mode}: drawn → ${path.relative(process.cwd(), file)}`);
      }
    }

    // 3. The stair to Mount Olympus is guarded by Hades and starts shut.
    await page.evaluate(() => godOfWar.enter('mountainpath', '2d', [31, 7]));
    await page.waitForTimeout(800);
    const gate = await page.evaluate(() => godOfWar.gate());
    assert.deepEqual(gate, { name: 'Climb the stair to Mount Olympus', guard: 'hades', open: false });
    console.log('The stair to Mount Olympus is guarded by Hades and shut on a new save.');

    // 4. Each fight builds its card foe with its own sprite; Zeus is the boss and his battle starts.
    const foes = await page.evaluate(() => godOfWar.foes());
    assert.deepEqual(foes.map(f => f.key), ['spar', 'medusa', 'cronos', 'ares', 'hades', 'poseidon', 'zeus']);
    for (const f of foes) {
      assert.ok(f.sprite, `${f.key} has a sprite`);
      console.log(`fight ${f.key}: ${f.title} (${f.enemy}, ${f.sprite}${f.boss ? ', boss' : ''})`);
    }
    assert.ok(foes.find(f => f.key === 'zeus').boss, 'Zeus is the boss');
    assert.equal(foes.find(f => f.key === 'zeus').enemy, 'Zeus');
    await page.evaluate(() => godOfWar.battle('olympus', 'zeus'));
    await page.waitForTimeout(2500);
    await page.screenshot({ path: path.join(OUT, 'god-of-war-zeus-battle.png') });
    assert.match(await page.locator('#app').innerText(), /Zeus/, 'The battle screen names Zeus');
    assert.deepEqual(errors, []);
    console.log('God of War campaign check passed: portal, 3 maps in 2D and 3D, Olympus gate, 7 fights, Zeus battle.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
