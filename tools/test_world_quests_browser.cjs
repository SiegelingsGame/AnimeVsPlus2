#!/usr/bin/env node
/* World quests in the real game. Plays seven quests of different shapes from the giver to the reward, and one from every
 * family through a defeat. One fight in three rounds is really fought, by auto battle. Every quest fight's opening panel must
 * show its button, and every ending line must be on the screen. Then checks landmarks, dialog sizes and the HUD.
 * Serve the repo with python3 -m http.server 8765 first. WORLD_QUEST_SCREENSHOTS=dir saves shots. */
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765', SHOTS = process.env.WORLD_QUEST_SCREENSHOTS;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

// All of it takes too long in one browser: without ONLY it runs itself once per part, side by side.
if (!process.env.ONLY) {
  const { spawn } = require('node:child_process');
  Promise.all(['390x844', '375x667', '844x390'].map(part => new Promise(done => spawn(process.execPath, [__filename], { stdio: 'inherit', env: { ...process.env, ONLY: part } }).on('close', done)))).then(codes => process.exit(codes.some(c => c !== 0) ? 1 : 0));
} else (async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH, args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] });
  try {
    for (const [width, height, plays] of [
      [390, 844, ['nine-lamps', 'threat-level-pending', 'the-eighth-umbrella', 'the-empty-slot']],
      [375, 667, ['the-unlit-name', 'the-eleventh-lantern', 'half-of-a-pair']],
      [844, 390, ['the-route-that-sings', 'the-man-who-was-never-there']]]) {
      if (process.env.ONLY && process.env.ONLY !== `${width}x${height}`) continue; // one screen size, to run them side by side
      const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true });
      const page = await context.newPage(), errors = [], size = `${width}x${height}`;
      page.on('pageerror', e => errors.push(e.message));
      page.setDefaultTimeout(60000);
      await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
      await page.route('**/js/game.js*', route => {
        const source = fs.readFileSync(path.join(__dirname, '../js/game.js'), 'utf8');
        const body = source.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `  AVData.WORLD_HUD.flatView = true; // the parked 2D view
  window.questTest = {
          start(map, o = {}) {
            S = newState(E.createCharacter({ name: 'Nara', cls: 'FIGHTER', element: 'FIRE', isHero: true, level: 100 }));
            for (let i = 1; i < 3; i++) { const c = E.createCharacter({ name: 'Companion ' + i, cls: 'MAGE', element: 'ICE', level: 100 }); S.roster.push(c); S.party.push(c.id); }
            S.settings.viewMode = o.view || '2d'; S.settings.cutscenes = 'off';
            Object.assign(S.quests, o.quests); Object.assign(S.ws.gone, o.gone); if (o.follow) S.follow = o.follow;
            const { x, y } = WD.getMap(map).spawn; S.world = { map, x: o.x ?? x, y: o.y ?? y, dir: 'up' }; save(); enterWorld(true);
          },
          state: () => S, way: () => { const here = VIEW.state(); return J.route(J.followed(S, here), here, S); },
          heal: () => { for (const c of S.roster) { c.hp = null; } },
          load(old) { S = migrate(old); enterWorld(true); },
          fresh: () => JSON.parse(JSON.stringify(newState(E.createCharacter({ name: 'Nara', cls: 'FIGHTER', element: 'FIRE', isHero: true })))),
          battle: () => BT && !BT.B.over && { title: BT.enc.title, party: BT.B.units.filter(u => u.side === 'party').length },
          /** Open the panel before a quest fight, or before any other fight. */
          pre(id, index, quest) { S.quests[id] = quest; this.panel({ type: 'willowmere', id, index, ri: 0, biome: 'plains' }); },
          panel(spec) { closeModal(); this.heal(); preBattle(spec); }, close: () => closeModal(), toast, name: id => char(id).name,
          auto(on) { S.settings.auto = on; S.settings.speed = 4; },
          /** End the battle on screen with this result, as if it had been played. */
          end(won) { const { B } = BT; if (!won) for (const u of B.units?.filter(u => u.side === 'party') || []) u.hp = 0; B.winner = won ? 'party' : 'enemy'; B.over = true; endBattle(); },
        }; titleScreen();\n})();`);
        assert.notEqual(body, source, 'fixture installed');
        return route.fulfill({ contentType: 'text/javascript', body });
      });
      const settled = map => page.waitForFunction(id => window.__AVX?.map.id === id && !__AVX.switchingView && !__AVX.paused, map);
      const start = async (map, o = {}) => { await page.evaluate(([m, opts]) => questTest.start(m, opts), [map, o]); await settled(map); await page.waitForTimeout(300); };
      const shot = async name => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${size}-${name}.png`) }); };
      const quiet = () => page.evaluate(() => { for (let i = 0; i < 60 && __AVX.dialog; i++) { const d = __AVX.dialog; d.shown = d.lines[d.i].length; if (d.choices && d.i === d.lines.length - 1) { __AVX.tickDialog(0); return; } __AVX.advanceDialog(); } });
      const read = quiet;
      /** Every reply button and the box above them must be on the screen. */
      const fits = async name => {
        const out = await page.evaluate(() => [...document.querySelectorAll('.xreplies button')].filter(b => b.offsetParent).map(b => { const r = b.getBoundingClientRect(); return [b.textContent, r.left, r.top, r.right, r.bottom, b.scrollWidth - b.clientWidth]; }));
        assert.ok(out.length >= 2, `${size} ${name}: has replies`);
        for (const [text, l, t, r, b, spill] of out) assert.ok(l >= 0 && t >= 0 && r <= width + 0.5 && b <= height + 0.5 && spill <= 1, `${size} ${name}: "${text}" fits (${[l, t, r, b].map(Math.round)}, spill ${spill})`);
      };
      const reply = async text => { await read(); await page.locator('.xreplies button', { hasText: text }).first().click(); await page.waitForTimeout(80); };
      /** An element is wholly on the screen, and nothing lies over its middle. */
      const seen = selector => page.evaluate(sel => { const all = [...document.querySelectorAll(sel)]; return all.length > 0 && all.every(b => { const r = b.getBoundingClientRect(), top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return r.height > 20 && r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && (top === b || b.contains(top)); }); }, selector);
      const BUTTONS = '.modal #go, .modal [data-format], .modal #x';
      /** This line can be read on the screen right now, whole. */
      const says = line => page.evaluate(line => { const el = [...document.querySelectorAll('.battle-results *')].filter(e => e.textContent.trim() === line).pop(); if (!el) return false; const r = el.getBoundingClientRect(), top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return r.height > 10 && r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth && (top === el || el.contains(top)); }, line);
      const place = (map, x, y) => page.evaluate(([map, x, y]) => { const s = questTest.state(); s.world = { map, x, y, dir: 'up' }; questTest.load(JSON.parse(JSON.stringify(s))); }, [map, x, y]);
      const world = id => page.evaluate(id => { const w = AVWorldQuests.byId.get(id), q = AVWillowmere.quests[id]; return { giver: w.giver && { ...w.giver }, start: w.start, landmark: w.landmark, universe: w.universe, people: w.people, steps: q.objectives.map(o => ({ ...o })), recovery: AVWorldQuests.recovery(w.universe) }; }, id);
      /** Stand below someone and press A. */
      const talk = async p => { await place(p.map, p.x, p.y + 1); await settled(p.map); await page.evaluate(name => { const n = __AVX.npcs.find(n => n.name === name), me = __AVX.p; me.x = me.px = n.x; me.y = me.py = n.y + 1; __AVX.interact({ x: n.x, y: n.y }); }, p.name); };
      const quest = id => page.evaluate(id => JSON.parse(JSON.stringify(questTest.state().quests[id] || null)), id);
      const art = id => page.evaluate(id => __AVX.map.objs.find(o => o.wq === id && o.act === 'examine')?.key, id);
      /** Step onto a quest site and press A. */
      const site = async o => {
        await place(o.map, o.x, o.y); await settled(o.map); await page.evaluate(() => { __AVX.dialog = null; });
        assert.ok(await page.evaluate(([x, y]) => __AVX.o.onQuestSite(x, y, __AVX), [o.x, o.y]), `${o.label} answers`);
        // a stop starts with a scene (js/rift_scenes.js): play it as far as the fight, the stop's own question or the end
        await page.waitForFunction(() => {
          const x = window.__AVX, d = x?.dialog; if (!x?.sceneFocus || document.querySelector('.modal')) return true;
          const b = document.querySelector('.xact') || document.querySelector('.xreplies:not([hidden]) button:not(.is-deed)');
          if (b) b.click(); else if (d) { d.shown = d.lines[d.i].length; if (!d.choices) x.advanceDialog(); }
          return false;
        }, null, { polling: 40 });
        await page.waitForTimeout(100);
      };
      /** Press on through the result panel until the world, the next round or its panel is up. */
      const onward = async () => {
        await page.locator('.battle-results').waitFor();
        for (let i = 0; i < 12 && await page.locator('.battle-results').count(); i++) { await page.locator('.battle-results .btn.primary').last().click(); await page.waitForTimeout(350); }
        assert.equal(await page.locator('.battle-results').count(), 0, 'the results close');
      };

      await page.goto(URL, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => window.questTest);

      const fight = async (o, rounds, won) => {
        for (let n = 0; n < rounds; n++) {
          if (!n || o.format === 'duel') {
            await page.locator('.quest-intro').waitFor();
            if (!n) await shot(`${o.label.replace(/\W+/g, '-').toLowerCase()}-before`);
            assert.ok(await page.evaluate(() => { const r = document.querySelector('.quest-intro').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && document.documentElement.scrollWidth <= innerWidth; }), `${size}: pre-battle panel fits`);
            assert.ok(await seen(BUTTONS), `${size} ${o.label}: the buttons are on the screen`);
            if (o.format === 'duel') {
              assert.equal(await page.locator('[data-format]').count(), 1, 'only the duel is offered');
              await page.locator('[data-duelist]').nth(1).click(); await page.locator('[data-format="duel"]').click();
            } else await page.locator('#go').click();
          }
          await page.waitForFunction(() => questTest.battle());
          const b = await page.evaluate(() => questTest.battle());
          if (o.rounds.length > 1 && won) assert.match(b.title, new RegExp(`Round ${n + 1} of ${o.rounds.length}`));
          if (o.format === 'duel') assert.equal(b.party, 1, 'one fighter');
          await page.waitForTimeout(400);
          if (o.play) await page.locator('.battle-results').waitFor({ timeout: 240000 }); // auto battle fights it out
          else await page.evaluate(won => questTest.end(won), won);
          await page.locator('.battle-results').waitFor(); await page.waitForTimeout(300);
          if (!n) await shot(`${o.label.replace(/\W+/g, '-').toLowerCase()}-${won ? 'won' : 'lost'}`);
          if (won) {
            const line = n < rounds - 1 ? o.between[n] : o.won; assert.ok(await says(line), `${size} ${o.label}, round ${n + 1}: “${line}” is on the screen`);
            if (n < rounds - 1) assert.match(await page.locator('.battle-results').innerText(), /stay won/);
          }
          await onward();
        }
      };
      for (const id of plays) {
        const w = await world(id);
        console.log(`  ${size} ${id}`);
        await start((w.giver || w.start).map, {});
        await quiet();
        assert.equal(await page.evaluate(id => AVWorld.getMap(AVWorldQuests.byId.get(id).landmark.map).objs.find(o => o.wq === id && o.act === 'examine').key, id), `wl_${id}_0`);
        if (w.giver) {
          // a world with an expansion road leads down that road until the player follows something else; the giver is then a goal to pick
          const road = await page.evaluate(() => !!AVWorldAreas.byUniverse.get(__AVX.map.id === 'journey:anime:shibuya' ? 'Demon Slayer' : ''));
          if (road) { assert.match(await page.locator('.xgoal').innerText(), /Walk the Lamp Road/, `${id}: the road leads`); await page.evaluate(id => { AVJournal.follow(questTest.state(), `meet:${id}`, __AVX.state()); __AVX.updateGoal(); }, id); }
          assert.match(await page.locator('.xgoal').innerText(), new RegExp(w.giver.name.split(' ')[0]), `${id}: the goal chip names who to meet`);
          await talk(w.giver); await read(); await fits(`${id} offer`); await shot(`${id}-offer`);
          await page.locator('.xreplies button').first().click(); await read();
        } else await site(w.start), await read();
        assert.deepEqual((await quest(id)).visited, [], `${id}: started`);
        assert.equal(await page.evaluate(id => AVWorld.getMap(AVWorldQuests.byId.get(id).landmark.map).objs.find(o => o.wq === id && o.act === 'examine').key, id), `wl_${id}_1`);
        for (let guard = 0; guard < 12; guard++) {
          const q = await quest(id); if (q.done) break;
          const index = await page.evaluate(id => { const q = questTest.state().quests[id], Q = AVWillowmere.quests[id]; return Q.objectives.findIndex((o, i) => AVWillowmere.open(Q, q, i)); }, id);
          if (index < 0) break;
          const o = await page.evaluate(([id, i]) => AVWorldQuests.resolve(AVWillowmere.quests[id].objectives[i], questTest.state().quests[id]), [id, index]);
          if (o.kind === 'fight') {
            await site(o);
            if (o.rounds.length > 1 || o.format === 'duel') { // lose once: the party wakes up in the same universe and may try again
              await fight(o, 1, false); await settled(w.recovery.map);
              assert.ok(!(await quest(id)).visited.includes(index), 'a lost fight does not count');
              await page.evaluate(() => questTest.heal()); await site(o);
            }
            await fight(o, o.rounds.length, true); await page.waitForTimeout(500);
          } else {
            if (o.kind === 'talk') await talk(Object.values(w.people).find(p => `${p.x},${p.y}` === `${o.npcX},${o.npcY}`)); else await site(o);
            const choices = o.kind === 'talk' ? o.ask : o.ask?.choices;
            await read();
            if (choices) {
              await fits(`${id} step ${index}`); await shot(`${id}-ask`);
              const wrong = choices.find(c => !c.right); if (wrong) { await reply(wrong.label); assert.ok(!(await quest(id)).visited.includes(index), 'a wrong answer only gives a hint'); await read(); }
              const right = choices.filter(c => c.right).pop(); await reply(right.label);
              if (right.pick) assert.equal((await quest(id)).picks[index], right.pick);
            }
            await read();
          }
          assert.ok((await quest(id)).visited.includes(index), `${id}: step ${index} (${o.label}) is done`);
        }
        const gold = await page.evaluate(() => questTest.state().gold);
        if (w.giver) { await talk(w.giver); await read(); await fits(`${id} report`); await page.locator('.xreplies button').first().click(); await shot(`${id}-thanks`); await read(); }
        assert.ok((await quest(id)).done, `${id}: finished`);
        if (w.giver) assert.ok(await page.evaluate(() => questTest.state().gold) > gold, `${id}: paid`);
        await place(w.landmark.map, w.landmark.x, w.landmark.y + 2); await settled(w.landmark.map); await page.waitForTimeout(500);
        assert.equal(await art(id), `wl_${id}_2`, `${id}: the landmark shows it`); await shot(`${id}-after`);
      }

      // ---- every quest fight, with every answer that changes it: Cancel and the way in are on the screen before any scrolling
      await start('town:0', {});
      const all = await page.evaluate(() => AVWorldQuests.worlds.flatMap(w => w.steps.flatMap((s, index) => s.kind !== 'fight' ? [] : [null, ...(s.variants || [])].map(v => [w.id, index, { visited: w.steps.map((_, i) => i).filter(i => i < index), done: false, picks: v?.pick ? { [v.step]: v.pick } : {} }]))));
      assert.ok(all.length >= 31);
      const cut = [];
      for (const [id, index, quest] of all) { await page.evaluate(a => questTest.pre(...a), [id, index, quest]); if (!await seen(BUTTONS)) cut.push(`${id} ${index}`); }
      assert.deepEqual(cut, [], `${size}: panels whose buttons are off the screen`);
      for (const [name, spec] of [['ordinary', { type: 'stage', ri: 0, si: 0 }], ['boss', { type: 'stage', ri: 2, si: 4 }], ['campaign', { type: 'animeJourney', mapId: 'journey:anime:souls_cemetery', fight: 'gundyr', ri: 0, biome: 'ruins' }]]) {
        const open = await page.evaluate(spec => { const s = AVAnimeJourneys.scenes.get(spec.mapId)?.fights; if (s) spec.fight = s[s.length - 1].key; questTest.panel(spec); return !!document.querySelector('.modal'); }, spec);
        assert.ok(open && await seen(BUTTONS), `${size}: the ${name} fight's buttons are on the screen`); await shot(`panel-${name}`);
      }
      // ---- news that arrives while the panel is open waits; the Duel button says who goes in
      const duel = all.find(([id]) => id === 'table-nine');
      await page.evaluate(a => questTest.pre(...a), duel);
      await page.evaluate(() => questTest.toast('Late news')); await page.waitForTimeout(700);
      assert.ok(!await page.locator('#toast-root .toast').count() && await seen(BUTTONS), `${size}: late news stays off the buttons`);
      for (const name of await page.evaluate(() => [...document.querySelectorAll('[data-duelist]')].map(b => { b.click(); return questTest.name(b.dataset.duelist); })).then(all => all.slice(-1)))
        assert.equal(await page.locator('[data-format="duel"]').textContent(), `Duel · ${name}`, `${size}: the button names the duelist`);
      assert.ok(await seen(BUTTONS), `${size}: the named Duel button fits`); await shot('panel-duel');
      await page.evaluate(() => questTest.close()); await page.waitForSelector('#toast-root .toast', { timeout: 3000 });

      // ---- three rounds really fought, each ending with its own line
      if (height === 390) {
        const w = await world('the-brazen-toll'), index = w.steps.findIndex(o => o.kind === 'fight'), o = w.steps[index];
        await start(o.map, { x: o.x, y: o.y, quests: { 'the-brazen-toll': { visited: w.steps.map((_, i) => i).filter(i => i < index), done: false } } });
        await page.evaluate(() => { questTest.auto(true); AVEngine.seed(7); });
        await site(o); await fight({ ...o, play: true }, o.rounds.length, true); await page.evaluate(() => questTest.auto(false));
        assert.ok((await quest('the-brazen-toll')).visited.includes(index), 'the fight counts');
      }

      // ---- a goal followed in the main world does not hide who to meet here
      await start('journey:anime:shibuya', { quests: { 'road-watch': { visited: [], done: false } }, follow: 'quest:road-watch' });
      const chip = await page.locator('.xgoal').innerText(); assert.match(chip, /Walk the Lamp Road/, `${size}: the arrival chip says “${chip}”`);   // the road leads here since the expansion; Omasa stays on the list
      assert.equal((chip.match(/Walk the Lamp Road/g) || []).length, 1, 'and says it once');

      // ---- the landmark is drawn in 3D and changes there without leaving the map
      await start('journey:anime:shibuya', { view: 'centered', x: 18, y: 18 });
      await page.waitForFunction(() => __AVX.v3?.chunks.size > 0);
      const lamps = () => page.evaluate(() => [...__AVX.v3.chunks.values()].flatMap(c => c.landmarks).length);
      await page.waitForFunction(() => [...__AVX.v3.chunks.values()].some(c => c.landmarks.length));
      const count = await lamps();
      await page.evaluate(() => { questTest.state().quests['nine-lamps'] = { visited: [0, 1, 2, 3, 4], done: true }; for (const o of AVWorldQuests.refresh(questTest.state())) __AVX.redrawProp(o); });
      await page.waitForTimeout(800); assert.equal(await lamps(), count, 'the landmark was swapped, not doubled'); await shot('3d-nine-lamps');

      // ---- a v22 save from before world quests and map memory loads with everything it had, and steps off the landmark's tile
      const kept = await page.evaluate(() => {
        const old = questTest.fresh(); old.v = 22; old.gold = 1234; old.items = { herb: 7 }; old.quests = { 'road-watch': { visited: [0], done: true } };
        old.ws.gone['x'] = 1; const l = AVWorldQuests.byId.get('table-nine').landmark; old.world = { map: l.map, x: l.x, y: l.y, dir: 'up' };
        const copy = JSON.parse(JSON.stringify(old)); questTest.load(old); const s = questTest.state();
        return { gold: s.gold, items: s.items, quests: s.quests, gone: s.ws.gone.x, v: [copy.v, s.v], names: [copy.roster[0].name, s.roster[0].name] };
      });
      await settled('journey:anime:hunterhq');
      assert.equal(kept.gold, 1234); assert.deepEqual(kept.items, { herb: 7 }); assert.deepEqual(kept.quests, { 'road-watch': { visited: [0], done: true } });
      assert.equal(kept.gone, 1); assert.deepEqual(kept.v, [22, 23]); assert.equal(kept.names[0], kept.names[1]);
      const at = await page.evaluate(() => { const l = AVWorldQuests.byId.get('table-nine').landmark, p = __AVX.p; return Math.abs(l.x - p.x) + Math.abs(l.y - p.y); });
      assert.ok(at >= 1 && at <= 2, 'stepped off the landmark');

      assert.deepEqual(errors, [], `${size}: no page errors`);
      await context.close();
      console.log(`ok  ${size}`);
    }
    console.log('World quests in the browser: all checks passed');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
