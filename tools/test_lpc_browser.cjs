#!/usr/bin/env node
// LPC class sprites end to end: a party of base-class (pre-subclass, level 1) LPC fighters renders in the 3D battle, an attack switches the attacker
// to its weapon's attack clip (and back to idle), icons/portraits use the LPC art, and no page errors occur.
// Serve the repo first (python3 -m http.server 8765).
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs');
const path = require('node:path');
const shots = path.join(__dirname, '..', 'output');
(async () => {
  const browser = await chromium.launch({ headless: true, args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await page.route('**/js/game.js*', async route => {
      const source = fs.readFileSync(path.join(__dirname, '..', 'js', 'game.js'), 'utf8');
      const hook = `  window.__lpc = {
        start() {
          const mk = (name, cls, el) => E.createCharacter({ name, cls, element: el, level: 1, isHero: name === 'Kaito', universe: 'Naruto' });
          S = newState(mk('Kaito', 'SWORDSMAN', 'FIRE'));
          S.roster.push(mk('Lyra', 'MAGE', 'ICE'), mk('Bram', 'TANK', 'EARTH'));
          S.party = S.roster.map(c => c.id);
          S.settings.cutscenes = 'off'; S.settings.auto = false;
          const foe = E.makeEnemy(D.REGIONS[0].enemies[0], 1);
          startBattle({ type: 'stage', ri: 0, si: 0 }, { title: 'Road Ambush', enemies: [foe], level: 1 });
        },
        units() { return BT.B.units.map(u => { const x = BT.scene.units && BT.scene.units.get(u.uid); return { name: u.name, side: u.side, key: x && x.key, lpc: !!(window.AVLpc.resolve(x && x.key)), frame: x && x.frameKey }; }); },
        attack() { const B = BT.B, u = E.byUid(B, B.current), foe = E.foesOf(B, u)[0]; doAct('basic', foe.uid); return u.name; },
        frameOf(name) { const u = BT.B.units.find(x => x.name === name); return BT.scene.units.get(u.uid).frameKey; }
      }; titleScreen();
    })();`;
      const body = source.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, hook);
      if (body === source) throw Error('LPC hook not installed');
      await route.fulfill({ contentType: 'text/javascript', body });
    });
    await page.goto(process.env.GAME_URL || 'http://127.0.0.1:8765', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.__lpc && window.AVLpc);
    await page.evaluate(() => window.__lpc.start());
    await page.waitForTimeout(3500);
    const units = await page.evaluate(() => window.__lpc.units());
    const party = units.filter(u => u.side === 'party');
    if (party.length !== 3 || !party.every(u => u.lpc)) throw Error(`Party is not LPC: ${JSON.stringify(units)}`);
    if (!party.every(u => /\|idle\|/.test(u.frame || ''))) throw Error(`Party not idling on LPC frames: ${JSON.stringify(party)}`);
    fs.mkdirSync(shots, { recursive: true });
    await page.screenshot({ path: path.join(shots, 'lpc-battle-idle.png') });

    // wait for a party turn, then attack and sample the attacker's frames
    await page.waitForFunction(() => { const B = window.BT_B || null; return true; });
    for (let i = 0; i < 40; i++) { if (await page.evaluate(() => !!document.querySelector('[data-act="basic"]:not([disabled])'))) break; await page.waitForTimeout(400); }
    const who = await page.evaluate(() => window.__lpc.attack());
    const seen = new Set();
    // The swing starts after the attack name has shown for a second (R.attackNameHold), so sample about
    // 3.5 s to cover the name, the swing and the return.
    for (let i = 0; i < 32; i++) {
      await page.waitForTimeout(110);
      seen.add(await page.evaluate(n => window.__lpc.frameOf(n), who));
      if (i === 14) await page.screenshot({ path: path.join(shots, 'lpc-battle-attack.png') });
    }
    // melee classes play their attack clip; ranged/caster attacks use the cast motion (a staff thrust for casters)
    const attackFrames = [...seen].filter(f => /\|(attack|cast)\|/.test(f));
    if (attackFrames.length < 2) throw Error(`${who} did not play its attack clip: ${[...seen].join(', ')}`);
    await page.waitForTimeout(2500);
    if (!/\|idle\|/.test(await page.evaluate(n => window.__lpc.frameOf(n), who))) throw Error(`${who} did not return to idle`);

    // icons: the class sprite CSS points at an LPC sheet
    const css = await page.evaluate(() => window.AVRender.spriteCss('cls_MAGE', 48));
    if (!/assets\/lpc\//.test(css)) throw Error(`Icon CSS is not LPC: ${css}`);
    // subclassed fighters (level 12 picks a Lv 2 subclass) keep the LPC look through their sc_<id> key
    const sub = await page.evaluate(() => { const c = window.AVEngine.createCharacter({ name: 'Sub', cls: 'FIGHTER', element: 'SWORD', level: 12, universe: 'Naruto' }); return { sprite: c.sprite, lpc: window.AVLpc.resolve(c.sprite) }; });
    if (!/^sc_/.test(sub.sprite || '') || !/^SUB_/.test(sub.lpc || '')) throw Error(`Subclass sprite not LPC: ${JSON.stringify(sub)}`);
    if (errors.length) throw Error(`Page errors: ${errors.join('; ')}`);
    console.log(JSON.stringify({ party: party.map(u => `${u.name}:${u.key}`), attacker: who, attackFrames: attackFrames.length }));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
