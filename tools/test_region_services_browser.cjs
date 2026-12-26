#!/usr/bin/env node
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, devices } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const url = process.env.GAME_URL || 'http://127.0.0.1:8765';
const CEMETERY = 'journey:anime:souls_cemetery', SHIBUYA = 'journey:anime:shibuya', TRAIN = 'journey:anime:train', MAGNOLIA = 'journey:anime:magnolia';

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH });
  try {
    for (const device of ['iPhone 13', 'iPhone SE']) {
      const context = await browser.newContext(devices[device]);
      const page = await context.newPage(), errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
      await page.route('**/js/game.js*', route => {
        const source = fs.readFileSync(path.join(__dirname, '../js/game.js'), 'utf8');
        const explorer = source.replace(/const ex = new window\.AVExplore\.Explorer\(host, \{\r?\n      state: S\.world, quiet,/, 'const ex = window.regionalExplorer = new window.AVExplore.Explorer(host, {\n      state: S.world, quiet,');
        assert.notEqual(explorer, source, 'real Explorer hook installed');
        const body = explorer.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `  AVData.WORLD_HUD.flatView = true; // the parked 2D view
  window.regionTest = {
          start(map) {
            S = newState(E.createCharacter({name: 'Local Scout', cls: 'FIGHTER', element: 'FIRE', isHero: true}));
            S.gold = 1500; S.settings.viewMode = '2d'; S.settings.cutscenes = 'off';
            const {x,y} = WD.getMap(map).spawn; S.world = {map,x,y,dir:'up'}; save(); enterWorld(true);
          },
          walk(kind) {
            const ex = regionalExplorer;
            const target = kind === 'door' ? ex.map.serviceDoor : kind === 'cache' ? ex.map.objs.find(o => o.act === 'region_service_survey') : ex.map.npcs.find(n => n.act === 'region_service_quest');
            ex.walkTo(target.x, target.y);
          },
          setNear(map, select, mode) {
            const m = WD.getMap(map), place = select(m);
            S.settings.viewMode = mode || '2d';
            S.world = {map,...place}; save(); enterWorld(true);
          },
          counter() { regionalExplorer.walkTo(4,5); },
          resume() { S = migrate(load()); enterWorld(true); },
          snapshot() { return {gold:S.gold, moves:S.moveArms, titles:S.gear.titles, pets:S.gear.pets, markers:S.ws.keys, v:S.v}; },
          winRepeat(map, fight) {
            const spec = {type:'animeJourney',mapId:map,fight,ri:0,biome:AJ.scenes.get(map).biome};
            const enc = buildEncounter(spec);
            const B = E.newBattle([E.makeUnit(S.roster[0], 'party')], enc.enemies);
            B.winner='party'; B.over=true; B.turn=2;
            BT = { B, spec, enc, timer:null, ended:false };
            endBattle();
          }
        }; titleScreen();
      })();`);
        assert.notEqual(body, explorer, 'regional fixture installed');
        return route.fulfill({ contentType: 'text/javascript', body });
      });
      const waitMap = id => page.waitForFunction(id => window.regionalExplorer?.map.id === id && !regionalExplorer.switchingView && !regionalExplorer.paused, id);
      const snap = () => page.evaluate(() => regionTest.snapshot());
      const closeDialog = async () => {
        await page.locator('.xdialog').waitFor();
        await page.evaluate(() => { while (regionalExplorer.dialog) regionalExplorer.advanceDialog(); });
      };
      await page.goto(url, {waitUntil:'domcontentloaded'});
      await page.waitForFunction(() => window.regionTest);
      await page.evaluate(map => regionTest.start(map), SHIBUYA);
      await waitMap(SHIBUYA);
      await page.evaluate(() => regionTest.walk('door'));
      await waitMap('services:' + SHIBUYA);
      await page.evaluate(() => regionTest.counter());
      await page.getByRole('heading', {name:'Station Supply'}).waitFor();
      assert.match(await page.locator('.modal').innerText(), /Arms from Demon Slayer/);
      const before = await snap();
      await page.locator('.modal [data-buy="0"]').click();
      const after = await snap();
      assert.equal(after.moves.length, before.moves.length+1);
      assert.equal(after.moves.at(-1).universe,'Demon Slayer');
      assert(after.gold<before.gold);
      await page.locator('#regional-leave').click();
      await page.evaluate(() => regionTest.walk('steward'));
      await page.getByRole('heading', {name:'Check the Evacuation Notice'}).waitFor();
      assert.equal(await page.locator('#regional-claim').count(),0,'quest cannot be claimed before the survey');
      await page.locator('#regional-close').click();
      await page.evaluate(() => regionalExplorer.walkTo(6,10));
      await waitMap(SHIBUYA);
      await page.evaluate(() => regionTest.walk('cache'));
      await closeDialog();
      await page.evaluate(() => regionTest.walk('door'));
      await waitMap('services:' + SHIBUYA);
      await page.evaluate(() => regionTest.walk('steward'));
      await page.locator('#regional-claim').click();
      let earned = await snap();
      assert(earned.titles.includes('Mizunoto') && earned.pets.includes('Kasugai Crow'));
      assert.equal(await page.locator('#regional-claim').count(),0,'claim only once');
      // Reload using the normal save migration, retaining the room and all rewards without a schema bump.
      await page.reload({waitUntil:'domcontentloaded'});
      await page.waitForFunction(() => window.regionTest);
      await page.evaluate(() => regionTest.resume());
      await waitMap('services:' + SHIBUYA);
      earned = await snap();
      assert(earned.titles.includes('Mizunoto') && earned.pets.includes('Kasugai Crow') && earned.v===23);
      assert.equal(earned.moves.at(-1).universe,'Demon Slayer');
      await page.evaluate(() => regionTest.walk('steward'));
      await page.getByText('Commission complete.', {exact:true}).waitFor();
      assert.equal(await page.locator('#regional-claim').count(),0);
      await page.locator('#regional-close').click();
      // A field/dungeon supply room is entered by interacting with its passable door, in centered 3D too.
      await page.evaluate(map => regionTest.setNear(map, m=>({...m.serviceDoor.back}), 'centered'), TRAIN);
      await waitMap(TRAIN);
      await page.evaluate(() => regionTest.walk('door'));
      await waitMap('services:' + TRAIN);
      assert(await page.evaluate(() => regionalExplorer.viewMode === 'centered'));
      // Simulate only the victory; the real repeatable battle result handler must set quest credit.
      await page.evaluate(map => {
        regionTest.setNear(map, m=>({x:m.spawn.x,y:m.spawn.y,dir:'up'}));
        regionTest.winRepeat(map,'brawl');
      }, MAGNOLIA);
      assert((await snap()).markers['region-service:battle:' + MAGNOLIA]);
      await page.evaluate(map => regionTest.setNear('services:'+map, m=>({x:m.spawn.x,y:m.spawn.y,dir:'up'})), MAGNOLIA);
      await waitMap('services:' + MAGNOLIA);
      await page.evaluate(() => regionTest.walk('steward'));
      await page.locator('#regional-claim').click();
      const fair = await snap();
      assert(fair.titles.includes('Salamander') && fair.pets.includes('Happy'));
      // Souls Cemetery of Ash: walking onto the passable Ashkeeper's Stores door with the stick/keys shows an
      // Enter prompt; the prompt, the A button and a tap on the door under you all open the shop.
      await page.locator('#regional-close').click();
      const onDoor = () => page.evaluate(map => regionTest.setNear(map, m=>({x:m.serviceDoor.x,y:m.serviceDoor.y,dir:'down'})), CEMETERY);
      const prompt = page.locator('.xplace');
      const leave = async () => { await page.evaluate(() => regionalExplorer.walkTo(6,10)); await waitMap(CEMETERY); };
      await page.evaluate(map => regionTest.setNear(map, m=>({x:m.spawn.x,y:m.spawn.y,dir:'down'})), CEMETERY);
      await waitMap(CEMETERY);
      // The Cemetery of Ash is now a Souls scene: its arrival line shows once, so read it first, as a player would.
      await page.waitForFunction(() => !!regionalExplorer.dialog, null, {timeout: 5000}).catch(() => {});
      while (await page.evaluate(() => !!regionalExplorer.dialog)) { await page.locator('.xa').click(); await page.waitForTimeout(250); }
      await page.keyboard.down('ArrowDown'); await page.waitForTimeout(900); await page.keyboard.up('ArrowDown');
      await page.waitForFunction(() => { const {x,y} = regionalExplorer.map.serviceDoor; return regionalExplorer.p.x === x && regionalExplorer.p.y === y && !regionalExplorer.p.mv; });
      await prompt.waitFor();
      assert.equal(await prompt.getAttribute('aria-label'), 'Enter Ashkeeper’s Stores. Shop'); assert.equal(await prompt.locator('b').innerText(), 'Ashkeeper’s Stores');
      if (device === 'iPhone 13') { await page.waitForTimeout(5000); const out = path.join(__dirname, '..', 'output'); fs.mkdirSync(out, {recursive:true}); await page.screenshot({path: path.join(out, 'souls-ashkeeper-prompt.png')}); }
      await prompt.click();
      await waitMap('services:' + CEMETERY);
      await leave();
      await onDoor(); await waitMap(CEMETERY);
      await page.locator('.xa').click();
      await waitMap('services:' + CEMETERY);
      await leave();
      await onDoor(); await waitMap(CEMETERY);
      await page.evaluate(() => { const {x,y} = regionalExplorer.map.serviceDoor; regionalExplorer.walkTo(x,y); });
      await waitMap('services:' + CEMETERY);
      assert.deepEqual(errors,[]);
      await context.close();
      console.log(device + ': shop purchase, survey, title + summon, reload, 3D supply room, repeatable battle credit and the Ashkeeper’s Stores door passed.');
    }
  } finally { await browser.close(); }
})().catch(error=>{ console.error(error); process.exitCode=1; });
