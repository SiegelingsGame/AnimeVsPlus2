#!/usr/bin/env node
/* Checks the original looks switch (js/original_looks.js, data from tools/build_original_looks.js) in the real game.
 *   python3 -m http.server 8765 &   node tools/test_original_looks_browser.cjs
 * 1. As shipped the switch decides: off = every card key resolves exactly as before.
 * 2. With `?originalLooks=on`: a person's card key never resolves to the old card art (atlas frame or named sheet): the
 *    class sprite stands in at once, then the dressed figure; an icon already on the page is repainted; asking for an
 *    attack frame dresses the whole sheet. Creatures keep their sprite. The fighter's new name resolves to the same look.
 * 3. A battle against three such fighters draws without page errors (screenshot in OUT, default /tmp/original-looks).
 */
const { chromium, devices } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765', OUT = process.env.OUT || '/tmp/original-looks';
const DATA = require(path.join(__dirname, '..', 'js', 'original_looks_data.js'));
// one card from each way a card is drawn today: an atlas frame, a named sheet, no art of its own
const PEOPLE = ['Monkey D. Luffy|One Piece', 'God Of War|God Of War', 'Abaddon|Persona'], CREATURES = ['pk_Pikachu', 'cd_Agumon'];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  for (const id of PEOPLE) assert.ok(DATA.looks[id], `${id} has a look`);
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH });
  const errors = [];
  try {
    const open = async query => {
      const page = await browser.newPage({ ...devices['iPhone 13 landscape'] });
      page.on('pageerror', e => errors.push(e.message));
      await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
      await page.route('**/js/game.js*', route => {
        const source = fs.readFileSync(path.join(__dirname, '..', 'js', 'game.js'), 'utf8');
        const body = source.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `  window.looksTest = {
          battle(cards) {
            E.seed(1);
            S = newState(E.createCharacter({ name: 'Rift Walker', cls: 'FIGHTER', element: 'FIRE', isHero: true, universe: 'God Of War' }));
            S.roster[0].level = 25; S.wins = 1;
            const mapId = AJ.id('olympus'), spec = { type: 'animeJourney', mapId, fight: 'zeus', ri: 0, biome: 'frost' }, enc = buildEncounter(spec);
            enc.enemies = cards.map(card => E.makeEnemy({ card }, 6, { gear: { title: null, arm: null, pet: null } }));
            enc.boss = false;
            startBattle(spec, enc);
            return enc.enemies.map(u => spriteForUnit(u));
          },
        };
        titleScreen();
        })();`);
        assert.notEqual(body, source, 'fixture installed');
        return route.fulfill({ contentType: 'text/javascript', body });
      });
      await page.goto(URL + '/' + query, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => window.looksTest && window.AVLpc && window.AVOriginalSprites && window.AVRender);
      return page;
    };

    // 1. the switch as shipped, and forced off
    let page = await open('');
    assert.equal(await page.evaluate(() => AVOriginalSprites.on), DATA.enabled, 'the game follows the switch in the data');
    await page.close();
    page = await open('?originalLooks=off');
    const off = await page.evaluate(() => ({ on: AVOriginalSprites.on, named: AVLpc.resolve('cd_God Of War'), atlas: AVLpc.resolve('cd_Monkey D. Luffy'), has: AVRender.has('cd_Monkey D. Luffy') }));
    assert.equal(off.on, false); assert.match(off.named, /^NAMED_god_of_war/, 'off: the named sheet is used as before');
    assert.equal(off.atlas, null, 'off: an atlas card has no LPC sheet'); assert.equal(off.has, true);
    await page.close();
    console.log('Switch off: cards resolve as before.');

    // 2. forced on
    page = await open('?originalLooks=on');
    const ids = PEOPLE.map(id => ['cd_' + id.slice(0, id.lastIndexOf('|')), 'cd_' + DATA.looks[id].name, DATA.looks[id].cls]);
    const on = await page.evaluate(async ({ ids, CREATURES }) => {
      const out = { people: [], creatures: CREATURES.map(k => [k, AVLpc.resolve(k), AVRender.has(k)]) };
      for (const [key, renamed, cls] of ids) {
        const r = { key, first: AVLpc.resolve(key), standIn: AVLpcData.byClass[cls][0], has: AVRender.has(key) };
        const icon = document.createElement('span'); icon.className = 'pxi'; icon.dataset.px = key; icon.dataset.pxSize = '32'; icon.style.cssText = AVRender.spriteCss(key, 32); document.body.appendChild(icon);
        r.iconBefore = icon.style.backgroundImage;
        r.stand = await AVOriginalSprites.ensure(key);
        r.after = AVLpc.resolve(key); r.renamed = AVLpc.resolve(renamed); r.iconAfter = icon.style.backgroundImage; r.label = AVLpc.label(key);
        AVLpc.frame(r.after, 'attack', 'right', 0.5, 0); // a moving clip is asked for: the whole sheet follows
        for (let i = 0; i < 600 && !AVOriginalSprites.ready(key, true); i++) await new Promise(ok => setTimeout(ok, 100));
        r.full = AVLpc.resolve(key); r.clips = Object.keys(AVLpcData.sheets[r.full].clips);
        r.builder = AVLpc.allKeys().filter(k => /original/.test(k)).length;
        out.people.push(r);
      }
      return out;
    }, { ids, CREATURES });
    for (const r of on.people) {
      assert.equal(r.first, r.standIn, `${r.key}: the class sprite stands in first (${r.first})`);
      assert.ok(r.has, `${r.key} is drawable`);
      assert.match(r.after, /^NAMED_original_\d+_stand$/, `${r.key}: then the dressed figure`);
      assert.equal(r.renamed, r.after, `${r.key}: the new name finds the same look`);
      assert.notEqual(r.iconAfter, r.iconBefore, `${r.key}: its icon was repainted`); assert.match(r.iconAfter, /blob:/);
      assert.match(r.full, /^NAMED_original_\d+_full$/, `${r.key}: the whole sheet after a moving clip`);
      for (const clip of ['idle', 'move', 'attack', 'cast', 'ko']) assert.ok(r.clips.includes(clip), `${r.key} has a ${clip} clip`);
      assert.equal(r.builder, 0, 'original sheets stay out of the sprite builder');
    }
    assert.deepEqual(on.creatures.map(c => [c[1], c[2]]), CREATURES.map(() => [null, true]), 'creatures keep their own sprite');
    console.log(`Switch on: ${on.people.map(r => r.label).join(', ')} are drawn from their looks; creatures unchanged.`);

    // 3. a battle
    const list = PEOPLE.map(id => id.slice(0, id.lastIndexOf('|')));
    const keys = await page.evaluate(l => looksTest.battle(l), list);
    assert.deepEqual(keys, list.map(n => 'cd_' + n), 'foes are drawn by card key');
    await page.waitForTimeout(6000);
    await page.screenshot({ path: path.join(OUT, 'original-looks-battle.png') });
    assert.deepEqual(errors, [], 'no page errors');
    console.log(`Battle drawn: ${path.join(OUT, 'original-looks-battle.png')}`);
    console.log('Original looks check passed.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
