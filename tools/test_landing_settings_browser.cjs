#!/usr/bin/env node
// Serve the game on port 8765. Exercise the real title scene and Settings controls.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium, devices} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const url = process.env.GAME_URL || 'http://127.0.0.1:8765';
const out = 'output/landing-settings';
const keys = ['auto','showFoeCards','speed','sound','dialogueBeeps','dialogueCamera','effects','cutscenes','graphics'];

async function installFixture(page) {
  await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1','1'));
  await page.route('**/js/game.js*', route => {
    const src = fs.readFileSync(path.join(__dirname,'../js/game.js'),'utf8');
    const body = src
      .replace('    const timer = setInterval(tick, 200);', `    const timer = setInterval(tick, 200);
      window.pinTitleShot = () => {
        clearInterval(timer);
        const guild = ex.map.buildings.find(b => b.type === 'guild');
        ex.load(ex.map.id, guild.door.x, guild.door.y + 1, 'up', true);
        cap(ex.map.name, 'Shopping at the Guild Hall');
        return !!ex.v3;
      };
      window.titleCameraPose = () => {
        const v = ex.v3, target = v.leaderTarget(), pose = v.viewPose('centered',target);
        return {aspect:v.camera.aspect, delta:pose.pos.clone().sub(target).toArray(), anchorZ:target.z-ex.p.py, fov:pose.fov};
      };
      window.titleCameraActor = () => {
        const v = ex.v3;
        const point = new THREE.Vector3(ex.p.px + .5,.85,ex.p.py + .5).project(v.camera);
        return {x:point.x,y:point.y};
      };`)
      .replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `  window.titleQa = {
        settings: () => { fighterStartScreen(); },
        seedSave: () => { S = newState(E.createCharacter({name:'Camera QA',cls:'FIGHTER',element:'PHYSICAL',isHero:true})); save(); },
        saved: () => load()?.settings,
        landing: titleScreen,
      }; titleScreen();
      })();`);
    assert.notEqual(body,src);
    return route.fulfill({contentType:'text/javascript',body});
  });
}
async function checkSettingsLayout(page) {
  const issues = await page.locator('.settings-shell').evaluate(root => {
    const box = root.getBoundingClientRect(), bad = [];
    const overlaps = (a,b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
    const mute = document.querySelector('#global-mute:not([hidden]), #mute-chip:not([hidden])')?.getBoundingClientRect();
    for (const e of root.querySelectorAll('select,button')) {
      const r = e.getBoundingClientRect();
      if (r.left < 0 || r.top < 0 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || r.height < 35) bad.push(e.dataset.setting || e.id);
      if (mute && mute.height && overlaps(r,mute)) bad.push('overlaps mute: '+(e.dataset.setting || e.id));
      if (e.tagName==='SELECT') {
        const css = getComputedStyle(e), measure = document.createElement('canvas').getContext('2d');
        measure.font = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
        if ([...e.options].some(o=>measure.measureText(o.text).width > e.clientWidth - parseFloat(css.paddingLeft) - 21)) bad.push('clipped option: '+e.dataset.setting);
      }
    }
    if (root.scrollHeight > box.height + 1 || document.scrollingElement.scrollHeight > innerHeight + 1) bad.push('vertical scroll');
    if (root.scrollWidth > innerWidth + 1) bad.push('horizontal scroll');
    return bad;
  });
  assert.deepEqual(issues, []);
  assert.deepEqual(await page.locator('.settings-grid select').evaluateAll(els => els.map(e=>e.dataset.setting)),keys);
  assert.equal(await page.locator('.setting-tile').count(),11);
}
(async () => {
 const browser = await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH,
   args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 fs.mkdirSync(out,{recursive:true});
 try {
  for (const model of ['iPhone 13','iPhone SE']) {
    const page = await browser.newPage({...devices[model],deviceScaleFactor:1});
    const errors = [];
    page.on('pageerror',e=>errors.push(e.message));
    const p = page.viewportSize(), wide = {width:p.height,height:p.width};
    const cdp = await page.context().newCDPSession(page);
    const insets = landscape => cdp.send('Emulation.setSafeAreaInsetsOverride',{insets: landscape
      ? {top:0,right:47,bottom:21,left:47} : {top:47,right:0,bottom:34,left:0}});
    await insets(true); await page.setViewportSize(wide);
    await installFixture(page);
    await page.goto(url,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>typeof pinTitleShot==='function');
    assert.equal(await page.evaluate(()=>{titleQa.seedSave();titleQa.landing();return pinTitleShot();}),true,'title must use real WebGL');
    const pose = await page.evaluate(()=>titleCameraPose());
    assert.equal(pose.delta[1],12.8);
    assert.equal(pose.anchorZ,.5);
    await page.waitForFunction(()=>{const a=titleCameraActor();return Math.abs(a.x)<.4&&a.y<.14&&a.y>-.5});
    await page.screenshot({animations:'disabled',path:`${out}/${model}-guild-landscape.png`});
    const menu = await page.locator('.lp-menu button').evaluateAll(els => els.map(el => {
      const r=el.getBoundingClientRect(); return {top:r.top,left:r.left,right:r.right,bottom:r.bottom};
    }));
    assert.equal(menu.length,4);
    assert.ok(menu.every(r=> Math.abs(r.top-menu[0].top)<10 && r.left>=0 && r.right<=wide.width && r.bottom<=wide.height),'landscape title keeps all four buttons on one row: '+JSON.stringify({wide,menu}));
    await insets(false); await page.setViewportSize(p);
    await page.waitForFunction(()=>titleCameraPose().aspect<.8);
    const portrait = await page.evaluate(()=>titleCameraPose());
    assert.deepEqual(portrait.delta,[0,4.4,12]);
    assert.equal(portrait.anchorZ,1);
    assert.equal(portrait.fov,46);
    await page.evaluate(()=>{titleQa.seedSave(); titleQa.settings();});
    await page.tap('#settings-path');
    await checkSettingsLayout(page);
    await page.screenshot({path:`${out}/${model}-settings-portrait.png`});
    await insets(true); await page.setViewportSize(wide);
    await checkSettingsLayout(page);
    await page.screenshot({path:`${out}/${model}-settings-landscape.png`});
    await page.locator('[data-setting="speed"]').selectOption('2');
    await page.locator('[data-setting="dialogueCamera"]').selectOption('false');
    assert.equal(await page.evaluate(()=>titleQa.saved().speed),2);
    assert.equal(await page.evaluate(()=>titleQa.saved().dialogueCamera),false);
    await page.tap('#open-theatre');
    await page.locator('.theatre-list').waitFor();
    assert.equal(await page.locator('[data-film]').count(),11);
    await page.tap('#theatre-close');
    await page.tap('#done');
    await page.tap('#settings-path');
    assert.equal(await page.locator('[data-setting="speed"]').inputValue(),'2');
    assert.deepEqual(errors,[]);
    await page.close();
    console.log(`${model}: Guild Hall framing, portrait rotation, 11 visible settings tiles, saved settings and Theatre verified`);
  }
 } finally { await browser.close(); }
})().catch(err=>{console.error(err);process.exitCode=1;});
