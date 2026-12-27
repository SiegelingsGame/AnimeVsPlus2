// Godot: Layer the street behind the cabinet viewports and drive the beam with AnimationPlayer.
window.AVArcade = (() => {
  // Project each interactive rectangle onto four painted corners, clockwise from top left.
  // A single transform keeps the browser's pointer and keyboard hit areas on the artwork.
  function projection(w, h, [a,b,c,d,e,f,g,k]) {
    const dx=c-e, dy=d-f, ux=g-e, uy=k-f, det=dx*uy-ux*dy;
    const sx=a-c+e-g, sy=b-d+f-k;
    const p=(sx*uy-sy*ux)/det, q=(sy*dx-sx*dy)/det;
    const m=[(c-a+p*c)/w,(d-b+p*d)/w,0,p/w,(g-a+q*g)/h,(k-b+q*k)/h,0,q/h,0,0,1,0,a,b,0,1];
    return 'matrix3d('+m.join(',')+')';
  }
  function project(el,w,h,corners) {
    Object.assign(el.style,{position:'absolute',left:'0',top:'0',width:w+'px',height:h+'px',
      transformOrigin:'0 0',transform:projection(w,h,corners)});
  }

  const tubeCorners = [176,220,501,241,539,471,219,477];

  // Keep the outgoing cabinet as scenery while the real destination fills its glass.
  // The menu stays in #app so its focus, form state and event handlers survive the move.
  function enter(app, button, open) {
    const room = button.closest('.has-lounge');
    if (!room || room.classList.contains('quiet-street')) return open();
    const stage = room.querySelector('.fighter-start-inner');
    const bounds = stage.getBoundingClientRect();
    const w = innerWidth, h = innerHeight;
    const x = bounds.width / 1672, y = bounds.height / 941;
    const flat = [0,0,w,0,w,h,0,h];
    const fromGlass = new DOMMatrix(projection(w,h,tubeCorners)).inverse();
    button.classList.add('picked');
    const cat = room.querySelector('.alley-cat');
    if (cat) cat.style.transform = getComputedStyle(cat).transform;
    room.inert = true;
    room.classList.add('departing');
    // Preserve the last TV frames before setView releases the video decoders.
    for (const video of room.querySelectorAll('video')) {
      if (video.readyState < 2) continue;
      const frame = document.createElement('canvas');
      frame.width = video.videoWidth; frame.height = video.videoHeight;
      frame.getContext('2d').drawImage(video,0,0);
      frame.className = 'crt-vid ready';
      video.after(frame);
    }
    open();
    room.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'));
    app.before(room);
    const target = app.firstElementChild;
    target.classList.remove('arrive');
    app.classList.add('tube-entry');
    Object.assign(stage.style,{left:'0',top:'0',transformOrigin:'0 0'});
    const start = performance.now();
    let raf;
    function finish() {
      cancelAnimationFrame(raf);
      removeEventListener('resize',finish);
      removeEventListener('keydown',skip,true);
      app.classList.remove('tube-entry');
      app.style.removeProperty('transform');
      app.style.removeProperty('--glass');
      room.remove();
    }
    function skip(e) {
      if (e.key==='Escape' || e.key==='Enter' || e.key===' ') {
        e.preventDefault(); e.stopImmediatePropagation(); finish();
      }
    }
    function frame(now) {
      if (target !== app.firstElementChild) return finish();
      const t = Math.max(0,(now-start-570)/1800);
      if (t>=1) return finish();
      const ease = t*t*(3-2*t);
      // Zoom about the monitor, then gently square off the sloped glass.
      const zoom = Math.pow(Math.max(w/(325*x),h/(231*y)),ease);
      const left = (bounds.left+357*x)*(1-ease)+w*.5*ease-357*x*zoom;
      const top = (bounds.top+352*y)*(1-ease)+h*.5*ease-352*y*zoom;

      const mix = Math.min(1,Math.max(0,(ease-.28)/.72));
      const corners = tubeCorners.map((v,i)=>{
        const projected = i%2 ? top+v*y*zoom : left+v*x*zoom;
        return projected*(1-mix)+flat[i]*mix;
      });
      // Perspective-correct the room with the same camera as the menu. Otherwise
      // the menu starts sliding over the bezel as the CRT straightens.
      const camera = new DOMMatrix(projection(w,h,corners));
      stage.style.transform = camera.multiply(fromGlass).toString();
      app.style.transform = camera.toString();
      app.style.setProperty('--glass',1-mix);
      raf=requestAnimationFrame(frame);
    }
    addEventListener('resize',finish);
    addEventListener('keydown',skip,true);
    frame(start);
  }

  function fitRoom(room, host) {
    const stage=host.parentElement;
    const fit=()=>{
      const x=room.clientWidth/1672, y=room.clientHeight/941;
      stage.style.transform='translate(-50%,-50%) scale('+Math.min(x,y*1.17)+','+Math.min(y,x*1.27)+')';
    };
    fit();
    const observer=new ResizeObserver(fit);
    observer.observe(room);
    const place=(selector,...args)=>project(host.querySelector(selector),...args);
    place('.live .arc-cab-screen',334,248,tubeCorners);
    place('.broken-screen',134,154,[568,330,695,336,721,481,596,484]);
    place('.fighter-cards',367,235,[251,617,613,599,613,825,251,860]);
    place('.main .crt-tube',263,232,[1084,248,1338,236,1346,472,1077,473]);
    place('.pvm .crt-tube',169,107,[1415,237,1583,232,1583,337,1415,339]);
    place('.retro .crt-tube',169,109,[1415,386,1587,384,1587,494,1415,493]);
    place('#bb-inline',510,296,[1142,574,1501,580,1501,773,1142,761]);
    return observer;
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

  // Each back-row machine has its own little toy. Keep the counters local to
  // this visit, and let repeated presses overlap without starting game timers.
  function backRow(scene, audio) {
    const glyphs = [
      ['heart','M1 2h2v1h1V2h2v1h1v3H6v1H5v1H4v1H3V8H2V7H1V6H0V3h1z','#ff509c'],
      ['star','M3 0h2v3h3v2H6v2h1v2H5V8H3v1H1V7h1V5H0V3h3z','#ffdc54'],
      ['ghost','M2 1h4v1h1v1h1v6H6V8H5v1H3V8H2v1H0V3h1V2h1z M2 4v2h1V4z M5 4v2h1V4z','#92fff2'],
      ['gem','M2 1h4v1h1v1h1v2H7v1H6v1H5v1H4v1H3V8H2V7H1V6H0V3h1V2h1z','#cba3ff']
    ];
    const screens = [
      [748,374,35,62,0,-16],[785,380,23,52,1,-17],[813,386,19,44,2,-18],[839,397,22,30,3,-3],
      [920,402,29,28,0,3],[957,386,20,45,3,18],[981,380,25,54,2,17],[1008,373,35,60,1,16]
    ];
    let last=-Infinity, count=0;
    function toy(className,label,action) {
      const button=document.createElement('button');
      button.type='button'; button.className=className;
      button.setAttribute('aria-label',label);
      button.onclick=action;
      scene.append(button);
      return button;
    }
    function burst(x,y,kind) {
      const [,path,color]=glyphs[kind];
      const now=performance.now();
      count=now-last<1400 ? count+1 : 1;
      last=now;
      const pop=document.createElement('span');
      pop.className='pixel-pop';
      pop.style.cssText=`left:${x}px;top:${y}px;color:${color}`;
      pop.innerHTML=`<svg viewBox="0 0 8 10" shape-rendering="crispEdges"><path fill="currentColor" fill-rule="evenodd" d="${path}"/><path fill="#fff9" d="M1 3h2v1H1z"/></svg>${count>1 ? '×'+count : ''}`;
      scene.append(pop);
      const drift=(count%2 ? 1 : -1)*(16+kind*5);
      const frames=[
        {opacity:0,transform:'translate(-50%,0) scale(.35)'},
        {opacity:1,transform:'translate(-50%,-44px) scale(1.2)',offset:.25},
        {opacity:1,transform:`translate(calc(-50% + ${drift}px),-83px) scale(.94)`,offset:.68},
        {opacity:0,transform:`translate(calc(-50% + ${drift}px),-110px) scale(.55)`}
      ];
      pop.animate(frames,{duration:980,easing:'ease-out'}).onfinish=()=>pop.remove();
      audio.sfx(count%5===0 ? 'coin' : 'blip');
    }
    screens.forEach(([x,y,w,h,kind,lean],i)=>{
      const screen=toy('back-screen','Pop a pixel '+glyphs[kind][0]+' on machine '+(i+1),()=>{
        burst(x+w/2,y,kind);
        screen.animate([{background:'#fff9',boxShadow:'0 0 24px 8px '+glyphs[kind][2]},
          {background:'transparent',boxShadow:'none'}],{duration:380});
        if (count%5===0) lamps.forEach((lamp,n)=>swing(lamp,n*75));
      });
      screen.style.cssText=`left:${x}px;top:${y}px;width:${w}px;height:${h}px;transform:skewX(${-lean}deg);--pixel:${glyphs[kind][2]}`;
    });
    const lamps=[...scene.querySelectorAll('.tube-lamp')];
    function swing(lamp,delay=0) {
      lamp.pendulum?.cancel();
      lamp.pendulum=lamp.firstElementChild.animate([0,8,-6,4,-2.5,1,0].map((angle,i)=>({
        rotate:angle+'deg',filter:'brightness('+(i===1?1.48:i===2?.78:1)+')'
      })),{duration:1450,delay,easing:'ease-in-out'});
    }
    lamps.forEach((lamp,i)=>{
      lamp.append(document.createElement('i'));
      lamp.setAttribute('aria-label','Swing ceiling light '+(i+1));
      lamp.onclick=()=>{audio.sfx('blip'); swing(lamp);};
    });
    const strip=toy('wall-neon','Send a neon ripple down the aisle',()=>{
      audio.sfx('coin');
      [strip,...lamps,...scene.querySelectorAll('.back-screen')].forEach((el,i)=>{
        el.animate([{boxShadow:'0 0 22px 8px #ff58b7',background:'#ff9adb99'},
          {boxShadow:'0 0 14px #59fcff',background:'#43f8ff33'},{boxShadow:'none',background:'transparent'}],
          {duration:600,delay:i*65});
      });
    });
  }

  // Ambient effects share the painted room's coordinates. The runner is clipped
  // at the two foreground silhouettes so it disappears behind the equipment.
  function animateAisle(host, audio) {
    const scene = document.createElement('div');
    scene.className = 'aisle-life';
    scene.innerHTML = `
      <button type="button" class="tube-lamp ice"></button><button type="button" class="tube-lamp rose"></button>
      <button type="button" class="tube-lamp ice far"></button><button type="button" class="tube-lamp rose far"></button>
      <i class="floor-spill"></i><i class="marquee-shine"></i>
      <span class="open-sign" role="button" tabindex="0" aria-label="Tap the neon OPEN sign"></span>
      <span class="tiny-game" role="button" tabindex="0" aria-label="Try the distant arcade machine"></span>
      <span class="sky-visitor" aria-hidden="true">🛸</span>
      <span class="extra-life" aria-hidden="true">1UP</span>
      <div class="cat-lane"><span class="alley-cat" role="button" tabindex="0" aria-label="Pet the arcade cat">
        <svg viewBox="0 0 120 76" aria-hidden="true">
          <ellipse cx="66" cy="69" rx="45" ry="5" fill="#100721" opacity=".65"/>
          <g class="cat-bounce" stroke="#0b0920" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
            <path class="cat-tail" d="M45 40 Q23 46 19 24 Q16 10 6 16" fill="none" stroke-width="9"/>
            <path class="cat-tail" d="M43 37 Q23 42 21 23 Q18 8 6 13" fill="none" stroke="#b35ea1" stroke-width="2"/>
            <g fill="#201735">
              <path class="paw back" d="M49 42 L60 47 40 64 31 64 30 60 38 58Z"/>
              <path class="paw front" d="M72 43 L82 42 97 58 104 58 106 64 91 64Z"/>
              <path d="M33 45 C33 22 64 30 75 30 L87 26 Q98 48 80 51 L57 49 Q30 63 33 45Z"/>
              <path class="paw front" d="M48 42 Q41 52 49 58 L59 61 58 66 43 65 34 52Z"/>
              <path class="paw back" d="M74 44 L86 46 72 65 61 65 62 60 67 59Z"/>
              <path d="M78 32 L76 10 88 18 Q94 15 101 17 L111 8 110 28 115 35 Q109 49 88 44 L79 39Z"/>
            </g>
            <path d="M37 35 Q46 25 76 31 M78 24 L77 11 88 19 100 18 110 9" fill="none" stroke="#ff86cc" stroke-width="2"/>
            <path d="M79 14 L85 20 80 23 M108 14 L104 20 108 22" stroke="none" fill="#e86ba3"/>
            <path d="M84 39 Q101 34 112 36 Q106 48 89 43Z" stroke="none" fill="#ffdec1"/>
            <path d="M89 29 l6 1 M105 29 l4 -1" stroke="#6ffff5" stroke-width="4"/>
            <path d="M100 35 h3 M73 37 l-12 -3 M75 41 l-12 2" stroke="#ffd0e0" stroke-width="1.6"/>
            <path d="M76 38 L87 46" stroke="#ff3188" stroke-width="5"/>
            <circle cx="85" cy="49" r="4" stroke-width="1.5" fill="#ffe465"/>
          </g>
        </svg>
      </span></div>`;
    host.prepend(scene);
    backRow(scene,audio);
    const cat = scene.querySelector('.alley-cat');
    const run = cat.animate([
      {transform:'translateX(-117px)',offset:0},
      {transform:'translateX(78px)',offset:.10},
      {transform:'translateX(90px)',offset:.135},
      {transform:'translateX(310px)',offset:.23},
      {transform:'translateX(310px)',offset:1}
    ],{duration:17000,delay:1200,iterations:Infinity,fill:'both'});
    function secret(selector, action) {
      const el=scene.querySelector(selector);
      el.onclick=()=>{ audio.sfx('click'); action(); };
      el.onkeydown=e=>{
        if (e.key==='Enter'||e.key===' ') { e.preventDefault(); el.click(); }
      };
    }
    secret('.open-sign',()=>{
      scene.querySelector('.sky-visitor').animate([
        {transform:'translate(0,10px) rotate(-8deg)',opacity:0},
        {opacity:1,offset:.16},{transform:'translate(110px,-12px) rotate(9deg)',opacity:1,offset:.65},
        {transform:'translate(180px,-42px)',opacity:0}
      ],{duration:2300,easing:'ease-in-out'});
    });
    function bonus(el) {
      el.animate([{opacity:0,translate:'0 0'},{opacity:1,offset:.18},{opacity:1,offset:.7},{opacity:0,translate:'0 -65px'}],1300);
    }
    secret('.tiny-game',()=>{ bonus(scene.querySelector('.extra-life')); run.currentTime=1200; });
    secret('.alley-cat',()=>{
      const heart=document.createElement('i');
      heart.className='cat-heart'; heart.textContent='♥';
      heart.style.left=cat.offsetLeft+new DOMMatrix(getComputedStyle(cat).transform).m41+820+'px';
      scene.append(heart); bonus(heart); heart.getAnimations()[0].onfinish=()=>heart.remove();
    });
    return run;
  }

  // The cabinet owns only an attract loop. The second press delegates to the
  // regular Abyss entry point, which is the sole owner of the run and save.
  function mountAbyss(cab, audio, calm, launch) {
    const controls = cab.querySelectorAll('.abyss-switch,.abyss-part');
    function labelControls(action) {
      controls.forEach(key=>{
        key.title = key.dataset.part ? key.dataset.part+' · '+action : action;
        key.setAttribute('aria-label',key.title);
      });
    }
    labelControls('Try powering on VS Turbo II');
    const glass = cab.querySelector('.descent-preview');
    const prompt = cab.querySelector('.descent-prompt');
    const size = {width:268, height:308};
    let seed, map, start, boot, timer, paused = false;
    project(cab.querySelector('.abyss-marquee'),148,43,[571,249,712,267,719,308,579,295]);

    function draw() {
      if (paused || document.hidden) return;
      const t = calm() ? 0 : ((performance.now()-start)/1000)%15;
      if (t >= 9) {
        glass.dataset.scene='descent';
        window.AVAbyssIntro.paintIntro(glass, t-8.3, false, seed, size);
        return;
      }
      glass.dataset.scene='map';
      const progress = Math.min(1,Math.max(0,(t-.65)/7.7));
      const span = map.width * size.height/size.width;
      const y = (map.height-span)*progress;
      glass.getContext('2d').drawImage(map,0,y,map.width,span,0,0,glass.width,glass.height);
    }
    function ready() {
      cab.dataset.power='ready';
      start=performance.now();
      draw();
      if (!calm()) timer=setInterval(draw,1000/15);
    }
    function press(event) {
      const key = event.currentTarget;
      if (key.dataset.part) {
        const cap = key.firstElementChild;
        const stick = key.classList.contains('turbo-stick');
        const coin = key.classList.contains('turbo-coin');
        const pressed = calm() ? 'none' : stick ? 'rotate(-32deg)' : 'translateY(3px)';
        cap.getAnimations().forEach(animation=>animation.cancel());
        cap.animate([{transform:pressed,filter:'brightness(2.1)'},{transform:'none',filter:'brightness(1)'}],
          {duration:coin ? 460 : 280,easing:'ease-out'});
        audio.sfx(coin ? 'coin' : stick ? 'bump' : 'click');
      }

      if (cab.dataset.power==='ready') {
        cab.dataset.power='starting';
        launch(seed);
        return;
      }
      if (cab.dataset.power!=='off') return;
      if (!key.dataset.part) audio.sfx('click');
      const saved = window.AVAbyssView.loadRun();
      seed = saved?.seed ?? ((Date.now() ^ 0xA5A5) >>> 0);
      map = window.AVAbyssView.previewMap(seed,saved?.depth ?? 0);
      const action = saved ? 'Resume' : 'Start run';
      prompt.textContent = '▶ ' + action;
      labelControls(action+' · The Abyss');
      // Let the taped sign fall past the bezel instead of clipping it inside the tube.
      cab.append(cab.querySelector('.ooo-note'));
      cab.dataset.power='booting';
      if (calm()) ready();
      else boot=setTimeout(ready,1250);
    }
    controls.forEach(key=>{
      key.onclick=press;
      key.onkeydown=e=>{ if (e.repeat) e.preventDefault(); };
    });
    return {
      pause(value) { paused=value; if (!paused && map && cab.dataset.power==='ready') draw(); },
      destroy() { clearTimeout(boot); clearInterval(timer); controls.forEach(key=>key.onclick=null); }
    };
  }

  function mount(host, attract, audio, render, calm, launch) {
    const room = host.closest('.fighter-start');
    const live = host.querySelector('.arc-cab.live'), broken = host.querySelector('.broken');
    const observer=fitRoom(room,host);
    room.classList.toggle('quiet-street',calm());
    const runner=calm() ? null : animateAisle(host,audio);
    const demo = document.createElement('canvas');
    demo.width=256; demo.height=144; demo.className='sparring'; demo.hidden=true;
    live.querySelector('.arc-cab-screen').prepend(demo);
    let paused=false, timer, epoch;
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
    function bind(el,label,run) {
      el.tabIndex=0; el.setAttribute('role','button'); el.title=label; el.setAttribute('aria-label',label);
      el.classList.add('machine-key');
      el.addEventListener('keydown',e=>{
        if (e.key==='Enter'||e.key===' ') { e.preventDefault(); if (!e.repeat) el.click(); }
      });
      if (run) el.addEventListener('click',()=>{audio.sfx('click'); run();});
    }
    const next = ['Next town',()=>tour(1)], prev = ['Previous town',()=>tour(-1)], duel=['Show combat',fight];
    live.querySelectorAll('.arc-stick:not(.second),.arc-p-btns b:first-child,.b3,.b6').forEach(el=>bind(el,...next));
    live.querySelectorAll('.b1,.b4').forEach(el=>bind(el,...prev));
    live.querySelectorAll('.arc-p-btns b:last-child,.b2,.b5,.arc-stick.second').forEach(el=>bind(el,...duel));
    const abyss=mountAbyss(broken,audio,calm,launch);
    const volume=host.querySelector('.sound-dial');
    volume.classList.toggle('silent',audio.muted);
    bind(volume,'Toggle game sound',()=>document.getElementById('mute-chip').click());
    host.querySelectorAll('[data-crt-next],[data-crt-prev],[data-crt-theatre]').forEach(el=>bind(el,el.title));
    return {
      pause(v) { paused=v; abyss.pause(v); if (runner) v ? runner.pause() : runner.play(); refresh(); },
      destroy() { runner?.cancel(); observer.disconnect(); clearInterval(timer); abyss.destroy(); }
    };
  }
  return {mount, enter};
})();
