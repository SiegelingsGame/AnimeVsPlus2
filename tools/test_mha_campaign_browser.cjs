#!/usr/bin/env node
// Serve the repo with python3 -m http.server 8765 first.
// The My Hero Academia campaign: the Universe Rift teleports to U.A. High Campus, every map draws in
// 2D and 3D without errors, each fight builds its foe (stand-in art for USJ Nomu and All For One),
// and the All For One battle starts. Screenshots go to output/mha-*.png.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, devices } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765';
const OUT = path.join(__dirname, '..', 'output');
const AREAS = ['uahigh', 'herostreets', 'nomufactory'];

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
  window.mha = {
        start(universe) {
          E.seed(1);
          S = newState(E.createCharacter({ name: 'Rookie Hero', cls: 'FIGHTER', element: 'FIRE', isHero: true, universe }));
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
          return AJ.campaigns.find(c => c.universe === 'My Hero Academia') && ${JSON.stringify(AREAS)}.flatMap(key => {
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
      assert.notEqual(body, hooked, 'My Hero Academia fixture installed');
      return route.fulfill({ contentType: 'text/javascript', body });
    });
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.mha);

    // 1. Portal → My Hero Academia → Teleport lands on the campus.
    await page.evaluate(() => { mha.start('My Hero Academia'); mha.world(); });
    await page.waitForFunction(() => window.__exp?.map?.id === 'town:0');
    await page.evaluate(() => mha.portal());
    const select = page.locator('#portal-universe');
    await select.waitFor();
    await select.selectOption('My Hero Academia');
    const teleport = page.locator('#portal-teleport');
    assert.equal(await teleport.getAttribute('aria-label'), 'Teleport to U.A. High Campus', 'The portal offers the campus');
    await teleport.click();
    await page.waitForFunction(() => window.__exp?.map?.id === window.AVAnimeJourneys.id('uahigh'), null, { timeout: 10000 });
    console.log('Portal teleport reached U.A. High Campus.');

    // 2. Every map draws in 2D and in the 3D centred view, and its props have art.
    for (const mode of ['2d', 'centered']) {
      for (const key of AREAS) {
        await page.evaluate(([k, m]) => mha.enter(k, m), [key, mode]);
        await page.waitForFunction(id => window.__exp?.map?.id === id, await page.evaluate(k => AVAnimeJourneys.id(k), key));
        await page.waitForTimeout(1500);
        // A regional service door (`cave_door`) has no atlas frame: the 2D Explorer draws it as a doorway itself,
        // and the 3D view shows the `lm_cave` sprite on maps with map sites (every map with a service room).
        const missing = await page.evaluate(() => {
          const m = window.__exp.map, R = window.AVRender;
          return m.objs.map(o => o.key).filter(k => k === 'cave_door' ? !(m.mapSites && R.has('lm_cave')) : !R.has(k));
        });
        const file = path.join(OUT, `mha-${key}-${mode === '2d' ? '2d' : '3d'}.png`);
        await page.screenshot({ path: file });
        assert.deepEqual(errors, [], `${key} (${mode}) drew without page errors`);
        assert.deepEqual(missing, [], `${key}: every prop has art`);
        console.log(`${key} ${mode}: drawn → ${path.relative(process.cwd(), file)}`);
      }
    }

    // 3. Stand next to the factory gate, the Nomu and All For One in 2D and 3D.
    const SPOTS = [['herostreets', 34, 7, 'factory-gate'], ['nomufactory', 18, 16, 'nomu'], ['nomufactory', 18, 8, 'all-for-one']];
    for (const mode of ['2d', 'centered']) {
      for (const [key, x, y, spot] of SPOTS) {
        await page.evaluate(([k, m, at]) => mha.enter(k, m, at), [key, mode, [x, y]]);
        await page.waitForFunction(id => window.__exp?.map?.id === id, await page.evaluate(k => AVAnimeJourneys.id(k), key));
        await page.waitForTimeout(1500);
        const file = path.join(OUT, `mha-${key}-${spot}-${mode === '2d' ? '2d' : '3d'}.png`);
        await page.screenshot({ path: file });
        assert.deepEqual(errors, [], `${key} ${spot} (${mode}) drew without page errors`);
        console.log(`${key} ${spot} ${mode}: drawn → ${path.relative(process.cwd(), file)}`);
      }
    }

    // 3b. Stand in front of the Nomu Factory's regional service door in 2D and 3D.
    for (const mode of ['2d', 'centered']) {
      await page.evaluate(m => mha.enter('nomufactory', m), mode);
      await page.waitForFunction(id => window.__exp?.map?.id === id, await page.evaluate(() => AVAnimeJourneys.id('nomufactory')));
      const door = await page.evaluate(() => {
        const m = window.__exp.map, d = m.serviceDoor;
        return d && { x: d.x, y: d.y, back: d.back, prop: m.objs.some(o => o.key === 'cave_door' && o.x === d.x && o.y === d.y) };
      });
      assert.ok(door && door.prop, 'The Nomu Factory has a regional service door prop');
      await page.evaluate(([m, at]) => mha.enter('nomufactory', m, at), [mode, [door.back.x, door.back.y]]);
      await page.waitForTimeout(1500);
      const file = path.join(OUT, `mha-nomufactory-service-door-${mode === '2d' ? '2d' : '3d'}.png`);
      await page.screenshot({ path: file });
      assert.deepEqual(errors, [], `nomufactory service door (${mode}) drew without page errors`);
      console.log(`nomufactory service door ${mode} at ${door.x},${door.y}: drawn → ${path.relative(process.cwd(), file)}`);
    }

    // 4. Each fight builds its foe; the two cards without art use their stand-ins; All For One is the boss.
    const foes = await page.evaluate(() => mha.foes());
    assert.deepEqual(foes.map(f => f.key), ['spar', 'dabi', 'nomu', 'afo']);
    for (const f of foes) console.log(`fight ${f.key}: ${f.title} (${f.enemy}${f.boss ? ', boss' : ''}${f.sprite ? `, sprite ${f.sprite}` : ''})`);
    assert.equal(foes.find(f => f.key === 'nomu').sprite, 'en_Bone Colossus');
    assert.equal(foes.find(f => f.key === 'afo').sprite, 'en_Plague Doctor');
    assert.ok(foes.find(f => f.key === 'afo').boss, 'All For One is the boss');
    await page.evaluate(() => mha.battle('nomufactory', 'afo'));
    await page.waitForTimeout(2500);
    await page.screenshot({ path: path.join(OUT, 'mha-all-for-one-battle.png') });
    assert.match(await page.locator('#app').innerText(), /All For One/, 'The battle screen names All For One');
    assert.deepEqual(errors, []);
    console.log('My Hero Academia campaign check passed: portal, 3 maps and 3 key spots in 2D and 3D, 4 fights, All For One battle.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
