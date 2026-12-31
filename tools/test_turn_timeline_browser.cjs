#!/usr/bin/env node
// Serve the repo with python3 -m http.server 8765 first.
// The turn timeline is on screen in every layout and under both turn rules, matches the engine's forecast, never cuts a
// face in half, and a tap on a face scans or targets that fighter. TIMELINE_SHOTS=<folder> saves screenshots.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const url = process.env.GAME_URL || 'http://127.0.0.1:8765', shots = process.env.TIMELINE_SHOTS;
const sizes = { iphone: [390, 844], small: [375, 667], sideways: [844, 390], smallSideways: [667, 375], tablet: [820, 1180], desktop: [1440, 900] };
const source = fs.readFileSync(path.join(__dirname, '../js/game.js'), 'utf8');
const body = source.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `  window.timelineFight = rule => {
    E.seed(3);
    S = newState(E.createCharacter({ name: 'Aiko', cls: 'ASSASSIN', element: 'WIND', level: 8, isHero: true }));
    for (const [name, cls, element] of [['Brakk', 'TANK', 'EARTH'], ['Mira', 'MAGE', 'FIRE']]) { const c = E.createCharacter({ name, cls, element, level: 8 }); S.roster.push(c); S.party.push(c.id); }
    Object.assign(S.settings, { cutscenes: 'off', speed: 4, turnOrder: rule });
    const kind = D.REGIONS[1].enemies, foes = [kind[0], kind[0], kind[1]].map(k => E.makeEnemy(k, 8, { hpMult: 6 }));
    startBattle({ type: 'questFight', biome: 'forest' }, { title: 'Timeline test', level: 8, enemies: foes });
  };
  window.timelineState = () => ({ waiting: !!BT?.waiting, turn: BT?.B.turn, current: BT?.B.current, rows: E.turnTimeline(BT.B, D.TURN_TIMELINE.turns), inspect: BT?.inspectUid, pending: BT?.pending,
    hp: Object.fromEntries(BT.B.units.map(u => [u.uid, u.hp])) });
  window.timelineStun = () => { const foe = BT.B.units.find(u => u.side === 'enemy'); foe.stunned = true; renderBattle(); return foe.uid; };
  })();`);
assert.notEqual(body, source);
async function run(browser, [name, [width, height]], rule) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: shots ? 2 : 1, hasTouch: width < 1000, reducedMotion: 'reduce' }), at = `${name} ${rule}`, errors = [];
  page.setDefaultTimeout(45000);
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
  await page.route('**/js/game.js*', route => route.fulfill({ contentType: 'text/javascript', body }));
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.timelineFight);
  await page.evaluate(r => timelineFight(r), rule);
  const ready = () => page.waitForFunction(() => timelineState().waiting);
  const read = () => page.evaluate(() => {
    const el = document.querySelector('#ah-turns'), box = el.getBoundingClientRect();
    const faces = [...el.querySelectorAll('.ah-turn')].map(b => { const r = b.getBoundingClientRect(); return { uid: b.dataset.turnUid, left: r.left, right: r.right, top: r.top, bottom: r.bottom, charge: !!b.parentElement.querySelector('.ah-turn-charge') }; });
    const hit = (r, q) => [...document.querySelectorAll(q)].filter(x => x.offsetHeight).some(x => { const o = x.getBoundingClientRect(); return r.left < o.right - 1 && r.right > o.left + 1 && r.top < o.bottom - 1 && r.bottom > o.top + 1; });
    return { box: { left: box.left, right: box.right, top: box.top, bottom: box.bottom }, all: faces, seen: faces.filter(f => f.top < box.bottom), cut: faces.filter(f => f.top < box.bottom && (f.bottom > box.bottom || f.right > box.right + 1)).length, covers: hit(box, '.ah-title > *, .ahud .bp, .ah-move') };
  });
  await ready();
  let row = await read(), state = await page.evaluate(() => timelineState());
  assert.deepEqual(row.all.map(f => f.uid), [state.current, ...state.rows.map(r => r.uid)], `${at}: current fighter, then the forecast`);
  assert.ok(row.seen.length >= 7, `${at}: only ${row.seen.length} faces fit`);
  assert.equal(row.cut, 0, `${at}: a face is cut`);
  assert.equal(row.covers, false, `${at}: covers other HUD parts`);
  assert.equal(row.all.some(f => f.charge), rule === 'track', `${at}: track bars only in a Speed race`);
  if (shots) await page.screenshot({ path: path.join(shots, `${name}-${rule}.png`) });
  // A tap scans that fighter and marks each of its turns; another tap closes it.
  const face = page.locator('#ah-turns .ah-turn').nth(1), uid = await face.getAttribute('data-turn-uid');
  await face.click();
  assert.equal((await page.evaluate(() => timelineState())).inspect, uid);
  assert.deepEqual([...new Set(await page.locator('#ah-turns .scanned').evaluateAll(a => a.map(x => x.dataset.turnUid)))], [uid]);
  await face.click();
  assert.equal((await page.evaluate(() => timelineState())).inspect, null);
  const stunned = await page.evaluate(() => timelineStun());
  assert.equal(await page.locator(`[data-turn-uid="${stunned}"].skip`).count(), 1, `${at}: one lost turn is marked`);
  // While targeting, the row marks the choices and a tap attacks that fighter.
  await page.locator('#actions [data-act="basic"]').click();
  state = await page.evaluate(() => timelineState());
  if (state.pending) {
    const target = page.locator('#ah-turns .ah-turn.targetable').first(), foe = await target.getAttribute('data-turn-uid');
    if (shots && name === 'iphone') await page.screenshot({ path: path.join(shots, `${name}-${rule}-target.png`) });
    await target.click();
    assert.equal((await page.evaluate(() => timelineState())).pending, null, `${at}: ${foe} was targeted`);
  }
  await page.waitForFunction(t => timelineState().waiting && timelineState().turn > t, state.turn);
  row = await read(); state = await page.evaluate(() => timelineState());
  assert.deepEqual(row.all.map(f => f.uid), [state.current, ...state.rows.map(r => r.uid)], `${at}: moves on with the fight`);
  // Turning the phone moves the row to its other home.
  if (name === 'iphone') { await page.setViewportSize({ width: height, height: width }); await page.waitForTimeout(300); assert.ok(await page.locator('.ah-bottom > #ah-turns .ah-turn').count()); assert.equal((await read()).cut, 0); }
  assert.deepEqual(errors, [], at);
  await page.close();
}
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH });
  try {
    const jobs = Object.entries(sizes).flatMap(size => ['track', 'rounds'].map(rule => [size, rule]));
    const work = async () => { for (let job; (job = jobs.shift());) await run(browser, ...job); };
    await Promise.all([work(), work(), work()]);
    console.log(`Turn timeline: ${Object.keys(sizes).length} screen sizes under both turn rules.`);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
