#!/usr/bin/env node
/**
 * The sprite builder on a phone: the fighter keeps the screen, Next walks through every part, pictures and arrows pick, the headwear, hair, robes and two-weapon sets can be picked and drawn,
 * a hat trims the hair above it, and a two-weapon fighter strikes once more than the same fighter with one. Every weapon offers a
 * second way to fight (the Style row), and the new weapons (spear, trident, spell book, sword & pistol, axe, twin axes) can be picked and drawn.
 *
 *   python3 -m http.server 8765 &   node tools/test_sprite_builder_browser.cjs
 */
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs'), path = require('node:path');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765';

(async () => {
  const browser = await chromium.launch({ headless: true });
  const problems = [];
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    page.on('pageerror', e => problems.push('page error: ' + e.message));
    page.on('response', r => { if (r.status() >= 400 && /lpc/.test(r.url())) problems.push(`${r.status()} ${r.url()}`); });
    await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => { window.AVIntro = null; });
    await page.locator('[data-m="new"]').click();
    await page.locator('#create-path').click();
    await page.locator('#look-custom').click();
    await page.waitForSelector('.sprite-builder');
    const out = path.join(__dirname, '..', 'output'); fs.mkdirSync(out, { recursive: true });
    const drawn = async label => {
      await page.waitForTimeout(120);
      await page.waitForFunction(() => document.getElementById('sb-busy').hidden, null, { timeout: 8000 }).catch(() => problems.push(`${label}: never finished building`));
      await page.waitForTimeout(120);
      if (!await page.evaluate(() => { const c = document.getElementById('sb-canvas'); return c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some(v => v); })) problems.push(`${label}: nothing drawn`);
      await page.screenshot({ path: path.join(out, `sprite-builder-${label}.png`) });
    };
    const selected = sel => page.locator(sel).evaluate(b => b.classList.contains('sel')).catch(() => false);

    // no whole outfits to pick; single pieces put on a part with its colour, and only the piece is marked
    if (await page.locator('[data-preset]').count()) problems.push('whole outfits are offered');
    // every size: the fighter has the most room, nothing runs off the screen, and that holds for every part
    for (const [w, h, share] of [[390, 844, 0.48], [360, 640, 0.4], [320, 568, 0.34], [844, 390, 0.7], [568, 320, 0.7], [1280, 800, 0.8], [390, 844, 0.48]]) {
      await page.setViewportSize({ width: w, height: h });
      for (const tab of ['hair', 'cape', 'weapon', 'body']) {
        await page.locator(`[data-tab="${tab}"]`).click();
        const bad = await page.evaluate(share => {
          const box = q => document.querySelector(q).getBoundingClientRect(), out = [], stage = box('.sb-stage').height / innerHeight;
          if (stage < share) out.push(`the stage is only ${Math.round(stage * 100)}% tall`);
          for (const e of document.querySelectorAll('.sb-stage, .sb-tabbtn, .sb-tab, .sb-arrow, #sb-extras, .sb-foot .btn:not([hidden])')) { const r = e.getBoundingClientRect(); if (r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || r.left < -1) out.push(`${e.id || e.className} runs off the screen`); }
          if (box('.sb-tab').bottom > box('.sb-foot').top + 1) out.push('the options run under the buttons');
          const s = box('#mute-chip'), t = box('.sb-tabbtn:last-child'); if (s.left < t.right && s.bottom > t.top && s.top < t.bottom) out.push('the sound button covers a step');
          return out;
        }, share);
        problems.push(...bad.map(b => `${w}x${h} ${tab}: ${b}`));
      }
    }
    // Next names the part it opens and visits all of them; only the last step turns it into the way out
    const parts = await page.locator('[data-tab]').evaluateAll(l => l.map(b => [b.dataset.tab, b.title]));
    for (let i = 0; i < parts.length - 1; i++) {
      const says = await page.locator('#sb-next').textContent();
      if (!says.includes(parts[i + 1][1])) problems.push(`Next says "${says}" before ${parts[i + 1][1]}`);
      await page.locator('#sb-next').click();
      if (!await selected(`[data-tab="${parts[i + 1][0]}"]`)) problems.push(`Next did not open ${parts[i + 1][1]}`);
    }
    if (await page.locator('#sb-next').isVisible() || !/Use this sprite/.test(await page.locator('#sb-done').textContent())) problems.push('the last step does not offer to use the sprite');
    await page.locator('#sb-prev').click();
    if (!await selected('[data-tab="feet"]') || !/Finish/.test(await page.locator('#sb-done').textContent())) problems.push('Previous did not go back a part');
    // the arrows step through the options, and every picture that is in view has been drawn
    await page.locator('[data-tab="headwear"]').click();
    await page.locator('.sb-thumb[data-val="barbuta"]').click();
    await page.locator('#sb-more').click(); await page.locator('#sb-more').click();
    if (await page.locator('#sb-label').textContent() !== 'Pirate hat' || !await selected('.sb-thumb[data-val="pirate"]')) problems.push('the arrow does not step to the next option');
    await page.waitForTimeout(900);
    const blank = await page.evaluate(() => { const s = document.getElementById('sb-strip').getBoundingClientRect(); return [...document.querySelectorAll('.sb-thumb')].filter(b => { const r = b.getBoundingClientRect(), c = b.querySelector('canvas'); return r.right > s.left && r.left < s.right && !c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some(v => v); }).map(b => b.textContent); });
    if (blank.length) problems.push(`no picture for ${blank}`);
    const at = await page.locator('.sb-thumb.sel').boundingBox(); if (at.x < 0 || at.x + at.width > 390) problems.push('the picked option is out of view');
    for (const [part, list] of Object.entries(await page.evaluate(() => AVLpcKit.pieces))) {
      await page.locator(`[data-tab="${part}"]`).click();
      for (const [i, p] of list.entries()) {
        await page.locator(`[data-piece="${part}:${i}"]`).click();
        if (!await selected(`[data-piece="${part}:${i}"]`) || await selected(`[data-part="${part}"][data-val="${p.of}"]`)) problems.push(`${p.label} is not the one marked`);
        if (!await selected(`[data-color="${part}"][data-val="${p.color}"]`)) problems.push(`${p.label} does not start ${p.color}`);
      }
      await drawn(`pieces-${part}`);
    }
    for (const [tab, part, val, tint] of [['headwear', 'headwear', 'straw', 'red'], ['headwear', 'headwear', 'ninjaband', 'navy'], ['hair', 'hair', 'superspikes'], ['torso', 'torso', 'robe', 'black'], ['cape', 'cape', 'tattered', 'black'], ['weapon', 'weapon', 'knight', 'blue'], ['weapon', 'weapon', 'pistol'], ['weapon', 'weapon', 'dualpistol'], ['weapon', 'weapon', 'spear'], ['weapon', 'weapon', 'trident'], ['weapon', 'weapon', 'tome', 'purple'], ['weapon', 'weapon', 'gunsword'], ['weapon', 'weapon', 'axe'], ['weapon', 'weapon', 'dualaxe'], ['weapon', 'weapon', 'dualkatana']]) {
      await page.locator(`[data-tab="${tab}"]`).click();
      await page.locator(`[data-part="${part}"][data-val="${val}"]`).click();
      await drawn(`${part}-${val}`);
      if (!await selected(`[data-part="${part}"][data-val="${val}"]`)) problems.push(`${val} is not marked as picked`);
      if (tint && !await selected(`[data-color="${part}"][data-val="${tint}"]`)) problems.push(`${val} did not start in ${tint}`);
      if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) problems.push(`${tab}: the page scrolls sideways`);
    }
    // the grip is offered for two weapons only, and changes the attack
    if (!await selected('[data-part="grip"][data-val="open"]')) problems.push('two weapons do not start front and back');
    await page.locator('[data-part="grip"][data-val="forward"]').click();
    await page.locator('[data-anim="attack"]').click();
    await drawn('grip-forward');
    if (!await selected('[data-part="grip"][data-val="forward"]')) problems.push('the forward grip is not marked as picked');
    // a single weapon fights its own way first, and offers a second (owner: an alternate wielding style for all weapons)
    for (const [w, alt] of [['katana', 'reverse'], ['staff', 'twirl'], ['bow', 'rapid'], ['none', 'kick'], ['tome', 'command'], ['gunsword', 'shootcut']]) {
      await page.locator(`[data-part="weapon"][data-val="${w}"]`).click();
      const first = w === 'gunsword' ? 'cutshoot' : 'main';
      if (!await selected(`[data-part="grip"][data-val="${first}"]`)) problems.push(`${w} does not start its own way`);
      await page.locator(`[data-part="grip"][data-val="${alt}"]`).click();
      await drawn(`style-${w}-${alt}`);
      if (!await selected(`[data-part="grip"][data-val="${alt}"]`)) problems.push(`${w}: ${alt} is not marked as picked`);
    }
    await page.locator('[data-part="weapon"][data-val="dualkatana"]').click();

    const r = await page.evaluate(async () => {
      const CU = AVLpcCustom, D = AVLpcKit.defaults;
      // hair above a straw hat: an afro stands taller than the hat, so the topmost pixel must be the hat's own
      const top = async look => {
        const { canvas, record } = await CU.compose({ ...D, ...look }), c = record.clips.idle.right, d = canvas.getContext('2d').getImageData(0, c.y, c.f, c.f).data;
        const pad = (c.f - 64) / 2;
        for (let y = 0; y < c.f; y++) for (let x = pad + 20; x < pad + 40; x++) if (d[(y * c.f + x) * 4 + 3] > 200) return y - pad;
      };
      const hits = {};
      for (const w of ['katana', 'dualkatana']) { const key = await CU.register('t_' + w, { ...D, weapon: w }, { cls: 'SWORDSMAN' }); hits[w] = AVAttackStyle.of(key, 'PHYSICAL', 'basic', 'SWORDSMAN'); }
      // the forward grip whirls: one clip that turns the body, unless a single weapon is held
      const styleOf = async (id, look) => AVAttackStyle.of(await CU.register(id, { ...D, ...look }, { cls: 'SWORDSMAN' }), 'PHYSICAL', 'basic', 'SWORDSMAN');
      const spin = await styleOf('t_spin', { weapon: 'dualkatana', grip: 'forward' }), solo = await styleOf('t_solo', { weapon: 'katana', grip: 'forward' });
      const grip = [spin.move, spin.spins, spin.swings, solo.spins, hits.dualkatana.spins, CU.normalize({ grip: 'nope' }).grip].join();
      const fists = AVAttackStyle.of(await CU.register('t_none', { ...D, weapon: 'none' }, { cls: 'FIGHTER' }), 'PHYSICAL', 'basic', 'FIGHTER').weapon;
      const knight = await CU.register('t_knight', { ...D, weapon: 'knight' }, { cls: 'FIGHTER' });
      return { grip, fists, bald: await top({ hair: 'none', headwear: 'straw', weapon: 'dagger' }), afro: await top({ hair: 'afro', headwear: 'straw', weapon: 'dagger' }), one: hits.katana.hits, two: hits.dualkatana.hits, swings: hits.dualkatana.swings, held: hits.dualkatana.weapon, shield: AVAttackStyle.shieldOf(knight),
        old: CU.normalize({ headwear: 'hood', weapon: 'katana', hair: 'gone' }) };
    });
    if (r.bald !== r.afro) problems.push(`hair pokes through the straw hat (top ${r.afro}, hat ${r.bald})`);
    if (r.two !== r.one + 1 || r.swings !== r.one || r.held !== 'katana') problems.push(`twin katanas: ${r.held}, ${r.two} strikes (one katana: ${r.one})`);
    if (r.grip !== 'whirl,true,1,false,false,main') problems.push(`grips: ${r.grip}`);
    if (r.fists !== 'hands') problems.push(`bare fists fight with ${r.fists}`);
    if (r.shield !== 'heater') problems.push(`the knight's shield is ${r.shield}`);
    if (r.old.headwear !== 'hood' || r.old.weapon !== 'katana' || r.old.hair !== 'spiked') problems.push('an older saved look changed');
    // a GUN move puts the weapon away: every look has an empty-handed 'gun' row (the shoot motion without weapon layers),
    // the same pixels whatever the weapon; two weapons draw two pistols
    const gun = await page.evaluate(async () => {
      const CU = AVLpcCustom, D = AVLpcKit.defaults, rows = {};
      for (const w of ['none', 'longsword', 'bow', 'dualkatana']) {
        const { canvas, record } = await CU.compose({ ...D, weapon: w }), c = record.clips.gun && record.clips.gun.right;
        rows[w] = c ? { n: c.n, px: Array.from(canvas.getContext('2d').getImageData(0, c.y, c.n * c.f, c.f).data).join() } : null;
      }
      const solo = AVAttackStyle.of(await CU.register('t_gun1', { ...D, weapon: 'katana' }, { cls: 'RANGER' }), 'GUN', 'special', 'RANGER');
      const duo = AVAttackStyle.of(await CU.register('t_gun2', { ...D, weapon: 'dualkatana' }, { cls: 'RANGER' }), 'GUN', 'special', 'RANGER');
      const pose = AVAttackStyle.gunPose(AVLpcData.sheets[AVLpc.resolve('cu_t_gun2')], 2, 0.5);
      // the drawn pistols among the weapons: a pistol fires its own bullet; twin pistols draw two for GUN moves, with no grip choice
      const pk = await CU.register('t_pistol', { ...D, weapon: 'pistol' }, { cls: 'RANGER' }), tk = await CU.register('t_twin', { ...D, weapon: 'dualpistol' }, { cls: 'RANGER' });
      const shot = AVAttackStyle.of(pk, 'RANGED', 'basic', 'RANGER'), twin = AVAttackStyle.of(tk, 'GUN', 'special', 'RANGER'), solo2 = AVAttackStyle.of(pk, 'GUN', 'special', 'RANGER');
      // a GUN move by a fighter holding pistols plays its own attack (no pistol drawn, nothing put away), the bullet leaving
      // on the shot frame: the Pistol's single shot, the last of Twin pistols' four
      const sheetOf = k => AVLpcData.sheets[AVLpc.resolve(k)], shotAt = (st, k) => Math.floor(st.release * sheetOf(k).clips.attack.right.n);
      const pistols = [shot.weapon, shot.projectile && shot.projectile.kind, solo2.clip, solo2.prop, solo2.holster, twin.clip, twin.prop, shotAt(solo2, pk), shotAt(twin, tk), sheetOf(pk).clips.attack.anim, sheetOf(tk).clips.attack.anim, !!sheetOf(tk).dual, AVLpcKit.options.weapon.filter(o => o.style === 'pistol').map(o => o.label).join('/')].join();
      return { pistols, n: Object.values(rows).map(r => r && r.n).join(), same: Object.values(rows).every(r => r && r.px === rows.none.px), solo: [solo.guns, solo.shots, solo.holster].join(), duo: [duo.guns, duo.shots, duo.holster].join(), pose: pose && pose.clip };
    });
    if (gun.n !== '13,13,13,13') problems.push(`gun rows: ${gun.n}`);
    if (gun.pistols !== 'pistol,bullet,attack,,false,attack,,7,9,shoot_pistol,shoot_twin,true,Pistol/Twin pistols') problems.push(`pistols: ${gun.pistols}`);
    if (!gun.same) problems.push('a weapon shows in the empty-handed gun row');
    // the new weapons fight as their family does: a spear and trident thrust and are thrown, the book casts, the sword & pistol
    // shoots its own pistol at the end of its combo; boxing and kicks are their own attacks
    const fresh = await page.evaluate(async () => {
      const CU = AVLpcCustom, D = AVLpcKit.defaults, reg = (id, look, cls) => CU.register(id, { ...D, ...look }, { cls });
      const sheetOf = k => AVLpcData.sheets[AVLpc.resolve(k)];
      const sp = await reg('t_spear', { weapon: 'spear' }, 'FIGHTER'), tm = await reg('t_tome', { weapon: 'tome' }, 'MAGE'), gs = await reg('t_gs', { weapon: 'gunsword' }, 'FIGHTER');
      const box = await reg('t_box', { weapon: 'none' }, 'FIGHTER'), kick = await reg('t_kick', { weapon: 'none', grip: 'kick' }, 'FIGHTER'), rapid = await reg('t_rapid', { weapon: 'pistol', grip: 'rapid' }, 'RANGER');
      const thrown = AVAttackStyle.of(sp, 'RANGED', 'basic', 'FIGHTER'), cast = AVAttackStyle.of(tm, 'FIRE', 'basic', 'MAGE'), shot = AVAttackStyle.of(gs, 'GUN', 'basic', 'FIGHTER'), fast = AVAttackStyle.of(rapid, 'RANGED', 'basic', 'RANGER');
      return [thrown.projectile && thrown.projectile.kind, cast.clip, shot.clip, shot.prop, shot.projectile && shot.projectile.kind, Math.floor(shot.release * sheetOf(gs).clips.attack.right.n),
        sheetOf(box).clips.attack.anim, sheetOf(kick).clips.attack.anim, sheetOf(rapid).clips.attack.right.n, Math.floor(fast.release * sheetOf(rapid).clips.attack.right.n)].join();
    });
    if (fresh !== 'spear,cast,attack,,bullet,8,box,kick,14,10') problems.push(`new weapons and styles: ${fresh}`);
    if (gun.solo !== '1,2,true' || gun.duo !== '2,4,true' || gun.pose !== 'gun') problems.push(`gun attacks: one weapon ${gun.solo}, two ${gun.duo}, pose ${gun.pose}`);
    // builds and heights reshape the fighter with everything on, and an average one is drawn exactly as before
    const fig = await page.evaluate(async () => {
      const CU = AVLpcCustom, base = { ...AVLpcKit.defaults, weapon: 'none' }, out = {};
      const box = async more => { const { canvas, record } = await CU.compose({ ...base, ...more }), c = record.clips.idle.right, d = canvas.getContext('2d').getImageData(0, c.y, c.f, c.f).data; let l = c.f, r = 0, t = c.f, b = 0; const wide = new Set();
        for (let i = 3; i < d.length; i += 4) if (d[i]) { const x = (i >> 2) % c.f, y = Math.floor((i >> 2) / c.f); t = Math.min(t, y); b = Math.max(b, y); if (y - c.feet > -22 && y - c.feet < -12) { l = Math.min(l, x); r = Math.max(r, x); } }
        return { w: r - l, h: b - t, soles: b - c.feet, f: c.f }; };
      for (const b of AVLpcKit.builds) out[b.id] = await box({ build: b.id }); for (const h of AVLpcKit.heights) out['h-' + h.id] = await box({ height: h.id });
      out.old = CU.normalize({ body: 'male', hair: 'bob' });
      // no weapon, hat or limb may touch the edge of its frame, whatever the figure
      out.cut = []; for (const [build, height, weapon, grip] of [['hulking', 'giant', 'longsword'], ['round', 'tiny', 'scythe'], ['chubby', 'short', 'dualkatana', 'forward'], ['buff', 'giant', 'none']]) {
        const { canvas, record } = await CU.compose({ ...base, build, height, weapon, grip, headwear: 'wizard' }); if (!AVLpcKit.options.weapon.some(o => o.id === weapon)) out.cut.push('no ' + weapon);
        const c = record.clips.move.right, d = canvas.getContext('2d').getImageData(0, c.y, c.f * c.n, c.f).data; for (let i = 0; i < c.n; i++) for (let k = 0; k < c.f; k++) if (d[(i * c.f + k) * 4 + 3]) { out.cut.push(`${build} ${height} ${weapon}`); i = c.n; break; }
      }
      return out;
    });
    if (!(fig.lean.w < fig.average.w && fig.average.w < fig.chubby.w && fig.buff.w > fig.average.w && fig.round.w > fig.chubby.w)) problems.push('builds: ' + JSON.stringify(fig));
    if (!['tiny', 'short', 'average', 'tall', 'giant'].every((h, i, l) => !i || fig['h-' + h].h > fig['h-' + l[i - 1]].h)) problems.push('heights: ' + JSON.stringify(fig));
    if (Object.values(fig).some(v => v.soles !== undefined && v.soles !== fig.average.soles)) problems.push('a figure does not stand on the ground');
    if (fig.average.f !== 64 || fig.old.build !== 'average' || fig.old.height !== 'average') problems.push('older looks changed figure');
    if (fig.cut.length) problems.push('cut off: ' + fig.cut);
    // picking them: a build with its shape, a height, and a zombie's skin that goes away with the zombie
    await page.locator('[data-tab="body"]').click(); await page.locator('.sb-thumb[data-build="buff"][data-val="female"]').click();
    if (await page.locator('#sb-label').textContent() !== 'Buff B') problems.push('Buff B was not picked');
    await page.locator('.sb-swatch[data-color="skin"][data-val="brown"]').click(); await drawn('buff');
    await page.locator('[data-tab="height"]').click(); await page.locator('.sb-thumb[data-val="giant"]').click(); await page.waitForTimeout(700); await drawn('giant');
    await page.locator('[data-tab="head"]').click(); await page.locator('.sb-thumb[data-val="zombie"]').click(); await page.locator('.sb-thumb[data-val="robot"]').click(); await page.waitForTimeout(900); await drawn('robot');
    if (!await selected('.sb-thumb[data-val="robot"]')) problems.push('the robot was not picked');
    await page.locator('.sb-thumb[data-val="elf"]').click(); await page.locator('[data-tab="body"]').click();
    if (!await selected('.sb-swatch[data-color="skin"][data-val="brown"]')) problems.push('the skin colour did not come back after the robot');
    // and it carries into the class studio
    await page.locator('#sb-done').click();
    await page.waitForSelector('.custom-studio', { timeout: 8000 }).catch(() => problems.push('Finish did not open the studio'));
  } finally { await browser.close(); }
  console.log(problems.length ? 'FAIL\n' + problems.join('\n') : 'sprite builder checks passed');
  process.exit(problems.length ? 1 : 0);
})();
