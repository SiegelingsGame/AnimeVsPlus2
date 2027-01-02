#!/usr/bin/env node
/* The six towns in the real game: goal chip and picker, map marker, waystone, story beats, a town quest from offer to
 * reward, and loading an old save. Serve the repo with python3 -m http.server 8765 first. TOWN_SCREENSHOTS=dir saves shots. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765';
const SHOTS = process.env.TOWN_SCREENSHOTS;

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH });
  try {
    for (const [width, height] of [[390, 844], [375, 667], [844, 390]]) {
      const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
      const page = await context.newPage(), errors = [], size = `${width}x${height}`;
      page.on('pageerror', e => errors.push(e.message));
      await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
      await page.route('**/js/game.js*', route => {
        const source = fs.readFileSync(path.join(__dirname, '../js/game.js'), 'utf8');
        const body = source.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `  AVData.WORLD_HUD.flatView = true; // the parked 2D view
  window.townTest = {
          start(map, o = {}) {
            S = newState(E.createCharacter({ name: 'Nara', cls: 'FIGHTER', element: 'FIRE', isHero: true }));
            for (let i = 1; i < (o.party || 1); i++) { const c = E.createCharacter({ name: 'Companion Number ' + i, cls: 'MAGE', element: 'ICE' }); S.roster.push(c); S.party.push(c.id); }
            S.settings.viewMode = o.view || '2d'; S.settings.cutscenes = 'off';
            Object.assign(S.progress, o.progress); Object.assign(S.quests, o.quests); Object.assign(S.ws.keys, o.keys); if (o.follow) S.follow = o.follow;
            const { x, y } = WD.getMap(map).spawn; S.world = { map, x: o.x ?? x, y: o.y ?? y, dir: 'up' }; save(); enterWorld(true);
          },
          opening() { openingDue = true; playOpening(__AVX); },
          state: () => S,
          load(old) { S = migrate(old); enterWorld(true); },
          fresh: () => JSON.parse(JSON.stringify(newState(E.createCharacter({ name: 'Nara', cls: 'FIGHTER', element: 'FIRE', isHero: true })))),
          complete: completeWillowmereObjective,
          winQuestFight(id, index) {
            const q = WQ.quests[id], ri = WQ.givers[q.giver].region;
            const spec = { type: 'willowmere', id, index, ri }, enc = buildEncounter(spec);
            const B = E.newBattle(partyChars().map(c => E.makeUnit(c, 'party')), enc.enemies);
            B.winner = 'party'; B.over = true;
            closeModal(); BT = { B, spec, enc }; endBattle(); closeModal();
            S.world = { map: 'town:' + ri, ...WD.getMap('town:' + ri).spawn, dir: 'up' }; enterWorld(true);
          },
        }; titleScreen();\n})();`);
        assert.notEqual(body, source, 'fixture installed');
        return route.fulfill({ contentType: 'text/javascript', body });
      });
      const start = async (map, o = {}) => {
        await page.evaluate(([m, opts]) => townTest.start(m, opts), [map, o]);
        await page.waitForFunction(id => window.__AVX?.map.id === id && !__AVX.switchingView && !__AVX.paused, map);
        await page.waitForTimeout(300);
      };
      const shot = async name => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${size}-${name}.png`) }); };
      const stand = (x, y) => page.evaluate(([x, y]) => { const p = __AVX.p; p.x = p.px = x; p.y = p.py = y; p.mv = null; __AVX.path = []; }, [x, y]);
      /** Walk up to a townsperson and press A. */
      const talk = name => page.evaluate(name => {
        const n = __AVX.npcs.find(n => n.name === name), p = __AVX.p;
        __AVX.path = []; p.mv = null; p.x = p.px = n.x; p.y = p.py = n.y + 1; __AVX.interact({ x: n.x, y: n.y });
      }, name);
      /** Read to the end of the lines: closes the box, or stops at the replies. A conversation's own menu ends with Goodbye. */
      const read = () => page.evaluate(() => {
        const bye = AVData.WORLD_HUD.talk.bye;
        for (let i = 0; i < 40 && __AVX.dialog; i++) {
          const d = __AVX.dialog; d.shown = d.lines[d.i].length;
          if (d.choices && d.i === d.lines.length - 1) {
            if (d.choices.at(-1).label !== bye) { __AVX.tickDialog(0); return; }
            __AVX.finishDialog(); return;
          }
          __AVX.advanceDialog();
        }
      });
      const reply = async text => { await read(); await page.locator('.xreplies button', { hasText: text }).first().click(); };
      const line = () => page.evaluate(() => __AVX.dialog && `${__AVX.dialog.name}: ${__AVX.dialog.lines.join(' ')}`);
      // The canvas expands from minimap width over 200 ms. Wait for the actual CSS
      // transition before measuring pins and labels against the expanded canvas.
      const expandedMap = async () => {
        const canvas = page.locator('.xmap.is-open .xmini');
        await canvas.waitFor();
        await canvas.evaluate(el => Promise.all(el.getAnimations().map(a => a.finished)));
      };
      const boxes = selectors => page.evaluate(list => Object.fromEntries(list.map(s => {
        const el = document.querySelector(s), r = el.getBoundingClientRect();
        return [s, r.width && getComputedStyle(el).display !== 'none' ? { l: r.left, t: r.top, r: r.right, b: r.bottom } : null];
      })), selectors);
      const overlap = (a, b) => a && b && Math.min(a.r, b.r) - Math.max(a.l, b.l) > 0.5 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 0.5;

      await page.goto(URL, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => window.townTest);

      const drawTowns = async () => {
        for (const view of ['2d', 'centered']) for (let i = 0; i < 6; i++) {
          await start(`town:${i}`, { view });
          await page.waitForTimeout(view === '2d' ? 500 : 1500);
          assert.equal(await page.evaluate(() => __AVX.viewMode), view);
          if (view === 'centered') assert(await page.evaluate(() => !!__AVX.v3?.scene), '3D renderer active');
          await shot(`town${i}-${view}`);
        }
      };

      // ---- the chip stays clear of the rest of the HUD, with one fighter and with three
      for (const party of [1, 3]) {
        await start('world', { party, quests: { 'one-hour-apart': { visited: [], done: false } }, follow: 'quest:one-hour-apart', x: 257, y: 323 });
        const hud = ['.xloc', '.xparty', '.xgold', '.xmini', '.xa', '.xview', '.xbag', '.xmenu', '.xset', '.xstick-base', '.xplace'];
        await page.waitForFunction(() => !document.querySelector('.xplace').hidden);
        const at = await boxes(['.xgoal', ...hud]);
        assert(at['.xgoal'], `${size}: chip shows`);
        for (const s of hud) assert(!overlap(at['.xgoal'], at[s]), `${size}, party of ${party}: chip overlaps ${s}`);
        assert(at['.xgoal'].l >= 0 && at['.xgoal'].r <= width && at['.xgoal'].b <= height && at['.xgoal'].b - at['.xgoal'].t >= 44);
      }
      await shot('chip-party-of-three');
      await page.locator('.xgoal').click();
      await page.locator('.goal-map').click();
      await expandedMap();
      await page.locator('.xmap.is-open .xmap-poi-town b').first().waitFor();
      const labels = await page.locator('.xmap-poi-town b').evaluateAll(nodes => nodes.map(el => {
        const r = el.getBoundingClientRect();
        return { name: el.textContent, l: r.left, t: r.top, r: r.right, b: r.bottom };
      }));
      assert.equal(labels.length, 6);
      for (const [i, a] of labels.entries()) {
        assert(a.l >= 0 && a.t >= 0 && a.r <= width && a.b <= height, `${size}: ${a.name} fits`);
        for (const b of labels.slice(i + 1)) assert(!overlap(a, b), `${size}: ${a.name} overlaps ${b.name}`);
      }
      await shot('atlas');
      await page.locator('.xmap-close').click();
      if (width > height) { // landscape: the chip, a scene and the picker fit
        await page.locator('.xgoal').click();
        const box = await boxes(['.goal-modal', '.goal-map', '.goal-close']);
        for (const [s, r] of Object.entries(box)) assert(r && r.t >= 0 && r.b <= height, `${size}: ${s} is on screen`);
        await page.locator('.goal-close').click();
        await start('town:0'); await page.evaluate(() => townTest.opening());
        assert.match(await line(), /^Guard Holt/); await shot('beat');
        await page.locator('.xskip').click();
        await drawTowns();
        assert.deepEqual(errors, []); await context.close(); console.log(`${size} passed`); continue;
      }

      // ---- picker: follow a quest, then see it on the World map
      const quests = { 'nine-wells': { visited: [], done: false } };
      await start('town:1', { quests });
      assert.match(await page.locator('.xgoal b').innerText(), /Road Ambush/);
      await page.locator('.xgoal').click();
      assert.match(await page.locator('.goal-why').innerText(), /Gorran/);
      assert.equal(await page.locator('.goal-row').count(), 2);
      await shot('picker');
      await page.locator('[data-goal="quest:nine-wells"]').click();
      assert.equal(await page.locator('.xgoal b').innerText(), 'Nine Wells');
      assert.equal(await page.evaluate(() => townTest.state().follow), 'quest:nine-wells');
      await page.evaluate(() => townTest.load(JSON.parse(localStorage.getItem('animevs_adventure_save_v1'))));
      assert.equal(await page.locator('.xgoal b').innerText(), 'Nine Wells', 'follow survives reloading the save');
      await page.locator('.xgoal').click();
      await page.locator('.goal-map').click();
      const flag = page.locator('.xmap-goal');
      await expandedMap();
      await flag.waitFor();
      // Measure in the same frame, including when the picker closes during a resize.
      const [map, pin] = await page.evaluate(() => ['.xmini', '.xmap-goal'].map(s => document.querySelector(s).getBoundingClientRect().toJSON()));
      assert(pin.width && pin.left >= map.left - 1 && pin.right <= map.right + 1 && pin.top >= map.top - 1 && pin.bottom <= map.bottom + 1,
        `goal badge is on the map: ${JSON.stringify({ map, pin })}`);
      assert.equal(await flag.evaluate(el => el.matches('.is-away')), false);
      assert.match(await page.locator('.xmap-key').innerText(), /Your goal[\s\S]*Main story[\s\S]*Boss/);
      await shot('world-map');
      await page.locator('[data-map-mode="region"]').click(); assert(await flag.isVisible());
      await page.locator('.xmap-close').click();

      // ---- the chip follows the player's steps, and hides while someone speaks
      const before = +(await page.locator('.xgoal em small').innerText());
      await page.evaluate(() => __AVX.walkTo(__AVX.p.x, __AVX.p.y - 3));
      await page.waitForFunction(n => +document.querySelector('.xgoal em small').textContent === n + 3, before);
      await talk('Nadia'); assert(!(await page.locator('.xgoal').isVisible()));
      // ---- a conversation stays open after the lines, answers "Where is…?", and ends only with Goodbye
      const T = await page.evaluate(() => AVData.WORLD_HUD.talk), replyText = () => page.locator(".xreplies button").allInnerTexts();
      await page.evaluate(() => { for (let i = 0; i < 20 && !document.querySelector('.xreplies:not([hidden])'); i++) { const d = __AVX.dialog; d.shown = d.lines[d.i].length; if (d.choices && d.i === d.lines.length - 1) __AVX.tickDialog(0); else __AVX.advanceDialog(); } });
      assert((await replyText()).includes(T.where) && (await replyText()).at(-1) === T.bye, `menu: ${await replyText()}`);
      await page.locator('.xreplies button', { hasText: T.where }).click(); await page.waitForFunction(() => __AVX.dialog);
      await page.evaluate(() => { const d = __AVX.dialog; d.shown = d.lines[0].length; __AVX.tickDialog(0); });
      assert((await replyText()).some(l => /Inn/.test(l)), `places: ${await replyText()}`); await shot('talk-where');
      await page.locator('.xreplies button', { hasText: 'Inn' }).first().click();
      await page.evaluate(() => { const d = __AVX.dialog; d.shown = d.lines[0].length; __AVX.tickDialog(0); });
      assert.match(await line(), /the Inn is .*(north|south|east|west)/i); assert.equal((await replyText()).at(-1), T.bye, 'back at the menu');
      await page.locator('.xreplies button', { hasText: T.bye }).click();
      // someone with a written talk (js/town_talk.js) says one parting line first
      assert.equal(await page.evaluate(() => { const d = __AVX.dialog; if (d && !d.choices?.length && d.lines.length === 1) { d.shown = 1e4; __AVX.advanceDialog(); } return !!__AVX.dialog; }), false, 'Goodbye closes it');
      assert(await page.locator('.xgoal').isVisible());

      // ---- quest: offer, a wrong answer, the right one, the reward
      await start('town:1', { progress: { ember: 5 } });
      await talk('Gatekeeper'); assert.match(await line(), /caravans sleep in/); await reply('Maybe later');
      await talk('Trader Qasim'); assert.match(await line(), /shade cloths/); await shot('quest-offer'); await reply('I’ll help'); await read();
      assert(await page.evaluate(() => !!townTest.state().quests['nine-wells']));
      await talk('Old Sefu'); assert.doesNotMatch(await line(), /ninth one\?/); await read(); // too early: just talk
      await page.evaluate(() => { __AVX.dialog && __AVX.finishDialog(); townTest.complete('nine-wells', 0); townTest.complete('nine-wells', 1); });
      await talk('Old Sefu'); await reply('A well that dried up');
      assert.match(await line(), /How deep did you say/);
      await reply('Something built to look like a well'); await read();
      assert.deepEqual(await page.evaluate(() => townTest.state().quests['nine-wells'].visited), [0, 1, 2]);
      await page.evaluate(() => { townTest.state().follow = 'quest:nine-wells'; __AVX.updateGoal(); });
      assert.equal(await page.locator('.xgoal').getAttribute('data-kind'), 'ready');
      const gold = await page.evaluate(() => townTest.state().gold);
      await talk('Trader Qasim'); await read();
      if (await page.locator('.xreplies').isVisible()) { await page.locator('.xreplies button').first().click(); await read(); }
      const paid = await page.evaluate(() => ({ gold: townTest.state().gold, done: townTest.state().quests['nine-wells'].done, follow: townTest.state().follow }));
      assert.deepEqual(paid, { gold: gold + 130, done: true, follow: null });
      await talk('Trader Qasim'); assert.match(await line(), /count to eight/); await read();
      await talk('Guard Rhea'); assert.match(await line(), /Qasim told me|What did you want/);

      // Run the ten linked quests in one save. Jump between sites and simulate wins, but use the
      // game's interactions, choices, progress, rewards and save writes all the way through.
      if (width === 390) {
        await start('town:1');
        // The stops outside town play a scene first (test_site_scenes_browser.cjs plays them all). Here they finish at once.
        await page.evaluate(() => { window.keptScenes = { ...AVSiteScenes.scenes }; for (const key in keptScenes) delete AVSiteScenes.scenes[key]; });
        const finished = await page.evaluate(() => {
          const s = townTest.state(), done = [];
          const check = (ok, where) => { if (!ok) throw Error(where); };
          const move = (map, x, y) => {
            if (__AVX.map.id !== map) __AVX.load(map, x, y, 'up', true);
            Object.assign(__AVX.p, { x, y, px: x, py: y, mv: null });
          };
          const visit = (map, x, y) => {
            move(map, x, y + 1);
            __AVX.interact({ x, y });
          };
          const respond = label => {
            const d = __AVX.dialog;
            const choice = d?.choices?.find(c => c.label === label);
            check(choice, 'Missing reply ' + label + ' from ' + d?.name);
            __AVX.finishDialog(choice.next);
          };
          const readLines = () => {
            while (__AVX.dialog) {
              const d = __AVX.dialog;
              if (d.choices?.at(-1).label === AVData.WORLD_HUD.talk.bye && d.i === d.lines.length - 1) { __AVX.finishDialog(); break; } // the conversation's own menu
              check(!d.choices, 'Unexpected question from ' + d.name);
              d.shown = d.lines[d.i].length;
              __AVX.advanceDialog();
            }
          };
          for (const [id, quest] of AVTownQuests.entries) {
            const giver = AVWillowmere.givers[quest.giver], town = AVWorld.getMap(giver.map);
            const speak = npc => {
              const n = town.npcs.find(person => person.id === npc);
              visit(town.id, n.x, n.y);
            };
            speak(giver.npc); respond('I’ll help'); readLines();
            s.follow = 'quest:' + id;
            const st = s.quests[id];
            for (const [i, step] of quest.objectives.entries()) {
              const target = AVJournal.followed(s).targets.find(t => t.label === step.label);
              check(target, id + ' missing goal ' + i);
              if (step.kind === 'talk') {
                speak(step.npc);
                respond(step.ask.find(c => c.right).label);
              } else {
                visit(target.map, target.x, target.y);
                if (step.kind === 'fight') {
                  check(document.querySelector('.modal h2')?.textContent === step.label, id + ' fight did not start');
                  townTest.winQuestFight(id, i);
                }
              }
              readLines();
              check(st.visited.includes(i), id + ' missed ' + i);
            }
            const gold = s.gold, inventory = { ...s.items };
            speak(giver.npc); respond('Report back'); readLines();
            check(s.follow === null && st.done && s.gold === gold + quest.reward.gold, id + ' hand-in');
            for (const [item, n] of Object.entries(quest.reward.items || {}))
              check(s.items[item] === (inventory[item] || 0) + n, id + ' reward ' + item);
            done.push(id);
          }
          const saved = JSON.parse(localStorage.getItem('animevs_adventure_save_v1'));
          return done.filter(id => saved.quests[id]?.done);
        });
        await page.evaluate(() => { Object.assign(AVSiteScenes.scenes, keptScenes); });
        assert.equal(finished.length, 10, 'all ten town quests paid and saved');
      }

      // ---- waystone: only visited towns, arrives beside the stone, first visit plays its scene once
      await start('town:1');
      await page.evaluate(() => {
        __AVX.load('world', ...AVWorld.overworld().pois[1].town, 'up', true);
        __AVX.load('town:1', 15, 23, 'up', true);
        townTest.state().ws.visited.push('town:1', 'town:4');
      });
      assert.deepEqual(await page.evaluate(() => __AVX.worldMapPosition()), { x: 137, y: 262 });
      const stone = await page.evaluate(() => __AVX.map.waystone.arrive); await stand(stone.x, stone.y);
      await page.waitForFunction(() => /Waystone/.test(document.querySelector('.xplace:not([hidden])')?.textContent || ''));
      await page.locator('.xplace').click(); await shot('waystone');
      assert.equal(await page.locator('[data-town]:not([disabled])').count(), 2);
      // only the list travels: the page itself must never carry its label (a tap anywhere would then leave town)
      assert.equal(await page.evaluate(() => document.documentElement.matches('[data-town]')), false);
      await page.locator('.modal h2').first().click(); await page.waitForTimeout(300);
      assert.equal(await page.evaluate(() => __AVX.map.id), 'town:1');
      await page.locator('[data-town="4"]').click();
      await page.waitForFunction(() => __AVX.map.id === 'town:4' && __AVX.dialog, null, { timeout: 8000 });
      assert.deepEqual(await page.evaluate(() => __AVX.worldMapPosition()), await page.evaluate(() => AVJournal.worldSpot('town:4')));
      assert.deepEqual(await page.evaluate(() => { const a = __AVX.map.waystone.arrive; return [__AVX.p.x - a.x, __AVX.p.y - a.y]; }), [0, 0]);
      await page.waitForTimeout(700); await shot('beat');
      const scene = await boxes(['.xdialog', '.xskip', '.xa', '.xmenu', '.xset']);
      for (const s of ['.xa', '.xmenu', '.xset']) assert(!overlap(scene['.xskip'], scene[s]) && !overlap(scene['.xdialog'], scene[s]), `${size}: scene clears ${s}`);
      assert(await page.locator('.xportrait').isVisible(), 'the speaker has a portrait');
      await page.locator('.xskip').click();
      assert.equal(await page.evaluate(() => __AVX.dialog), null);
      await page.evaluate(() => __AVX.warpTo({ to: 'int:4:inn', x: 7, y: 9, dir: 'up' })); await page.waitForFunction(() => __AVX.map.id === 'int:4:inn');
      await page.waitForTimeout(500);
      await page.evaluate(() => __AVX.warpTo({ to: 'town:4', dir: 'up' })); await page.waitForFunction(() => __AVX.map.id === 'town:4');
      await page.waitForTimeout(1500);
      assert.equal(await page.evaluate(() => __AVX.dialog), null, 'the scene does not play twice');

      // ---- a new game opens with Willowmere's scene; reopening the world never does
      await start('town:0'); await page.waitForTimeout(1200); assert.equal(await page.evaluate(() => __AVX.dialog), null);
      await page.evaluate(() => townTest.opening()); assert.match(await line(), /^Guard Holt/); await read();

      // ---- signs, stalls and landmarks can be read
      await start('town:5'); await page.evaluate(() => { const o = __AVX.objs.find(o => o.key === 'tp_orrery'); __AVX.o.onObject(o, __AVX); });
      assert((await line())?.length > 30);

      // ---- a version 21 save: standing where a wall is now, halfway through the story
      const loaded = await page.evaluate(() => {
        const old = townTest.fresh(); old.v = 21; delete old.follow; delete old.ws.visited; old.ws.keys = {};
        old.progress = { outskirts: 5, ember: 2 }; old.lastInn = 1; old.world = { map: 'town:3', x: 16, y: 6, dir: 'down' };
        townTest.load(old);
        const s = townTest.state();
        return { v: s.v, follow: s.follow, visited: s.ws.visited, keys: Object.keys(s.ws.keys).sort(), open: AVWorld.reachable(__AVX.map).has(`${__AVX.p.x},${__AVX.p.y}`) };
      });
      // v was 26: the save version went to 27 on 2027-01-02, when the five worlds became the main story
      assert.deepEqual(loaded, { v: 27, follow: null, visited: ['town:0', 'town:1', 'town:3'], keys: ['beat:arrive:0', 'beat:arrive:1', 'beat:arrive:3'], open: true });

      // ---- every town draws in both views
      await drawTowns();
      assert.deepEqual(errors, []);
      await context.close();
      console.log(`${size} passed`);
    }
    console.log('Towns browser test passed: chip, picker, map, quest, waystone, beats, old save, six towns in 2D and 3D');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
