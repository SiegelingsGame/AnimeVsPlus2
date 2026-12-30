// Back out of the desktop arcade menus: the menu shrinks back into the cabinet glass
// (AVArcade.leave), the reverse of the push-in. Serve with python3 -m http.server 8765.
// SHOTS=dir saves a frame sequence of each pull-back.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765';
(async()=>{
 const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
 try {
  const p=await browser.newPage({viewport:{width:1366,height:768}});
  const errors=[]; p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
  const shot=async name=>{if(process.env.SHOTS){fs.mkdirSync(process.env.SHOTS,{recursive:true});await p.screenshot({path:process.env.SHOTS+'/'+name+'.jpg',quality:86})}};
  await p.goto(URL,{waitUntil:'domcontentloaded'});
  await p.click('[data-m=new]');
  await p.locator('.intro-skip').click({timeout:5000}).catch(()=>{});
  await p.waitForSelector('.tiny-game');
  const rest=await p.evaluate(()=>document.querySelector('.fighter-start-inner').style.transform);
  const settle=()=>p.waitForSelector('.departing',{state:'detached',timeout:6000});
  for (const [choice,screen,back] of [['create','.look-choice','#back'],['premade','.premade-universe','#back'],['settings','.settings-shell','#done']]) {
    await p.click('#'+choice+'-path'); await settle(); await p.waitForTimeout(500);
    await shot(choice+'-0-menu');
    await p.click(back);
    // The old menu rides on the glass above the live room, which is already back in #app.
    assert.equal(await p.locator('.tube-exit '+screen).count(),1,choice+': the menu should shrink back into the cabinet');
    assert.equal(await p.locator('#app .arcade-lounge').count(),1);
    // Sample until it is gone, saving a frame each time it passes the next size step.
    const full=1366, steps=[.97,.75,.5,.3,0], sizes=[];
    for (let n=0;n<200;n++) {
      const width=await p.evaluate(()=>{const g=document.querySelector('.tube-exit');return g?g.getBoundingClientRect().width:-1});
      if (width<0) break;
      sizes.push(Math.round(width));
      if (width<=full*steps[0]) { await shot(choice+'-'+(5-steps.length+1)+'-'+Math.round(width/full*100)+'pct'); steps.shift(); }
      await p.waitForTimeout(60);
    }
    for (let i=1;i<sizes.length;i++) assert(sizes[i]<=sizes[i-1]+8,choice+': the menu should keep shrinking '+sizes);
    assert(sizes[0]>full*.85 && Math.min(...sizes)<full*.3,choice+': the pull-back should travel from full screen to the tube '+sizes);
    assert(sizes.length>6,choice+': the pull-back should be visible for several frames '+sizes);
    await p.waitForSelector('.tube-exit',{state:'detached',timeout:20000});
    const after=await p.evaluate(()=>({t:document.querySelector('.fighter-start-inner').style.transform,
      left:document.querySelectorAll('.returning,.on-camera').length}));
    assert.equal(after.left,0); assert.equal(after.t,rest,'the room should sit exactly where it started');
    await shot(choice+'-6-end');
    console.log(choice,'pull-back passed');
  }
  // A click or Enter cuts it short, and the room works straight after.
  await p.click('#settings-path'); await settle();
  await p.click('#done'); await p.waitForTimeout(250); await p.mouse.click(8,760);
  assert.equal(await p.locator('.tube-exit,.returning').count(),0);
  await p.click('#premade-path'); await settle();
  await p.click('#back'); await p.waitForTimeout(250); await p.keyboard.press('Enter');
  assert.equal(await p.locator('.tube-exit,.returning').count(),0);
  assert.equal(await p.locator('.premade-universe').count(),0,'Enter only skips the pull-back');
  console.log('skip passed');
  // Back during the push-in: no pull-back, nothing left behind.
  await p.click('#settings-path'); await p.waitForTimeout(900);
  const during=await p.evaluate(()=>{const on=!!document.querySelector('#app.tube-entry'); document.querySelector('#done').click(); return on;});
  await p.waitForTimeout(600);
  if (during) assert.equal(await p.locator('.tube-entry,.tube-exit,.departing').count(),0);
  else await p.waitForSelector('.tube-exit',{state:'detached',timeout:20000});
  console.log('back during push-in passed', during);
  // Resizing mid pull-back finishes it and the room refits.
  await p.click('#create-path'); await settle();
  await p.click('#back'); await p.waitForTimeout(400);
  await p.setViewportSize({width:1280,height:720}); await p.waitForTimeout(400);
  assert.equal(await p.locator('.tube-exit,.on-camera').count(),0);
  const fit=await p.evaluate(()=>document.querySelector('.fighter-start-inner').style.transform);
  assert(fit.startsWith('translate(-50%, -50%)'),fit);
  console.log('resize passed');
  // Reduced motion keeps Back instant.
  await p.emulateMedia({reducedMotion:'reduce'});
  await p.click('#back'); await p.click('[data-m=new]');
  await p.locator('.intro-skip').click({timeout:3000}).catch(()=>{});
  await p.waitForSelector('.quiet-street');
  await p.click('#settings-path'); await p.click('#done');
  assert.equal(await p.locator('.tube-exit').count(),0);
  console.log('reduced motion passed');
  // Both upright and sideways phones mount the arcade room (portrait diorama vs landscape aisle) and play its pull-back.
  // Switching Settings > Menu style to Simple removes the arcade room and keeps Back instant in both orientations.
  // Close the desktop room first: two live rooms on software WebGL starve each other's frames.
  await p.close();
  for (const viewport of [{width:390,height:844},{width:844,height:390}]) {
    const sideways=viewport.width>viewport.height;
    const m=await browser.newPage({viewport,isMobile:true,hasTouch:true});
    m.on('pageerror',e=>errors.push(e.message));
    await m.addInitScript(()=>localStorage.setItem('animevsInstallGuideDismissed.v1','1'));
    await m.goto(URL,{waitUntil:'domcontentloaded'});
    await m.click('[data-m=new]');
    await m.locator('.intro-skip').click({timeout:5000}).catch(()=>{});
    await m.waitForSelector('#settings-path');
    assert.equal(await m.locator('#app .arcade-lounge').count(),1,(sideways?'sideways':'upright')+' phones show the arcade room');
    await m.click('#settings-path'); await m.waitForSelector('.settings-shell');
    await m.waitForSelector('.departing',{state:'detached',timeout:8000});
    await m.click('#done'); await m.waitForSelector('#settings-path');
    assert.equal(await m.locator('#app .arcade-lounge').count(),1);
    await m.waitForSelector('.tube-exit',{state:'detached',timeout:20000});
    assert.equal(await m.locator('.returning,.on-camera').count(),0);
    // Opt out via Settings > Menu style = Simple: no arcade room and instant Back.
    await m.click('#settings-path'); await m.waitForSelector('.settings-shell');
    await m.waitForSelector('.departing',{state:'detached',timeout:8000});
    await m.click('[data-setting="mobileMenu"]');
    await m.click('#done'); await m.waitForSelector('#settings-path');
    assert.equal(await m.locator('.tube-exit,.arcade-lounge').count(),0,'Simple mode skips the arcade room');
    await m.close();
  }
  console.log('phones passed');
  assert.deepEqual(errors,[]);
 } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exit(1)});
