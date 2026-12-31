#!/usr/bin/env node
// Serve the repo with python3 -m http.server 8765 first.
// The Chainsaw Man campaign: the Universe Rift teleports to Public Safety Tokyo HQ, every map draws in 2D and 3D
// without errors, each fight builds its card foe with its sprite, the door into Hell stays shut until Reze is
// beaten, and the Makima boss battle starts. Screenshots go to output/chainsaw-man-*.png.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, devices } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765';
const OUT = path.join(__dirname, '..', 'output');
const AREAS = ['publicsafety', 'tokyonight', 'csmhell'];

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
  window.chainsawMan = {
        start(universe) {
          E.seed(1);
          S = newState(E.createCharacter({ name: 'Devil Hunter Recruit', cls: 'FIGHTER', element: 'FIRE', isHero: true, universe }));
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
      assert.notEqual(body, hooked, 'Chainsaw Man fixture installed');
      return route.fulfill({ contentType: 'text/javascript', body });
    });
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.chainsawMan);

    // 1. Portal → Chainsaw Man → Teleport lands at Public Safety Tokyo HQ.
    await page.evaluate(() => { chainsawMan.start('Chainsawman'); chainsawMan.world(); });
    await page.waitForFunction(() => window.__exp?.map?.id === 'town:0');
    await page.evaluate(() => chainsawMan.portal());
    const select = page.locator('#portal-universe');
    await select.waitFor();
    await select.selectOption('Chainsawman');
    const teleport = page.locator('#portal-teleport');
    assert.equal(await teleport.getAttribute('aria-label'), 'Teleport to Public Safety Tokyo HQ', 'The portal offers Public Safety HQ');
    await page.screenshot({ path: path.join(OUT, 'chainsaw-man-portal.png') });
    await teleport.click();
    await page.waitForFunction(() => window.__exp?.map?.id === window.AVAnimeJourneys.id('publicsafety'), null, { timeout: 10000 });
    console.log('Portal teleport reached Public Safety Tokyo HQ.');

    // 2. Every map draws in 2D and in the 3D centred view.
    for (const mode of ['2d', 'centered']) {
      for (const key of AREAS) {
        await page.evaluate(([k, m]) => chainsawMan.enter(k, m), [key, mode]);
        await page.waitForFunction(id => window.__exp?.map?.id === id, await page.evaluate(k => AVAnimeJourneys.id(k), key));
        await page.waitForTimeout(1500);
        const file = path.join(OUT, `chainsaw-man-${key}-${mode === '2d' ? '2d' : '3d'}.png`);
        await page.screenshot({ path: file });
        assert.deepEqual(errors, [], `${key} (${mode}) drew without page errors`);
        console.log(`${key} ${mode}: drawn → ${path.relative(process.cwd(), file)}`);
      }
    }

    // 3. The door into Hell is guarded by Reze and starts shut.
    await page.evaluate(() => chainsawMan.enter('tokyonight', '2d', [33, 10]));
    await page.waitForTimeout(800);
    const gate = await page.evaluate(() => chainsawMan.gate());
    assert.deepEqual(gate, { name: 'Answer Makima’s summons and step through Hell’s door', guard: 'reze', open: false });
    console.log('The door into Hell is guarded by Reze and shut on a new save.');

    // 4. Each fight builds its card foe with its stand-in sprite; Makima is the boss and her battle starts.
    const foes = await page.evaluate(() => chainsawMan.foes());
    assert.deepEqual(foes.map(f => f.key), ['spar', 'zombie', 'eternity', 'katana', 'reze', 'santa', 'darkness', 'gun', 'makima']);
    for (const f of foes) {
      assert.ok(f.sprite, `${f.key} has a sprite`);
      console.log(`fight ${f.key}: ${f.title} (${f.enemy}, ${f.sprite}${f.boss ? ', boss' : ''})`);
    }
    assert.ok(foes.find(f => f.key === 'makima').boss, 'Makima is the boss');
    assert.equal(foes.find(f => f.key === 'makima').enemy, 'Makima');
    await page.evaluate(() => chainsawMan.battle('csmhell', 'makima'));
    await page.waitForTimeout(2500);
    await page.screenshot({ path: path.join(OUT, 'chainsaw-man-makima-battle.png') });
    assert.match(await page.locator('#app').innerText(), /Makima/, 'The battle screen names Makima');
    assert.deepEqual(errors, []);
    console.log('Chainsaw Man campaign check passed: portal, 3 maps in 2D and 3D, Hell gate, 9 fights, Makima battle.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
