#!/usr/bin/env node
/* Start python3 -m http.server 8765. Set AREA_ALL=1 for every area in each view,
 * AREA_BOSSES=1 to inspect each boss approach instead of the main route,
 * AREA_SCREENSHOTS=dir to retain pictures and AREA_SIZES=390x844 to limit sizes. */
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const shots = process.env.AREA_SCREENSHOTS, all = process.env.AREA_ALL === '1';
const old = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/save_before_areas.json')));
const game = fs.readFileSync(path.join(__dirname, '../js/game.js'), 'utf8');
const source = game.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `  AVData.WORLD_HUD.flatView = true; // the parked 2D view
  window.shinobiQA = {
  open(map, view, old, boss) {
    S = old ? migrate(old) : newState(E.createCharacter({ name: 'QA', cls: 'FIGHTER', element: 'FIRE', isHero: true, level: 8 }));
    if (!old) {
      for (const [cls, element] of [['SWORDSMAN','SWORD'], ['TANK','EARTH']]) {
        const c = E.createCharacter({ name: cls, cls, element, level: 8 });
        S.roster.push(c); S.party.push(c.id);
      }
      const { x, y } = WD.getMap(map).spawn;
      S.world = { map, x, y, dir: 'up' };
      if (boss) {
        S.world.x = boss.at[0]; S.world.y = boss.at[1] + 1;
        AVOperations.resolve(S, AVWorldAreas.byMap.get(map).key, 'flank');
      }
      for (const k of [...AVWorldAreas.byMap.keys(), map]) S.ws.keys['scene-intro:' + k] = true;
    }
    S.settings.viewMode = view; S.settings.cutscenes = 'off'; save(); enterWorld(true);
  },
  state: () => S,
}; AU.setMode('off'); titleScreen();
})();`);
assert.notEqual(source, game);
if (shots) fs.mkdirSync(shots, { recursive: true });
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    for (const [width, height] of [[390,844], [375,667], [844,390], [1280,800]]) {
      const size = width + 'x' + height, mobile = width < 1000;
      if (process.env.AREA_SIZES && !process.env.AREA_SIZES.split(',').includes(size)) continue;
      const page = await browser.newPage({ viewport: { width, height }, isMobile: mobile, hasTouch: mobile });
      const errors = [];
      page.on('pageerror', e => { console.error(e.message); errors.push(e.message); });
      await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
      await page.route('**/js/game.js*', r => r.fulfill({ contentType: 'text/javascript', body: source }));
      await page.goto(process.env.GAME_URL || 'http://127.0.0.1:8765', { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => window.shinobiQA);
      const { maps, entry, hub } = await page.evaluate(() => {
        const w = AVWorldAreas.byUniverse.get('Naruto'), d = w.doors[0];
        return { maps: Object.keys(w.areas).map(AVWorldAreas.id), entry: AVWorldAreas.id(d.on), hub: AVWorldAreas.id(d.to) };
      });
      const shot = async name => {
        if (shots) await page.screenshot({ path: path.join(shots, size + '-' + name + '.jpg'), quality: 85 });
      };
      const settle = id => page.waitForFunction(k => window.__AVX?.map.id === k && !__AVX.switchingView && !__AVX.paused, id);
      const start = async (id, view = '2d', legacy, boss) => {
        await page.evaluate(args => shinobiQA.open(...args), [id, view, legacy, boss]);
        await settle(id);
        assert.equal(await page.evaluate(() => __AVX.viewMode), view, id + ' renderer');
      };
      if (process.env.AREA_BOSSES) {
        for (const id of maps) {
          const boss = await page.evaluate(k => AVWorldAreas.byMap.get(k).area.fights.find(f => f.kind === 'boss'), id);
          if (!boss) continue;
          for (const view of ['2d', 'centered']) {
            await start(id, view, null, boss);
            await page.evaluate(([x,y]) => __AVX.interact({x,y}), boss.at);
            await page.locator('.prebattle-actions').waitFor();
            const panel = await page.locator('.modal').innerText();
            assert.ok(panel.includes(boss.name), boss.name);
            const tactic = await page.evaluate(key => AVData.MECHANICS[key].name, boss.mechanics[0]);
            assert.ok(panel.includes(tactic), boss.name + ' reveals ' + tactic);
            await shot(id.split(':').pop() + '-boss-' + view);
            await page.locator('.prebattle-actions #x').click();
            console.log(size,view,boss.name);
          }
        }
        assert.deepEqual(errors, []);
        await page.close();
        continue;
      }
      await start(old.world.map, '2d', old);
      assert.deepEqual(await page.evaluate(() => [__AVX.p.x, __AVX.p.y]), [old.world.x, old.world.y]);
      await start(entry);
      await shot('entry');
      await page.evaluate(() => {
        const door = __AVX.objs.find(o => o.areaDoor);
        __AVX.walkTo(door.x, door.y);
      });
      await settle(hub);
      await page.locator('.xmini').click();
      const close = page.locator('.xmap-close');
      await close.waitFor();
      await shot('map');
      const r = await close.boundingBox();
      assert.ok(r.width >= 25 && r.x + r.width <= width + 1 && r.y + r.height <= height + 1, size + ' map close');
      await close.click();
      await page.locator('.xmini').click();
      await page.locator('.xmap-areas').click();
      await page.locator('#area-list-title').waitFor();
      assert.match(await page.locator('.area-list').innerText(), /Shinobi Operations/);
      await shot('orders');
      await page.locator('#area-close').click();
      const trial = await page.evaluate(() => AVWorldAreas.id(AVOperations.world.road[0][0]));
      await start(trial);
      const walk = at => page.evaluate(([x,y]) => __AVX.walkTo(x,y), at);
      const { npc, zone, code } = await page.evaluate(() => {
        const { zone, code } = AVOperations.status(shinobiQA.state(), __AVX.map.areaKey);
        const n = __AVX.npcs.find(n => n.areaTalk);
        return { npc: [n.x,n.y], zone, code };
      });
      await walk(npc);
      await page.waitForFunction(() => __AVX.dialog && AVOperations.status(shinobiQA.state(), __AVX.map.areaKey).intel);
      await page.evaluate(() => { for (let i=0; i<16 && __AVX.dialog; i++) { const d = __AVX.dialog; d.shown = d.lines[d.i].length; if (d.i === d.lines.length - 1 && d.choices?.at(-1).label === AVData.WORLD_HUD.talk.bye) { __AVX.finishDialog(); break; } __AVX.advanceDialog(); } }); // ends with Goodbye
      await walk(zone);
      const choice = page.locator('.xreplies button').filter({ hasText: new RegExp('^'+code+' bell') });
      await choice.waitFor();
      await shot('signal');
      await choice.click();
      const status = () => page.evaluate(() => AVOperations.status(shinobiQA.state(), __AVX.map.areaKey));
      assert.equal((await status()).route, 'signal');
      await start(trial);
      await walk(zone);
      await page.locator('.xreplies button', { hasText: 'Withdraw' }).click();
      assert.equal((await status()).alert, 1);
      await walk([zone[0]+4, zone[1]+1]);
      await page.waitForFunction(([x,y]) => __AVX.p.x===x+4 && __AVX.p.y===y+1,zone);
      await walk([zone[0] + 4, zone[1]]);
      await page.waitForFunction(() => AVOperations.status(shinobiQA.state(), __AVX.map.areaKey).route === 'flank');
      assert.equal((await status()).alert, 0);
      await start(trial);
      await walk(zone);
      await page.locator('.xreplies button', { hasText: 'Engage' }).click();
      assert.equal((await status()).alert, 2);
      for (const id of all ? maps : [hub]) for (const view of ['2d','centered']) {
        await start(id, view);
        await page.waitForTimeout(shots ? 550 : 120);
        await shot(id.split(':').pop() + '-' + view);
        const bad = await page.evaluate(() => [...document.querySelectorAll('.xgoal, .xplace, .xmini')].filter(el => {
          const b = el.getBoundingClientRect();
          return b.width && (b.x < -1 || b.y < -1 || b.right > innerWidth + 1 || b.bottom > innerHeight + 1);
        }).map(el => el.className));
        assert.deepEqual(bad, [], size + ' ' + id + ' visible controls');
      }
      assert.deepEqual(errors, []);
      console.log(size, all ? maps.length : 1, 'areas in 2D and 3D, old save, entry and map passed');
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
