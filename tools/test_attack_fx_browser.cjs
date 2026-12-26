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
        // GUN moves: the held bow is put away, one pistol (two for a two-weapon set) comes out and fires 1/2/3 shots each
        window.__fxGun = (type, dual) => {
          const x = scene.units.get(hero.uid), key0 = x.key, sh = AVLpcData.sheets[AVLpc.resolve(key0)];
          if (dual) { AVLpcData.sheets.TEST_dual = Object.assign({}, sh, { dual: true }); (window.AVLpcAlias = window.AVLpcAlias || {}).cu_testdual = 'TEST_dual'; x.key = 'cu_testdual'; }
          const before = scene.fx.length;
          battle.anims.push({ type, actor: hero.uid, target: foe.uid, element: 'GUN', name: 'GUN ' + type });
          scene.consume();
          const added = scene.fx.slice(before), hs = x.holster;
          // the frame the fighter shows half way through the draw-and-aim (sampled at a fixed point, not by waiting)
          const mid = hs && hs.from + (hs.to - hs.from) * 0.5;
          const pose = hs && AVAttackStyle.gunPose(AVLpcData.sheets[AVLpc.resolve(x.key)], hs.guns, 0.5);
          let frame = null;
          if (hs) { x.frameKey = null; scene.updateUnit(x, mid, mid); frame = x.frameKey; }
          const out = { props: added.filter(f => f.kind === 'prop').length, bullets: added.filter(f => f.kind === 'proj' && f.weapon && f.weapon.kind === 'bullet').map(f => ({ t0: f.t0, dur: f.dur, anchor: f.anchor })),
            muzzles: added.filter(f => f.kind === 'flare' && /muzzle/.test(f.anchor)).length, holster: hs ? { guns: hs.guns, from: hs.from, to: hs.to } : null, pose, frame };
          x.key = key0; x.holster = null; scene.motion.delete(hero.uid);
          return out;
        };
        window.__fxGunLive = dual => {
          const x = scene.units.get(hero.uid), base = 'cls_RANGER';
          if (dual) { AVLpcData.sheets.TEST_dual = Object.assign({}, AVLpcData.sheets[AVLpc.resolve(base)], { dual: true }); (window.AVLpcAlias = window.AVLpcAlias || {}).cu_testdual = 'TEST_dual'; }
          x.key = dual ? 'cu_testdual' : base;
          battle.anims.push({ type: 'special', actor: hero.uid, target: foe.uid, element: 'GUN', name: dual ? 'Twin Pistols' : 'Trick Shot' });
          scene.consume();
          const hs = x.holster; return hs ? hs.from + (hs.to - hs.from) * 0.45 - performance.now() : 0;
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
    // gun attacks swap the weapon sprite: the held weapon is put away while the pistol(s) are out
    await page.waitForFunction(() => AVLpc.canvas(AVLpc.frame('RANGER_bow', 'cast', 'right', 0.64, 0)), null, { timeout: 20000 });
    const gun = {};
    for (const [type, dual, shots] of [['basic', false, 1], ['special', false, 2], ['ultimate', false, 3], ['special', true, 4]]) {
      const r = gun[type + (dual ? '-dual' : '')] = await page.evaluate(([type, dual]) => window.__fxGun(type, dual), [type, dual]);
      const guns = dual ? 2 : 1;
      if (r.props !== guns) throw Error(`GUN ${type}${dual ? ' dual' : ''}: ${r.props} pistols drawn`);
      if (r.bullets.length !== shots || r.muzzles !== shots) throw Error(`GUN ${type}${dual ? ' dual' : ''}: ${r.bullets.length} bullets, ${r.muzzles} muzzle flashes, wanted ${shots}`);
      if (!r.holster || r.holster.guns !== guns) throw Error(`GUN ${type}: the bow was not put away (${JSON.stringify(r.holster)})`);
      const t = r.bullets.map(b => b.t0);
      if (t.some((v, i) => i && v <= t[i - 1]) || t[0] < r.holster.from + 150) throw Error(`GUN ${type}: shots out of order or before the draw: ${t}`);
      if (dual && new Set(r.bullets.map(b => b.anchor)).size !== 2) throw Error('GUN dual: both shots left the same pistol');
      if (!r.pose || r.pose.clip !== 'cast' || !r.frame || !r.frame.includes('|cast|') || !r.frame.endsWith(`|${r.pose.frame}`))
        throw Error(`GUN ${type}: the fighter did not aim from empty hands (${r.frame}, ${JSON.stringify(r.pose)})`);
    }
    // screenshots with the pistols out, for review (output/gun-*.png): one pistol, then two
    for (const dual of [false, true]) {
      const wait = await page.evaluate(dual => window.__fxGunLive(dual), dual);
      await page.waitForTimeout(Math.max(0, wait));
      fs.mkdirSync(path.join(__dirname, '..', 'output'), { recursive: true });
      await page.screenshot({ path: path.join(__dirname, '..', 'output', `gun-${dual ? 'dual' : 'single'}.png`) });
      await page.waitForTimeout(1800);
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
    console.log(JSON.stringify({ checked: ['GUN', 'ELECTRIC', 'WIND', 'POISON', 'PHYSICAL'], gun, status, screenshot, errors }));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
