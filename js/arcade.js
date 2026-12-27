// Godot: Layer the street behind the cabinet viewports and drive the beam with AnimationPlayer.
// Desktop fighter selection only. The street is painted once, behind the moving pedestrians.
window.AVArcade = (() => {
  function skyline(canvas) {
    const w = canvas.width = 960, h = canvas.height = 320;
    const c = canvas.getContext('2d');
    let seed = 728;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    function rect(color, ...bounds) { c.fillStyle = color; c.fillRect(...bounds); }
    const sky = c.createLinearGradient(0, 0, 0, h);
    ['#211659','#7441ad','#ed539b','#66277c','#0d1031'].forEach((color,i) => sky.addColorStop(i/4,color));
    rect(sky,0,0,w,h);
    for (let i=0;i<380;i++) rect('#ffebfc99',random()*w,random()*135,1,1);
    for (let layer=0;layer<3;layer++) {
      for (let x=0;x<w;) {
        const width = Math.floor(12+random()*24), y = Math.floor(12+random()*106+layer*55);
        const wall = ['#482b7d','#242055','#100f30'][layer];
        const neon = ['#54efff','#ff58aa','#a693ff','#ffb473'][Math.floor(random()*4)];
        rect(wall,x,y,width,262-y);
        rect(wall,x+4,y-6,width/2,7);
        rect(wall,x+6,y-16,1,14);
        rect('#ff659c',x+6,y-16,1,2);
        for (let j=y+4;j<260;j+=5) for (let i=x+3;i<x+width-2;i+=5)
          if (random()>.52) rect(neon+'80',i,j,3,1);
        if (random()>.42) {
          c.shadowBlur=6; c.shadowColor=neon;
          rect(neon,x,y,1,18+random()*45);
          rect(neon,x,y,width,1);
          c.shadowBlur=0;
        }
        x+=width+Math.floor(random()*5);
      }
    }
    rect('#171339',0,260,w,60);
    for(let i=0;i<900;i++) rect(i%2?'#26ccff48':'#ff45ca48',random()*w,260+random()*60,random()*23,1);
    rect('#ef62ad',0,263,w,1);
    rect('#70cdec',0,270,w,1);
  }

  // A short, self-contained sparring loop. Never creates a battle or changes the save.
  function spar(canvas, render, time) {
    const c = canvas.getContext('2d');
    c.clearRect(0,0,canvas.width,canvas.height);
    c.imageSmoothingEnabled = false;
    const beat = time / 1350, side = Math.floor(beat)%2, t = beat%1;
    const hit = t>.42 && t<.62;
    const dash = Math.max(0,1-Math.abs(t-.45)*3);
    const box = (color,...bounds) => { c.fillStyle=color; c.fillRect(...bounds); };
    box('#171433',0,119,256,25);
    for(let y=120;y<144;y+=6) box('#553471',0,y,256,1);
    for(let i=0;i<2;i++) {
      const active = i===side, dir = i ? -1 : 1;
      const x = (i?193:63)+dir*(active?dash*86:hit?-8:0);
      box('#09061e99',x-23,122,46,5);
      render.drawSprite(c,i?'cls_MAGE':'cls_FIGHTER',x,125,4,{
        flip:!!i, clip:active && dash ? 'slash':'idle', time, progress:Math.max(0,Math.min(1,(t-.2)*2)),
        flash:!active && hit
      });
      box('#100c28',i?140:8,10,108,9);
      const hp=102-((Math.floor((beat+1-i)/2+.27))%6)*14;
      box(i?'#ff518b':'#48fff6',i?245-hp:11,12,hp,5);
    }
    if (hit) {
      c.save(); c.translate(side?79:177,92);
      for(let i=0;i<12;i++) {
        c.rotate(Math.PI/6);
        box(i%2?'#ffb03e':'white',2+(t-.42)*75,-2,i%2?16:28,4);
      }
      c.restore();
    }
  }

  function mount(host, attract, audio, render, calm) {
    const room = host.closest('.fighter-start');
    const live = host.querySelector('.arc-cab.live'), broken = host.querySelector('.broken');
    skyline(room.querySelector('.street'));
    room.classList.toggle('quiet-street',calm());
    const demo = document.createElement('canvas');
    demo.width=256; demo.height=144; demo.className='sparring'; demo.hidden=true;
    live.querySelector('.arc-cab-screen').prepend(demo);
    let paused=false, timer, epoch, shutdown;
    function refresh() {
      clearInterval(timer);
      attract.pause(paused || !demo.hidden);
      if (paused || demo.hidden) return;
      const draw = () => spar(demo,render,calm()?540:performance.now()-epoch);
      draw();
      if (!calm()) timer=setInterval(draw,50);
    }
    function fight() {
      demo.hidden=false; epoch=performance.now();
      live.classList.add('duel');
      refresh();
    }
    function tour(step) {
      demo.hidden=true; live.classList.remove('duel');
      refresh(); attract.changeTown(step);
    }
    function fault() {
      if (broken.classList.contains('booting')) return;
      broken.classList.add('booting');
      shutdown=setTimeout(()=>broken.classList.remove('booting'),3200);
    }
    function bind(el,label,run) {
      el.tabIndex=0; el.setAttribute('role','button'); el.title=label; el.setAttribute('aria-label',label);
      el.classList.add('machine-key');
      el.addEventListener('keydown',e=>{
        if (e.key==='Enter'||e.key===' ') { e.preventDefault(); if (!e.repeat) el.click(); }
      });
      if (run) el.addEventListener('click',()=>{audio.sfx('click'); run();});
    }
    const next = ['Next town',()=>tour(1)], prev = ['Previous town',()=>tour(-1)], duel=['Show combat',fight];
    live.querySelectorAll('.arc-stick,.arc-p-btns b:first-child,.b3,.b6,.arc-coin:first-child').forEach(el=>bind(el,...next));
    live.querySelectorAll('.b1,.b4').forEach(el=>bind(el,...prev));
    live.querySelectorAll('.arc-p-btns b:last-child,.b2,.b5,.arc-coin:last-child').forEach(el=>bind(el,...duel));
    broken.querySelectorAll('.broken-screen,.arc-stick,.arc-btns i,.arc-coin').forEach(el=>bind(el,'Try powering on VS Turbo II',fault));
    const volume=host.querySelector('.sound-dial');
    volume.classList.toggle('silent',audio.muted);
    bind(volume,'Toggle game sound',()=>document.getElementById('mute-chip').click());
    host.querySelectorAll('[data-crt-next],[data-crt-prev],[data-crt-theatre]').forEach(el=>bind(el,el.title));
    return {
      pause(v) { paused=v; refresh(); },
      destroy() { clearInterval(timer); clearTimeout(shutdown); }
    };
  }
  return {mount};
})();
