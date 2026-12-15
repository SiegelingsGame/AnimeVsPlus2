#!/usr/bin/env node
// Scratch check (not part of the game): campaign bosses (Persona's Nyx added).
// For each boss: the `requires` gate, a real auto battle played to the end, a forced win (rewards, boss
// cleared, marker gone, map return) and a forced loss (wake-up at the campaign start, gold loss).
// Serve the repo with python3 -m http.server 8765 first. Copy into tools/ and run from the repo root.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, devices } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765';
const OUT = path.join(__dirname, '..', 'output');
const ONLY = process.env.BOSS;
const BOSSES = [
  { tag: 'kaido', area: 'onigashima', fight: 'kaido', prereq: 'king', start: 'loguetown' },
  { tag: 'sukuna', area: 'shrine', fight: 'sukuna', prereq: 'uraume', start: 'jujutsuhigh' },
  { tag: 'zagred', area: 'shadowpalace', fight: 'zagred', prereq: 'langris', start: 'clovercapital' },
  { tag: 'afo', area: 'nomufactory', fight: 'afo', prereq: 'nomu', start: 'uahigh' },
  { tag: 'boros', area: 'mothership', fight: 'boros', prereq: 'geryuganshoop', start: 'herohq' },
  { tag: 'zeref', area: 'alvarez', fight: 'zeref', prereq: 'invel', start: 'magnolia' },
  { tag: 'nyx', area: 'summit', fight: 'nyx', prereq: 'thanatos', start: 'iwatodai' },
];
const results_ = [];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH });
  try {
    for (const boss of BOSSES.filter(b => !ONLY || b.tag === ONLY)) {
      const errors = [];
      const r = { boss: boss.tag };
      results_.push(r);
      const page = await browser.newPage({ ...devices['iPhone 13'] });
      page.on('pageerror', e => errors.push(e.message));
      await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
      await page.route('**/js/game.js*', route => {
        const source = fs.readFileSync(path.join(__dirname, '..', 'js', 'game.js'), 'utf8');
        let body = source.replace(/const ex = new window\.AVExplore\.Explorer\(host, \{(\s*state: S\.world,)/, 'const ex = window.__exp = new window.AVExplore.Explorer(host, {$1');
        assert.notEqual(body, source, 'Explorer hook installed');
        const hooked = body;
        body = body.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `  window.bc = {
          start(level) {
            E.seed(7);
            S = newState(E.createCharacter({ name: 'Tester', cls: 'FIGHTER', element: 'FIRE', isHero: true, universe: 'Unbound' }));
            S.roster[0].level = level;
            for (const [name, cls, element] of [['Blade', 'SWORDSMAN', 'SWORD'], ['Wall', 'TANK', 'EARTH']]) {
              const c = E.createCharacter({ name, cls, element, level, gear: { title: null, arm: null, pet: null } });
              S.roster.push(c); S.party.push(c.id);
            }
            S.settings.cutscenes = 'off'; S.settings.auto = true; S.settings.speed = 8; S.gold = 1000;
          },
          enter(key) {
            const w = AJ.warp(key);
            S.world = { map: w.to, x: w.x, y: w.y, dir: w.dir || 'up' };
            S.settings.viewMode = '2d';
            enterWorld(true);
          },
          obj(fight) { return window.__exp.map.objs.find(o => o.act === 'anime_journey_battle' && o.fight === fight) || null; },
          interact(fight) {
            const o = this.obj(fight);
            if (!o) return { missing: true };
            interactObject(o, window.__exp, false);
            const d = window.__exp.dialog;
            return { dialog: d ? d.lines.join(' ') : null, modal: document.querySelector('.modal')?.innerText || null };
          },
          clear(key, fight) { S.ws.gone[AJ.uid(AJ.id(key), fight)] = true; },
          cleared(key, fight) { return !!S.ws.gone[AJ.uid(AJ.id(key), fight)]; },
          battle() { return BT ? { over: BT.B.over, ended: BT.ended, round: BT.B.round, winner: BT.B.winner || null,
            units: BT.B.units.map(u => ({ side: u.side, name: u.name, hp: u.hp, maxHp: u.maxHp, lv: u.level, sprite: u.sprite, boss: !!u.isBoss })) } : null; },
          force(win) {
            const B = BT.B;
            for (const u of B.units) if (u.side === (win ? 'enemy' : 'party')) { u.hp = 0; u.dead = true; }
            B.over = true; B.winner = win ? 'party' : 'enemy';
            clearTimeout(BT.timer); endBattle();
          },
          state() { return { map: window.__exp?.map?.id || null, world: S.world, gold: S.gold, wins: S.wins, losses: S.losses,
            arms: S.moveArms.length, potions: S.items.potion || 0, xp: S.roster.map(c => [c.level, c.xp]), inBattle: !!BT }; },
          markers() { return window.__exp ? questMarkers(window.__exp.map).map(m => m.label) : []; },
        };
        })();`);
        assert.notEqual(body, hooked, 'boss fixture installed');
        return route.fulfill({ contentType: 'text/javascript', body });
      });
      try {
        await page.goto(URL, { waitUntil: 'domcontentloaded' });
        await page.waitForFunction(() => window.bc);
        const mapId = await page.evaluate(k => AVAnimeJourneys.id(k), boss.area);
        const startId = await page.evaluate(k => AVAnimeJourneys.id(k), boss.start);
        const toBossMap = async () => {
          await page.evaluate(k => bc.enter(k), boss.area);
          await page.waitForFunction(id => window.__exp?.map?.id === id, mapId);
          await page.waitForTimeout(600);
        };
        const startFight = async () => {
          const res = await page.evaluate(f => bc.interact(f), boss.fight);
          await page.locator('.modal #go').click({ timeout: 5000 });
          await page.waitForFunction(() => bc.battle());
          return res;
        };
        // Walks the paged results screen (Battle results, Party XP, level choices, Summary) to the Continue button.
        const results = async (waitMs = 20000) => {
          const pages = [];
          const t = Date.now();
          while (Date.now() - t < waitMs) {
            const x = page.locator('#x');
            if (await x.count() && await x.isVisible() && await x.isEnabled()) {
              pages.push((await page.locator('[data-result-page]').first().innerText().catch(() => '')).replace(/\s+/g, ' '));
              return pages.join(' | ');
            }
            const pg = page.locator('[data-result-page]').first();
            if (await pg.count()) {
              const label = await pg.getAttribute('data-result-page');
              const text = (await pg.innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 400);
              if (!pages.length || !pages[pages.length - 1].startsWith(`[${label}]`)) pages.push(`[${label}] ${text}`);
              if (await page.locator('#confirm-path').count()) { await page.evaluate(() => document.querySelector('#confirm-path').click()); }
              else if (await page.locator('#result-next').count()) { await page.locator('#result-next').click().catch(() => {}); }
            }
            await page.waitForTimeout(500);
          }
          throw new Error(`results screen never reached Continue; pages seen: ${pages.join(' | ')}`);
        };

        // 1. Gate: boss refuses until the prerequisite fight is cleared.
        await page.evaluate(lv => bc.start(lv), 10);
        await toBossMap();
        r.markerBefore = await page.evaluate(() => bc.markers());
        const gate = await page.evaluate(f => bc.interact(f), boss.fight);
        r.gate = gate.dialog;
        await page.screenshot({ path: path.join(OUT, `boss-${boss.tag}-gate.png`) });

        // 2. Real auto battle, played to the end (party of three at level 10).
        await page.evaluate(([k, f]) => bc.clear(k, f), [boss.area, boss.prereq]);
        await toBossMap();
        const pre = await startFight();
        r.prebattle = (pre.modal || '').replace(/\s+/g, ' ').slice(0, 300);
        await page.waitForTimeout(2500);
        r.battleStart = await page.evaluate(() => bc.battle());
        await page.screenshot({ path: path.join(OUT, `boss-${boss.tag}-battle.png`) });
        const t0 = Date.now();
        let ended = false;
        while (Date.now() - t0 < 180000) {
          if (await page.locator('[data-result-page]').count()) { ended = true; break; }
          await page.waitForTimeout(1000);
        }
        r.autoSeconds = Math.round((Date.now() - t0) / 1000);
        r.autoEnded = ended;
        r.autoBattle = await page.evaluate(() => bc.battle());
        if (ended) {
          await page.screenshot({ path: path.join(OUT, `boss-${boss.tag}-auto-result.png`) });
          r.autoResult = (await results()).slice(0, 900);
          await page.locator('#x').click();
          await page.waitForTimeout(800);
        } else {
          await page.screenshot({ path: path.join(OUT, `boss-${boss.tag}-auto-stuck.png`) });
        }
        r.afterAuto = await page.evaluate(() => bc.state());

        // 3. Forced win from a fresh save: rewards, boss cleared, marker gone, back on the boss map.
        await page.evaluate(lv => bc.start(lv), 10);
        await page.evaluate(([k, f]) => bc.clear(k, f), [boss.area, boss.prereq]);
        await toBossMap();
        const before = await page.evaluate(() => bc.state());
        await startFight();
        await page.waitForTimeout(1800);
        await page.evaluate(() => bc.force(true));
        r.winResult = (await results()).slice(0, 1200);
        await page.screenshot({ path: path.join(OUT, `boss-${boss.tag}-win.png`) });
        const afterWin = await page.evaluate(() => bc.state());
        r.winDelta = { gold: afterWin.gold - before.gold, wins: afterWin.wins - before.wins, arms: afterWin.arms - before.arms, potions: afterWin.potions - before.potions, xp: afterWin.xp };
        r.clearedAfterWin = await page.evaluate(([k, f]) => bc.cleared(k, f), [boss.area, boss.fight]);
        await page.locator('#x').click();
        await page.waitForTimeout(1200);
        r.mapAfterWin = await page.evaluate(() => window.__exp?.map?.id);
        r.markerAfterWin = await page.evaluate(() => bc.markers());
        r.bossObjAfterWin = await page.evaluate(f => !!bc.obj(f), boss.fight);
        const again = await page.evaluate(f => bc.interact(f), boss.fight);
        r.reinteractAfterWin = again;
        await page.screenshot({ path: path.join(OUT, `boss-${boss.tag}-after-win.png`) });

        // 4. Forced loss from a fresh save: wake up at the campaign start, 20% gold lost, boss still there.
        await page.evaluate(lv => bc.start(lv), 10);
        await page.evaluate(([k, f]) => bc.clear(k, f), [boss.area, boss.prereq]);
        await toBossMap();
        const beforeLoss = await page.evaluate(() => bc.state());
        await startFight();
        await page.waitForTimeout(1800);
        await page.evaluate(() => bc.force(false));
        r.lossResult = (await results()).slice(0, 800);
        await page.screenshot({ path: path.join(OUT, `boss-${boss.tag}-loss.png`) });
        await page.locator('#x').click();
        await page.waitForTimeout(1200);
        const afterLoss = await page.evaluate(() => bc.state());
        r.lossDelta = { gold: afterLoss.gold - beforeLoss.gold, losses: afterLoss.losses - beforeLoss.losses };
        r.mapAfterLoss = afterLoss.map;
        r.lossWentToStart = afterLoss.map === startId;
        r.clearedAfterLoss = await page.evaluate(([k, f]) => bc.cleared(k, f), [boss.area, boss.fight]);
        await page.screenshot({ path: path.join(OUT, `boss-${boss.tag}-after-loss.png`) });
      } catch (e) {
        r.error = String(e && e.stack || e).slice(0, 800);
      }
      r.pageErrors = errors;
      console.log(JSON.stringify(r, null, 1));
      await page.close();
    }
  } finally {
    await browser.close();
    fs.writeFileSync(path.join(OUT, `boss-results${ONLY ? '-' + ONLY : ''}.json`), JSON.stringify(results_, null, 1));
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
