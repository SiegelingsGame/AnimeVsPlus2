#!/usr/bin/env node
// Serve the repo with python3 -m http.server 8765 first.
// The Fullmetal Alchemist campaign: the Universe Rift teleports to Central City, every map draws in 2D
// and 3D without errors (including the Egypt props in the Xerxes desert), each fight builds its foe with its
// stand-in sprite, the train east stays shut until Lust is beaten, and the Truth boss battle starts.
// Screenshots go to output/fma-*.png.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, devices } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765';
const OUT = path.join(__dirname, '..', 'output');
const AREAS = ['centralcity', 'xerxes', 'truthgate'];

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
  window.fma = {
        start(universe) {
          E.seed(1);
          S = newState(E.createCharacter({ name: 'State Alchemist', cls: 'MAGE', element: 'FIRE', isHero: true, universe }));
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
      assert.notEqual(body, hooked, 'FMA fixture installed');
      return route.fulfill({ contentType: 'text/javascript', body });
    });
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.fma);

    // 1. Portal → Fullmetal Alchemist → Teleport lands in Central City.
    await page.evaluate(() => { fma.start('Full Metal Alchemist'); fma.world(); });
    await page.waitForFunction(() => window.__exp?.map?.id === 'town:0');
    await page.evaluate(() => fma.portal());
    const select = page.locator('#portal-universe');
    await select.waitFor();
    await select.selectOption('Full Metal Alchemist');
    const teleport = page.locator('#portal-teleport');
    assert.equal(await teleport.getAttribute('aria-label'), 'Teleport to Central City', 'The portal offers Central City');
    await page.screenshot({ path: path.join(OUT, 'fma-portal.png') });
    await teleport.click();
    await page.waitForFunction(() => window.__exp?.map?.id === window.AVAnimeJourneys.id('centralcity'), null, { timeout: 10000 });
    console.log('Portal teleport reached Central City.');

    // 2. Every map draws in 2D and in the 3D centred view.
    for (const mode of ['2d', 'centered']) {
      for (const key of AREAS) {
        await page.evaluate(([k, m]) => fma.enter(k, m), [key, mode]);
        await page.waitForFunction(id => window.__exp?.map?.id === id, await page.evaluate(k => AVAnimeJourneys.id(k), key));
        await page.waitForTimeout(1500);
        const file = path.join(OUT, `fma-${key}-${mode === '2d' ? '2d' : '3d'}.png`);
        await page.screenshot({ path: file });
        assert.deepEqual(errors, [], `${key} (${mode}) drew without page errors`);
        console.log(`${key} ${mode}: drawn → ${path.relative(process.cwd(), file)}`);
      }
    }

    // 2b. Close-ups of the Egypt props in the Xerxes desert, in 2D and 3D.
    for (const mode of ['2d', 'centered']) {
      await page.evaluate(m => fma.enter('xerxes', m, [11, 7]), mode);
      await page.waitForTimeout(1500);
      await page.screenshot({ path: path.join(OUT, `fma-xerxes-tombs-${mode === '2d' ? '2d' : '3d'}.png`) });
      assert.deepEqual(errors, [], `Xerxes tombs (${mode}) drew without page errors`);
    }

    // 3. The train east from Central City is guarded by Lust and starts shut.
    await page.evaluate(() => fma.enter('centralcity', '2d', [31, 23]));
    await page.waitForTimeout(800);
    const gate = await page.evaluate(() => fma.gate());
    assert.deepEqual(gate, { name: 'Take the train east to the desert', guard: 'lust', open: false });
    console.log('The train east is guarded by Lust and shut on a new save.');

    // 4. Each fight builds its foe; Truth is the boss and the battle starts.
    const foes = await page.evaluate(() => fma.foes());
    assert.deepEqual(foes.map(f => f.key), ['spar', 'barry', 'lust', 'zampano', 'scar', 'kimblee', 'father', 'truth']);
    for (const f of foes) {
      assert.ok(f.sprite, `${f.key} has a sprite`);
      console.log(`fight ${f.key}: ${f.title} (${f.enemy}, ${f.sprite}${f.boss ? ', boss' : ''})`);
    }
    const truth = foes.find(f => f.key === 'truth');
    assert.ok(truth.boss, 'Truth is the boss');
    assert.equal(truth.enemy, 'Truth');
    assert.equal(truth.sprite, 'cd_Truth', 'Truth uses its own sprite');
    await page.evaluate(() => fma.battle('truthgate', 'truth'));
    await page.waitForTimeout(2500);
    await page.screenshot({ path: path.join(OUT, 'fma-truth-battle.png') });
    assert.match(await page.locator('#app').innerText(), /Truth/, 'The battle screen names Truth');
    assert.deepEqual(errors, []);
    console.log('FMA campaign check passed: portal, 3 maps in 2D and 3D, desert props, the train gate, 8 fights, Truth battle.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
