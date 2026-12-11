#!/usr/bin/env node
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs');
const path = require('node:path');

(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1100, height: 680 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => { if (response.status() >= 400 && /\/assets\/pfx\//.test(response.url())) errors.push(`${response.status()} ${response.url()}`); });
    await page.route('**/js/game.js*', async route => {
      const source = fs.readFileSync(path.join(__dirname, '..', 'js', 'game.js'), 'utf8');
      const hook = `  window.__attackFxTest = () => {
        const hero = E.makeUnit(E.createCharacter({ name: 'Shooter', cls: 'RANGER', element: 'GUN', isHero: true, universe: 'Naruto' }), 'party');
        const foe = E.makeEnemy(D.REGIONS[0].enemies[0], 1);
        const battle = E.newBattle([hero], [foe]); battle.anims.length = 0; battle.events.length = 0;
        document.body.innerHTML = '<div style="position:fixed;inset:0"><canvas id="fx-arena" style="width:100%;height:100%"></canvas></div>';
        const scene = new R.Battle3D(document.getElementById('fx-arena'), battle, { biome: 'outskirts', spriteFor: u => u.side === 'party' ? 'cls_RANGER' : 'en_Hill Bandit' });
        window.__fxCase = (element, comboElements) => {
          const before = scene.fx.length;
          battle.anims.push({ type: 'basic', actor: hero.uid, target: foe.uid, element, comboElements, name: element });
          scene.consume();
          const added = scene.fx.slice(before);
          return { effects: added.filter(f => f.kind === 'sheet').map(f => ({ id: f.id, mode: f.mode, from: f.from, to: f.to, t0: f.t0, dur: f.dur, width: f.M.fw })),
            // the weapon's own missile (js/attack_styles.js): a GUN move fires the drawn pistol's bullet
            missiles: added.filter(f => f.kind === 'proj' && f.weapon).map(f => ({ kind: f.weapon.kind, from: f.from, to: f.to, t0: f.t0, dur: f.dur, size: f.size })),
            motion: scene.motion.get(hero.uid)?.kind };
        };
        window.__fxEnh = (cls, enh) => {
          const before = scene.fx.length, cls0 = hero.cls; hero.cls = cls;
          battle.anims.push({ type: 'enhancer', actor: hero.uid, target: hero.uid, side: 'party', enh, name: enh });
          scene.consume(); hero.cls = cls0;
          return scene.fx.slice(before).filter(f => f.kind === 'sheet').map(f => f.id);
        };
        window.__fxStatus = () => { foe.burn = 10; foe.poison = 10; foe.rot = 10; return { foe: foe.uid, scene }; };
      }; titleScreen();
    })();`;
      const body = source.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, hook);
      if (body === source) throw Error('Browser hook was not installed');
      await route.fulfill({ contentType: 'text/javascript', body });
    });
    await page.goto(process.env.GAME_URL || 'http://127.0.0.1:8765', { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => window.__attackFxTest());
    // A class's own enhancer look (FX.classEnhancers) replaces the shared one only for that class.
    const rangerStam = await page.evaluate(() => window.__fxEnh('RANGER', 'STAM'));
    const mageStam = await page.evaluate(() => window.__fxEnh('MAGE', 'STAM'));
    if (!rangerStam.includes('pf/enh-stam')) throw Error(`Ranger STAM lost its shared effect: ${rangerStam}`);
    if (!mageStam.includes('pf/mana-restore') || mageStam.includes('pf/enh-stam')) throw Error(`Mage Mana Surge did not play mana restore: ${mageStam}`);
    for (const element of ['GUN', 'ELECTRIC', 'WIND', 'POISON', 'PHYSICAL']) {
      const result = await page.evaluate(element => window.__fxCase(element), element);
      const cast = result.effects.find(f => f.mode === 'cast');
      // A GUN move fires the pistol's own bullet, which replaces the generic GUN streak (battle3d's
      // WEAPON_ELEMENTS); every other ranged element sends its PixelForge travel sheet.
      const travel = result.effects.find(f => f.mode === 'travel');
      const projectile = element === 'GUN' ? result.missiles.find(f => f.kind === 'bullet') : travel;
      if (element === 'GUN' && travel) throw Error(`GUN: generic streak ${travel.id} fired alongside the bullet`);
      const impact = result.effects.find(f => f.mode === 'impact');
      if (!cast) throw Error(`${element}: no attacker-side effect`);
      if (element === 'PHYSICAL') {
        if (projectile || result.motion !== 'dash') throw Error('Physical attack did not use melee dash');
      } else {
        if (!projectile || cast.t0 >= projectile.t0 || !projectile.from || !projectile.to) throw Error(`${element}: projectile did not launch after cast`);
        if (!impact || impact.t0 < projectile.t0 + projectile.dur - 1) throw Error(`${element}: impact started before projectile arrived`);
        if (element === 'GUN' && projectile.size > 0.85) throw Error(`Gun bullet too big: ${projectile.size}`);
      }
    }
    const combo = await page.evaluate(() => window.__fxCase('DRACONIC', ['ELECTRIC', 'WIND']));
    const comboTravel = combo.effects.filter(f => f.mode === 'travel');
    const comboImpact = combo.effects.filter(f => f.mode === 'impact');
    if (comboTravel.length !== 2 || comboImpact.length !== 2) throw Error('Combined attack lost a projectile or impact');
    for (let i = 0; i < 2; i++)
      if (comboImpact[i].t0 < comboTravel[i].t0 + comboTravel[i].dur - 1) throw Error(`Combined impact ${i + 1} started before arrival`);
    await page.evaluate(() => window.__fxStatus());
    await page.waitForTimeout(400);
    const status = await page.evaluate(() => { const x = window.__fxStatus(); return Object.fromEntries(['burn', 'poison', 'rot'].map(k => [k, x.scene.units.get(x.foe).status[k]?.id])); });
    for (const [k, id] of Object.entries({ burn: 'pf/st-burn', poison: 'pf/st-poison', rot: 'pf/status-rot' }))
      if (status[k] !== id) throw Error(`${k} overlay missing: ${status[k]}`);
    const screenshot = path.join(__dirname, '..', 'output', 'attack-fx-browser.png');
    fs.mkdirSync(path.dirname(screenshot), { recursive: true });
    await page.screenshot({ path: screenshot });
    if (errors.length) throw Error(`Browser errors: ${errors.join('; ')}`);
    console.log(JSON.stringify({ checked: ['GUN', 'ELECTRIC', 'WIND', 'POISON', 'PHYSICAL'], status, screenshot, errors }));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
