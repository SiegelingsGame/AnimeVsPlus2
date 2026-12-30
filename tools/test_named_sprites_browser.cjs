#!/usr/bin/env node
// Serve the repo with python3 -m http.server 8765 first.
// Named characters' card art (js/lpc_named_data.js, built by tools/build_named_sprites.js): every sheet's picture loads
// at the size its record expects, every card of those universes resolves to its own sheet, the sprite builder offers none
// of them, and battles against God of War, League, Death Note and Hitman Reborn cards draw their sprites without page errors.
// Screenshots go to output/named-*.png.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, devices } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765';
const OUT = path.join(__dirname, '..', 'output');
const BATTLES = [
  ['god-of-war', ['God Of War', 'Freya', 'Garm']],
  ['god-of-war-2', ['Kratos And Atreus', 'Queen Valkyrie', 'Thor']],
  ['league', ['Garen', 'Jinx', 'Baron Nashor']],
  ['league-2', ['Hecarim', 'Ahri', 'Aurelion Sol']],
  ['death-note', ['Ryuk', 'L', 'Tsunayoshi Sawada']],
  ['fullmetal-alchemist', ['Edward Elric', 'Alex Louis Armstrong', 'Truth']],
  ['fairy-tail', ['Natsu Dragneel', 'Erza Scarlet', 'Acnologia']],
  ['jujutsu-kaisen', ['Satoru Gojo', 'Maki Zenin', 'Ryomen Sukuna (Heian)']],
  ['one-punch-man', ['One Punch Man', 'Genos', 'Elder Centipede']],
  ['demon-slayer', ['Sanemi Shinazugawa', 'Daki', 'Rui']],
  ['souls', ['Malenia, Blade of Miquella', 'Hunter', 'Dark Eater Midir']],
  ['souls-2', ['Cleric Beast', 'Lothric Twin Princes', 'Base Serpent Messmer']],
];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH });
  const errors = [];
  try {
    // sideways, so all three foes and the hero fit in the picture
    const page = await browser.newPage({ ...devices['iPhone 13 landscape'] });
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
    await page.route('**/js/game.js*', route => {
      const source = fs.readFileSync(path.join(__dirname, '..', 'js', 'game.js'), 'utf8');
      const body = source.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `  window.named = {
        battle(cards) {
          E.seed(1);
          S = newState(E.createCharacter({ name: 'Rift Walker', cls: 'FIGHTER', element: 'FIRE', isHero: true, universe: 'God Of War' }));
          S.roster[0].level = 25; S.wins = 1; // no first-fight tip over the foes
          const mapId = AJ.id('olympus'), spec = { type: 'animeJourney', mapId, fight: 'zeus', ri: 0, biome: 'frost' }, enc = buildEncounter(spec);
          enc.enemies = cards.map(card => E.makeEnemy({ card }, 6, { gear: { title: null, arm: null, pet: null } }));
          enc.boss = false;
          startBattle(spec, enc);
          return enc.enemies.map(u => spriteForUnit(u));
        },
      };
      titleScreen();
      })();`);
      assert.notEqual(body, source, 'named sprite fixture installed');
      return route.fulfill({ contentType: 'text/javascript', body });
    });
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.named && window.AVLpc && window.AVVS);

    // 1. Every named sheet's picture loads, as wide as its widest row and as tall as its rows.
    const sheets = await page.evaluate(async () => {
      const list = Object.entries(AVLpcData.sheets).filter(([id]) => id.startsWith('NAMED_'));
      return Promise.all(list.map(([id, s]) => new Promise(ok => {
        const img = new Image();
        img.onload = () => {
          const rows = Object.values(s.clips).flatMap(c => [c.left, c.right]);
          ok({ id, w: img.naturalWidth, h: img.naturalHeight, wide: Math.max(...rows.map(r => r.f * r.n)), tall: Math.max(...rows.map(r => r.y + r.f)) });
        };
        img.onerror = () => ok({ id, failed: true });
        img.src = s.img;
      })));
    });
    assert.ok(sheets.length >= 478, `only ${sheets.length} named sheets`);
    for (const s of sheets) {
      assert.ok(!s.failed, `${s.id}: picture did not load`);
      assert.equal(s.w, s.wide, `${s.id}: picture ${s.w}px wide, rows ${s.wide}px`);
      assert.ok(s.h >= s.tall, `${s.id}: picture ${s.h}px tall, rows need ${s.tall}px`);
    }
    console.log(`${sheets.length} named sheets load at their own size.`);

    // 2. Every card of a universe with named sprites resolves to its own named sheet (cards with atlas art, such as
    // Tanjiro, keep it); none is offered in the sprite builder.
    const atlas = Object.keys(require(path.join(__dirname, '..', 'assets', 'sprites.json')).frames).filter(k => k.startsWith('cd_'));
    const cards = await page.evaluate(atlas => {
      const out = [], worlds = new Set(Object.entries(AVLpcData.sheets).filter(([id]) => id.startsWith('NAMED_')).map(([, s]) => s.universe));
      for (const c of AVVS.cards.filter(c => worlds.has(c.u) && !atlas.includes('cd_' + c.n))) out.push([c.n, AVLpc.resolve('cd_' + c.n)]);
      return { out, builder: AVLpc.allKeys().filter(k => k.startsWith('lpc:NAMED_')) };
    }, atlas);
    for (const [name, id] of cards.out) assert.ok(id && id.startsWith('NAMED_'), `${name} has its own card art (${id})`);
    assert.deepEqual(cards.builder, [], 'named sheets stay out of the sprite builder');
    console.log(`${cards.out.length} cards show their own sprites.`);

    // 3. Battles against them draw without page errors.
    for (const [name, list] of BATTLES) {
      const keys = await page.evaluate(l => named.battle(l), list);
      assert.deepEqual(keys, list.map(n => 'cd_' + n), `${name}: foes use their card art`);
      await page.waitForTimeout(2200);
      await page.screenshot({ path: path.join(OUT, `named-${name}-battle.png`) });
      assert.deepEqual(errors, [], `${name} battle drew without page errors`);
      console.log(`${name}: ${list.join(', ')} battle drawn.`);
    }
    console.log('Named sprites check passed.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
