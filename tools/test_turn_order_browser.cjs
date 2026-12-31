#!/usr/bin/env node
// Serve the repo on port 8765, then run this check against the actual battle HUD.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, devices } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const url = process.env.GAME_URL || 'http://127.0.0.1:8765';
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH });
  try {
    for (const device of ['iPhone 13','iPhone SE']) {
      const page = await browser.newPage({ ...devices[device], reducedMotion: 'reduce' });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1','1'));
      await page.route('**/js/game.js*', route => {
        const src = fs.readFileSync(path.join(__dirname,'../js/game.js'),'utf8');
        const body = src.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `  window.startTurnOrderFixture = () => {
          E.seed(1);
          S = newState(E.createCharacter({name:'Roc', cls:'TACTICIAN', element:'TIME', level:2, enhancer:'DESTRUCTION', isHero:true}));
          S.settings.cutscenes = 'off'; S.settings.speed=8;
          const site = window.AVWillowmere.quests['road-watch'].objectives[0];
          const foe = E.makeEnemy(site.enemies[0], site.level, {hpMult:5});
          foe.spd = E.charStats(S.roster[0]).spd - 1;
          startBattle({type:'questFight', biome:'forest'}, {title:site.label, level:site.level, enemies:[foe]});
        };
        window.ambushTurn = () => BT?.B?.turn;
        window.ambushPower = (shock, wind) => {
          const B = BT.B, u = E.byUid(B, B.current);
          u.shock = shock;
          if (wind) { u.moves.basic = {...u.moves.basic,element:'WIND'}; B.wind = { party: wind, enemy: wind }; }
          renderBattle();
          return u.moves.basic.ap;
        };
        })();`);
        assert.notEqual(body,src);
        return route.fulfill({contentType:'text/javascript',body});
      });
      await page.goto(url,{waitUntil:'domcontentloaded'});
      await page.waitForFunction(() => window.startTurnOrderFixture);
      await page.evaluate(() => startTurnOrderFixture());
      for (const turn of [1,3,5,7]) {
        const basic = page.locator('#actions [data-act="basic"]');
        await basic.waitFor({state:'visible'});
        assert.equal(await page.evaluate(() => ambushTurn()),turn);
        assert.match(await page.locator('[data-act="block"] small').textContent(), /Next: Road Poacher/i);
        if (turn===1) {
          const enh = page.locator('#actions [data-act="enhancer"]');
          assert.match(await enh.locator('.ah-name').textContent(),/Destruction$/);
          assert.equal(await enh.locator('.ah-slot').textContent(),'Enhancer');
          assert.match(await enh.getAttribute('title'),/Scorched Earth/);
          if (process.env.TURN_SCREENSHOTS) await page.screenshot({path:process.env.TURN_SCREENSHOTS+'/'+device.replace(/ /g,'-')+'.png'});
          const fits = await enh.evaluate(x => {
            const n = x.querySelector('.ah-name'), ap = x.querySelector('.ah-ap');
            return n.scrollWidth <= n.clientWidth && ap.getBoundingClientRect().bottom <= x.getBoundingClientRect().bottom;
          });
          assert.ok(fits, 'Destruction must fit with room for its power');
        }
        const enhAp = page.locator('#actions [data-act="enhancer"] .ah-ap b');
        assert.equal(Number(await enhAp.textContent()), 31 * ((turn + 1)/2), 'Destruction updates every round');
        const base = await page.evaluate(() => ambushPower(12,0));
        assert.equal(Number(await basic.locator('.ah-ap b').textContent()), base + 12 + turn * 4, 'Time and Shock update the card AP');
        if (turn===7) {
          await page.evaluate(() => ambushPower(12,25));
          assert.equal(Number(await basic.locator('.ah-ap b').textContent()), base + 12);
          assert.match(await basic.locator('.ah-el').textContent(),/WIND \+25 DMG/);
        }
        if (turn!==7) await basic.click();
      }
      assert.deepEqual(errors,[]);
      await page.close();
    }
    console.log('Northern Road Ambush keeps alternating and shows the next fighter on iPhone 13 and iPhone SE.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode=1; });
