#!/usr/bin/env node
/* Plays the scenes at quest markers in the real game: every one of them once (four parts at a time; SHARD=i/n plays one), and in shard 0 also
 * a stop from walking onto it to the reward, a lost fight, a cancelled one, Skip, and a prompt that is missed.
 * Serve the repo with python3 -m http.server 8765 first. SITE_SCREENSHOTS=dir saves shots; with SHOTS_ONLY=1 it takes the 3D ones and plays nothing (RIFT=key,key picks the scenes). */
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765', SHOTS = process.env.SITE_SCREENSHOTS, [shard, shards] = (process.env.SHARD || '0/1').split('/').map(Number);
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

// All of it takes too long in one browser: without SHARD it runs itself once per part, side by side.
if (!process.env.SHARD && !process.env.SHOTS_ONLY) {
  const { spawn } = require('node:child_process');
  Promise.all(['0/4', '1/4', '2/4', '3/4'].map(part => new Promise(done => spawn(process.execPath, [__filename], { stdio: 'inherit', env: { ...process.env, SHARD: part } }).on('close', done)))).then(codes => process.exit(codes.some(c => c !== 0) ? 1 : 0));
} else (async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH, args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const page = await (await browser.newContext({ viewport: { width: +process.env.W || 390, height: +process.env.H || 844 }, isMobile: true, hasTouch: true })).newPage(), errors = [];
    page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (/Scene stopped/.test(m.text())) errors.push(m.text()); });
    page.setDefaultTimeout(30000);
    await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
    await page.route('**/js/game.js*', route => {
      const source = fs.readFileSync(path.join(__dirname, '../js/game.js'), 'utf8');
      const body = source.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `  AVData.WORLD_HUD.flatView = true; // the parked 2D view
  window.siteTest = {
        start(key, view, more = {}, cls) {
          const [a, b, c] = key.split(':'), id = a === 'scout' ? +b : a, index = +(a === 'scout' ? c : b);
          S = newState(E.createCharacter({ name: 'Nara', cls: 'FIGHTER', element: 'FIRE', isHero: true, level: 40 }));
          for (let i = 1; i < 3; i++) { const c = E.createCharacter({ name: 'Companion ' + i, cls: 'MAGE', element: 'ICE', level: 40 }); S.roster.push(c); S.party.push(c.id); }
          if (cls) { const c = E.createCharacter({ name: 'Kit', cls, element: 'WIND', level: 40 }); S.roster[2] = c; S.party[2] = c.id; }
          S.settings.viewMode = view; S.settings.cutscenes = 'off'; for (const b of ['rift']) S.ws.keys['beat:' + b] = 1; S.ws.visited = [0, 1, 2, 3, 4, 5].map(i => 'town:' + i);
          for (const beat of TL.beats || []) S.ws.keys[TL.beatKey(beat.id)] = 1;
          const quest = WQ.quests[id], rift = quest?.universe, after = typeof id === 'string' ? quest.objectives.map((_, i) => i).filter(i => rift ? i < index : i !== index) : [];
          S.quests[id] = { visited: after, done: false, ...more };
          const maps = ['world', ...[0, 1, 2, 3, 4, 5].map(i => 'town:' + i)].map(WD.getMap);
          const map = rift ? WD.getMap(quest.objectives[index].map) : typeof id === 'number' ? maps[0] : maps.find(m => m.willowmereSites?.some(s => s.id === id && s.index === index));
          const at = typeof id === 'number' ? map.sideQuests[id].points[index] : map.willowmereSites.find(s => s.id === id && s.index === index);
          S.world = { map: map.id, x: at.x, y: at.y, dir: 'up' }; closeModal(); $toast.innerHTML = ''; enterWorld(true);
          this.at = { id, index, x: at.x, y: at.y }; return map.id;
        },
        begin(enter) { const v = VIEW, { x, y } = this.at; return enter ? v.o.onQuestEnter(x, y, v) : v.o.onQuestSite(x, y, v); },
        own: () => { const o = typeof siteTest.at.id === 'string' && WQ.quests[siteTest.at.id].universe && WQ.quests[siteTest.at.id].objectives[siteTest.at.index]; return o ? { fight: o.kind === 'fight', rounds: o.rounds?.length, answers: (o.ask?.choices || []).filter(c => c.right).map(c => c.label), home: VIEW.npcs.map(n => n.name + ' ' + n.x + ',' + n.y).sort() } : null; },
        art: () => Object.entries(SITE.scenes).flatMap(([k, s]) => Object.values(s.cast).filter(([key]) => !R.has(key)).map(c => k + ' ' + c[0]))
          .concat(window.AVWorldQuestData.worlds.flatMap(w => w.steps.flatMap(s => [s, ...(s.variants || [])].flatMap(v => (v.rounds || []).flat()).filter(f => f.sprite && !R.has(f.sprite)).map(f => w.id + ' ' + f.name + ' ' + f.sprite)))),
        look: () => ({ deeds: S.deeds, titles: [...S.gear.titles], quest: JSON.parse(JSON.stringify(S.quests[siteTest.at.id])), items: { ...S.items }, scene: !!VIEW?.sceneFocus, cast: VIEW?.npcs?.filter(n => n.scene).length || 0, paused: !!VIEW?.paused, map: S.world.map,
          battle: BT && !BT.B.over ? { title: BT.enc.title, foes: BT.enc.enemies.map(e => [e.name, e.sprite, e.maxHp, e.level]) } : null }),
        end(won) { const { B } = BT; if (!won) for (const u of B.units.filter(u => u.side === 'party')) u.hp = 0; B.winner = won ? 'party' : 'enemy'; B.over = true; endBattle(); },
      }; titleScreen();\n})();`);
      assert.notEqual(body, source, 'fixture installed');
      return route.fulfill({ contentType: 'text/javascript', body });
    });
    await page.goto(URL); await page.waitForFunction(() => window.siteTest && window.AVSprites);
    assert.deepEqual(await page.evaluate(() => siteTest.art()), [], 'the renderer can draw everybody');
    const look = () => page.evaluate(() => siteTest.look());
    const start = async (key, view = '2d', more, cls) => { const map = await page.evaluate(a => siteTest.start(...a), [key, view, more, cls]); await page.waitForFunction(id => window.__AVX?.map.id === id && !__AVX.switchingView && !__AVX.paused, map); };
    const shot = name => SHOTS && page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
    /** Play what is on the screen until the scene is over or a fight's panel opens. pick: which reply. tap: hit the prompts. */
    const act = async ({ pick = 0, tap = true, deed = false } = {}) => {
      const said = []; let quiet = 0;
      for (let i = 0; i < 700; i++) {
        const s = await page.evaluate(([pick, tap, deed]) => {
          if (document.querySelector('.prebattle')) return { panel: true };
          const x = window.__AVX, d = x?.dialog, b = document.querySelector('.xact');
          if (b && tap) { b.click(); return { hit: b.innerText }; } if (b) return { waiting: true };
          if (d) { const text = d.lines[d.i], gold = document.querySelector('.xreplies:not([hidden]) .is-deed:enabled'), replies = [...document.querySelectorAll('.xreplies:not([hidden]) button:not(.is-deed)')]; if (deed && gold) { gold.click(); return { text }; } if (replies.length) { const right = siteTest.own()?.answers.map(l => replies.find(b => b.innerText.startsWith(l))).find(Boolean); (right || replies[pick % replies.length]).click(); return { text }; } d.shown = text.length; if (!d.choices) x.advanceDialog(); return { text }; }
          return { idle: !x?.sceneFocus };
        }, [pick, tap, deed]);
        if (s.panel) return { said, panel: true };
        if (s.text) said.push(s.text);
        if (s.idle && ++quiet > 6) return { said }; if (!s.idle) quiet = 0;
        await page.waitForTimeout(25);
      }
      throw Error('the scene never ended');
    };
    const won = async () => { await page.evaluate(() => { document.querySelector('.prebattle [data-duelist]')?.click(); document.querySelector('.prebattle #go, .prebattle [data-format]').click(); }); await page.waitForFunction(() => siteTest.look().battle); const { battle } = await look(); await page.evaluate(() => siteTest.end(true)); return battle; };
    const home = async () => { await page.waitForSelector('.battle-results', { state: 'attached' }); await page.waitForFunction(() => { document.querySelector('.battle-results .btn.primary:last-of-type')?.click(); return document.querySelector('#world-host') && !document.querySelector('.battle-results'); }, null, { polling: 120 }); };

    // ambushes at story battles (stage:…) are played in tools/test_quest_places_browser.cjs
    const all = await page.evaluate(() => Object.keys(AVSiteScenes.scenes).filter(k => !k.startsWith('stage:'))), mine = process.env.SHOTS_ONLY ? [] : all.filter((_, i) => i % shards === shard);
    for (const [n, key] of mine.entries()) {
      try {
        const own = await page.evaluate(k => AVSiteScenes.lists(AVSiteScenes.scenes[k]).flat().some(s => s[0] === 'fight' && !s[1]), key);
        await start(key); const rift = await page.evaluate(() => siteTest.own()), index = await page.evaluate(() => siteTest.at.index);
        assert.ok(await page.evaluate(() => siteTest.begin(true)), 'walking onto the marker starts it');
        let rounds = false, r = await act({ pick: n }); const lore = await page.evaluate(k => { const { id, index } = siteTest.at; return (typeof id === 'number' ? AVWorld.overworld().sideQuests[id].points[index] : AVWillowmere.quests[id].objectives[index]).lore; }, key);
        assert.ok(r.said.length || r.panel, 'something was said');
        if (r.panel) {
          if (rift) assert.ok(rift.fight, 'only its own fights');
          assert.ok(!(await look()).quest.visited.includes(index), 'not ticked before the fight');
          const battle = await won(); assert.ok(battle.foes.every(f => f[1]), 'foes have a sprite');
          if (rift?.rounds > 1) { await page.waitForFunction(i => siteTest.look().quest.rounds?.[i] === 1, index); rounds = true; } // the next round follows by itself
          else await home(); if (!own && !rounds) r = { said: [...r.said, ...(await act()).said] };
        }
        const s = await look(); if (!rounds) {
        assert.ok(s.quest.visited.includes(index), 'ticked off'); assert.ok(!s.quest.met, 'nothing left over');
        if (rift && !rift.fight) { await page.waitForFunction(home => siteTest.own().home.every(n => home.includes(n)), rift.home, { timeout: 9000 }).catch(() => { throw Error('somebody did not go home'); }); } assert.ok(!s.cast && !s.paused, 'the stage is empty');
        if (lore && !rift?.answers.length) assert.equal(r.said.filter(t => t === lore).length, 1, 'the clue is told once'); }
        // once more with somebody who can do the class deed
        const deed = await page.evaluate(k => AVClassDeeds.deeds[k], key); if (!deed) continue;
        const cls = deed.cls[n % deed.cls.length], [item, count] = deed.gift;
        await start(key, '2d', undefined, cls); const had = (await look()).items[item] || 0; await page.evaluate(() => siteTest.begin(true));
        const d = await act({ deed: true }); assert.equal(!!d.panel, (own || await page.evaluate(k => AVSiteScenes.lists(AVSiteScenes.scenes[k]).flat().some(s => s[0] === 'fight'), key)) && !deed.peace, 'the deed leads where it should');
        const now = await look(); assert.ok((now.items[item] || 0) >= had + count, 'the gift is paid'); assert.deepEqual(Object.values(now.deeds).flat(), [key], 'written down');
        assert.ok(now.titles.includes(await page.evaluate(c => AVClassDeeds.titles[c][0].n, Object.keys(now.deeds)[0])), 'a first title');
        if (!d.panel) assert.ok(now.quest.visited.includes(index), 'the deed finishes the stop'); else await page.evaluate(() => document.querySelector('.prebattle #x').click());
      } catch (e) { throw Error(`${key}: ${e.message}`); }
    }
    if (!shard && !process.env.SHOTS_ONLY) {
      // lost: not ticked, and next time straight to the choice
      await start('scout:0:0'); await page.evaluate(() => siteTest.begin(true)); let r = await act({ pick: 1 }); assert.ok(r.panel);
      assert.match(await page.locator('.prebattle').innerText(), /25% less HP/); await shot('panel');
      await page.evaluate(() => document.querySelector('.prebattle #go').click()); await page.waitForFunction(() => siteTest.look().battle);
      const weak = (await look()).battle.foes[0]; assert.equal(weak[1], 'en_Hill Bandit'); await page.waitForTimeout(1500); await shot('battle');
      await page.evaluate(() => siteTest.end(false)); await home(); let s = await look();
      assert.deepEqual([s.quest.visited, s.quest.met], [[], [0]], 'a lost fight leaves the stop open');
      await start('scout:0:0', '2d', { visited: [], met: [0] }); await page.evaluate(() => siteTest.begin(true)); r = await act({ pick: 0 });
      assert.ok(r.panel && !r.said.some(t => /humming/.test(t)), 'the second try skips the start');
      await page.evaluate(() => document.querySelector('.prebattle #x').click()); s = await look(); assert.ok(!s.scene && !s.paused && !s.cast, 'cancel gives the world back');
      await page.evaluate(() => siteTest.begin(false)); r = await act({ pick: 0 }); assert.ok(r.panel, 'the marker still answers');
      const full = (await won()).foes[0]; assert.ok(weak[2] < full[2] * 0.8, 'caught off guard means less HP'); await home(); await act();
      // a missed prompt goes on without the gift; a hit pays it
      for (const [tap, more] of [[false, 0], [true, 1]]) { await start('scout:0:1'); const before = (await look()).items.potion || 0; await page.evaluate(() => siteTest.begin(true)); await act({ tap }); s = await look(); assert.equal((s.items.potion || 0) - before, more); assert.deepEqual(s.quest.visited, [1]); }
      // Skip runs to the next thing to do, and the stop still counts
      await start('scout:2:1'); await page.evaluate(() => siteTest.begin(true));
      // the world fills the screen: the owner does not want film bars above and below a scene
      assert.deepEqual(await page.evaluate(() => { const x = document.querySelector('.xw.is-scene'); return ['::before', '::after'].map(p => getComputedStyle(x, p).content); }), ['none', 'none'], 'no film bars');
      await page.locator('.xskip').click(); await page.waitForSelector('.xreplies button'); await page.waitForTimeout(100); assert.equal((await look()).cast, 1);
      await page.locator('.xreplies button:not(.is-deed)').first().click(); await page.locator('.xskip').click(); await page.waitForFunction(() => siteTest.look().quest.visited.length === 1);
      // leaving in the middle does not tick it off
      await start('scout:0:1'); await page.evaluate(() => siteTest.begin(true)); await start('scout:0:1'); await page.waitForTimeout(600); assert.deepEqual((await look()).quest.visited, []);
    }
    if (process.env.SHOTS_ONLY) {
      if (SHOTS) for (const [view, key] of [['centered', 'scout:0:0'], ['centered', 'scout:7:0'], ['centered', 'scout:1:1'], ['2d', 'last-roadblock:0'], ...(process.env.RIFT ? process.env.RIFT.split(',').map(k => ['centered', k]) : [])].filter(([, k]) => !process.env.RIFT || process.env.RIFT.includes(k))) {
        await start(key, view); await page.waitForTimeout(2500); await page.evaluate(() => siteTest.begin(true));
        await page.waitForTimeout(700); await shot(`${key.replace(/:/g, '-')}-a`);
        await page.waitForFunction(() => { const x = __AVX, d = x.dialog; if (document.querySelector('.xreplies:not([hidden]) button')) return true; if (d && !d.choices) { d.shown = 999; if (d.speaker) return true; x.advanceDialog(); } return false; }, null, { polling: 60 });
        await page.waitForTimeout(1300); await shot(`${key.replace(/:/g, '-')}-b`);
      }
      if (SHOTS && !process.env.RIFT) { await start('scout:8:1', 'centered'); await page.waitForTimeout(1500); await page.evaluate(() => siteTest.begin(true)); await page.waitForFunction(() => { const x = __AVX, d = x.dialog; if (document.querySelector('.xact')) return true; if (d) { d.shown = 999; x.advanceDialog(); } return false; }, null, { polling: 60 }); await page.waitForTimeout(500); await shot('prompt'); }
    }
    assert.deepEqual(errors, []);
    console.log(`site scenes in the browser OK: ${mine.length} played${shard ? '' : ', plus defeat, cancel, prompts, skip and leaving'}`);
  } finally { await browser.close(); }
})().catch(e => { console.error(e.stack); process.exit(1); });
