const assert = require('node:assert/strict');
const { chromium, devices } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs');
const path = require('node:path');
// The tutorial lives at the end of character select and in the Dojo's Training tab (not on the title screen).
// This test starts it from the Dojo through a small hook, then checks the save is untouched and Back returns to the Dojo.
(async () => {
  const start = () => chromium.launch({headless:true, executablePath: process.env.CHROMIUM_PATH});
  /** Lose the first real fight: the page says what to do, and the first-fight card is there again next time, until a win. */
  const firstLoss = async browser => {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' }), errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1','1'));
    await page.route('**/js/game.js*', async route => {
      const source = fs.readFileSync(path.join(__dirname, '..', 'js', 'game.js'), 'utf8');
      const body = source.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `  window.__first = {
        premade(meter) { S = newState(E.charFromCard(E.findCard('E Rank Jin Woo'), { isHero: true, level: D.PREMADE_LEVEL, gear: { ...STARTER_GEAR } })); Object.assign(S.settings, { cutscenes: 'off', ultMeter: meter }); S.tutorial = true; this.fight(); },
        set(o) { Object.assign(E.byUid(BT.B, BT.B.current), o); renderBattle(); },
        begin(tutorial) { S = newState(E.createCharacter({ name: 'Hero', cls: 'FIGHTER', element: 'PHYSICAL', isHero: true, gear: { ...STARTER_GEAR } })); S.settings.cutscenes = 'off'; S.tutorial = tutorial; this.fight(); },
        fight() { const spec = { type: 'stage', ri: 0, si: 0 }; closeModal(); startBattle(spec, buildEncounter(spec)); },
        end(winner) { clearTimeout(BT.timer); BT.B.winner = winner; BT.B.over = true; endBattle(); },
        state: () => ({ wins: S.wins, losses: S.losses, hurt: S.roster.some(c => c.hp != null) }),
      }; titleScreen();\n})();`);
      if (body === source) throw Error('First-fight hook not installed');
      await route.fulfill({ contentType: 'text/javascript', body });
    });
    await page.goto(process.env.GAME_URL || 'http://127.0.0.1:8765'); await page.waitForFunction(() => window.__first);
    const tip = page.locator('#ah-tip');
    const waiting = page.locator('.ah-deck.waiting');
    await page.evaluate(() => __first.begin(false)); await waiting.waitFor();
    assert.equal(await tip.count() + await page.locator('.tutorial-next').count(), 0, 'No tips for a player who skipped the tutorial');
    await page.evaluate(() => __first.begin(true)); assert.equal(await tip.isVisible(), false, 'Not over the entry banner');
    await tip.getByText(/Pick Basic/).waitFor(); assert.equal(await page.locator('.tutorial-next[data-act="basic"]').count(), 1);
    const box = await tip.boundingBox(); assert.ok(box.height < 40 && box.x >= 0 && box.x + box.width <= 390, `One line: ${JSON.stringify(box)}`);
    if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT });
    await page.locator('.ah-deck.waiting [data-act="basic"]').click(); assert.equal(await tip.isVisible(), false, 'It goes after the first move');
    await page.evaluate(() => __first.end('enemy'));
    await page.locator('#result-lost').getByText(/You’re healed, so try again.*☰ → Flee/).waitFor();
    assert.deepEqual(await page.evaluate(() => __first.state()), { wins: 0, losses: 1, hurt: false }, 'Healed, as the page says');
    await page.evaluate(() => __first.fight()); await tip.waitFor();
    await page.locator('.ah-deck.waiting').waitFor(); await page.evaluate(() => __first.end('party'));
    await page.locator('.results-header').getByText('Victory').waitFor(); assert.equal(await page.locator('#result-lost').count(), 0);
    await page.evaluate(() => __first.fight()); await page.locator('.ah-deck.waiting').waitFor(); assert.equal(await tip.count(), 0, 'Not after a win');
    // A premade has every move: the tip is about the Ultimate, turn by turn, until it is used.
    const outlined = () => page.evaluate(() => [...document.querySelectorAll('.tutorial-next')].map(b => b.dataset.act).join());
    await page.evaluate(() => __first.premade(false)); await tip.getByText(/Ultimate ready!.*80 ST/).waitFor(); // meter off: only stamina
    await page.evaluate(() => __first.premade(true)); await tip.getByText(/Charge your Ultimate.*Focus: \+60%/).waitFor(); assert.equal(await outlined(), '');
    const two = await tip.boundingBox(); assert.ok(two.height < 60 && two.x >= 0 && two.x + two.width <= 390, `Two lines: ${JSON.stringify(two)}`);
    // With enemy cards on, the gap below them is where the fighters stand: the tip lies over the cards instead, on top of them.
    const over = await page.evaluate(() => {
      const hud = document.querySelector('.ahud'), had = hud.classList.contains('foes-off'); hud.classList.remove('foes-off');
      const t = document.querySelector('#ah-tip').getBoundingClientRect(), gap = document.querySelector('.ah-spacer').getBoundingClientRect(), card = document.querySelector('.ah-foes').getBoundingClientRect();
      const z = +getComputedStyle(document.querySelector('.ah-spacer')).zIndex; hud.classList.toggle('foes-off', had);
      return { clear: t.bottom <= gap.top, onCard: t.top < card.bottom, z };
    });
    assert.deepEqual(over, { clear: true, onCard: true, z: 5 });
    if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT.replace('.png', '-premade.png') });
    await page.locator('[data-act="basic"]').click(); await page.waitForFunction(() => document.querySelector('#ah-tip').hidden);
    await page.evaluate(() => __first.set({ stamina: 100 })); await tip.waitFor({ timeout: 60000 }); // the next turn: still teaching
    await page.evaluate(() => __first.set({ focusCount: 1, ult: 62.4, stamina: 90 })); await tip.getByText(/62% charged.*Keep using moves/).waitFor();
    await page.evaluate(() => __first.set({ stamina: 40 })); await tip.getByText(/62% charged.*Blitz/).waitFor(); assert.equal(await outlined(), 'blitz');
    await page.evaluate(() => __first.set({ ult: 100 })); await tip.getByText(/needs 80 ST.*back to 90/).waitFor(); assert.equal(await outlined(), '');
    await page.evaluate(() => __first.set({ stamina: 90 })); await tip.getByText(/Ultimate ready!/).waitFor(); assert.equal(await outlined(), 'ultimate');
    await page.locator('[data-act="ultimate"]').click(); assert.equal(await tip.isVisible(), false); assert.equal(await outlined(), '');
    assert.deepEqual(errors, []); await page.close();
  };
  /** The whole lesson from the Dojo, on both phones. */
  const lessons = async browser => {
    for (const device of ['iPhone 13','iPhone SE']) {
      const page = await browser.newPage({ ...devices[device], reducedMotion: 'reduce' });
      const errors=[];
      page.on('pageerror', error => errors.push(error.message));
      await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1','1'));
      await page.route('**/js/game.js*', async route => {
        const source = fs.readFileSync(path.join(__dirname, '..', 'js', 'game.js'), 'utf8');
        const body = source.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `  window.__dojo = () => { S = newState(E.createCharacter({ name: 'Hero', cls: 'FIGHTER', element: 'FIRE', isHero: true, universe: 'Naruto' })); S.inDojo = true; save(); hub('dojo'); }; window.__world = () => { S.inDojo = false; withWorld(() => enterWorld(true)); }; titleScreen();
    })();`);
        if (body === source) throw Error('Dojo hook not installed');
        await route.fulfill({ contentType: 'text/javascript', body });
      });
      await page.goto(process.env.GAME_URL || 'http://127.0.0.1:8765');
      await page.locator('[data-m="new"]').waitFor();
      assert.equal(await page.locator('[data-m="practice"]').count(), 0, 'Battle Tutorial should not be on the title screen');
      await page.evaluate(() => window.__dojo());
      const save = () => page.evaluate(() => ['animevs_adventure_save_v1','animevs_profile_v1'].map(k=>localStorage.getItem(k)));
      await page.locator('#train-practice').click();   // saves the adventure first, then lends the tutorial fighter
      const before = await save();
      const hint = page.locator('#ah-practice');
      await hint.getByText(/Meet Sakura Haruno/).waitFor();
      // Start in the very moment the entry banner goes: this once started the turns twice, and the lesson could not be won.
      await page.evaluate(() => new Promise(done => {
        const press = () => { document.querySelector('#ah-practice [data-practice-next]').click(); done(); };
        if (!document.querySelector('.battle-entry')) return press();
        new MutationObserver((_, o) => { if (!document.querySelector('.battle-entry')) { o.disconnect(); press(); } }).observe(document.body, { childList: true, subtree: true });
      }));
      await hint.getByText(/Basic: your cheap attack/).waitFor();
      await page.locator('.tutorial-next[data-act="basic"]').waitFor();
      await page.waitForTimeout(600);
      assert.match(await page.locator('#roundtag').textContent(), /R1 · T1$/, 'The first turn is the player’s, and nobody was skipped');
      await page.locator('[data-act=special]').click();
      assert.match(await hint.textContent(), /Lesson 1\/9/);
      for (const action of ['basic','block','focus','enhancer','special','blitz','resolve','summon','ultimate']) {
        if (action === 'focus') {
          await hint.locator('[data-practice-next]').waitFor();
          assert.match(await hint.textContent(), /Your Block cut that hit from [\d,]+ to [\d,]+/);
          // The arena behind the card is drawn to the top (Chromium once left it black here): look at a picture of a strip beside the card.
          await page.waitForTimeout(700);
          const box = await hint.boundingBox(), { width } = page.viewportSize();
          const strip = (await page.screenshot({ clip: { x: width - 5, y: box.y + 20, width: 4, height: box.height } })).toString('base64');
          const dark = await page.evaluate(async src => {
            const img = new Image(); img.src = 'data:image/png;base64,' + src; await img.decode();
            const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
            const d = g.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) n += d[i] + d[i + 1] + d[i + 2] < 12; return n / (d.length / 4);
          }, strip);
          assert.ok(dark < 0.2, `${Math.round(dark * 100)}% of the arena beside the card is black`);
          await hint.locator('[data-practice-next]').click();
          continue;
        }
        await page.locator('.tutorial-next[data-act="'+action+'"]').waitFor();
        // The card names the button to press in the button's own words, and the outline is there to be seen.
        const [asks, move, width] = await page.evaluate(() => { const b = document.querySelector('.tutorial-next'); return [document.querySelector('#ah-practice .press').textContent, b.textContent, parseFloat(getComputedStyle(b).outlineWidth)]; });
        const name = asks.match(/^Press (.+?)(?: \([A-Z][a-z]+\))?\.$/)?.[1];
        assert.ok(name && move.includes(name), `"${asks}" names the outlined button "${move}"`);
        assert.ok(width >= 4, `The outline is ${width}px`);
        if (action === 'special') { // "Tap an icon or number on your card": the card's icon and the strip's speed both answer
          const told = page.locator('#scan-tooltip');
          for (const [at, words] of [['.bp.party .bp-stats [data-term="spd"]', /Speed influences turn order/], ['.bp.party .bp-fx [data-term="status:focus"]', /Focus 1/]]) {
            await page.locator(at).click(); assert.match(await told.textContent(), words, at); await told.locator('[data-scan-close]').click();
          }
        }
        if (action === 'ultimate') { // "Your biggest hit": the numbers on the buttons have to say so too
          const [special, ultimate] = await page.evaluate(() => ['special', 'ultimate'].map(a => +document.querySelector(`#actions [data-act="${a}"]`).getAttribute('aria-label').match(/AP ([\d,]+)/)[1].replace(',', '')));
          assert.ok(ultimate > special * 1.5, `Ultimate ${ultimate}, Special ${special}`);
        }
        // The lesson says "at 50 ST or less, after your first Focus": the button has to agree in every step.
        const [st, focused, open] = await page.evaluate(() => [parseInt(document.querySelector('.ah-fab-st').textContent), !/^Lesson [12]\//.test(document.querySelector('#ah-practice').textContent), !document.querySelector('[data-act="blitz"]').disabled]);
        assert.equal(open, focused && st <= 50, `Blitz at ${st} ST in the ${action} lesson`);
        if (action === 'blitz') {
          const blitz = await page.locator('.tutorial-next[data-act="blitz"]').textContent();
          assert.match(blitz, /ends turn/, 'Blitz says that it ends the turn');
          assert.doesNotMatch(blitz, /keep turn/);
        }
        await page.locator('.tutorial-next[data-act="'+action+'"]').click();
      }
      await page.getByRole('heading',{name:'You won!'}).waitFor();
      assert.deepEqual(await save(),before);
      await page.locator('#practice-finish').click();
      await page.locator('#train-practice').waitFor();
      // The thumbstick's area covers the lower left of the ground: a quick tap there walks, too.
      await page.evaluate(() => window.__world());
      await page.waitForFunction(() => window.__AVX?.v3?.active && !__AVX.dialog && !__AVX.paused, null, { timeout: 90000 });
      await page.waitForTimeout(1500);
      const zone = await page.locator('.xstick').boundingBox();
      await page.touchscreen.tap(zone.x + zone.width * 0.6, zone.y + 20);
      await page.waitForFunction(() => __AVX.path.length || __AVX.p.mv, null, { timeout: 5000 });
      assert.deepEqual(errors,[]);
      await page.close();
    }
  };
  const newGame = async browser => {
    // Desktop, from a new game: the outline survives a mouse on the foe, and only a person ends the talk step.
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1','1'));
    await page.goto(process.env.GAME_URL || 'http://127.0.0.1:8765');
    await page.locator('[data-m="new"]').click();
    for (let i = 0; i < 30 && !await page.locator('#create-path').isVisible(); i++) {
      await page.locator('.intro-skip').click({ timeout: 1000 }).catch(() => {});
      await page.waitForTimeout(500);
    }
    await page.locator('#create-path').click(); await page.locator('#look-class').click();
    while (!await page.locator('#tutorial').count()) await page.locator('#step-next').click();
    assert.match(await page.locator('#tutorial').getAttribute('class'), /primary/, 'A first-time player is pointed at the tutorial');
    await page.locator('#tutorial').click();
    await page.locator('[data-practice-next]').click();
    await page.locator('.tutorial-next[data-act="basic"]').waitFor();
    const redrawn = await page.evaluate(() => {
      const card = [...document.querySelectorAll('.bp[data-uid]')].find(c => /Dummy/.test(c.textContent)), old = document.querySelector('#actions [data-act="basic"]');
      card.dispatchEvent(new PointerEvent('pointerover', { pointerType: 'mouse', bubbles: true }));
      return old !== document.querySelector('#actions [data-act="basic"]');
    });
    assert.ok(redrawn, 'Pointing at the foe redraws the buttons (or this check proves nothing)');
    assert.equal(await page.locator('.tutorial-next[data-act="basic"]').count(), 1, 'The outline stays after pointing at the foe');
    await page.locator('#menubtn').click();
    assert.equal(await page.locator('#auto').isVisible(), false, 'The lesson cannot play itself');
    await page.locator('#flee').click();
    await page.waitForFunction(() => window.AVFilm.run.now?.t > 0, null, { timeout: 90000 }); // the prologue, then the walk into town
    await page.locator('.cine > .xskip').click();
    await page.waitForFunction(() => window.__AVX?.arriving, null, { timeout: 90000 });
    assert.equal(await page.locator('.xtutorial').count() + await page.evaluate(() => +!!__AVX.dialog), 0, 'The lesson waits until the hero has walked in');
    await page.waitForFunction(() => window.__AVX?.dialog, null, { timeout: 90000 });
    // One order at a time: no step while somebody is speaking.
    const banner = () => page.locator('.xtutorial').isVisible();
    assert.equal(await banner(), false, 'The welcome comes first, then step 1');
    const step = () => page.locator('.xtutorial').textContent();
    const readOn = async () => { for (let i = 0; i < 20 && await page.evaluate(() => !!__AVX.dialog); i++) { await page.keyboard.press('Space'); await page.waitForTimeout(250); } };
    await readOn();
    assert.match(await step(), /1 of 3/);
    await page.keyboard.down('ArrowUp');
    await page.waitForFunction(() => /2 of 3/.test(document.querySelector('.xtutorial')?.textContent), null, { timeout: 30000 });
    await page.keyboard.up('ArrowUp');
    assert.match(await step(), /2 of 3/);
    const speak = animal => page.evaluate(a => { const n = __AVX.npcs.find(n => a ? !n.name : n.name === 'Pip'); __AVX.o.onDialogue(n.name); }, animal);
    await speak(true); await page.waitForTimeout(700);
    assert.match(await step(), /2 of 3/, 'A sheep is not a person');
    await speak(false); await page.waitForFunction(() => /Guide/.test(__AVX.dialog?.name)); await readOn();
    await page.waitForFunction(() => /3 of 3/.test(document.querySelector('.xtutorial')?.textContent));
    await page.locator('.xgoal').first().waitFor(); // the step talks about this card, so it has to be there
    if (await page.evaluate(() => !!__AVX.dialog)) await readOn();
    assert.equal(await banner(), true);
    assert.deepEqual(await page.evaluate(() => { // the card goes when somebody speaks, so the words about it go as well
      const x = __AVX, seen = () => [!document.querySelector('.xgoal').hidden, getComputedStyle(document.querySelector('.xtutorial')).visibility === 'visible'], out = [seen()];
      const { goal } = x.o; x.o.goal = () => null; x.updateGoal(); out.push(seen()); x.o.goal = goal; x.updateGoal(); out.push(seen());
      x.say('Guard Holt', ['Wait there.']); x.updateGoal(); out.push(seen()); return out;
    }), [[true, true], [false, false], [true, true], [false, false]]);
    await readOn();
    assert.match(await step(), new RegExp(await page.locator('.xgoal b').textContent()), 'The step names the card');
    // Whatever opens over the world, the step steps aside: panels, the map, the menu's pages and Options.
    for (const [open, shut] of [['wallet', () => __AVX.closeSheet()], ['party', () => __AVX.closeSheet()], ['place', () => __AVX.closeSheet()], ['options', () => __AVX.toggleOptions(false)]]) {
      await page.evaluate(kind => kind === 'options' ? __AVX.toggleOptions(true) : __AVX.openSheet(kind), open);
      assert.equal(await banner(), false, `${open} is open`);
      await page.evaluate(shut); assert.equal(await banner(), true, `${open} is closed`);
    }
    await page.evaluate(() => __AVX.pause(true)); assert.equal(await banner(), false, 'Any window of the game pauses the world'); await page.evaluate(() => __AVX.pause(false));
    // "Click the small map": in a town that is the town's own map, with the way out on it and the tip out of the way.
    if (await page.evaluate(() => !!__AVX.dialog)) await readOn();
    await page.locator('.xmini').click();
    assert.equal(await page.locator('[data-map-mode="local"]').getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('.xmap-goal').isVisible(), true);
    assert.equal(await page.locator('.xtutorial').isVisible(), false, 'The tip does not cover the map');
    await page.locator('.xmap-close').click();
    // A spot nobody can stand on: walk as near as possible, and show a cross when already there.
    const near = await page.evaluate(() => {
      const x = __AVX, inside = []; x.path = [];
      for (let ty = 1; ty < x.map.h - 1; ty++) for (let tx = 1; tx < x.map.w - 1; tx++) if ([[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => x.blocked(tx + a, ty + b, true))) inside.push([tx, ty]);
      const [tx, ty] = inside[0];
      return { straight: x.walkTo(tx, ty), near: x.walkNear(tx, ty), steps: x.path.length };
    });
    assert.deepEqual([near.straight, near.near, near.steps > 0], [false, true, true], 'A tap on a blocked spot walks towards it');
    await page.evaluate(() => { __AVX.path = []; __AVX.showNoWay({ clientX: 200, clientY: 200 }); });
    assert.equal(await page.locator('.xnoway').count(), 1);
    assert.deepEqual(errors, []);
    await page.close();
  };
  // Two lanes with a browser each: the parts share nothing, and one after another they take longer than the preflight allows.
  const lane = async (...parts) => { const browser = await start(); try { for (const part of parts) await part(browser); } finally { await browser.close(); } };
  const failed = (await Promise.allSettled([lane(lessons), lane(newGame, firstLoss)])).find(r => r.status === 'rejected');
  if (failed) throw failed.reason;
  console.log('Training Dummy starts from the Dojo, teaches all nine steps, and leaves both save records alone on iPhone 13 and SE; the outline, talk step and goal card hold on desktop.');
})().catch(error => { console.error(error); process.exitCode=1; });
