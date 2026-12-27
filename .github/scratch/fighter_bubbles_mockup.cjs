// Mockup only: fighter details as floating bubbles around the fighter in battle. Draws an overlay on the real battle
// screen (the game itself is not changed). Usage: node fighter_bubbles_mockup.cjs REPO_DIR OUT_DIR PORT
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('fs'), path = require('path');
const [REPO, OUT, PORT = '8765'] = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });
const CSS = `
#mk { position: fixed; inset: 0; z-index: 50; pointer-events: none; font-family: Inter, system-ui, sans-serif; color: #2a1840; }
#mk .b { position: absolute; display: grid; place-items: center; align-content: center; width: 50px; height: 50px; border: 3px solid #2a0f4a; border-radius: 50%; background: #fff; box-shadow: 0 3px 0 #2a0f4a; translate: -50% -50%; text-align: center; }
#mk .b i { font-style: normal; font-size: 15px; line-height: 1; }
#mk .b b { font-size: 13px; font-weight: 900; line-height: 1.05; font-variant-numeric: tabular-nums; }
#mk .b small { font-size: 7.5px; font-weight: 900; letter-spacing: .06em; color: #6d5a8c; line-height: 1; }
#mk .atk { background: #ffe0d6; } #mk .def { background: #dcefff; } #mk .spd { background: #dbfbe9; } #mk .st { background: #dcecff; }
#mk .fx { background: #ffd9e3; width: 44px; height: 44px; } #mk .trait { background: #fff1b8; width: 44px; height: 44px; }
#mk .sel { outline: 4px solid #ffe066; outline-offset: 1px; }
#mk .name { position: absolute; translate: -50% 0; display: flex; align-items: center; gap: 5px; padding: 2px 10px 2px 4px; border: 3px solid #2a0f4a; border-radius: 999px; background: #fff; box-shadow: 0 3px 0 #2a0f4a; white-space: nowrap; }
#mk .name .lv { padding: 0 5px; border-radius: 6px; background: #2a0f4a; color: #ffe066; font-size: 10px; font-weight: 900; line-height: 15px; }
#mk .name b { font: 20px/1.05 'Bebas Neue', sans-serif; letter-spacing: .05em; color: #2a0f4a; }
#mk .name .tag { padding: 0 6px; border: 2px solid #2a0f4a; border-radius: 999px; font-size: 10px; font-weight: 900; line-height: 15px; background: #efe2ff; }
#mk .hp { position: absolute; translate: -50% 0; width: 150px; height: 13px; border: 2px solid #2a0f4a; border-radius: 999px; background: #3b2a55; overflow: hidden; }
#mk .hp i { position: absolute; inset: 0 auto 0 0; background: linear-gradient(#8cf5a9, #46d77c 55%, #25a95a); }
#mk .hp span { position: relative; display: block; text-align: center; color: #fff; font-size: 9px; font-weight: 900; line-height: 9px; text-shadow: 0 1px 0 #2a0f4a, 1px 0 0 #2a0f4a, -1px 0 0 #2a0f4a; }
#mk .btn { position: absolute; translate: -50% 0; padding: 4px 13px 3px; border: 3px solid #2a0f4a; border-radius: 999px; box-shadow: 0 3px 0 #2a0f4a; background: #fff; font-size: 13px; font-weight: 900; white-space: nowrap; }
#mk .btn.pink { background: #ff4fa7; color: #fff; text-shadow: 0 1px 0 #2a0f4a; }
#mk .tip { position: absolute; width: 190px; padding: 8px 10px 9px; border: 3px solid #2a0f4a; border-radius: 14px; background: linear-gradient(160deg, #fff, #f7f1ff); box-shadow: 0 5px 0 #2a0f4a; font-size: 12px; line-height: 1.3; }
#mk .tip small { display: block; color: #c0267a; font-size: 9px; font-weight: 900; letter-spacing: .12em; }
#mk .tip b { display: block; margin: 1px 0 3px; color: #2a0f4a; font: 21px/1 'Bebas Neue', sans-serif; letter-spacing: .04em; text-shadow: 2px 2px 0 #ffe066; }
#mk .tip::after { content: ''; position: absolute; width: 12px; height: 12px; background: #fff; border: 3px solid #2a0f4a; border-width: 0 0 3px 3px; transform: rotate(45deg); right: -9px; top: 22px; border-width: 3px 3px 0 0; }
#mk .move { position: absolute; translate: -50% -50%; padding: 3px 9px 2px; border: 3px solid #2a0f4a; border-radius: 12px; background: #fff; box-shadow: 0 3px 0 #2a0f4a; white-space: nowrap; }
#mk .move b { display: block; font-size: 12.5px; font-weight: 900; }
#mk .move small { display: block; color: #6d5a8c; font-size: 9.5px; font-weight: 800; }
#mk .cap { position: absolute; left: 50%; translate: -50% 0; padding: 3px 12px; border-radius: 999px; background: #2a0f4a; color: #ffe066; font-size: 11px; font-weight: 900; letter-spacing: .08em; white-space: nowrap; }
#mk .dim { opacity: .35; }
`;
(async () => {
  const browser = await chromium.launch({ headless: true, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
  await page.route('**/js/game.js*', async route => {
    const src = fs.readFileSync(path.join(REPO, 'js', 'game.js'), 'utf8');
    const hook = `  window.__testScan = () => {
      const c = E.createCharacter({ name: 'Hero', cls: 'SWORDSMAN', element: 'DEATH', isHero: true, universe: 'Naruto' }); S = newState(c); S.roster[0].level = 6;
      S.wins = 3; S.settings.auto = false;
      const f1 = E.makeEnemy(D.REGIONS[0].enemies[0], 3), f2 = E.makeEnemy(D.REGIONS[0].enemies[1] || D.REGIONS[0].enemies[0], 3);
      startBattle({ type: 'stage', ri: 0, si: 0 }, { title: 'Wild Encounter', enemies: [f1, f2], level: 3 });
    };
    window.__hero = () => { const u = BT.B.units.find(x => x.side === 'party'); u.poison = 100; u.burn = 40; inspectBattleUnit(u.uid);
      return { name: u.name, lv: u.level, cls: u.cls, el: u.element, hp: u.hp, max: u.maxHp, atk: u.atk, def: u.def, spd: u.spd, st: u.stamina, moves: Object.values(u.moves).map(m => [m.name, m.ap]) }; };
    titleScreen();
  })();`;
    const body = src.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, hook);
    if (body === src) throw Error('hook not installed');
    await route.fulfill({ contentType: 'text/javascript', body });
  });
  await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__testScan);
  await page.evaluate(() => { window.AVIntro = null; window.__testScan(); });
  await page.waitForSelector('.ahud .ah-party .bp', { timeout: 60000 });
  await page.waitForTimeout(4000);
  const u = await page.evaluate(() => window.__hero());
  await page.waitForTimeout(800);
  await page.addStyleTag({ content: CSS + '#battle-inspect { display: none !important; } #toast-root { display: none !important; }' });
  await page.screenshot({ path: `${OUT}/0-plain.png` });
  const fmt = n => Math.round(n).toLocaleString('en-US');
  // anchor: the fighter's middle on an upright iPhone (the camera centres on the fighter being looked at)
  const X = +(process.env.MX || 196), Y = +(process.env.MY || 280);
  const base = sel => `
    <div class="name" style="left:${X}px;top:${Y - 150}px"><span class="lv">LV ${u.lv}</span><b>${u.name}</b><span class="tag">⚔️ ${u.cls[0] + u.cls.slice(1).toLowerCase()}</span><span class="tag">💀 ${u.el[0] + u.el.slice(1).toLowerCase()}</span></div>
    <div class="hp" style="left:${X}px;top:${Y - 112}px"><i style="width:${u.hp / u.max * 100}%"></i><span>${fmt(u.hp)} / ${fmt(u.max)}</span></div>
    <div class="b atk ${sel === 'stat' ? 'sel' : ''}" style="left:${X - 118}px;top:${Y - 92}px"><i>⚔️</i><b>${fmt(u.atk)}</b><small>ATK</small></div>
    <div class="b def" style="left:${X - 136}px;top:${Y - 36}px"><i>🛡️</i><b>${fmt(u.def)}</b><small>DEF</small></div>
    <div class="b spd" style="left:${X - 136}px;top:${Y + 20}px"><i>💨</i><b>${fmt(u.spd)}</b><small>SPD</small></div>
    <div class="b st" style="left:${X - 118}px;top:${Y + 76}px"><i>⚡</i><b>${fmt(u.st)}</b><small>ST</small></div>
    <div class="b fx" style="left:${X + 114}px;top:${Y - 86}px"><i>🔥</i><b>40</b></div>
    <div class="b fx ${sel === 'poison' ? 'sel' : ''}" style="left:${X + 130}px;top:${Y - 32}px"><i>🧪</i><b>100</b></div>
    <div class="b trait" style="left:${X + 122}px;top:${Y + 22}px"><i>✨</i><small>TRAIT</small></div>`;
  const frames = [
    ['1-bubbles', base('') + `
      <div class="btn" style="left:${X - 56}px;top:${Y + 102}px">⚔ Moves</div>
      <div class="btn pink" style="left:${X + 62}px;top:${Y + 102}px">📋 Full scan</div>
      <div class="cap" style="top:${Y - 196}px">MOCKUP · TAP A FIGHTER</div>`],
    ['2-tap-a-bubble', base('poison').replace(/class="b (atk|def|spd|st|trait)/g, 'class="b $1 dim').replace('class="b fx" ', 'class="b fx dim" ') + `
      <div class="tip" style="left:${X - 94}px;top:${Y - 62}px"><small>ACTIVE EFFECT</small><b>Poison 100</b>Takes 100 damage each time they attack.</div>
      <div class="cap" style="top:${Y - 196}px">MOCKUP · TAP A BUBBLE</div>`],
    ['3-moves', base('').replace(/<div class="b [^"]*"[^>]*>.*?<\/div>/g, '') + `<div class="btn pink" style="left:${X - 56}px;top:${Y + 102}px">⚔ Moves</div><div class="btn" style="left:${X + 62}px;top:${Y + 102}px">📋 Full scan</div>` + u.moves.slice(0, 4).map(([n, ap], i) => {
        const pos = [[-112, -70], [112, -70], [-112, -8], [112, -8]][i];
        return `<div class="move" style="left:${X + pos[0]}px;top:${Y + pos[1]}px"><b>${n}</b><small>${fmt(ap)} AP</small></div>`; }).join('') + `
      <div class="cap" style="top:${Y - 196}px">MOCKUP · MOVES SWAP IN</div>`],
  ];
  for (const [name, html] of frames) {
    await page.evaluate(h => { document.getElementById('mk')?.remove(); const d = document.createElement('div'); d.id = 'mk'; d.innerHTML = h; document.body.appendChild(d); }, html);
    await page.waitForTimeout(250);
    await page.screenshot({ path: `${OUT}/${name}.png` });
  }
  fs.writeFileSync(`${OUT}/report.json`, JSON.stringify({ u, errors }, null, 1));
  console.log(JSON.stringify({ u, errors }));
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
