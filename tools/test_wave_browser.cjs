#!/usr/bin/env node
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, devices } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765';
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH });
  try {
    for (const [device, cap] of [['iPhone 13', 500],['iPhone SE', 740]]) {
      const page = await browser.newPage({ ...devices[device], reducedMotion: 'reduce' });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1','1'));
      await page.route('**/js/game.js*', route => {
        const src = fs.readFileSync(path.join(__dirname,'../js/game.js'),'utf8');
        const body = src.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `  window.startWaveFixture = (cap, slot) => {
          E.seed(1);
          S = newState(E.createCharacter({name:'Mira', cls:'MAGE', element:'FIRE', level:5, enhancer:'WAVE', isHero:true}));
          S.settings.cutscenes = 'off'; S.settings.speed = 8;
          const site = window.AVWillowmere.quests['road-watch'].objectives[0];
          const foe = E.makeEnemy(site.enemies[0], site.level, {hpMult:20});
          foe.spd = 1;
          foe.atk = 25;
          startBattle({type:'questFight', biome:'forest'}, {title:site.label, level:site.level, enemies:[foe]});
          const moves = BT.B.units[0].moves;
          moves.enhancer.ap = cap;
          if (slot !== 'enhancer') { moves[slot] = moves.enhancer; delete moves.enhancer; }
          BT.B.units[0].stamina = 40;
        };
        window.waveFixtureState = () => {
          const [hero, foe] = BT.B.units;
          return { focus:hero.focusCount, hits:hero.stats.enh?.WAVE || 0, damage:foe.stats.taken };
        };
        window.seedWaveFixture = () => E.seed(1);
        })();`);
        assert.notEqual(body,src);
        return route.fulfill({contentType:'text/javascript',body});
      });
      await page.goto(URL,{waitUntil:'domcontentloaded'});
      await page.waitForFunction(() => window.startWaveFixture);
      const slot = device === 'iPhone SE' ? 'special' : 'enhancer';
      await page.evaluate(({cap,slot}) => startWaveFixture(cap,slot), {cap,slot});
      const wave = page.locator('#actions [data-act="' + slot + '"]');
      const read = async (n, max) => {
        await page.waitForFunction(({n,slot}) => document.querySelector('#actions [data-act="' + slot + '"] .ah-ap b')?.textContent === String(n), {n,slot});
        assert.equal(await wave.evaluate(el => el.classList.contains('wave-max')), max);
        assert.equal((await wave.getAttribute('aria-label')).includes('maximum'), max);
        if (max) assert.equal(await wave.locator('.ah-el').textContent(),'MAX');
        assert.ok(await wave.evaluate(el => {
          const name = el.querySelector('.ah-name').getBoundingClientRect();
          const ap = el.querySelector('.ah-ap').getBoundingClientRect();
          return name.bottom - parseFloat(getComputedStyle(el.querySelector('.ah-name')).paddingBottom) <= ap.top + 1 && ap.bottom <= el.getBoundingClientRect().bottom;
        }), 'the move name and AP must fit as separate rows');
        // The shared enhancer theme keeps digits ivory and changes the burst fill at MAX.
        return wave.locator('.ah-ap-ico').evaluate(el => getComputedStyle(el).fill);
      };
      const maxColor = await read(cap,true);
      if (process.env.WAVE_SCREENSHOTS) await page.screenshot({
        path: path.join(process.env.WAVE_SCREENSHOTS, device.replaceAll(' ', '-') + '-wave-max.png'),
      });
      await page.evaluate(() => seedWaveFixture());
      await wave.click();
      await page.getByText(`Wave charge: ${cap} → ${cap/2} AP`, {exact:true}).waitFor({state:'visible'});
      assert.notEqual(await read(cap/2,false),maxColor);
      assert.deepEqual(await page.evaluate(() => waveFixtureState()),{focus:0,hits:1,damage:cap});
      await page.evaluate(() => seedWaveFixture());
      await wave.click();
      await page.getByText(`Wave charge: ${cap/2} → ${cap/4} AP`, {exact:true}).waitFor({state:'visible'});
      await page.waitForFunction(() => waveFixtureState().focus === 1);
      await read(cap/2,false);
      assert.deepEqual(await page.evaluate(() => waveFixtureState()),{focus:1,hits:2,damage:cap+cap/2});
      assert.deepEqual(errors,[]);
      await page.close();
    }
    console.log('Wave HUD: two mobile layouts, live AP, gold maximum cue, two real casts and Focus.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode=1; });
