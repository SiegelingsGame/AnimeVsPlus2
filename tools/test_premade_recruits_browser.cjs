#!/usr/bin/env node
// Serve the repo with python3 -m http.server 8765 first. Select A Premade with the people who can be recruited: five worlds and a
// sixth tile for the ten Phoenix Rangers (shown as Unbound until this device has seen the ending), a world's ten, and a new game as one of them. Picks Squire Bob (Ele) and Bubba Hogweed (Super City): the hero has their name and
// look, and they do not also stand in their world. SHOTS=<dir> keeps pictures (premade_worlds, premade_ele, premade_supercity, premade_started_talk, premade_started, premade_bob_in_ele, premade_worlds6, premade_unbound, premade_worlds6_revealed, siegelings_pick, siegeling_map, siegeling_battle).
// The Siegelings tile also offers its animated creatures as a second group: Frostag is picked, starts, walks, fights with its own attack frames, and opens Party and Gear.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765', SHOTS = process.env.SHOTS;
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }), errors = [];
    page.setDefaultTimeout(60000); page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
    const hook = `window.pmTest = { state: () => S, mig: st => migrate(st), hero: () => { const c = char(S.heroId); return { name: c.name, key: spriteForChar(c), recruitId: c.recruitId, trait: c.testTrait, level: c.level }; }, join: id => rangerJoins(VIEW, id), fight() { S.settings.cutscenes = 'off'; const F = D.REGIONS[0].enemies; startBattle({ type: 'wild', biome: 'outskirts' }, { title: 'Test', level: 5, enemies: [F[1], F[2]].map(f => E.makeEnemy(f, 5, { hpMult: 3 })) }); window.pmBattle = BT; }, strike() { doAct('basic', BT.B.units.find(u => u.side === 'enemy' && !u.dead).uid); }, won() { S.ws.keys['end:won'] = 1; save(); },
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
    const card = await page.locator('#premade-path').innerText(); assert.match(card, /6 worlds, 180 heroes\. Start at Lv 5\./);
    await page.waitForFunction(() => document.querySelectorAll('#premade-path .trio .pxi').length === 3);
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#premade-path .trio .pxi')].map(e => e.dataset.px)), ['sgp_tessa', 'sgp_bob', 'sgp_milo']);
    await page.locator('#premade-path').click(); await page.waitForSelector('.world-tile');
    const tiles = await page.evaluate(() => [...document.querySelectorAll('.world-tile')].map(b => [b.dataset.presetUni, b.querySelector('.uni-name b').textContent, b.querySelector('.uni-name small').textContent, b.querySelector('.uni-count').textContent]));
    assert.deepEqual(tiles, [['anchors', 'Siegelings', 'Bonded · Link Chain', '121'], ['magik', 'Magik & Curses', 'Crescendo · Phases', '10'], ['supercity', 'Super City', 'Rival · Last Stand', '10'], ['sinners', 'Sinners', 'Final Hour · Counterguard', '10'], ['rifters', 'Rifters', 'Zero Point · Reservoir', '10'], ['unbound', 'Unbound', 'The Phoenix Rangers', '19']]); // the eighteen Rangers and the guest Velnos (2027-01-02)
    assert.match(await page.locator('.world-lead').innerText(), /^6 worlds, 180 heroes\./);
    assert.equal(await page.locator('#universe-query').count(), 0, 'five worlds need no search');
    await page.waitForFunction(() => [...document.querySelectorAll('.world-tile [data-face] .pxi')].filter(e => /^(cu_|sgp_)/.test(e.dataset.px)).length >= 8).catch(() => {});
    await page.waitForFunction(() => [...document.querySelectorAll('[data-preset-uni="unbound"] [data-face] .pxi')].every(e => /^cu_ranger_/.test(e.dataset.px)), null, { timeout: 40000 });
    await page.waitForTimeout(700); await shot('premade_worlds'); await shot('premade_worlds6');
    { const fit = await page.evaluate(() => { const r = [...document.querySelectorAll('.world-tile')].map(b => b.getBoundingClientRect()); return { cols: new Set(r.map(x => Math.round(x.left))).size, rows: new Set(r.map(x => Math.round(x.top))).size, wide: document.documentElement.scrollWidth - innerWidth, widths: new Set(r.map(x => Math.round(x.width))).size }; });
      assert.deepEqual(fit, { cols: 2, rows: 3, wide: 0, widths: 1 }, 'six tiles fill two columns evenly at 390'); }
    console.log('ok    the card counts six worlds and eighty-four heroes (Siegelings 31: its ten people and its animated creatures); the first step shows the five worlds with their traits and Unbound with the Phoenix Rangers');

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

    // ---- the sixth tile: the ten Phoenix Rangers. A new game as Amnus; the step that frees Amnus does not add a second one.
    await open(); await page.locator('#premade-path').click(); await page.waitForSelector('.world-tile'); await page.locator('[data-preset-uni="unbound"]').click(); await page.waitForSelector('.premade-recruit');
    assert.equal(await page.locator('.ten-chip').count(), 10); assert.equal(await page.locator('.premade-detail h2').textContent(), 'Amnus'); assert.equal(await page.locator('.ten-chip.on').getAttribute('data-recruit'), 'amnus');
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('.ten-chip small')].map(e => e.textContent)), ['Amnus', 'Raiz', 'Eralos', 'Telani', 'Mace', 'York', 'Sprocket', 'Cora', 'Lunarion', 'Gog']);
    assert.match(await page.locator('.premade-crumb').innerText(), /^Unbound · /i); const amnus = await page.locator('.premade-detail').innerText(); assert.match(amnus, /1 \/ 19 · Unbound · LV 5/i); // eighteen Rangers and a guest, ten chips a page
    assert.equal(await page.locator('.ten-pager b').innerText(), '1 / 2'); assert.match(await page.locator('.ten-label').innerText(), /The Phoenix Rangers\s*19/);
    for (const word of ['TANK', 'EARTH', 'Bonded', 'His hammer stores anger']) assert(amnus.includes(word), `Amnus's card says ${word}: ${amnus}`);
    await page.waitForFunction(() => [...document.querySelectorAll('.ten-chip .pxi')].every(e => /^cu_ranger_/.test(e.dataset.px)), null, { timeout: 60000 });
    assert.equal(await faceKey('amnus'), 'cu_ranger_amnus', 'in his own look');
    await page.waitForTimeout(2500); await shot('premade_unbound');
    // ---- the second page: the eight Rangers who stayed or came later and the guest, each in their own look, with the moves the owner gave them. The screen fits at four sizes.
    { const fits = () => page.evaluate(() => { const out = [...document.querySelectorAll('.premade-recruit > *, .ten-groups > *, .ten-pager > *, .ten-chip:not(.ten-gap), .studio-footer .btn')].filter(el => { const r = el.getBoundingClientRect(); return r.width && (r.left < -0.5 || r.top < -0.5 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5); }).map(el => el.className);
        const d = document.querySelector('.premade-detail'); return { out, wide: document.documentElement.scrollWidth - innerWidth, tall: document.documentElement.scrollHeight - innerHeight, clipped: d.scrollHeight - d.clientHeight }; });
      assert.deepEqual(await fits(), { out: [], wide: 0, tall: 0, clipped: 0 }, 'page one of the Rangers fits at 390');
      await page.locator('[data-people-page="1"]').click(); await page.waitForFunction(() => document.querySelector('.ten-pager b')?.textContent === '2 / 2');
      assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('.ten-chip[data-recruit] small')].map(e => e.textContent)), ['Vex', 'Yohan', 'Bobo', 'Boggrin', 'Domminus', 'Soren', 'Aradia', 'Aero', 'Velnos Morze']); assert.equal(await page.locator('.ten-chip.ten-gap').count(), 1, 'the grid keeps its shape');
      assert.equal(await page.locator('.premade-detail h2').textContent(), 'Amnus', 'turning the page does not change who is picked'); assert(await page.locator('[data-people-page="1"]').isDisabled());
      const want = { rg_vex: ['Vex', ['MAGE', 'FIRE', 'Crescendo', 'Prince of Hell', 'Shadow Flame', 'Fireball', 'Great Fireball']], yohan: ['Yohan', ['MONSTROSITY', 'BLEED', 'Phases', 'blood hunter', 'Great Axe', 'Blood Wolf', 'Wolf Form']], bobo: ['Bobo', ['FIGHTER', 'FIRE', 'Bonded', 'kobold', 'Bite', 'Hot Breath', 'Dragon Roar']],
        boggrin: ['Boggrin', ['TANK', 'FIRE', 'Manifest', 'Shield Shove', 'Azure Flame']], domminus: ['Domminus', ['MAGE', 'DEATH', 'The Hunger']], soren: ['Soren', ['MAGE', 'LIGHT', 'Son of Cera', 'Black Feather', 'Skyfall']],
        aradia: ['Aradia', ['TANK', 'NATURE', 'Eralos', 'Nectar Bloom']], aero: ['Aero', ['SUMMONER', 'RANGED', 'changeling', 'Pack Volley']], velnos: ['Velnos Morze', ['TACTICIAN', 'WATER', 'Sapphire Reign', 'Seelin', 'Trident Drive']] };
      for (const [id, [name, words]] of Object.entries(want).reverse()) { await page.locator(`[data-recruit="${id}"]`).click(); await page.waitForFunction(n => document.querySelector('.premade-detail h2')?.textContent === n, name);
        const card = await page.locator('.premade-detail').innerText(); for (const word of words) assert(card.includes(word), `${name}'s card says ${word}: ${card}`); assert.equal(await page.locator('.ten-pager b').innerText(), '2 / 2', 'and stays on the second page'); }
      assert.match(await page.locator('.premade-detail').innerText(), /11 \/ 19 · Unbound · LV 5/i);
      await page.waitForFunction(() => [...document.querySelectorAll('.ten-chip[data-recruit] .pxi')].every(e => /^cu_ranger_/.test(e.dataset.px)), null, { timeout: 60000 }); assert.equal(await faceKey('rg_vex'), 'cu_ranger_rg_vex');
      assert.deepEqual(await fits(), { out: [], wide: 0, tall: 0, clipped: 0 }, 'page two fits at 390'); await page.waitForTimeout(2500); await shot('premade_unbound_13');
      if (process.env.SEND) await page.screenshot({ path: path.join(process.env.SEND, 'unbound_thirteen.png') });
      for (const [w, h] of [[320, 568], [667, 375], [1280, 800], [390, 844]]) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(900);
        for (const dir of ['-1', '1']) { await page.locator(`[data-people-page="${dir}"]`).click(); await page.waitForTimeout(300); const f = await fits(); assert.deepEqual([f.out, f.wide, f.tall], [[], 0, 0], `the Rangers' pages fit at ${w}x${h}: ${JSON.stringify(f)}`); assert.equal(await page.locator('.ten-chip:not(.ten-gap)').count(), dir === '-1' ? 10 : 9); }
        if (process.env.SHOTS) await page.screenshot({ path: path.join(process.env.SHOTS, `premade_unbound_13_${w}.png`) }); }
      if (process.env.SEND) { // the three new sprites, large and side by side
        await page.evaluate(() => { const box = document.createElement('div'); box.id = 'three-new'; box.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#f6efdd;display:grid;grid-template-columns:repeat(3,1fr);align-items:center;justify-items:center;padding:20px 6px;font:800 20px Inter,sans-serif;color:#1c1430';
          for (const id of ['rg_vex', 'yohan', 'bobo']) { const chip = document.querySelector(`[data-recruit="${id}"]`), cell = document.createElement('div'); cell.style.cssText = 'display:grid;justify-items:center;gap:150px'; const art = chip.querySelector('.pxi').cloneNode(true); art.style.zoom = '3.4'; art.style.imageRendering = 'pixelated'; const name = document.createElement('b'); name.textContent = chip.querySelector('small').textContent; cell.append(art, name); box.append(cell); } document.body.append(box); });
        await page.waitForTimeout(500); await page.screenshot({ path: path.join(process.env.SEND, 'three_new.png') }); await page.evaluate(() => document.getElementById('three-new').remove()); }
      await page.locator('[data-people-page="-1"]').click(); await page.locator('[data-recruit="amnus"]').click(); await page.waitForFunction(() => document.querySelector('.premade-detail h2')?.textContent === 'Amnus'); }
    await page.locator('#premade-more').click(); await page.waitForSelector('.premade-page'); assert.match((await page.locator('.premade-page').innerText()).toLowerCase(), /unbound · lv 5/); await page.locator('#close-premade-detail').click();
    await page.locator('#go').click(); await page.waitForSelector('#world-host'); await page.waitForFunction(() => window.__AVX && !__AVX.arriving);
    hero = await page.evaluate(() => pmTest.hero()); assert.deepEqual([hero.name, hero.recruitId, hero.trait, hero.level], ['Amnus', 'amnus', 'Bonded', 5]);
    await page.waitForFunction(() => pmTest.hero().key.startsWith('cu_')); s = await page.evaluate(() => JSON.parse(JSON.stringify(pmTest.state())));
    assert.deepEqual(s.recruited, ['amnus']); assert.equal(s.roster.length, 1); assert.deepEqual(s.roster[0].look, await page.evaluate(() => AVData.RECRUITS.amnus.look), 'in his own clothes, hammer and all');
    await page.getByText('Skip', { exact: false }).first().click({ timeout: 3000 }).catch(() => {}); await page.waitForTimeout(1500);
    await page.evaluate(() => pmTest.join('amnus')); await page.waitForFunction(() => /Amnus is free\. That is you/.test(document.body.innerText), null, { timeout: 8000 }); // what the Frozen Gullet does when its scene is over
    s = await page.evaluate(() => JSON.parse(JSON.stringify(pmTest.state()))); assert.deepEqual(s.recruited, ['amnus']); assert.equal(s.roster.filter(c => c.recruitId === 'amnus').length, 1, 'Amnus is not there twice'); assert.equal(s.roster.length, 1);
    await page.evaluate(() => pmTest.join('raiz')); await page.waitForTimeout(800); s = await page.evaluate(() => JSON.parse(JSON.stringify(pmTest.state())));
    assert.deepEqual(s.recruited, ['amnus', 'raiz'], 'another Ranger still joins'); assert.equal(s.roster.length, 2);
    console.log('ok    Unbound shows the eighteen Rangers and the guest on two pages (nine on the second, fitting at 320x568, 667x375, 1280x800 and 390x844); Amnus starts as the hero in his own look and does not join himself');

    // ---- Siegelings also offers its creatures: the cards with an animated sheet, as a second group after the ten people
    await open(); await page.locator('#premade-path').click(); await page.waitForSelector('.world-tile'); await page.locator('[data-preset-uni="anchors"]').click(); await page.waitForSelector('.premade-recruit');
    const offered = await page.evaluate(() => AVEngine.premadeCreatures('anchors').map(c => [c.id, c.n])), stills = await page.evaluate(() => AVSiegelings.stills);
    assert(offered.length >= 17 && offered.every(([id]) => !stills.includes(id)), 'animated Siegelings only'); const pages = Math.ceil(offered.length / 10);
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('.ten-group')].map(b => [b.dataset.tenGroup, b.textContent.trim(), b.classList.contains('on')])), [['people', 'People 10', true], ['creatures', `Siegelings ${offered.length}`, false]]);
    assert.equal(await page.locator('.ten-chip[data-recruit]').count(), 10, 'the ten people first'); assert.equal(await page.locator('.ten-pager').count(), 0);
    await page.locator('[data-ten-group="creatures"]').click(); await page.waitForSelector('.premade-creature');
    const chipIds = () => page.evaluate(() => [...document.querySelectorAll('.ten-chip[data-creature]')].map(b => b.dataset.creature));
    assert.deepEqual(await chipIds(), offered.slice(0, 10).map(x => x[0])); assert.equal(await page.locator('.premade-detail h2').textContent(), offered[0][1]); assert.equal((await page.locator('.ten-pager b').textContent()).trim(), `1 / ${pages}`);
    await page.waitForFunction(() => [...document.querySelectorAll('.ten-chip[data-creature] .pxi')].every(e => /^sg_/.test(e.dataset.px)));
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('.ten-chip[data-creature] .pxi')].map(e => e.dataset.px)), offered.slice(0, 10).map(x => 'sg_' + x[0]), 'each in its own sheet');
    const seen = [...await chipIds()]; for (let i = 1; i < pages; i++) { await page.locator('[data-ten-page="1"]').click(); await page.waitForFunction(n => document.querySelector('.ten-pager b').textContent.trim().startsWith(n + ' /'), i + 1); seen.push(...await chipIds()); assert.equal(await page.locator('.premade-ten > *').count(), 10, 'the grid keeps its ten cells'); }
    assert.deepEqual(seen, offered.map(x => x[0]), 'every animated Siegeling can be reached, and nothing else'); assert(await page.locator('[data-ten-page="1"]').isDisabled());
    while (!(await page.locator('#ten-sg-frostag').count())) await page.locator('[data-ten-page="-1"]').click();
    await page.locator('#ten-sg-frostag').click(); await page.waitForFunction(() => document.querySelector('.premade-detail h2')?.textContent === 'Frostag');
    const frostag = await page.locator('.premade-detail').innerText();
    for (const word of ['MAGE', 'ICE', 'Notch Link', 'Rare Ice Siegeling', 'Frostag Strike', 'Frostag Burst', 'Frostag Flashfreeze', 'Frozen Notch']) assert(frostag.includes(word), `Frostag's card says ${word}: ${frostag}`);
    assert.match(frostag, new RegExp(`${offered.findIndex(x => x[0] === 'frostag') + 1} / ${offered.length} · Siegelings · LV 5`, 'i')); assert.equal(await page.locator('.ten-chip.on').getAttribute('data-creature'), 'frostag');
    { const fit = await page.evaluate(() => { const out = [...document.querySelectorAll('.premade-recruit > *, .ten-groups > *, .ten-pager > *, .ten-chip, .studio-footer .btn')].filter(el => { const r = el.getBoundingClientRect(); return r.left < -0.5 || r.top < -0.5 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5; }).map(el => el.className);
        const d = document.querySelector('.premade-detail'); return { out, wide: document.documentElement.scrollWidth - innerWidth, tall: document.documentElement.scrollHeight - innerHeight, clipped: d.scrollHeight - d.clientHeight }; });
      assert.deepEqual(fit, { out: [], wide: 0, tall: 0, clipped: 0 }, 'the group row, the ten chips and both buttons fit at 390'); }
    await page.waitForTimeout(2500); await shot('siegelings_pick');
    await page.locator('#premade-more').click(); await page.waitForSelector('.premade-page'); { const sheet = (await page.locator('.premade-page').innerText()).toLowerCase(); for (const word of ['frostag', 'siegelings', 'notch link', 'frostag flashfreeze']) assert(sheet.includes(word), `the full sheet says ${word}`); }
    await page.locator('#close-premade-detail').click();
    await page.locator('[data-ten-group="people"]').click(); await page.waitForFunction(() => document.querySelector('.premade-detail h2')?.textContent === 'Squire Bob'); assert.equal(await page.locator('.ten-chip[data-recruit]').count(), 10);
    await page.locator('[data-ten-group="creatures"]').click(); await page.waitForFunction(() => document.querySelector('.premade-detail h2')?.textContent === 'Frostag'); assert.equal(await page.locator('.ten-chip.on').getAttribute('data-creature'), 'frostag', 'the group remembers who was picked');
    console.log(`ok    Siegelings shows a second group with its ${offered.length} animated creatures, ten a page; Frostag has its card's class, element, trait and moves`);
    await page.locator('#go').click(); await page.waitForSelector('#world-host'); await page.waitForFunction(() => window.__AVX && !__AVX.arriving);
    hero = await page.evaluate(() => pmTest.hero()); assert.deepEqual([hero.name, hero.key, hero.recruitId, hero.trait || null, hero.level], ['Frostag', 'sg_frostag', null, null, 5], 'the hero is that Siegeling, in its own sheet');
    s = await page.evaluate(() => JSON.parse(JSON.stringify(pmTest.state()))); assert.deepEqual(s.recruited, [], 'a creature is nobody’s recruit'); assert.equal(s.roster.length, 1);
    { const c = s.roster[0]; assert.deepEqual([c.isHero, c.universe, c.card, c.cls, c.element, c.classTier, c.look || null], [true, 'Siegelings', 'Frostag', 'MAGE', 'ICE', 2, null]); assert.deepEqual(c.gear, { title: 'Starter', arm: 'Stock', pet: 'Chick', talisman: null });
      assert.deepEqual(['basic', 'special', 'ultimate', 'enhancer'].map(slot => c.moves.find(m => m.id === c.equipped[slot]).name), ['Frostag Strike', 'Frostag Burst', 'Frostag Flashfreeze', 'Frozen Notch']); }
    // it walks on the first map in its own sprite
    for (let i = 0; i < 40 && await page.evaluate(() => !!__AVX.dialog); i++) { await page.evaluate(() => __AVX.advanceDialog()); await page.waitForTimeout(250); }
    await page.getByText('Skip', { exact: false }).first().click({ timeout: 2000 }).catch(() => {}); await page.waitForFunction(() => !__AVX.dialog && !__AVX.paused); await page.waitForTimeout(1500);
    const from = await page.evaluate(() => [__AVX.p.x, __AVX.p.y]); assert(await page.evaluate(() => { const a = __AVX; return [[0, 5], [0, 4], [0, 3], [3, 0], [-3, 0], [0, -3]].some(([dx, dy]) => a.walkTo(a.p.x + dx, a.p.y + dy)); }), 'there is somewhere to walk');
    await page.waitForFunction(at => __AVX.p.x !== at[0] || __AVX.p.y !== at[1], from); await page.waitForFunction(() => !__AVX.p.mv && !(__AVX.path && __AVX.path.length), null, { timeout: 20000 }).catch(() => {}); await page.waitForTimeout(600); await shot('siegeling_map');
    assert.notDeepEqual(await page.evaluate(() => [__AVX.p.x, __AVX.p.y]), from, 'it walked'); assert.equal(await page.evaluate(() => pmTest.hero().key), 'sg_frostag');
    // Party and Gear open
    await page.locator('.xmenu').click(); await page.locator('[data-tab="party"]').click(); await page.locator('[data-open-char]').first().click(); await page.waitForSelector('#party-gear');
    { const party = await page.locator('#app').innerText(); for (const word of ['Frostag', 'Siegelings', 'Frostag Strike', 'Frozen Notch']) assert(party.includes(word), `Party says ${word}`); }
    await page.locator('#party-gear').click(); await page.waitForSelector('[data-sub="gear|arms"]'); assert.match(await page.locator('#app').innerText(), /UNIVERSE TRAIT\s+Siegelings/i); await page.locator('[data-sub="gear|arms"]').click(); await page.waitForTimeout(400);
    // a battle: it is on the field in its sheet, and its Basic plays the sheet's attack frames
    await page.evaluate(() => { window.sgFrames = { attack: new Set(), idle: new Set() }; const A = AVSpriteAnim, frame = A.frame; A.frame = function (key, state) { const out = frame.apply(this, arguments); if (key === 'sg_frostag' && sgFrames[state]) sgFrames[state].add(out); return out; }; pmTest.fight(); });
    await page.waitForSelector('[data-act="basic"]:not([disabled])', { timeout: 90000 }); await page.waitForFunction(() => sgFrames.idle.size > 1, null, { timeout: 30000 });
    assert.deepEqual(await page.evaluate(() => { const u = pmBattle.B.units.find(u => u.side === 'party'); return [u.name, u.universe, pmBattle.scene.units.get(u.uid).key]; }), ['Frostag', 'Siegelings', 'sg_frostag']);
    assert(await page.evaluate(() => pmBattle.B.log.some(l => /Frostag.*Siegelings trait/.test(l.text.replace(/<[^>]+>/g, '')))), 'the Siegelings trait is on');
    await page.evaluate(() => pmTest.strike()); await page.waitForFunction(() => sgFrames.attack.size > 0, null, { timeout: 30000 }); await shot('siegeling_battle');
    await page.waitForFunction(() => sgFrames.attack.size > 2 && pmBattle.B.log.some(l => /Frostag Strike/.test(l.text)), null, { timeout: 30000 });
    assert.deepEqual(errors, [], 'no page errors as a creature');
    console.log('ok    Frostag starts as the hero, walks in its own sprite, opens Party and Gear, and strikes with its attack frames');

    // ---- the tile reads Unbound until this device has seen the ending. A finished save sets the record when the title opens; the record alone is enough after that.
    const crypto = require('node:crypto'), kept = fs.readFileSync(path.join(__dirname, 'test_bastion.js'), 'utf8').match(/'([0-9a-f]{64})'/)[1]; // the name is only ever compared by hash
    const told = text => crypto.createHash('sha256').update(text.toLowerCase()).digest('hex') === kept;
    const sixth = async () => { await page.evaluate(() => { window.AVIntro = null; AVPrologue.due = () => false; }); await page.locator('[data-m="new"]').click(); await page.waitForSelector('#premade-path'); await page.locator('#premade-path').click(); await page.waitForSelector('.world-tile');
      return page.evaluate(() => { const b = document.querySelector('[data-preset-uni="unbound"]'); return [b.querySelector('.uni-name b').textContent, b.querySelector('.uni-name small').textContent, document.querySelectorAll('.world-tile').length]; }); };
    const record = () => page.evaluate(() => JSON.parse(localStorage.getItem('animevs_profile_v1') || '{}').unboundNamed === true);
    assert.equal(await record(), false, 'nothing is recorded before the ending');
    await page.evaluate(() => pmTest.won()); await page.goto(URL, { waitUntil: 'load' }); await page.waitForSelector('[data-m="cont"]');
    assert.equal(await record(), true, 'a save that has won the ending sets the device record');
    await page.evaluate(() => { const keep = localStorage.getItem('animevs_profile_v1'); localStorage.clear(); localStorage.setItem('animevsInstallGuideDismissed.v1', '1'); localStorage.setItem('animevs_profile_v1', JSON.stringify({ unboundNamed: JSON.parse(keep).unboundNamed })); });
    await page.goto(URL, { waitUntil: 'load' }); await page.waitForSelector('[data-m="new"]');
    const [name, line, count] = await sixth(); assert.notEqual(name, 'Unbound'); assert(told(name), 'the tile shows the name the ending keeps'); assert.equal(line, 'The Phoenix Rangers'); assert.equal(count, 6);
    await page.waitForFunction(() => [...document.querySelectorAll('[data-preset-uni="unbound"] [data-face] .pxi')].every(e => /^cu_ranger_/.test(e.dataset.px)), null, { timeout: 40000 }).catch(() => {});
    await page.waitForTimeout(700); await shot('premade_worlds6_revealed');
    await page.locator('[data-preset-uni="unbound"]').click(); await page.waitForSelector('.premade-recruit');
    const crumb = (await page.locator('.premade-crumb').innerText()).split(' · ')[0]; assert(told(crumb), 'the hero screen says it too'); assert.doesNotMatch(await page.locator('.premade-detail').innerText(), /unbound/i);
    console.log('ok    once the ending is won on this device, the sixth tile and its hero screen show the world’s own name');
    assert.deepEqual(errors, []); console.log('Premade recruits (browser) passed.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
