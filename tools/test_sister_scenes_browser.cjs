#!/usr/bin/env node
/* Plays the hero's sister's scene in every universe, in the real game (js/sister_scenes.js): from looking at the landmark to the note in the Quests tab.
 * Serve the repo with python3 -m http.server 8765 first (GAME_URL for another port). It runs three parts side by side; SHARD=i/n plays one.
 * SHOTS=<dir> keeps a 3D picture of every memory; ONLY=<universe> plays one world; WIDTH=844 turns the phone. */
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const { GAME_URL = 'http://127.0.0.1:8765', SHOTS, ONLY, SHARD, WIDTH } = process.env;

if (!SHARD && !ONLY) {
  const { spawn } = require('node:child_process');
  Promise.all(['0/3', '1/3', '2/3'].map(part => new Promise(done => spawn(process.execPath, [__filename], { stdio: 'inherit', env: { ...process.env, SHARD: part } }).on('close', done)))).then(codes => process.exit(codes.some(c => c !== 0) ? 1 : 0));
} else (async () => {
  const [shard, shards] = (SHARD || '0/1').split('/').map(Number), wide = WIDTH === '844';
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: wide ? { width: 844, height: 390 } : { width: 390, height: 844 }, isMobile: true, hasTouch: true }), errors = [];
    page.setDefaultTimeout(40000); page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (/Scene stopped/.test(m.text())) errors.push(m.text()); });
    await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
    await page.route('**/js/game.js*', route => {
      const source = fs.readFileSync(path.join(__dirname, '../js/game.js'), 'utf8');
      const body = source.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `  AVData.WORLD_HUD.flatView = true; // the parked 2D view
  window.herTest = {
        start(u, view) {
          S = newState(E.createCharacter({ name: 'Nara', cls: 'FIGHTER', element: 'FIRE', isHero: true, level: 20 }));
          for (let i = 1; i < 3; i++) { const c = E.createCharacter({ name: 'Companion ' + i, cls: 'MAGE', element: 'ICE', level: 20 }); S.roster.push(c); S.party.push(c.id); }
          S.settings.viewMode = view; S.settings.cutscenes = 'off'; for (const k of ['beat:arrive:0', 'beat:unbound:origin', 'beat:unbound:letter', 'beat:unbound:pull', P.PORTAL_SCENE.key]) S.ws.keys[k] = 1;
          const l = UB.landmark(u); S.world = { map: l.map, x: l.x, y: l.y + 1, dir: 'up' }; closeModal(); $toast.innerHTML = ''; enterWorld(true); return l; },
        quests() { UI.qopen = { unbound: true }; hub('quests'); }, rift() { closeModal(); universePortal(VIEW); },
        end(won) { const { B } = BT; if (!won) for (const u of B.units.filter(u => u.side === 'party')) u.hp = 0; B.winner = won ? 'party' : 'enemy'; B.over = true; endBattle(); },
        heal() { for (const c of S.roster) S.hp && delete S.hp[c.id]; S.roster.forEach(c => { c.hp = null; }); },
        look: () => ({ keys: { ...S.ws.keys }, items: { ...S.items }, toast: $toast.innerText, quests: Object.keys(S.quests).length }) };
        titleScreen();\n})();`);
      assert.notEqual(body, source, 'fixture installed'); return route.fulfill({ contentType: 'text/javascript', body });
    });
    await page.goto(GAME_URL, { waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => window.herTest && window.AVSprites && window.AVUnbound);
    const look = () => page.evaluate(() => herTest.look()), all = await page.evaluate(() => AVUnbound.universes);
    const start = async (u, view = '2d') => {
      const at = await page.evaluate(a => herTest.start(...a), [u, view]);
      await page.waitForFunction(id => window.__AVX?.map.id === id && !__AVX.switchingView && !__AVX.paused, at.map); await page.waitForTimeout(300);
      if (await page.evaluate(() => !!__AVX.dialog)) await page.evaluate(() => { const d = __AVX.dialog; for (let i = 0; i < 20 && __AVX.dialog === d; i++) { __AVX.dialog.shown = 1e4; __AVX.advanceDialog(); } });
      await page.evaluate(([x, y]) => { const p = __AVX.p, spots = [[0, 1], [1, 0], [-1, 0], [0, -1]].map(([a, b]) => [x + a, y + b]); const [px, py] = spots.find(([a, b]) => !__AVX.blocked(a, b)); __AVX.path = []; p.mv = null; p.x = p.px = px; p.y = p.py = py; }, [at.x, at.y]);
      await page.evaluate(([x, y]) => __AVX.interact({ x, y }), [at.x, at.y]); return at;
    };
    /** Play what is on the screen until the scene is over or a fight's panel opens. */
    const act = async (pick, name) => {
      const said = []; let quiet = 0, shot = !SHOTS || !name;
      for (let i = 0; i < 1200; i++) {
        const s = await page.evaluate(pick => {
          if (document.querySelector('.prebattle')) return { panel: true };
          const v = window.__AVX; if (!v) return { wait: true };
          const her = v.npcs.find(n => n.id === 'scene:sister');
          const tap = document.querySelector('.xact'); if (tap) { if (pick !== 1) tap.click(); return { tap: true }; }
          const d = v.dialog, replies = document.querySelectorAll('.xreplies button');
          if (replies.length) { replies[pick === 1 ? 1 : 0].click(); return { chose: true }; }
          if (d) { const line = [d.name, ...d.lines].join(' | '), hers = d.name === 'Your sister' && !!her?.ghost; if (hers && pick === 9) return { line, hers }; d.shown = 1e4; v.advanceDialog(); return { line, hers }; }
          return { idle: !v.sceneFocus && !v.paused };
        }, shot ? pick : 9);
        if (s.panel) return { said, panel: true };
        if (s.hers && !shot) { await page.waitForTimeout(2300); await page.screenshot({ path: path.join(SHOTS, `${name}.png`) }); shot = true; continue; }
        if (s.line) said.push(s.line);
        quiet = s.idle ? quiet + 1 : 0; if (quiet > 6) return { said };
        await page.waitForTimeout(s.tap ? 120 : 45);
      }
      throw Error('the scene never ended');
    };
    const battle = async won => { await page.click('.prebattle #go'); await page.waitForFunction(() => !document.querySelector('.prebattle')); await page.waitForTimeout(300); await page.evaluate(won => herTest.end(won), won); await page.waitForSelector('#cont, #continue, [data-continue], .modal .btn'); };
    const onward = async () => { for (let i = 0; i < 8 && !await page.evaluate(() => window.__AVX && !document.querySelector('#modal')?.firstChild && !document.querySelector('.modal')); i++) { await page.evaluate(() => { const b = [...document.querySelectorAll('.modal button')].filter(b => b.offsetParent); (b.find(b => /continue|return|next/i.test(b.innerText)) || b.at(-1))?.click(); }); await page.waitForTimeout(350); } };

    for (const u of all.filter((n, i) => (ONLY ? n === ONLY : i % shards === shard))) for (const pick of [0, 1]) {
      const name = u.replace(/\W+/g, '_'); await start(u, SHOTS && !pick ? '3d' : '2d');
      const first = await act(pick, pick ? null : name); assert(first.said.some(l => l.startsWith('Your sister | ')), `${u}: she speaks\n${first.said.join('\n')}`);
      if (first.panel) {
        assert(!(await look()).keys[`beat:unbound:with:${u}`], `${u}: not before the fight is won`);
        if (pick) { // lost first: straight back to the choice, then won
          await battle(false); await onward(); assert(!(await look()).keys[`beat:unbound:with:${u}`], `${u}: a lost fight`);
          await page.evaluate(() => herTest.heal()); const keys = (await look()).keys; assert(keys[`beat:unbound:met:${u}`]);
          await start(u); assert((await act(pick)).panel, `${u}: the fight comes round again`);
        }
        await battle(true); await onward(); const rest = await act(pick); assert(rest.said.length >= 1, `${u}: the rest of the scene after the fight: ${rest.said}`);
      }
      const now = await look(); assert(now.keys[`beat:unbound:with:${u}`] && now.keys[`beat:unbound:${u}`], `${u}: kept`); assert.equal(now.quests, 0, `${u}: its own quest is untouched`);
      assert.match(now.toast, /1 of 27/, u); assert.equal(await page.evaluate(() => __AVX.npcs.filter(n => n.scene).length), 0, `${u}: the stage is empty`);
      assert.deepEqual(errors, [], u); if (pick) console.log(`ok    ${u}: ${first.said.length} lines${first.panel ? ', a fight' : ''}`);
    }
    if (shard === 0) {
      await page.evaluate(() => herTest.quests()); await page.waitForSelector('.cord-trail'); assert.match(await page.locator('.cord-trail').innerText(), /27/); await page.waitForTimeout(300); if (SHOTS) await page.screenshot({ path: path.join(SHOTS, '_quests.png') });
    }
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
