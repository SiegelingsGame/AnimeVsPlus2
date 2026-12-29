#!/usr/bin/env node
// Scratch: still pictures of gun attacks at fixed moments (performance.now frozen), cropped round the shooter.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs'), path = require('node:path');
const REPO = process.env.REPO_DIR, OUT = process.env.OUT_DIR;
(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 900, height: 600 } });
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.route('**/js/game.js*', async route => {
    const source = fs.readFileSync(path.join(REPO, 'js', 'game.js'), 'utf8');
    const hook = `  window.__gun = async (look, sprite, dual) => {
        const hero = E.makeUnit(E.createCharacter({ name: 'Shooter', cls: 'RANGER', element: 'GUN', isHero: true, universe: 'Naruto' }), 'party');
        const foe = E.makeEnemy(D.REGIONS[0].enemies[0], 1);
        const battle = E.newBattle([hero], [foe]); battle.anims.length = 0; battle.events.length = 0;
        // no shield bubble or parry glow over the shooter in the pictures
        for (const k of ['barrier', 'shield', 'parry']) hero[k] = 0;
        let key = sprite;
        if (look) key = await AVLpcCustom.register('shot' + Math.random().toString(36).slice(2, 6), { ...AVLpcKit.defaults, ...look }, { cls: 'RANGER' });
        document.body.innerHTML = '<div style="position:fixed;inset:0"><canvas id="fx-arena" style="width:100%;height:100%"></canvas></div>';
        const scene = new R.Battle3D(document.getElementById('fx-arena'), battle, { biome: 'outskirts', spriteFor: u => u.side === 'party' ? key : 'en_Hill Bandit' });
        window.__scene = scene; window.__hero = hero; window.__foe = foe; window.__battle = battle;
        await new Promise(r => setTimeout(r, 2500));
        return key;
      };
      window.__fire = (type, k, element) => {
        const scene = window.__scene, x = scene.units.get(window.__hero.uid);
        window.__battle.anims.push({ type, actor: window.__hero.uid, target: window.__foe.uid, element: element || 'GUN', name: (element || 'Gun') + ' ' + type });
        scene.consume();
        const hs = x.holster, real = performance.now.bind(performance), m = scene.motion.get(window.__hero.uid);
        const at = hs ? hs.from + (hs.to - hs.from) * k : m ? m.t0 + m.dur * k : real() + 600;
        performance.now = () => at;
        return { hs: !!hs };
      };
      window.__props = () => window.__scene.fx.filter(f => f.kind === 'prop').map(f => ({ t0: f.t0, dur: f.dur, hand: f.hand, size: f.size, canvas: !!f.canvas, vis: f.mesh && f.mesh.visible, pos: f.mesh && f.mesh.position.toArray().map(v => +v.toFixed(2)), scale: f.mesh && f.mesh.scale.toArray().map(v => +v.toFixed(2)), op: f.mesh && f.mesh.material.opacity, ro: f.mesh && f.mesh.renderOrder, inScene: f.mesh && !!f.mesh.parent, map: !!(f.mesh && f.mesh.material.map), now: performance.now(), unit: window.__scene.units.get(window.__hero.uid).g.position.toArray().map(v => +v.toFixed(2)), usize: window.__scene.units.get(window.__hero.uid).size }));
      window.__where = () => { const scene = window.__scene, x = scene.units.get(window.__hero.uid), p = x.g.position.clone(); p.y += 0.6; p.project(scene.camera);
        const c = document.getElementById('fx-arena'); return { x: (p.x + 1) / 2 * c.clientWidth, y: (1 - p.y) / 2 * c.clientHeight }; };
      titleScreen();
    })();`;
    const body = source.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, hook);
    if (body === source) throw Error('hook not installed');
    await route.fulfill({ contentType: 'text/javascript', body });
  });
  // frame strips of the attack clips, in the look's own colours, 4x (facing right, then left)
  await page.goto('http://127.0.0.1:8765', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.AVLpcCustom && window.AVLpcKit);
  const looks = { pistol: { weapon: 'pistol' }, twin: { weapon: 'dualpistol' },
    'twin-b': { body: 'female', hair: 'ponytail', torso: 'tee', legs: 'shorts', feet: 'shoes', weapon: 'dualpistol' },
    'pistol-b': { body: 'female', hair: 'longdreads', torso: 'jacket', hands: 'gloves', weapon: 'pistol' } };
  for (const [name, look] of Object.entries(looks)) {
    const url = await page.evaluate(async look => {
      const { canvas, record } = await AVLpcCustom.compose({ ...AVLpcKit.defaults, ...look }), A = record.clips.attack, S = 4, f = A.right.f;
      const out = document.createElement('canvas'); out.width = A.right.n * f * S; out.height = 2 * f * S + 24;
      const g = out.getContext('2d'); g.imageSmoothingEnabled = false;
      for (let i = 0; i < A.right.n; i++) { g.fillStyle = i % 2 ? '#e4e4ee' : '#d4d4ea'; g.fillRect(i * f * S, 24, f * S, 2 * f * S); g.fillStyle = '#222'; g.font = '16px sans-serif'; g.fillText(String(i), i * f * S + 6, 18); }
      ['right', 'left'].forEach((d, r) => g.drawImage(canvas, 0, A[d].y, A[d].n * f, f, 0, 24 + r * f * S, A[d].n * f * S, f * S));
      return out.toDataURL('image/png') + '|' + A.anim + '|' + A.fps + '|' + A.right.n;
    }, look);
    const [data, anim, fps, n] = url.split('|');
    fs.appendFileSync(path.join(OUT, 'gunshots-props.txt'), `strip ${name} ${anim} fps ${fps} frames ${n}\n`);
    fs.writeFileSync(path.join(OUT, `strip-${name}.png`), Buffer.from(data.split(',')[1], 'base64'));
  }
  // battle stills: at the shot (release) and just after
  const cases = [['pistol-ranged', { weapon: 'pistol' }, 'RANGED'], ['pistol-gun', { weapon: 'pistol' }, 'GUN'], ['twin-gun', { weapon: 'dualpistol' }, 'GUN']];
  for (const [name, look, element] of cases) {
    for (const k of [0.3, 0.7, 0.8]) {
      await page.goto('http://127.0.0.1:8765', { waitUntil: 'domcontentloaded' });
      await page.evaluate(([look]) => window.__gun(look, null), [look]);
      await page.evaluate(([k, element]) => window.__fire('special', k, element), [k, element]);
      await page.waitForTimeout(2500);
      const w = await page.evaluate(() => window.__where());
      const clip = { x: Math.max(0, w.x - 150), y: Math.max(0, w.y - 150), width: 300, height: 260 };
      await page.screenshot({ path: path.join(OUT, `gun-${name}-${Math.round(k * 100)}.png`), clip });
    }
  }
  fs.writeFileSync(path.join(OUT, 'gunshots-errors.txt'), errors.join('\n') || 'none');
  await browser.close();
})().catch(e => { console.error(e); process.exitCode = 1; });
