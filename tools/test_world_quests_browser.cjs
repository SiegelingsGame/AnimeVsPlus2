#!/usr/bin/env node
/* World quests in the real game. Plays seven quests of different shapes from the giver to the reward, and one from every
 * family through a defeat. Then checks landmarks, dialog sizes and the HUD.
 * Serve the repo with python3 -m http.server 8765 first. WORLD_QUEST_SCREENSHOTS=dir saves shots. */
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765', SHOTS = process.env.WORLD_QUEST_SCREENSHOTS;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH, args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] });
  try {
    for (const [width, height, plays] of [
      [390, 844, ['nine-lamps', 'threat-level-pending', 'the-eighth-umbrella', 'the-empty-slot']],
      [375, 667, ['the-unlit-name', 'the-eleventh-lantern', 'half-of-a-pair']],
      [844, 390, ['the-route-that-sings', 'the-man-who-was-never-there']]]) {
      const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true });
      const page = await context.newPage(), errors = [], size = `${width}x${height}`;
      page.on('pageerror', e => errors.push(e.message));
      page.setDefaultTimeout(60000);
      await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
      await page.route('**/js/game.js*', route => {
        const source = fs.readFileSync(path.join(__dirname, '../js/game.js'), 'utf8');
        const body = source.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `  window.questTest = {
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
          await page.evaluate(won => questTest.end(won), won);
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

      // ---- the landmark is drawn in 3D and changes there without leaving the map
      await start('journey:anime:shibuya', { view: 'centered', x: 18, y: 18 });
      await page.waitForFunction(() => __AVX.v3?.chunks.size > 0);
      const lamps = () => page.evaluate(() => [...__AVX.v3.chunks.values()].flatMap(c => c.landmarks).length);
      await page.waitForFunction(() => [...__AVX.v3.chunks.values()].some(c => c.landmarks.length));
      const count = await lamps();
      await page.evaluate(() => { questTest.state().quests['nine-lamps'] = { visited: [0, 1, 2, 3, 4], done: true }; for (const o of AVWorldQuests.refresh(questTest.state())) __AVX.redrawProp(o); });
      await page.waitForTimeout(800); assert.equal(await lamps(), count, 'the landmark was swapped, not doubled'); await shot('3d-nine-lamps');

      // ---- a v22 save from before world quests loads with everything it had, and steps off the landmark's tile
      const kept = await page.evaluate(() => {
        const old = questTest.fresh(); old.v = 22; old.gold = 1234; old.items = { herb: 7 }; old.quests = { 'road-watch': { visited: [0], done: true } };
        old.ws.gone['x'] = 1; const l = AVWorldQuests.byId.get('table-nine').landmark; old.world = { map: l.map, x: l.x, y: l.y, dir: 'up' };
        const copy = JSON.parse(JSON.stringify(old)); questTest.load(old); const s = questTest.state();
        return { gold: s.gold, items: s.items, quests: s.quests, gone: s.ws.gone.x, v: [copy.v, s.v], names: [copy.roster[0].name, s.roster[0].name] };
      });
      await settled('journey:anime:hunterhq');
      assert.equal(kept.gold, 1234); assert.deepEqual(kept.items, { herb: 7 }); assert.deepEqual(kept.quests, { 'road-watch': { visited: [0], done: true } });
      assert.equal(kept.gone, 1); assert.equal(kept.v[0], kept.v[1]); assert.equal(kept.names[0], kept.names[1]);
      const at = await page.evaluate(() => { const l = AVWorldQuests.byId.get('table-nine').landmark, p = __AVX.p; return Math.abs(l.x - p.x) + Math.abs(l.y - p.y); });
      assert.ok(at >= 1 && at <= 2, 'stepped off the landmark');

      assert.deepEqual(errors, [], `${size}: no page errors`);
      await context.close();
      console.log(`ok  ${size}`);
    }
    console.log('World quests in the browser: all checks passed');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
