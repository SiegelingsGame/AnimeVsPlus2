const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--enable-unsafe-swiftshader']});
 try {
  const p=await browser.newPage({viewport:{width:1366,height:768}});
  const errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
  await p.goto(process.env.GAME_URL || 'http://127.0.0.1:8765',{waitUntil:'domcontentloaded'});
  await p.click('[data-m=new]');
  await p.locator('.intro-skip').click({timeout:5000}).catch(()=>{});
  const shot=async name=>{if(process.env.SHOTS) {fs.mkdirSync(process.env.SHOTS,{recursive:true}); await p.screenshot({path:process.env.SHOTS+'/'+name+'.jpg',quality:87})}};
  await p.waitForSelector('.tiny-game');
  await p.waitForSelector('.fighter-start.has-lounge[data-aisle-bg="ready"]');
  await p.waitForFunction(() => [...document.querySelectorAll('[data-crt-power]')].every(el => el.dataset.crtPower === 'on'), null, { timeout: 6000 });
  assert.equal(await p.locator('.night-street').count(),1);
  assert.equal(await p.locator('.fixture svg').count(),1);
  await shot('stereo');
  for (const el of await p.locator('.back-screen').all()) {
    // Capture the effect before its 980 ms lifetime expires on slow browser workers.
    await el.evaluate(e=>e.addEventListener("click",()=>e.dataset.popped=String(!!document.querySelector(".pixel-pop")),{once:true}));
    await el.click();
    assert.equal(await el.getAttribute('data-popped'),'true');
  }
  await p.evaluate(()=>{
    const screen=document.querySelector('.back-screen');
    for(let i=0;i<5;i++) screen.click();
    const lamp=document.querySelector('.tube-lamp');
    if (!lamp.pendulum || !document.querySelector('.pixel-pop:last-child').textContent.includes('×'))
      throw Error('Rapid taps should trigger a combo and swing the lights');
  });
  await shot('pop');
  for (const el of await p.locator('.tube-lamp,.wall-neon').all()) await el.click();
  assert.equal(await p.locator('.tube-lamp .fixture').count(),4);
  await p.evaluate(()=>{
    for (const lamp of document.querySelectorAll('.tube-lamp')) {
      lamp.click();
      const motion=lamp.pendulum;
      motion.pause();
      const frame=lamp.querySelector('.fixture');
      const mount=new DOMPoint(0,0).matrixTransform(lamp.querySelector('svg').getScreenCTM());
      const sample=phase=>{
        motion.currentTime=phase*motion.effect.getTiming().duration;
        const matrix=frame.getScreenCTM();
        if (Math.hypot(matrix.e-mount.x,matrix.f-mount.y)>.1)
          throw Error('Ceiling anchor moved');
        return new DOMPoint(0,60).matrixTransform(matrix).x;
      };
      if (Math.abs(sample(.5/6.5)-sample(1.5/6.5))<4)
        throw Error('Lamp housing did not swing');
      motion.play();
    }
  });
  await p.click('.bb-expand');
  await p.click('.bb-skin-key');
  await p.waitForSelector('.bb-skins [data-back]');
  await p.click('.bb-skins [data-back]');
  await p.click('.bb-deck[data-deck="A"]');
  await p.click('.bb-pick [data-back]');
  await p.click('[data-play="B"]');
  await p.click('.bb-stop');
  await p.click('.bb-return');
  await p.click('.open-sign');
  await p.click('.tiny-game');
  await p.waitForTimeout(1700);
  await shot('cat');
  await p.locator('.alley-cat').press('Enter');
  await p.waitForSelector('.cat-heart',{state:'attached'});
  for(const [choice,screen,back] of [['create','.look-choice','#back'],['premade','.premade-universe','#back'],['settings','.settings-shell','#done']]){
    await p.click('#'+choice+'-path');
    await p.waitForSelector('#app.tube-entry '+screen,{timeout:5000});
    await shot(choice+'-crt');
    await p.waitForTimeout(1050);
    await shot(choice+'-zoom');
    await p.waitForSelector('.departing',{state:'detached',timeout:6000});
    assert(await p.locator(screen).isVisible());
    await shot(choice+'-full');
    await p.click(back);await p.waitForSelector('.arcade-lounge');
    await p.waitForSelector('.tube-exit',{state:'detached',timeout:20000});
    console.log(choice,'passed');
  }
  await p.emulateMedia({reducedMotion:'reduce'});
  await p.click('#back'); await p.click('[data-m=new]');
  await p.locator('.intro-skip').click({timeout:3000}).catch(()=>{});
  await p.waitForSelector('.quiet-street');
  assert.equal(await p.locator('.alley-cat').count(),0);
  await p.click('#settings-path');assert.equal(await p.locator('.tube-entry').count(),0);
  assert.deepEqual(errors,[]);console.log('Reduced motion passed');
 }finally{await browser.close()}
})();
