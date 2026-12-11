#!/usr/bin/env node
// LPC battle movement styles: each subclass/speciality sheet carries a style (tools/lpc_designs.js) and the 3D battle
// moves the attacker accordingly. Samples one attacker per style and checks the motion's signature:
// leap rises highest, charge stays low, blink vanishes mid-move, recoil ends behind its start, channel barely moves,
// and melee styles play the walk ('move') clip before the swing. Serve the repo first (python3 -m http.server 8765).
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs');
const path = require('node:path');
const shots = path.join(__dirname, '..', 'output');
const STYLES = { lunge: 'SUB_duelist_main', charge: 'SUB_vanguard_main', leap: 'SUB_ravener_main', blink: 'SUB_shadowblade_main',
  hover: 'SUB_pyromancer_main', channel: 'SUB_tidecaller_main', recoil: 'SUB_marksman_main', step: 'SUB_trapper_main' };
const MELEE = ['lunge', 'charge', 'leap', 'blink'];
(async () => {
  const browser = await chromium.launch({ headless: true, args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/js/game.js*', async route => {
      const source = fs.readFileSync(path.join(__dirname, '..', 'js', 'game.js'), 'utf8');
      const hook = `  window.__mv = {
        start() {
          const mk = (name) => E.createCharacter({ name, cls: 'FIGHTER', element: 'FIRE', level: 1, isHero: name === 'A', universe: 'Naruto' });
          S = newState(mk('A')); S.party = S.roster.map(c => c.id);
          S.settings.cutscenes = 'off'; S.settings.auto = false;
          startBattle({ type: 'stage', ri: 0, si: 0 }, { title: 'Moves', enemies: [E.makeEnemy(D.REGIONS[0].enemies[0], 1)], level: 1 });
        },
        // run one attack motion with the given LPC sheet and sample position / opacity / clip through it
        async sample(id, kind) {
          const sc = BT.scene, me = BT.B.units.find(u => u.side === 'party'), foe = BT.B.units.find(u => u.side === 'enemy');
          const x = sc.units.get(me.uid); x.key = 'lpc:' + id; x.frameKey = '';
          const t0 = performance.now() + 50, dur = 1200, out = [];
          sc.motion.set(me.uid, { kind, t0, dur, to: foe.uid });
          // Step the motion at fixed points of its timeline rather than sampling the clock every 50 ms: a
          // software-rendered browser (headless CI) starves the timers and left too few samples.
          for (let i = 0; i < 24; i++) {
            const now = t0 + dur * i / 24, k = i / 24;
            sc.updateUnit(x, now, now - sc.t0);
            const dx = x.g.position.x - x.home.x, dz = x.g.position.z - x.home.z, to = sc.U(foe.uid).home.clone().sub(x.home).setY(0).normalize();
            out.push({ k: +k.toFixed(2), fwd: +(dx * to.x + dz * to.z).toFixed(2), y: +x.g.position.y.toFixed(2), a: +x.spr.material.opacity.toFixed(2), vis: x.g.visible, clip: (x.frameKey || '').split('|')[1] });
          }
          await new Promise(r => setTimeout(r, 300));
          return out;
        }
      }; titleScreen();
    })();`;
      const body = source.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, hook);
      if (body === source) throw Error('hook not installed');
      await route.fulfill({ contentType: 'text/javascript', body });
    });
    await page.goto(process.env.GAME_URL || 'http://127.0.0.1:8765', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.__mv && window.AVLpc);
    await page.evaluate(() => window.__mv.start());
    await page.waitForTimeout(3000);
    await page.evaluate(ids => Promise.all(ids.map(id => window.AVLpc.preload('lpc:' + id))), Object.values(STYLES));
    await page.waitForTimeout(1500);
    const res = {};
    for (const [style, id] of Object.entries(STYLES)) {
      const sheetStyle = await page.evaluate(i => window.AVLpc.sheet(i).move, id);
      if (sheetStyle !== style) throw Error(`${id} has style ${sheetStyle}, expected ${style}`);
      const s = await page.evaluate(([i, k]) => window.__mv.sample(i, k), [id, MELEE.includes(style) ? 'dash' : 'cast']);
      if (s.length < 10) throw Error(`${style}: too few samples`);
      res[style] = { maxY: Math.max(...s.map(p => p.y)), maxFwd: Math.max(...s.map(p => p.fwd)), minFwd: Math.min(...s.map(p => p.fwd)), minA: Math.min(...s.map(p => p.vis ? p.a : 0)), clips: [...new Set(s.map(p => p.clip))] };
      if (style === 'leap') await page.screenshot({ path: path.join(shots, 'lpc-move-leap.png') });
    }
    const r = res, fail = m => { throw Error(`${m}: ${JSON.stringify(r)}`); };
    if (!(r.leap.maxY > r.lunge.maxY + 0.4)) fail('leap should rise well above lunge');
    if (!(r.charge.maxY < 0.2)) fail('charge should stay low');
    if (!(r.blink.minA < 0.2)) fail('blink should vanish mid-move');
    if (!(r.recoil.minFwd < -0.2)) fail('recoil should end up behind its start');
    if (!(r.channel.maxFwd < 0.12 && r.channel.maxY < 0.15)) fail('channel should stay rooted');
    if (!(r.hover.maxY > 0.35)) fail('hover should rise');
    if (!(r.step.maxFwd > r.channel.maxFwd + 0.3)) fail('step should step into the shot');
    for (const st of MELEE) if (!(r[st].maxFwd > 1)) fail(`${st} should close in on the target`);
    for (const st of ['lunge', 'charge', 'leap', 'blink']) if (!r[st].clips.includes('move') || !r[st].clips.includes('attack')) fail(`${st} should walk in then swing`);
    if (errors.length) throw Error(`Page errors: ${errors.join('; ')}`);
    console.log(JSON.stringify(res));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
