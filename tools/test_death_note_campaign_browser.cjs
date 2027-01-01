#!/usr/bin/env node
// Serve the repo with python3 -m http.server 8765 first.
// The Death Note campaign: the Universe Rift teleports to the Kira Task Force HQ, every map draws in 2D and 3D
// without errors, each fight builds its card foe with its own sprite, the way into the Shinigami Realm
// stays shut until Light is beaten, and the Ryuk boss battle starts. Screenshots go to output/death-note-*.png.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, devices } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765';
const OUT = path.join(__dirname, '..', 'output');
const AREAS = ['taskforcehq', 'kantonight', 'shinigamirealm'];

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
  window.deathNote = {
        start(universe) {
          E.seed(1);
          S = newState(E.createCharacter({ name: 'Task Force Recruit', cls: 'FIGHTER', element: 'FIRE', isHero: true, universe }));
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
      assert.notEqual(body, hooked, 'Death Note fixture installed');
      return route.fulfill({ contentType: 'text/javascript', body });
    });
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.deathNote);

    // 1. Portal → Death Note → Teleport lands at the Task Force HQ.
    await page.evaluate(() => { deathNote.start('Death Note'); deathNote.world(); });
    await page.waitForFunction(() => window.__exp?.map?.id === 'town:0');
    await page.evaluate(() => deathNote.portal());
    const select = page.locator('#portal-universe');
    await select.waitFor();
    await select.selectOption('Death Note');
    const teleport = page.locator('#portal-teleport');
    assert.equal(await teleport.getAttribute('aria-label'), 'Teleport to Kira Task Force HQ', 'The portal offers the Task Force HQ');
    await page.screenshot({ path: path.join(OUT, 'death-note-portal.png') });
    await teleport.click();
    await page.waitForFunction(() => window.__exp?.map?.id === window.AVAnimeJourneys.id('taskforcehq'), null, { timeout: 10000 });
    console.log('Portal teleport reached the Kira Task Force HQ.');

    // 2. Every map draws in 2D and in the 3D centred view.
    for (const mode of ['2d', 'centered']) {
      for (const key of AREAS) {
        await page.evaluate(([k, m]) => deathNote.enter(k, m), [key, mode]);
        await page.waitForFunction(id => window.__exp?.map?.id === id, await page.evaluate(k => AVAnimeJourneys.id(k), key));
        await page.waitForTimeout(1500);
        const file = path.join(OUT, `death-note-${key}-${mode === '2d' ? '2d' : '3d'}.png`);
        await page.screenshot({ path: file });
        assert.deepEqual(errors, [], `${key} (${mode}) drew without page errors`);
        console.log(`${key} ${mode}: drawn → ${path.relative(process.cwd(), file)}`);
      }
    }

    // 3. The way into the Shinigami Realm is guarded by Light and starts shut.
    await page.evaluate(() => deathNote.enter('kantonight', '2d', [33, 10]));
    await page.waitForTimeout(800);
    const gate = await page.evaluate(() => deathNote.gate());
    assert.deepEqual(gate, { name: 'Follow Ryuk into the Shinigami Realm', guard: 'light', open: false });
    console.log('The Shinigami Realm is guarded by Light and shut on a new save.');

    // 4. Each fight builds its card foe with its own sprite; Ryuk is the boss and his battle starts.
    const foes = await page.evaluate(() => deathNote.foes());
    assert.deepEqual(foes.map(f => f.key), ['spar', 'higuchi', 'takada', 'mikami', 'light', 'sidoh', 'rem', 'ryuk']);
    for (const f of foes) {
      assert.ok(f.sprite, `${f.key} has a sprite`);
      console.log(`fight ${f.key}: ${f.title} (${f.enemy}, ${f.sprite}${f.boss ? ', boss' : ''})`);
    }
    assert.ok(foes.find(f => f.key === 'ryuk').boss, 'Ryuk is the boss');
    assert.equal(foes.find(f => f.key === 'ryuk').enemy, 'Ryuk');
    await page.evaluate(() => deathNote.battle('shinigamirealm', 'ryuk'));
    await page.waitForTimeout(2500);
    await page.screenshot({ path: path.join(OUT, 'death-note-ryuk-battle.png') });
    assert.match(await page.locator('#app').innerText(), /Ryuk/, 'The battle screen names Ryuk');
    assert.deepEqual(errors, []);
    console.log('Death Note campaign check passed: portal, 3 maps in 2D and 3D, realm gate, 8 fights, Ryuk battle.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
