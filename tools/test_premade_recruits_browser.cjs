#!/usr/bin/env node
// Serve the repo with python3 -m http.server 8765 first. Select A Premade with the people who can be recruited: five worlds, a
// world's ten, and a new game as one of them. Picks Squire Bob (Ele) and Bubba Hogweed (Super City): the hero has their name and
// look, and they do not also stand in their world. SHOTS=<dir> keeps pictures (premade_worlds, premade_ele, premade_supercity, premade_started_talk, premade_started, premade_bob_in_ele).
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765', SHOTS = process.env.SHOTS;
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }), errors = [];
    page.setDefaultTimeout(60000); page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
    const hook = `window.pmTest = { state: () => S, mig: st => migrate(st), hero: () => { const c = char(S.heroId); return { name: c.name, key: spriteForChar(c), recruitId: c.recruitId, trait: c.testTrait, level: c.level }; },
      go(id) { const s = AVWorld.getMap(id).spawn; Object.assign(S.ws.keys, { 'beat:arrive:0': 1, 'beat:unbound:origin': 1, 'beat:rift': 1, 'bastion:in': 1, 'bastion:met': 1, 'bastion:promised': 1, ['five:intro:' + id]: 1 }); S.settings.cutscenes = 'off'; S.world = { map: id, x: s.x, y: s.y, dir: 'up' }; save(); enterWorld(true); } }`;
    await page.route('**/js/game.js*', r => { const src = fs.readFileSync(path.join(__dirname, '../js/game.js'), 'utf8'), body = src.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `${hook}; titleScreen();\n})();`); assert.notEqual(body, src); return r.fulfill({ contentType: 'text/javascript', body }); });
    const shot = async n => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${n}.png`) }); };
    const open = async () => { await page.goto(URL, { waitUntil: 'load' }); await page.evaluate(() => { localStorage.clear(); localStorage.setItem('animevsInstallGuideDismissed.v1', '1'); }); await page.goto(URL, { waitUntil: 'load' });
      await page.evaluate(() => { window.AVIntro = null; AVPrologue.due = () => false; }); await page.locator('[data-m="new"]').click(); await page.waitForSelector('#premade-path'); };
    const faceKey = id => page.evaluate(id => document.querySelector(`.premade-detail [data-face="${id}"] .pxi`)?.dataset.px, id);
    // where somebody stands at home (and their partner), before anybody is taken away
    const homeOf = id => page.evaluate(id => { const w = AVFiveWorlds.worlds.find(w => w.key === AVData.RECRUITS[id].world); for (const map of AVFiveWorlds.idsOf(w)) { const n = AVWorld.getMap(map).npcs; if (n.some(x => x.folk === id)) return { map, partner: n.some(x => x.partnerOf === id), others: n.filter(x => x.folk && x.folk !== id && !x.late).map(x => x.folk) }; } return null; }, id);
    const standing = () => page.evaluate(() => __AVX.npcs.map(n => n.folk || (n.partnerOf && 'partner:' + n.partnerOf)).filter(Boolean));
    const enter = async map => { await page.evaluate(map => pmTest.go(map), map); await page.waitForFunction(map => window.__AVX?.map.id === map && !__AVX.arriving, map); await page.waitForTimeout(1500); };

    // ---- the card and the five worlds
    await open();
    const card = await page.locator('#premade-path').innerText(); assert.match(card, /5 worlds, 50 heroes\. Start at Lv 5\./);
    await page.waitForFunction(() => document.querySelectorAll('#premade-path .trio .pxi').length === 3);
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#premade-path .trio .pxi')].map(e => e.dataset.px)), ['sgp_tessa', 'sgp_bob', 'sgp_milo']);
    await page.locator('#premade-path').click(); await page.waitForSelector('.world-tile');
    const tiles = await page.evaluate(() => [...document.querySelectorAll('.world-tile')].map(b => [b.dataset.presetUni, b.querySelector('.uni-name b').textContent, b.querySelector('.uni-name small').textContent, b.querySelector('.uni-count').textContent]));
    assert.deepEqual(tiles, [['anchors', 'Siegelings', 'Bonded · Link Chain', '10'], ['magik', 'Magik & Curses', 'Crescendo · Phases', '10'], ['supercity', 'Super City', 'Rival · Last Stand', '10'], ['sinners', 'Sinners', 'Final Hour · Counterguard', '10'], ['rifters', 'Rifters', 'Zero Point · Reservoir', '10']]);
    assert.equal(await page.locator('#universe-query').count(), 0, 'five worlds need no search');
    await page.waitForFunction(() => [...document.querySelectorAll('.world-tile [data-face] .pxi')].filter(e => /^(cu_|sgp_)/.test(e.dataset.px)).length >= 8).catch(() => {});
    await page.waitForTimeout(700); await shot('premade_worlds');
    console.log('ok    the card counts five worlds and fifty heroes; the first step shows the five worlds with their traits');

    // ---- Ele's ten, Squire Bob first
    await page.locator('[data-preset-uni="anchors"]').click(); await page.waitForSelector('.premade-recruit');
    assert.equal(await page.locator('.ten-chip').count(), 10); assert.equal(await page.locator('.premade-detail h2').textContent(), 'Squire Bob'); assert.equal(await page.locator('.ten-chip.on').getAttribute('data-recruit'), 'el_bob');
    assert.equal(await faceKey('el_bob'), 'sgp_bob', 'in the owner’s art');
    const bob = await page.locator('.premade-detail').innerText();
    for (const word of ['TANK', 'PHYSICAL', 'Bonded', 'A squire with one partner', 'Shield Practice', 'Pep Talk', 'Knight of Nothing Yet']) assert(bob.includes(word), `Bob's card says ${word}: ${bob}`);
    await page.waitForFunction(() => [...document.querySelectorAll('.ten-chip .pxi')].every(e => /^(cu_|sgp_)/.test(e.dataset.px)), null, { timeout: 40000 });
    assert.equal(await page.evaluate(() => document.querySelector('#ten-el_rowan .pxi').dataset.px), 'cu_five_anchors_smith rowan', 'the smith wears his own clothes');
    await page.waitForTimeout(2500); await shot('premade_ele');
    await page.locator('#premade-more').click(); await page.waitForSelector('.premade-page'); const sheet = await page.locator('.premade-page').innerText();
    for (const word of ['squire bob', 'siegelings · lv 5', 'bonded', 'knight of nothing yet']) assert(sheet.toLowerCase().includes(word), `the full sheet says ${word}`);
    await page.locator('#close-premade-detail').click();
    console.log('ok    Siegelings shows its ten in their own looks; Squire Bob has his class, element, trait, blurb and moves');

    // ---- Super City: Bubba Hogweed, by his chip
    await page.locator('#back').click(); await page.waitForSelector('.world-tile'); await page.locator('[data-preset-uni="supercity"]').click(); await page.waitForSelector('.premade-recruit');
    await page.locator('#ten-sc_bubba').click(); await page.waitForFunction(() => document.querySelector('.premade-detail h2')?.textContent === 'Bubba Hogweed');
    const bubba = await page.locator('.premade-detail').innerText();
    for (const word of ['TANK', 'FIRE', 'Kind: Infernalist', 'Last Stand', 'Flash in the Pan', 'Cast-Iron Dinner Bell', 'Gator King: Swamp Song']) assert(bubba.includes(word), `Bubba's card says ${word}: ${bubba}`);
    await page.waitForFunction(() => [...document.querySelectorAll('.ten-chip .pxi')].every(e => /^cu_/.test(e.dataset.px)), null, { timeout: 40000 });
    assert.equal(await faceKey('sc_bubba'), 'cu_five_supercity_bubba hogweed');
    await page.waitForTimeout(2500); await shot('premade_supercity');
    const bubbaHome = await homeOf('sc_bubba'); assert(bubbaHome && bubbaHome.others.length, 'Bubba has a place in Super City, among others');
    await page.locator('#go').click(); await page.waitForSelector('#world-host');
    let hero = await page.evaluate(() => pmTest.hero()), s = await page.evaluate(() => JSON.parse(JSON.stringify(pmTest.state())));
    assert.deepEqual([hero.name, hero.recruitId, hero.trait, hero.level], ['Bubba Hogweed', 'sc_bubba', 'Last Stand', 5]); assert.deepEqual(s.recruited, ['sc_bubba']); assert.equal(s.roster.length, 1); assert.equal(s.roster[0].isHero, true);
    assert.deepEqual(s.roster[0].gear, { title: 'Starter', arm: 'Stock', pet: 'Chick', talisman: null }, 'the starter gear premades get');
    await page.waitForFunction(() => pmTest.hero().key.startsWith('cu_')); assert.deepEqual(s.roster[0].look, await page.evaluate(() => AVEngine.recruitLook('sc_bubba')), 'in his own clothes');
    await enter(bubbaHome.map); let there = await standing();
    assert(!there.includes('sc_bubba'), 'Bubba is not also standing in Super City'); assert(bubbaHome.others.every(id => there.includes(id)), 'everybody else is');
    console.log('ok    Bubba Hogweed starts as the hero in his own clothes, and is not standing in Super City');

    // ---- a new game as Squire Bob
    await open(); await page.locator('#premade-path').click(); await page.locator('[data-preset-uni="anchors"]').click(); await page.waitForSelector('.premade-recruit');
    const bobHome = await homeOf('el_bob'); assert(bobHome && bobHome.partner && bobHome.others.length, 'Bob stands in Ele with his partner, among others');
    await page.locator('#go').click(); await page.waitForSelector('#world-host'); await page.waitForFunction(() => window.__AVX && !__AVX.arriving);
    hero = await page.evaluate(() => pmTest.hero()); assert.deepEqual(hero, { name: 'Squire Bob', key: 'sgp_bob', recruitId: 'el_bob', trait: 'Bonded', level: 5 });
    assert.deepEqual(await page.evaluate(() => pmTest.state().recruited), ['el_bob']);
    await page.waitForTimeout(6000); await shot('premade_started_talk');
    await page.getByText('Skip', { exact: false }).first().click({ timeout: 3000 }).catch(() => {}); await page.waitForTimeout(3500); await shot('premade_started');
    await enter(bobHome.map); there = await standing();
    assert(!there.includes('el_bob') && !there.includes('partner:el_bob'), 'neither Bob nor his partner still stands in Ele'); assert(bobHome.others.every(id => there.includes(id)), 'everybody else is');
    await shot('premade_bob_in_ele');
    console.log('ok    Squire Bob starts as the hero in the owner’s art; he and his partner are not standing in Ele');
    // ---- an older save: the world's name was stored on each fighter as 'Ele' (and before that 'Anchors'); loading makes it 'Siegelings' and keeps the trait
    assert.equal(await page.evaluate(() => pmTest.state().roster[0].universe), 'Siegelings');
    const old = await page.evaluate(() => { const st = JSON.parse(JSON.stringify(pmTest.state())); st.roster[0].universe = 'Ele'; st.roster.push({ ...JSON.parse(JSON.stringify(st.roster[0])), id: 'old1', isHero: false, recruitId: 'an_gone', universe: 'Anchors' });
      const out = pmTest.mig(st); return out.roster.map(c => [c.universe, c.recruitId || null, c.testTrait || null]); });
    assert.deepEqual(old, [['Siegelings', 'el_bob', 'Bonded'], ['Siegelings', null, 'Bonded']]);
    console.log('ok    a save that stored the world as Ele or Anchors loads as Siegelings');
    assert.deepEqual(errors, []); console.log('Premade recruits (browser) passed.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
