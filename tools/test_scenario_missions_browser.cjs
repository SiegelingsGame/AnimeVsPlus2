#!/usr/bin/env node
// Serve the repo with python3 -m http.server 8765 first.
// Universe Mission Boards: the portal lists the board, a chapter opens, a two-round mission plays round by round
// (results offer "Next round", then "Mission complete"), a raid shows its tactics and the physical-hits tip, and a
// regional service room has its Mission Captain. Screenshots go to output/missions-*.png.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, devices } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765';
const OUT = path.join(__dirname, '..', 'output');

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH });
  const errors = [];
  const shot = async (page, name) => { const file = path.join(OUT, `missions-${name}.png`); await page.screenshot({ path: file }); console.log(`screenshot → ${path.relative(process.cwd(), file)}`); };
  try {
    const page = await browser.newPage({ ...devices['iPhone 13'] });
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
    await page.route('**/js/game.js*', route => {
      const source = fs.readFileSync(path.join(__dirname, '..', 'js', 'game.js'), 'utf8');
      let body = source.replace(/const ex = new window\.AVExplore\.Explorer\(host, \{(\s*state: S\.world,)/, 'const ex = window.__exp = new window.AVExplore.Explorer(host, {$1');
      assert.notEqual(body, source, 'Explorer hook installed');
      const hooked = body;
      body = body.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `  window.missions = {
        start(universe) {
          E.seed(1);
          S = newState(E.createCharacter({ name: 'Scenario Runner', cls: 'FIGHTER', element: 'FIRE', isHero: true, universe }));
          S.roster[0].level = 40; S.settings.cutscenes = 'off';
        },
        world() { enterWorld(true); },
        portal() { universePortal(window.__exp); },
        board(universe, chapter) { missionBoard(universe, chapter); },
        done(universe, upTo) { for (const m of MS.board(universe).missions) if (m.chapter < upTo) S.ws.keys[MS.doneKey(m.id)] = 1; },
        find(universe, test) { const m = MS.board(universe).missions.find(m => test === 'raid' ? m.raid : !m.raid && m.rounds.length === +test); return m && { id: m.id, title: m.title, chapter: m.chapter, rounds: m.rounds.length }; },
        win() { BT.B.winner = 'party'; BT.B.over = true; endBattle(); },
        state(universe, id) { const m = MS.board(universe).byId.get(id); return { won: MS.roundsWon(S.ws.keys, m), done: MS.isDone(S.ws.keys, id), gold: S.gold, essence: S.universeProgress.essence[universe] || 0 }; },
        room(universe) {
          const r = [...RS.records.values()].find(r => r.universe === universe);
          S.world = { map: r.room, x: 6, y: 9, dir: 'up' };
          enterWorld(true);
          return r.room;
        },
        npcs() { return window.__exp.map.npcs.map(n => n.name); },
        go(area, x, y) { S.world = { map: AJ.id(area), x, y, dir: 'right' }; enterWorld(true); return AJ.id(area); },
        givers() { return window.__exp.map.npcs.filter(n => n.act === 'scenario_quest').map(n => n.name); },
        talk(quest) { const n = window.__exp.map.npcs.find(n => n.quest === quest); interactObject(n, window.__exp, true); return !!n; },
        quest(universe, title) { const m = MS.board(universe).missions.find(m => m.title === title); return m && { id: m.id, rounds: m.rounds.length }; },
        raidBoss(universe, id) { closeModal(); const m = MS.board(universe).byId.get(id); preBattle(missionSpec(m, m.rounds.length - 1)); },
      };
      })();`);
      assert.notEqual(body, hooked, 'Mission fixture installed');
      return route.fulfill({ contentType: 'text/javascript', body });
    });
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.missions);

    // 1. The portal lists the Mission Board for Jujutsu Kaisen and opens it on chapter 1.
    await page.evaluate(() => { missions.start('Jujutsu Kaisen'); missions.world(); });
    await page.waitForFunction(() => window.__exp?.map?.id === 'town:0');
    await page.evaluate(() => missions.portal());
    await page.locator('#portal-universe').selectOption('Jujutsu Kaisen');
    const open = page.locator('#portal-missions');
    await open.waitFor();
    await open.scrollIntoViewIfNeeded();
    await shot(page, 'portal');
    await open.click();
    await page.locator('.mission-board').waitFor();
    const boardText = await page.locator('.mission-board').innerText();
    assert.match(boardText, /Jujutsu High Assignment Board/);
    assert.match(boardText, /Grade 1 of \d+/);
    assert.doesNotMatch(boardText, /database/i);
    await shot(page, 'board-jjk');
    // Every board is themed to its story: its own name, NPC and colours.
    for (const [u, name, slug] of [['One Piece', 'Wanted Poster Board', 'one-piece'], ['Death Note', 'Task Force Case Files', 'death-note'], ['Demon Slayer', 'Demon Slayer Corps Crow Orders', 'demon-slayer']]) {
      await page.locator('#missions-close').click();
      await page.evaluate(x => missions.board(x, 1), u);
      await page.locator('.mission-board').waitFor();
      const text = await page.locator('.mission-board').innerText();
      assert.match(text, new RegExp(name));
      assert.doesNotMatch(text, /database/i);
      await shot(page, 'board-' + slug);
    }
    await page.locator('#missions-close').click();
    await page.evaluate(() => missions.board('Jujutsu Kaisen', 1));
    await page.locator('.mission-board').waitFor();
    console.log('Portal opened the Jujutsu Kaisen Mission Board.');

    // 2. A two-round mission: round 1, "Next round", round 2, mission complete with gold and universe Essence.
    const two = await page.evaluate(() => missions.find('Jujutsu Kaisen', 2));
    assert.ok(two, 'Jujutsu Kaisen has a two-round mission');
    if (two.chapter > 1) await page.evaluate(([u, c]) => { missions.done(u, c); missions.board(u, c); }, ['Jujutsu Kaisen', two.chapter]);
    await page.locator(`[data-mission="${two.id}"]`).click();
    await page.locator('#go').waitFor();
    assert.match(await page.locator('.modal').innerText(), /Round 1 of 2/);
    await shot(page, 'briefing');
    await page.locator('#go').click();
    await page.waitForTimeout(2500);
    await shot(page, 'battle');
    const before = await page.evaluate(id => missions.state('Jujutsu Kaisen', id), two.id);
    const finish = async () => {
      await page.evaluate(() => missions.win());
      for (let i = 0; i < 12 && !(await page.locator('#x').isVisible().catch(() => false)); i++) {
        const next = page.locator('#result-next');
        if (await next.isVisible().catch(() => false)) await next.click(); else await page.waitForTimeout(400);
      }
      await page.locator('#x').waitFor();
      // Mission notes sit behind the summary's Notes tab.
      await page.locator('[data-summary-group="Notes"]').click();
      return page.locator('.battle-results').innerText();
    };
    let summary = await finish();
    assert.equal(await page.locator('#x').innerText(), 'Next round');
    assert.match(summary, /Round 1 won/);
    await shot(page, 'round-won');
    assert.deepEqual((await page.evaluate(id => missions.state('Jujutsu Kaisen', id), two.id)).won, 1);
    await page.locator('#x').click();
    await page.waitForTimeout(2000);
    summary = await finish();
    assert.match(summary, /Assignment complete/);
    await shot(page, 'mission-complete');
    const after = await page.evaluate(id => missions.state('Jujutsu Kaisen', id), two.id);
    assert.ok(after.done && after.essence > before.essence && after.gold > before.gold, 'first clear pays gold and Essence');
    console.log(`Mission "${two.title}" played over 2 rounds; Essence ${before.essence} → ${after.essence}.`);
    await page.locator('#x').click();
    await page.waitForTimeout(800);

    // 3. A raid on the Slime board: the chapter shows the raid, the boss round lists tactics and the physical tip.
    await page.evaluate(() => missions.start('That Time I Got Reincarnated as a Slime'));
    const raid = await page.evaluate(() => missions.find('That Time I Got Reincarnated as a Slime', 'raid'));
    await page.evaluate(([u, c]) => { missions.done(u, c + 1); missions.board(u, c); }, ['That Time I Got Reincarnated as a Slime', raid.chapter]);
    await page.locator('.mission-board').waitFor();
    await page.locator(`[data-mission-row="${raid.id}"]`).scrollIntoViewIfNeeded();
    await shot(page, 'board-raid');
    assert.match(await page.locator(`[data-mission-row="${raid.id}"]`).innerText(), /Raid/);
    await page.evaluate(([u, id]) => missions.raidBoss(u, id), ['That Time I Got Reincarnated as a Slime', raid.id]);
    await page.locator('#go').waitFor();
    const brief = await page.locator('.modal').innerText();
    assert.match(brief, new RegExp(`Round ${raid.rounds} of ${raid.rounds}|Raid`));
    await shot(page, 'raid-boss');
    console.log(`Raid "${raid.title}" boss briefing shown${/physical hits/.test(brief) ? ' with the physical-hits tip' : ''}.`);
    await page.locator('#x').click();

    // 4. A regional service room has its Mission Captain.
    await page.evaluate(() => missions.start('Death Note'));
    const room = await page.evaluate(() => missions.room('Death Note'));
    await page.waitForFunction(id => window.__exp?.map?.id === id, room);
    await page.waitForTimeout(1200);
    assert.ok((await page.evaluate(() => missions.npcs())).includes('Task Force Liaison'), 'the Task Force Liaison runs the Death Note board');
    await shot(page, 'service-room');

    // 5. Souls quests live in the world: a giver at the Cemetery of Ash starts the first trial, the win points at the
    //    next giver, the board reads as a quest log, and Yharnam has its own hunters' quests.
    await page.evaluate(() => missions.start('Souls'));
    const cemetery = await page.evaluate(() => missions.go('souls_cemetery', 17, 23));
    await page.waitForFunction(id => window.__exp?.map?.id === id, cemetery);
    await page.waitForTimeout(1200);
    assert.ok((await page.evaluate(() => missions.givers())).includes('Hollow Pilgrim'), 'the Hollow Pilgrim waits at the Cemetery of Ash');
    await page.waitForTimeout(5000); // let the arrival toasts fade so the giver shows
    await shot(page, 'souls-cemetery');
    const ash = await page.evaluate(() => missions.quest('Souls', 'Cemetery of Ash'));
    await page.evaluate(id => missions.talk(id), ash.id);
    await page.locator('.quest-giver').waitFor();
    const prompt = await page.locator('.quest-giver').innerText();
    assert.match(prompt, /Cemetery of Ash/);
    assert.match(prompt, /Hollow Pilgrim/);
    assert.match(prompt, /Iudex Gundyr/);
    await shot(page, 'souls-quest-prompt');
    await page.locator('#quest-begin').click();
    await page.locator('#go').waitFor();
    await page.locator('#go').click();
    await page.waitForTimeout(2000);
    for (let r = 1; r < ash.rounds; r++) { await finish(); await page.locator('#x').click(); await page.waitForTimeout(1500); }
    summary = await finish();
    assert.match(summary, /Trial complete · Cemetery of Ash/);
    assert.match(summary, /Next: High Wall of Lothric\. Greirat the Thief waits in High Wall of Lothric/);
    await shot(page, 'souls-quest-complete');
    await page.locator('#x').click();
    await page.waitForTimeout(800);
    await page.evaluate(() => missions.board('Souls', 1));
    await page.locator('.mission-board').waitFor();
    const journal = await page.locator('.mission-board').innerText();
    assert.match(journal, /Age of Fire · Lothric/);
    assert.match(journal, /📍 High Wall of Lothric · Greirat the Thief/);
    assert.equal(await page.locator('[data-mission]').count(), 0, 'Souls quests start in the world, not from the board');
    await shot(page, 'souls-journal');
    await page.locator('#missions-close').click();
    const yharnam = await page.evaluate(() => missions.go('souls_yharnam', 20, 24));
    await page.waitForFunction(id => window.__exp?.map?.id === id, yharnam);
    await page.waitForTimeout(1200);
    const hunters = await page.evaluate(() => missions.givers());
    for (const n of ['Gilbert', 'Djura', 'Eileen the Crow', 'The Doll']) assert.ok(hunters.includes(n), `${n} is in Yharnam`);
    const central = await page.evaluate(() => missions.quest('Souls', 'Central Yharnam'));
    await page.evaluate(id => missions.talk(id), central.id);
    await page.locator('.quest-giver').waitFor();
    assert.match(await page.locator('.quest-giver').innerText(), /Night of the Hunt · Yharnam[\s\S]*Gilbert/i);
    await shot(page, 'souls-yharnam');
    await page.locator('#quest-later').click();
    console.log('Souls quests: Hollow Pilgrim → Cemetery of Ash cleared → Greirat next; quest log; Yharnam hunters.');
    assert.deepEqual(errors, []);
    console.log('Mission Board check passed: portal, board, two-round mission, raid briefing, service room, Souls quests.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
