#!/usr/bin/env node
// Serve the repo with python3 -m http.server 8765 first.
// Willowmere's portal is not there until Boggrin has opened it, whatever the level, and things that need a tool say which one.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765', SHOTS = process.env.SHOTS;

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }), errors = [];
    page.setDefaultTimeout(20000); page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
    await page.route('**/js/game.js*', route => {
      const source = fs.readFileSync(path.join(__dirname, '../js/game.js'), 'utf8');
      const body = source.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `  AVData.WORLD_HUD.flatView = true; // the parked 2D view
  window.lockTest = {
        start(level, world, view = '2d', tools = {}, open = false) {
          E.seed(1); S = newState(E.createCharacter({ name: 'Nara', cls: 'FIGHTER', element: 'FIRE', isHero: true }));
          S.roster[0].level = level; S.settings.viewMode = view; S.settings.cutscenes = 'off'; if (open) S.ws.keys['beat:rift'] = 1; Object.assign(S.ws.tools, tools);
          S.world = world; save(); enterWorld(true);
        },
        portal: () => universePortal(VIEW), quests: () => hub('quests'), ex: () => VIEW, markers: () => VIEW.o.questMarkers(VIEW.map).map(m => m.label),
        interact: o => { VIEW.dialog && VIEW.finishDialog(); interactObject(o, VIEW, false); return VIEW.dialog.lines.join(' '); },
        hud: () => VIEW.dialog && VIEW.dialog.lines.join(' '),
      };\n})();`);
      assert.notEqual(body, source, 'fixture installed'); return route.fulfill({ contentType: 'text/javascript', body });
    });
    await page.goto(URL, { waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => window.lockTest);
    // what 3D really puts on the portal's spot
    await page.evaluate(() => { window.drawn = []; const V = AVWorld3D.prototype;
      const model = V.addModel; V.addModel = function (M, o) { drawn.push([o.x, o.y, o.model].join()); return model.call(this, M, o); };
      for (const add of ['addLandmark', 'addCutout']) { const real = V[add]; V[add] = function (what, x, z, ...rest) { drawn.push([Math.floor(x), Math.floor(z)].join()); return real.call(this, what, x, z, ...rest); }; }
      const build = V.build; V.build = function (m) { drawn.length = 0; return build.call(this, m); }; });
    const by = { map: 'town:0', x: 15, y: 27, dir: 'down' };
    const town = async (level, view, open = false) => {
      await page.evaluate(([l, w, v, o]) => lockTest.start(l, w, v, {}, o), [level, by, view, open]); await page.waitForTimeout(view === '2d' ? 700 : 2500);
      if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `portal_${level}_${view}.png`) });
      return page.evaluate(() => { const ex = lockTest.ex(), uid = AVUniverseProgression.PORTAL.uid, portal = AVWorld.getMap('town:0').objs.find(o => o.uid === uid); lockTest.portal(); const open = !!document.querySelector('.universe-portal'); document.querySelector('#close-portal')?.click();
        return { there: ex.objs.some(o => o.uid === uid), drawn: ex.viewMode === '2d' ? null : drawn.includes(`${portal.x},${portal.y},rift`), arch: ex.blocked(portal.x - 1, portal.y) && !ex.blocked(portal.x, portal.y), marked: lockTest.markers().includes('Old Arch'), open }; });
    };
    for (const view of ['2d', 'centered']) {
      for (const level of [1, 30]) assert.deepEqual(await town(level, view), { there: false, drawn: view === '2d' ? null : false, arch: true, marked: false, open: false }, `Lv ${level}, ${view}`);
      assert.deepEqual(await town(5, view, true), { there: true, drawn: view === '2d' ? null : true, arch: true, marked: true, open: true }, `opened, ${view}`);
    }
    const listed = async (level, open) => { await page.evaluate(([l, w, o]) => { lockTest.start(l, w, '2d', {}, o); lockTest.quests(); }, [level, by, open]); return /Universe Rift|Beyond the rift/.test(await page.locator('#app').innerText()); };
    assert.equal(await listed(5), false, 'the quest list keeps quiet about it'); assert.equal(await listed(5, true), true);
    // somebody already in a portal world can still leave
    await page.evaluate(() => { lockTest.start(3, AVPokemonRegion.arrival.to ? { map: AVPokemonRegion.id, x: AVPokemonRegion.arrival.x, y: AVPokemonRegion.arrival.y, dir: 'down' } : null); lockTest.portal(); });
    assert.equal(await page.locator('#portal-teleport').count(), 1, 'the way home is open at any level');
    console.log('ok    the portal is there once it has been opened, in 2D and 3D');

    const spots = await page.evaluate(() => {
      const m = AVWorld.overworld(), free = (x, y) => !AVWorld.BLOCKING.has(AVWorld.get(m, x, y)) && !m.objs.some(o => o.x === x && o.y === y) && !m.npcs.some(n => n.x === x && n.y === y) && !m.triggers[x + ',' + y] && !m.warps[x + ',' + y];
      const stand = o => [[0, 1], [1, 0], [-1, 0]].map(([a, b]) => [o.x + a, o.y + b]).find(([x, y]) => free(x, y)), tree = m.objs.find(o => o.act === 'tree' && stand(o)), boar = m.npcs.find(n => n.species === 'boar' && free(n.x + 2, n.y) && free(n.x + 1, n.y) && free(n.x, n.y + 1));
      return { tree: { x: tree.x, y: tree.y }, at: stand(tree), boar: { id: boar.id, x: boar.x, y: boar.y } };
    });
    const world = ([x, y]) => ({ map: 'world', x, y, dir: 'down' });
    const treeSays = (level, tools) => page.evaluate(([l, w, t, tools]) => { lockTest.start(l, w, '2d', tools); const ex = lockTest.ex(); ex.wildWarningMs = 0; ex.interact(t); return lockTest.hud(); }, [level, world(spots.at), spots.tree, tools]);
    assert.match(await treeSays(1, {}), /You need a Woodcutter Axe to chop it down\. Outfitters .* Lv 8\./);
    await page.waitForTimeout(900); if (SHOTS) { await page.evaluate(() => document.querySelector('#close-portal')?.click()); await page.screenshot({ path: path.join(SHOTS, 'tree.png') }); }
    assert.doesNotMatch(await treeSays(8, {}), /Lv 8/, 'no level is named once it can be bought');
    assert.doesNotMatch(await treeSays(8, { axe: true }), /You need/);
    const says = (o, tools = {}) => page.evaluate(([o, w, t]) => { lockTest.start(1, w, '2d', t); return lockTest.interact(o); }, [o, world(spots.at), tools]);
    for (const [o, tool] of [[{ act: 'dig', uid: 'a' }, 'Shovel'], [{ act: 'crystal', uid: 'b' }, 'Pickaxe'], [{ act: 'brick', uid: 'c' }, 'Hammer'], [{ act: 'hunt', key: 'w_rabbit', species: 'rabbit' }, 'Bug Net'], [{ act: 'hunt', key: 'w_fox', species: 'fox' }, 'Cage Trap']])
      assert.match(await says(o), new RegExp(`You need a ${tool} to .*Outfitters`), tool);
    assert.doesNotMatch(await says({ act: 'hunt', key: 'w_rabbit', species: 'rabbit' }, { net: true }), /You need/);
    // a tree that is only scenery answers too
    const plain = await page.evaluate(w => { lockTest.start(1, w); const ex = lockTest.ex(), t = ex.objs.find(o => AVWorld.sceneryTree(o)); ex.p.x = ex.p.px = t.x; ex.p.y = ex.p.py = t.y + 1; ex.interact({ x: t.x, y: t.y }); return lockTest.hud(); }, by);
    assert.match(plain, /only for show.*Woodcutter Axe/);
    console.log('ok    trees, animals, dirt, crystals and walls name the tool they need');

    // an animal that steps away after the tap is still reached
    await page.evaluate(([b, w]) => {
      lockTest.start(1, w); const ex = lockTest.ex(); ex.encounter = () => {}; const n = ex.npcs.find(n => n.id === b.id); ex.npcs = [n]; window.boar = n;
      ex.walkTo(n.x, n.y); n.mv = { fx: n.x, fy: n.y, tx: n.x, ty: n.y + 1, t: 0 };
    }, [spots.boar, { map: 'world', x: spots.boar.x + 2, y: spots.boar.y, dir: 'left' }]);
    await page.waitForFunction(() => lockTest.hud(), null, { timeout: 8000 });
    assert.match(await page.evaluate(() => lockTest.hud()), /too big to catch, hunt only/);
    console.log('ok    a tapped animal is reached after it moves');
    assert.deepEqual(errors, []); console.log('Portal lock and tool hints passed.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
