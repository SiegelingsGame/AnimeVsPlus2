#!/usr/bin/env node
// Fainted party members don't walk the overworld: a fighter at 0 HP disappears from the follower line (and from the
// lead if they were first), and comes back once revived — without a map change. Serve the repo first (python3 -m http.server 8765).
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs');
const path = require('node:path');
(async () => {
  const browser = await chromium.launch({ headless: true, args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route(/\/js\/game\.js(\?.*)?$/, async route => {
      const source = fs.readFileSync(path.join(__dirname, '..', 'js', 'game.js'), 'utf8');
      const hook = `  AVData.WORLD_HUD.flatView = true; // the parked 2D view
  window.__ff = {
        start() {
          const mk = (name, cls, el) => E.createCharacter({ name, cls, element: el, level: 5, isHero: name === 'Kaito', universe: 'Naruto' });
          S = newState(mk('Kaito', 'SWORDSMAN', 'FIRE'));
          S.roster.push(mk('Lyra', 'MAGE', 'ICE'), mk('Bram', 'TANK', 'EARTH'));
          S.party = S.roster.map(c => c.id);
          S.settings.cutscenes = 'off'; S.settings.viewMode = '2d';
          enterWorld(true);
        },
        setHp(i, hp) { char(S.party[i]).hp = hp; },
        walking() { VIEW.update(16); return { party: VIEW.party.length, keys: VIEW.o.partyKeys() }; },
        sprites() { return S.party.map(id => spriteForChar(char(id))); }
      }; titleScreen();
    })();`;
      const body = source.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, hook);
      if (body === source) throw Error('hook not installed');
      await route.fulfill({ contentType: 'text/javascript', body });
    });
    await page.goto(process.env.GAME_URL || 'http://127.0.0.1:8765', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.__ff && window.AVExplore);
    await page.evaluate(() => window.__ff.start());
    const sp = await page.evaluate(() => window.__ff.sprites());
    let w = await page.evaluate(() => window.__ff.walking());
    if (w.party !== 3) throw Error(`expected 3 walkers, got ${w.party}`);
    await page.evaluate(() => window.__ff.setHp(0, 0));
    w = await page.evaluate(() => window.__ff.walking());
    if (w.party !== 2 || w.keys.join() !== [sp[1], sp[2]].join()) throw Error(`fainted leader still walking: ${JSON.stringify(w)}`);
    await page.evaluate(() => window.__ff.setHp(2, 0));
    w = await page.evaluate(() => window.__ff.walking());
    if (w.party !== 1 || w.keys[0] !== sp[1]) throw Error(`fainted follower still walking: ${JSON.stringify(w)}`);
    await page.evaluate(() => { window.__ff.setHp(1, 0); });
    w = await page.evaluate(() => window.__ff.walking());
    if (w.party !== 1) throw Error(`all fainted should still show one walker: ${JSON.stringify(w)}`);
    await page.evaluate(() => { window.__ff.setHp(0, null); window.__ff.setHp(2, null); });
    w = await page.evaluate(() => window.__ff.walking());
    if (w.party !== 2) throw Error(`revived fighters did not return: ${JSON.stringify(w)}`);
    await page.waitForTimeout(300);
    if (errors.length) throw Error('page errors: ' + errors.join(' | '));
    console.log('fainted followers: ok');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
