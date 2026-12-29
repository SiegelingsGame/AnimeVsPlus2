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

  const ROOMS = {
    landscape: {
      w: 1672, h: 941,
      tube: [176, 220, 501, 241, 539, 471, 219, 477],
      tubeCx: 357, tubeCy: 352, tubeW: 325, tubeH: 231,
      broken: [568, 330, 695, 336, 721, 481, 596, 484],
      marquee: [571, 249, 712, 267, 719, 308, 579, 295],
      tvMain: [1084, 248, 1338, 236, 1346, 472, 1077, 473],
      tvPvm: [1415, 237, 1583, 232, 1583, 337, 1415, 339],
      tvRetro: [1415, 386, 1587, 384, 1587, 494, 1415, 493],
      hole: [885, 733],
      floorClip: 'polygon(750px 480px,1014px 480px,1014px 854px,992px 941px,650px 941px,650px 731px,750px 713px)',
      signRest: 'translate(53px,383px) skewX(-20deg) rotate(-4deg) scale(1,.36)',
      signSteps: [[46, 336], [62, 326], [196, 318], [275, 362]],
    },
    portrait: {
      w: 1152, h: 864,
      tube: [130, 184, 374, 202, 402, 400, 166, 402],
      tubeCx: 268, tubeCy: 297, tubeW: 244, tubeH: 205,
      panel: [191, 513, 453, 503, 453, 699, 191, 732],
      broken: [422, 274, 520, 284, 542, 408, 446, 408],
      marquee: [424, 208, 536, 224, 542, 260, 430, 248],
      tvMain: [819, 202, 1041, 192, 1041, 392, 817, 391],
      tvPvm: [837, 495, 1032, 502, 1032, 650, 838, 636],
      hole: [635, 650],
      floorClip: 'polygon(515px 435px,785px 435px,785px 825px,760px 864px,465px 864px,465px 620px,515px 605px)',
      signRest: 'translate(42px,305px) skewX(-20deg) rotate(-4deg) scale(1,.36)',
      signSteps: [[38, 268], [56, 258], [142, 265], [189, 342]],
    },
  };
  const roomCfg = room => ROOMS[room?.classList.contains('portrait-lounge') ? 'portrait' : 'landscape'];
  const stageOf = room => room.querySelector('.portrait-diorama-stage') || room.querySelector('.fighter-start-inner');

  // Keep the outgoing cabinet as scenery while the real destination fills its glass.
  // The menu stays in #app so its focus, form state and event handlers survive the move.
  function enter(app, button, open) {
    const room = button.closest('.has-lounge');
    if (!room || room.classList.contains('quiet-street')) return open();
    const portrait = room.classList.contains('portrait-lounge');
    const cfg = roomCfg(room);
    const stage = stageOf(room);
    const bounds = stage.getBoundingClientRect();
    const parentBox = portrait ? stage.parentElement.getBoundingClientRect() : { left: 0, top: 0 };
    const w = innerWidth, h = innerHeight;
    const x = bounds.width / cfg.w, y = bounds.height / cfg.h;
    const flat = [0,0,w,0,w,h,0,h];
    const fromGlass = new DOMMatrix(projection(w,h,cfg.tube)).inverse();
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
    Object.assign(stage.style,{left:(-parentBox.left)+'px',top:(-parentBox.top)+'px',transformOrigin:'0 0'});
    const fadeEls = portrait ? [...room.querySelectorAll('.arc-head,.fighter-cards,.portrait-av-bay')] : [];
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
      const zoom = Math.pow(Math.max(w/(cfg.tubeW*x),h/(cfg.tubeH*y)),ease);
      const left = (bounds.left+cfg.tubeCx*x)*(1-ease)+w*.5*ease-cfg.tubeCx*x*zoom;
      const top = (bounds.top+cfg.tubeCy*y)*(1-ease)+h*.5*ease-cfg.tubeCy*y*zoom;

      const mix = Math.min(1,Math.max(0,(ease-.28)/.72));
      const corners = cfg.tube.map((v,i)=>{
        const projected = i%2 ? top+v*y*zoom : left+v*x*zoom;
        return projected*(1-mix)+flat[i]*mix;
      });
      // Perspective-correct the room with the same camera as the menu. Otherwise
      // the menu starts sliding over the bezel as the CRT straightens.
      const camera = new DOMMatrix(projection(w,h,corners));
      stage.style.transform = camera.multiply(fromGlass).toString();
      if (fadeEls.length) {
        const op = Math.max(0, 1 - ease * 2.6);
        for (const el of fadeEls) el.style.opacity = op;
      }
      app.style.transform = camera.toString();
      app.style.setProperty('--glass',1-mix);
      raf=requestAnimationFrame(frame);
    }
    addEventListener('resize',finish);
    addEventListener('keydown',skip,true);
    frame(start);
  }

  // Back out of a menu: the same camera path as enter, played in reverse. The new room
  // is live in #app from the first frame; the old menu shrinks back onto the glass and
  // fades into the cabinet's own picture. Godot: play the push-in tween backwards.
  const PULL = {zoom:1800, fade:380};
  function leave(app, menu) {
    const room = app.querySelector('.fighter-start.has-lounge');
    if (!room || !menu || room.classList.contains('quiet-street')) return;
    const portrait = room.classList.contains('portrait-lounge');
    const cfg = roomCfg(room);
    const stage = stageOf(room);
    const bounds = stage.getBoundingClientRect();
    const parentBox = portrait ? stage.parentElement.getBoundingClientRect() : { left: 0, top: 0 };
    const w = innerWidth, h = innerHeight;
    const x = bounds.width / cfg.w, y = bounds.height / cfg.h;
    const flat = [0,0,w,0,w,h,0,h];
    const fromGlass = new DOMMatrix(projection(w,h,cfg.tube)).inverse();
    const rest = ['left','top','transformOrigin','transform'].map(k=>[k,stage.style[k]]);
    const fadeEls = portrait ? [...room.querySelectorAll('.arc-head,.fighter-cards,.portrait-av-bay')] : [];
    const glass = document.createElement('div');
    glass.className = 'tube-exit';
    glass.inert = true;
    glass.setAttribute('aria-hidden','true');
    glass.append(menu);
    app.after(glass);
    room.classList.add('returning');
    stage.classList.add('on-camera');
    Object.assign(stage.style,{left:(-parentBox.left)+'px',top:(-parentBox.top)+'px',transformOrigin:'0 0'});
    // The new room's first frames compile shaders and decode video, which can stall
    // the page. Count time in capped steps so the pull-back slows down rather than skipping.
    let raf, elapsed = 0, last;
    function finish() {
      cancelAnimationFrame(raf);
      removeEventListener('resize',finish);
      removeEventListener('keydown',skip,true);
      removeEventListener('pointerdown',finish,true);
      glass.remove();
      room.classList.remove('returning');
      stage.classList.remove('on-camera');
      for (const [k,v] of rest) stage.style[k] = v;
      for (const el of fadeEls) el.style.removeProperty('opacity');
    }
    function skip(e) {
      if (e.key==='Escape' || e.key==='Enter' || e.key===' ') {
        e.preventDefault(); e.stopImmediatePropagation(); finish();
      }
    }
    function frame(now) {
      if (!room.isConnected) return finish();
      elapsed += Math.min(120,Math.max(0,now-(last ?? now)));
      last = now;
      const t = Math.min(1,elapsed/PULL.zoom);
      const ease = 1-t*t*(3-2*t);
      const zoom = Math.pow(Math.max(w/(cfg.tubeW*x),h/(cfg.tubeH*y)),ease);
      const left = (bounds.left+cfg.tubeCx*x)*(1-ease)+w*.5*ease-cfg.tubeCx*x*zoom;
      const top = (bounds.top+cfg.tubeCy*y)*(1-ease)+h*.5*ease-cfg.tubeCy*y*zoom;
      const mix = Math.min(1,Math.max(0,(ease-.28)/.72));
      const corners = cfg.tube.map((v,i)=>{
        const projected = i%2 ? top+v*y*zoom : left+v*x*zoom;
        return projected*(1-mix)+flat[i]*mix;
      });
      const camera = new DOMMatrix(projection(w,h,corners));
      stage.style.transform = camera.multiply(fromGlass).toString();
      if (fadeEls.length) {
        const op = Math.max(0, 1 - ease * 2.6);
        for (const el of fadeEls) el.style.opacity = op;
      }
      glass.style.transform = camera.toString();
      glass.style.setProperty('--glass',1-mix);
      // Once the menu is back on the glass, let it fade into the attract picture.
      const fade = Math.max(0,(elapsed-PULL.zoom)/PULL.fade);
      glass.style.opacity = 1-Math.min(1,fade);
      if (fade>=1) return finish();
      raf=requestAnimationFrame(frame);
    }
    addEventListener('resize',finish);
    addEventListener('keydown',skip,true);
    addEventListener('pointerdown',finish,true);
    frame(performance.now());
  }

  // WebGL previews go blank once their view is torn down, so keep each canvas's
  // last picture for the menu that is about to shrink back into the cabinet.
  function freeze(menu) {
    for (const canvas of menu.querySelectorAll('canvas')) {
      if (!canvas.width || !canvas.height || !canvas.offsetParent) continue;
      const still = document.createElement('canvas');
      still.width = canvas.width; still.height = canvas.height;
      still.className = canvas.className;
      still.style.cssText = canvas.style.cssText;
      const box = canvas.getBoundingClientRect();
      if (!still.style.width) { still.style.width = box.width+'px'; still.style.height = box.height+'px'; }
      try { still.getContext('2d').drawImage(canvas,0,0); } catch { continue; }
      canvas.replaceWith(still);
    }
    return menu;
  }

  function fitRoom(room, host, calm) {
    const portrait = room.classList.contains('portrait-lounge');
    const cfg = roomCfg(room);
    if (portrait) {
      const stage = host.querySelector('.portrait-diorama-stage');
      const fit = () => {
        if (stage.classList.contains('on-camera')) return;
        const x = host.clientWidth / cfg.w, y = host.clientHeight / cfg.h;
        stage.style.transform = `translate(-50%,-50%) scale(${x},${y})`;
      };
      fit();
      const observer = new ResizeObserver(fit);
      observer.observe(host);
      const place = (selector, ...args) => {
        const el = stage.querySelector(selector);
        if (el) project(el, ...args);
      };
      place('.live .arc-cab-screen', 334, 248, cfg.tube);
      place('.cab-party-panel', 270, 216, cfg.panel);
      place('.broken-screen', 134, 154, cfg.broken);
      place('.main .crt-tube', 263, 232, cfg.tvMain);
      place('.pvm .crt-tube', 220, 165, cfg.tvPvm);
      return observer;
    }
    const stage=host.parentElement;
    let focused = false;
    const fit=()=>{
      if (stage.classList.contains('on-camera')) return;
      const x=room.clientWidth/cfg.w, y=room.clientHeight/cfg.h;
      const sideways = matchMedia('(pointer: coarse) and (orientation: landscape)').matches;
      const scale = Math.min(room.clientWidth / 460, room.clientHeight / 250);
      // Centre the projected shelf (1322, 674) relative to the room centre.
      stage.style.transform = focused
        ? `translate(-50%,-50%) scale(${scale}) translate(-486px,-203.5px)`
        : `translate(-50%,-50%) scale(${sideways ? x : Math.min(x,y*1.17)},${Math.min(y,x*1.27)})`;
    };
    fit();
    const observer=new ResizeObserver(fit);
    observer.observe(room);
    const place=(selector,...args)=>project(host.querySelector(selector),...args);
    place('.live .arc-cab-screen',334,248,cfg.tube);
    place('.broken-screen',134,154,cfg.broken);
    place('.fighter-cards',367,235,[251,617,613,599,613,825,251,860]);
    place('.main .crt-tube',263,232,cfg.tvMain);
    place('.pvm .crt-tube',169,107,cfg.tvPvm);
    place('.retro .crt-tube',169,109,cfg.tvRetro);
    place('#bb-inline',510,296,[1142,574,1501,580,1501,773,1142,761]);
    const player = host.querySelector('#bb-inline'), box = player.querySelector('.boombox');
    player.insertAdjacentHTML('beforeend', '<button type="button" class="bb-expand" aria-label="Zoom in on boombox"></button>');
    room.insertAdjacentHTML('beforeend', '<button type="button" class="bb-return" hidden>Back</button>');
    const expand = player.lastElementChild, back = room.lastElementChild;
    box.inert = true;
    let motion;
    function zoom(open) {
      const from = getComputedStyle(stage).transform;
      motion?.cancel();
      focused = open;
      fit();
      if (!calm()) motion = stage.animate([{ transform:from }, { transform:getComputedStyle(stage).transform }],
        { duration:520, easing:'cubic-bezier(.22,.75,.24,1)' });
      room.classList.toggle('bb-focused', open);
      for (const el of host.children) if (el !== player) el.inert = open;
      box.inert = back.hidden = !open;
      expand.hidden = open;
      (open ? back : expand).focus({ preventScroll:true });
    }
    expand.onclick = () => zoom(true);
    back.onclick = () => zoom(false);
    room.addEventListener('click', e => {
      if (focused && !player.contains(e.target)) {
        e.stopPropagation();
        zoom(false);
      }
    }, true);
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

  // Godot: put the cables, shell and emissive tubes under one pivot per lamp.
  // The ceiling insert hides the painted fixtures even at maximum deflection.
  function hangingLights(scene, portrait) {
    if (!portrait) {
      scene.insertAdjacentHTML('afterbegin', `
        <svg aria-hidden="true" class="aisle-ceiling" width="1672" height="230" viewBox="0 0 1672 230">
          <defs>
            <linearGradient id="aisle-steel" x2="0" y2="1">
              <stop stop-color="#332148"/><stop offset=".28" stop-color="#19102d"/>
              <stop offset="1" stop-color="#0d0b1e"/>
            </linearGradient>
            <pattern id="rafters" width="78" height="32" patternUnits="userSpaceOnUse">
              <path fill="#120e26" d="M0 0H78V32H0Z"/>
              <path stroke="#09091b" stroke-width="5" d="M0 0H78M3 0V32"/>
              <path stroke="#31204b" d="M0 3H78M6 4V32"/>
            </pattern>
          </defs>
          <path fill="url(#rafters)" d="M665 0H830V78H1170V168L1080 208H836V223H773L746 165H693Z"/>

          <g fill="url(#aisle-steel)" stroke="#08071a" stroke-width="2">
            <path d="M671 9H837V21H671ZM675 75H1173V90H675Z"/>
            <path d="M688 0H707L813 208H802ZM1133 88H1151L1059 208H1049Z"/>
            <path d="M721 129H1169V141H721ZM750 149H1100V158H750ZM754 174H1096V180H754ZM803 201H1081L1076 209H805Z"/>
          </g>
          <path fill="none" stroke="#844074" stroke-width="2" d="M699 88H1144M769 156H1080"/>
          <path fill="none" stroke="#080619" stroke-width="3" d="M685 19Q743 98 818 20M981 89Q1087 154 1152 89M825 140Q887 196 965 140"/>
        </svg>`);
    }
    const lamps=[];
    const layout = portrait
      ? [[394,157,false,.57],[564,180,true,.54],[329,4,false,1],[561,115,true,.84]]
      : [[786,155,false,.51],[1011,154,true,.63],[728,18,false,1],[1067,88,true,1]];
    for (const [x,y,pink,scale] of layout) {
      const lamp=document.createElement('button');
      lamp.type='button';
      lamp.className='tube-lamp '+(pink?'rose':'ice');
      const left=pink?-90:-36, top=39, width=pink?180:106, height=pink?46:107;
      lamp.style.cssText=`left:${x+left*scale}px;top:${y+top*scale}px;width:${width*scale}px;height:${height*scale}px;--period:${4*scale+(pink?1:1.7)}s`;
      const cable=pink?'M-62 47L0 3L62 47':'M-19 51L0 3L20 51';
      lamp.innerHTML=`<svg aria-hidden="true" viewBox="${left} ${top} ${width} ${height}">
        <path fill="#372953" stroke="#090717" stroke-width="2" d="M-9 -4H9V3L3 7H-3L-9 3Z"/>
        <g class="lamp-sway"><g class="fixture">
          <path d="${cable}" stroke="#080718" stroke-width="5" fill="none"/>
          <path d="${cable}" stroke="#726088" stroke-width="1.5" fill="none"/>
          <path fill="url(#aisle-steel)" stroke="#080719" stroke-width="3" stroke-linejoin="round"
            d="${pink?'M-75 44H85V57L74 72H-86V60Z':'M-28 47H27L69 121V136H13L-28 63Z'}"/>
          <path fill="currentColor" opacity=".42" d="${pink?'M-75 55H85L74 72H-86Z':'M-28 61H27L69 136H13Z'}"/>
          <path fill="none" stroke="currentColor" stroke-width="2" d="${pink?'M-73 46H83M-75 55H85':'M-26 49H26L66 120M-27 61H26'}"/>
          <path class="bulbs" stroke="white" stroke-width="5" stroke-linecap="round"
            d="${pink?'M-73 60H74M-77 67H70':'M-20 66L16 130M-7 66L29 130M6 66L42 130M19 66L55 130'}"/>
          <path stroke="#ac9cce" stroke-width="3" stroke-linecap="round" d="${pink?'M-70 50h1M76 50h1':'M-22 55h1M21 55h1'}"/>
        </g></g>
        <circle r="3" cy="2" fill="#aea3bf" stroke="#161025"/>
      </svg>`;
      scene.append(lamp);
      lamps.push(lamp);
    }
    return lamps;
  }


  // Each back-row machine has its own little toy. Keep the counters local to
  // this visit, and let repeated presses overlap without starting game timers.
  function backRow(scene, audio, portrait) {
    const glyphs = [
      ['heart','M1 2h2v1h1V2h2v1h1v3H6v1H5v1H4v1H3V8H2V7H1V6H0V3h1z','#ff509c'],
      ['star','M3 0h2v3h3v2H6v2h1v2H5V8H3v1H1V7h1V5H0V3h3z','#ffdc54'],
      ['ghost','M2 1h4v1h1v1h1v6H6V8H5v1H3V8H2v1H0V3h1V2h1z M2 4v2h1V4z M5 4v2h1V4z','#92fff2'],
      ['gem','M2 1h4v1h1v1h1v2H7v1H6v1H5v1H4v1H3V8H2V7H1V6H0V3h1V2h1z','#cba3ff']
    ];
    const screens = portrait ? [[563,412,9,26,1,13],[580,402,13,40,2,15]] : [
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
    const lamps=hangingLights(scene, portrait);
    function swing(lamp,delay=0) {
      const frame=lamp.querySelector('.fixture');
      const current=new DOMMatrix(getComputedStyle(frame).transform);
      const angle=Math.atan2(current.b,current.a)*180/Math.PI;
      const direction=angle>0 ? -1 : 1;
      lamp.pendulum?.cancel();
      // A new tap redirects the moving fixture without resetting its position.
      const angles=[angle,...[11,-7.5,4.8,-3,1.6,-.7,0].map(a=>a*direction)];
      lamp.pendulum=frame.animate(angles.map((a,i)=>({
        transform:'rotate('+a+'deg)', offset:i ? (i-.5)/6.5 : 0,
        easing:i ? 'ease-in-out' : 'ease-out'
      })),{duration:lamp.classList.contains('rose') ? 2840 : 3230,delay});
    }
    lamps.forEach((lamp,i)=>{
      lamp.setAttribute('aria-label','Swing ceiling light '+(i+1));
      lamp.onclick=()=>{audio.sfx('blip'); swing(lamp);};
    });
    const strip=toy('wall-neon','Send a neon ripple down the aisle',()=>{
      audio.sfx('coin');
      [strip,...lamps,...scene.querySelectorAll('.back-screen')].forEach((el,i)=>{
        if (el.classList.contains('tube-lamp')) {
          el.querySelector('.bulbs').animate([{opacity:.22},{opacity:1},{opacity:.72},{opacity:1}],{duration:520,delay:i*65});
          return;
        }
        el.animate([{boxShadow:'0 0 22px 8px #ff58b7',background:'#ff9adb99'},
          {boxShadow:'0 0 14px #59fcff',background:'#43f8ff33'},{boxShadow:'none',background:'transparent'}],
          {duration:600,delay:i*65});
      });
    });
  }

  // Street coordinates follow the painted panes. Draw behind the mullions.
  function nightStreet(scene, portrait) {
    const canvas=document.createElement('canvas');
    canvas.className='night-street';
    canvas.width=320; canvas.height=260;
    canvas.style.cssText = portrait
      ? 'left:438px;top:225px;width:168px;height:237px;clip-path:polygon(0 0,100% 0,100% 56%,64% 100%,45% 100%,39% 27%,0 15%)'
      : 'left:748px;top:210px';
    scene.prepend(canvas);
    const g=canvas.getContext('2d');
    const lights=[];
    for(const [x,y,w] of [[795,304,4],[818,276,3],[864,267,5],[916,314,3],[955,331,4],[997,306,5],[1026,283,3]]) {
      for(let j=0;j<10;j++) lights.push([x+(j*7%w)*6,y+Math.floor(j/2)*10]);
    }
    function walker(t,x,h,dir) {
      const a=t*5.7,step=Math.sin(a),bob=Math.abs(Math.cos(a))*2;
      g.save();g.translate(x,459);g.scale(dir*h,h);
      g.lineCap='round';g.lineJoin='round';
      function limb(x,y,m,n,u,v,width,color) {
        g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(x,y);g.lineTo(m,n);g.lineTo(u,v);g.stroke();
      }
      for(const side of [-1,1]) {
        const stride=step*side, lift=Math.max(0,side*Math.cos(a));
        const ink=side<0?'#24183e':'#100e26';
        const foot=14*stride-4*lift;
        limb(0,-30-bob,7*stride+6*lift,-16-2*lift,foot,-3-6*lift,6,ink);
        limb(foot-1,-3-6*lift,foot+2,-3-6*lift,foot+5,-2-6*lift,4,ink);
        limb(2,-49-bob,-7*stride,-37-bob,4-13*stride,-27-bob-3*Math.abs(step),5,ink);
      }
      limb(0,-32-bob,1,-43-bob,2,-49-bob,15,'#12102a');
      g.fillStyle='#100c23';g.beginPath();g.ellipse(4,-61-bob,6.7,8,.12,0,7);g.fill();
      limb(-5,-49-bob,-3,-52-bob,0,-53-bob,1.3,'#bd70bc');
      g.restore();
    }
    return t=>{
      g.clearRect(0,0,320,260);g.save();g.translate(-748,-210);
      g.beginPath();g.rect(768,216,284,34);g.rect(766,255,286,45);g.rect(794,308,226,65);
      g.moveTo(838,374);g.lineTo(957,374);g.lineTo(942,462);g.lineTo(857,462);g.closePath();g.clip();
      for(let i=0;i<42;i++) {
        const x=774+i*73%268,y=220+i*17%39;
        g.globalAlpha=.52+.46*Math.sin(i*3+t*(1+i%4*.4));
        g.fillStyle=i%3?'#fffaff':'#7afaff';g.fillRect(x,y,1.7,1.7);
        if(i%8===0){g.fillRect(x-2,y,5,1);g.fillRect(x,y-2,1,5);}
      }
      const plane=(t+8)%43;
      g.globalAlpha=.88;g.save();g.translate(762+plane*10,242-plane*.56);
      g.fillStyle='#bee8ff';g.fill(new Path2D('M-7 -3L-4 0H0L-3 -5H-1L4 0L9 1L4 2L-1 5H-3L0 2H-6Z'));
      if(t%1.4<.28){g.fillStyle='#ff527f';g.fillRect(-7,-3,3,2);}
      g.restore();
      const meteor=(t+17)%29;
      if(meteor<1.1) {
        g.save();g.translate(996-149*meteor,210+54*meteor);g.rotate(-.35);
        const trail=g.createLinearGradient(0,0,58,0);trail.addColorStop(0,'white');trail.addColorStop(1,'#74ffff00');
        g.fillStyle=trail;g.fillRect(0,0,58,1.7);g.restore();
      }
      lights.forEach(([x,y],i)=>{
        g.globalAlpha=.76;g.fillStyle=Math.sin(i*13+Math.floor(t/(3+i%6)))>.24 ? (i%2?'#ff9cc8':'#ffeaba'):'#181641';
        g.fillRect(x,y,3.5,3);
      });
      g.globalAlpha=1;
      for(const [period,offset,dir,h] of [[17,2,1,1],[23,13,-1,.86]]) {
        const phase=(t+offset)%period;
        if(phase<5) walker(phase,dir>0?781+phase*47:1016-phase*47,h,dir);
      }
      for(const x of [780,845,924,1000]) g.clearRect(x-3,210,8,255);
      g.clearRect(900,370,7,96);g.clearRect(887,415,29,24);
      g.restore();
    };
  }

  function catVisits(scene,run,portrait) {
    const places = portrait
      ? [[515,546,.9,-18],[395,277,.95,7],[621,326,.82,16],[560,391,.55,0],[0,44,.65,0]]
      : [[573,389,1.15,-19],[493,122,1.12,7],[1037,383,.93,17],[809,347,.63,0],[0,44,.73,0]];
    const peeks=places.map(([x,y,size,angle],i)=>{
      const light=i===4;
      const parent=light ? scene.querySelectorAll('.tube-lamp.rose .fixture')[1] : scene;
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
      svg.setAttribute('viewBox','0 0 60 48');svg.setAttribute('width',60*size);svg.setAttribute('height',48*size);
      svg.setAttribute('x',x-30*size);svg.setAttribute('y',y-48*size);
      svg.style.cssText='overflow:hidden;pointer-events:none;left:'+(x-30*size)+'px;top:'+(y-48*size)+'px;transform:rotate('+angle+'deg)';
      svg.innerHTML='<g><path fill="#17132c" stroke="#c65d9e" stroke-width="1.5" d="M7 44L8 7 22 18Q30 15 38 18L52 6 53 42Q33 57 7 44Z"/><path fill="#fc87b9" d="M11 13L18 20 11 22M48 13L42 20 49 23"/><path fill="#ffdbc8" d="M16 39Q30 33 45 39Q31 52 16 39"/><path stroke="#62fffd" stroke-width="4" stroke-linecap="round" d="M16 29l7 2M37 31l7 -2"/><path stroke="#ff7fa7" stroke-width="3" d="M28 37h4"/><path stroke="#221735" stroke-width="9" stroke-linecap="round" d="M9 47h7M44 47h7"/></g>';
      parent.append(svg);svg.style.display='none';return svg;
    });
    let last=-1;
    return ()=>{
      const time=run.currentTime||0,phase=time%17000;
      const slot=phase>6100&&phase<9800 ? 0 : phase>11700&&phase<15100 ? 1 : -1;
      const index=slot<0 ? -1 : (Math.floor(time/17000)*2+slot)%peeks.length;
      if(index===last) return;
      if(last>=0) peeks[last].style.display='none';
      last=index;
      if(index<0) return;
      const svg=peeks[index];svg.style.display='block';
      svg.firstElementChild.animate([48,3,0,5,3,48].map((y,i)=>({transform:'translateY('+y+'px)',offset:[0,.18,.33,.65,.82,1][i]})),{duration:3200,fill:'both',easing:'ease-in-out'});
    };
  }


  // The fallen OUT OF ORDER sign lifts off the carpet, hovers while the floor cracks,
  // then spirals into the opening and is gone just before the camera falls (t=1.03 s).
  // Godot: a Tween on the sign's Sprite2D position, rotation and scale.
  function suckSign(sign, cfg) {
    if (!sign) return;
    const [[x1,y1],[x2,y2],[x3,y3],[x4,y4]] = cfg.signSteps;
    sign.style.zIndex='15';
    sign.animate([
      {transform:cfg.signRest,filter:'none',easing:'ease-out'},
      {offset:.3,transform:`translate(${x1}px,${y1}px) skewX(-6deg) rotate(9deg) scale(.96,.86)`,filter:'drop-shadow(0 0 6px #bd27ff)',easing:'ease-in-out'},
      {offset:.46,transform:`translate(${x2}px,${y2}px) skewX(2deg) rotate(-7deg) scale(.94,.92)`,filter:'drop-shadow(0 0 10px #d750ff)',easing:'ease-in'},
      {offset:.76,transform:`translate(${x3}px,${y3}px) skewX(12deg) rotate(250deg) scale(.5,.42)`,filter:'drop-shadow(0 0 14px #ff6ce0)',opacity:1,easing:'ease-in'},
      {transform:`translate(${x4}px,${y4}px) skewX(0) rotate(640deg) scale(0,0)`,filter:'drop-shadow(0 0 4px #bd27ff)',opacity:.2}
    ],{duration:1000,fill:'forwards'});
  }

  // Godot: crack the floor in room coordinates, then drive the camera through
  // the opening. Keep the existing intro responsible for the actual descent.
  function floorDrop(cab,seed,launch,audio) {
    const room=cab.closest('.fighter-start'), cfg=roomCfg(room), stage=stageOf(room);
    const [hx,hy]=cfg.hole;
    room.inert=true;
    const intro=document.createElement('canvas');
    intro.style.cssText='position:fixed;inset:0;width:100%;height:100%;opacity:0;pointer-events:none;z-index:1000';
    room.after(intro);
    window.AVAbyssIntro.paintIntro(intro,0,false,seed);
    room.style.willChange='transform';
    const floor=document.createElement('canvas');
    floor.width=cfg.w;floor.height=cfg.h;floor.className='floor-break';
    floor.style.cssText=`position:absolute;inset:0;z-index:14;pointer-events:none;clip-path:${cfg.floorClip}`;
    room.querySelector('.cat-lane')?.animate([{opacity:1},{opacity:0}],{duration:300,fill:'forwards'});
    stage.append(floor);
    suckSign(cab.querySelector(':scope > .ooo-note'), cfg);
    const g=floor.getContext('2d'),start=performance.now();
    const bounds=stage.getBoundingClientRect();
    const focusX=bounds.left+hx*bounds.width/cfg.w,focusY=bounds.top+hy*bounds.height/cfg.h;
    room.style.transformOrigin=focusX+'px '+focusY+'px';
    const clamp=n=>Math.min(1,Math.max(0,n));
    const rays=Array.from({length:14},(_,i)=>Array.from({length:13},(_,j)=>{
      const a=i*Math.PI/7+.11*Math.sin(i*17+j*7),r=j*(13+4*Math.sin(i*3));
      return [r*Math.cos(a),r*Math.sin(a)*.71];
    }));
    const rim=Array.from({length:64},(_,i)=>{
      const a=i*Math.PI/32,r=1+.067*Math.sin(i*13.7)+.05*Math.sin(i*4.1)+.035*Math.cos(i*2.57);
      return [131*r*Math.cos(a),84*r*Math.sin(a)];
    });
    function ring(size,y,color,edge) {
      g.beginPath();rim.forEach(([x,h])=>g.lineTo(x*size,h*size+y));g.closePath();
      g.fillStyle=color;g.fill();g.strokeStyle=edge;g.lineWidth=2;g.stroke();
    }
    let impact=false;
    function frame(now) {
      if(!room.isConnected) {intro.remove();return;}
      const t=(now-start)/1000;
      if(t>=2.28) {intro.remove();launch(seed);return;}
      const open=clamp((t-.43)/.83),fall=clamp((t-1.03)/1.25);
      const zoom=1+17*fall**3,shake=Math.sin(t*86)*4*Math.sin(open*Math.PI);
      // Center only as fast as the magnified carpet fills the viewport.
      const center=Math.min(fall,(zoom-1)*.62);
      room.style.transform='translate('+((innerWidth/2-focusX)*center+shake)+'px,'+((innerHeight/2-focusY)*center+shake*.6)+'px) scale('+zoom+')';
      g.clearRect(0,0,cfg.w,cfg.h);g.save();g.translate(hx,hy);
      g.shadowBlur=10;g.shadowColor='#bd27ff';
      rays.forEach((points,i)=>{
        g.beginPath();points.slice(0,1+Math.floor(12*clamp(t*1.8-i*.015))).forEach(([x,y])=>g.lineTo(x,y));
        g.strokeStyle='#160822';g.lineWidth=5+6*open;g.stroke();
        g.lineWidth=1.7;g.strokeStyle='#ffd7ff';g.stroke();
      });
      if(open>0) {
        if(!impact){impact=true;audio.sfx('bump');}
        const r=1-(1-open)**2;
        ring(r,0,'#471752','#ffe1ff');g.shadowBlur=0;g.save();g.clip();
        for(let i=1;i<10;i++) ring(r*(1-i*.087),r*i*3.2,i<3?'#240d3d':'#09051b',i<4?'#8b318f':'#281146');
        const haze=g.createRadialGradient(0,0,0,0,0,92);
        haze.addColorStop(0,'#03020e');haze.addColorStop(1,'#10031d00');
        g.fillStyle=haze;g.fillRect(-165,-110,330,220);g.restore();
        for(let i=0;i<54;i++) {
          const [x,y]=rim[i],p=clamp((t-.48-(i%11)*.061)/.98);
          if(!p||p>=1) continue;
          g.save();g.translate(x*r*(1-p),y*r*(1-p)-Math.sin(p*Math.PI)*36+22*p);
          g.rotate(p*9+i);g.scale(1-p,1-p);g.fillStyle=i%3?'#411943':'#ff8ddc';
          g.beginPath();g.moveTo(-6,-5);g.lineTo(8,-3);g.lineTo(3,8);g.lineTo(-5,3);g.fill();g.restore();
        }
      }
      g.restore();
      intro.style.opacity=clamp((fall-.65)/.34);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }


  // Ambient effects share the painted room's coordinates. The runner is clipped
  // at the two foreground silhouettes so it disappears behind the equipment.
  function animateAisle(host, audio, portrait) {
    const scene = document.createElement('div');
    scene.className = 'aisle-life';
    scene.innerHTML = `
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
              <path class="paw back" d="M40 40 Q34 51 42 56 L40 64 Q52 68 52 62 L47 60 L52 45Z"/>
              <path class="paw front" d="M73 41 L83 42 81 60 Q91 61 88 65 L76 65Z"/>
              <path d="M33 45 C33 22 64 30 75 30 L87 26 Q98 48 80 51 L57 49 Q30 63 33 45Z"/>
              <path class="paw front" d="M42 39 Q34 50 44 56 L41 64 Q53 68 53 63 L48 60 L54 44Z"/>
              <path class="paw back" d="M74 42 L84 43 81 60 Q91 61 89 65 L76 65Z"/>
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
    backRow(scene,audio,portrait);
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
      heart.style.left=cat.offsetLeft+new DOMMatrix(getComputedStyle(cat).transform).m41+(portrait ? cat.parentElement.offsetLeft : 820)+'px';
      scene.append(heart); bonus(heart); heart.getAnimations()[0].onfinish=()=>heart.remove();
    });
    const street=nightStreet(scene,portrait),visit=catVisits(scene,run,portrait);
    const tick=setInterval(()=>{if(!document.hidden && run.playState==='running'){street(run.currentTime/1000);visit();}},50);
    return {pause:()=>run.pause(),play:()=>run.play(),cancel(){clearInterval(tick);run.cancel();}};
  }

  // The cabinet owns only an attract loop. The second press delegates to the
  // regular Abyss entry point, which is the sole owner of the run and save.
  function mountAbyss(cab, audio, calm, launch, cfg) {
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
    project(cab.querySelector('.abyss-marquee'),148,43,cfg.marquee);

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
        if(calm()) launch(seed); else floorDrop(cab,seed,launch,audio);
        return;
      }
      if (cab.dataset.power!=='off') return;
      const screen = cab.querySelector('.broken-screen');
      if (screen) screen.dataset.crtPower = 'on';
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
    const portrait = room.classList.contains('portrait-lounge');
    const cfg = roomCfg(room);
    const stage = portrait ? host.querySelector('.portrait-diorama-stage') : host;
    const live = host.querySelector('.arc-cab.live'), broken = host.querySelector('.broken');
    const observer=fitRoom(room,host,calm);
    room.classList.toggle('quiet-street',calm());
    const runner=calm() ? null : animateAisle(stage,audio,portrait);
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
      const screen = live.querySelector('.arc-cab-screen');
      if (screen) screen.dataset.crtPower = 'on';
      demo.hidden=false; epoch=performance.now();
      live.classList.add('duel');
      refresh();
    }
    function tour(step) {
      const screen = live.querySelector('.arc-cab-screen');
      if (screen) screen.dataset.crtPower = 'on';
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
    const next = attract.show ? ['Show saved game',()=>attract.show(false)] : ['Next town',()=>tour(1)];
    const prev = attract.show ? next : ['Previous town',()=>tour(-1)];
    const duel = attract.show ? ['Show party and location',()=>attract.show(true)] : ['Show combat',fight];
    live.querySelectorAll('.arc-stick:not(.second),.arc-p-btns b:first-child,.b3,.b6').forEach(el=>bind(el,...next));
    live.querySelectorAll('.b1,.b4').forEach(el=>bind(el,...prev));
    live.querySelectorAll('.arc-p-btns b:last-child,.b2,.b5,.arc-stick.second').forEach(el=>bind(el,...duel));
    const abyss=mountAbyss(broken,audio,calm,launch,cfg);
    const volume=host.querySelector('.sound-dial');
    volume.classList.toggle('silent',audio.muted);
    bind(volume,'Toggle game sound',()=>document.getElementById('mute-chip').click());
    host.querySelectorAll('[data-crt-next],[data-crt-prev],[data-crt-theatre]').forEach(el=>bind(el,el.title));
    return {
      pause(v) { paused=v; abyss.pause(v); if (runner) v ? runner.pause() : runner.play(); refresh(); },
      destroy() { runner?.cancel(); observer.disconnect(); clearInterval(timer); abyss.destroy(); }
    };
  }
  const portraitLayout = {w:380,h:823, glass:[58,205,237,207,254,341,68,342],
      sign:[59,135,195,59],panel:[68,412,226,147],player:[33,580,276,138],
      tv:[[313,174,51,52],[316,261,44,39]],stick:[81,348,194,48]};
  function mountPortrait(host,attract,audio,render,calm,launch,play) {
    const room=host.parentElement, find=s=>host.querySelector(s);
    const sign=find('#cab-sign'), slot=find('#recess'), crt=find('#cab-play'), cycle=find('#cab-cycle');
    const screen=crt.parentElement, glass=find('.rift'), stage=find('.cab-player');
    const keys=[...host.querySelectorAll('.cab-key:not(#settings-path)')];
    const labels=keys.map(k=>k.querySelector("strong").textContent), title=crt.ariaLabel;
    const demo=document.createElement('canvas');
    demo.width=256; demo.height=144; demo.hidden=true;
    screen.prepend(demo);
    let variant, runner, paused=false, broken=false, entering=false, zoom=false;
    let repairTimer, portalTimer, tick, seed, map, start;
    function rect(el,[x,y,w,h]){
      Object.assign(el.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});
    }
    function fit(){
      const w=room.clientWidth,h=room.clientHeight;
      const mode='tall', tall=true;
      const cfg=portraitLayout;
      // Trim ceiling and carpet first on short phones. Keep the shelf in view.
      const scale=Math.min(w/cfg.w,h/745);
      const trim=Math.max(0,(cfg.h-h/scale)/2);
      const safe=getComputedStyle(room);
      const inset=name=>(parseFloat(safe.getPropertyValue(name))||0)/scale;
      host.style.setProperty('--utility',Math.max(74,trim+inset('--safe-top')+5)+'px');
      host.style.setProperty('--fall',Math.min(614,630-trim-inset('--safe-bottom'))+'px');
      host.style.transform='translate(-50%,-50%) scale('+scale+')';
      host.style.setProperty('--zoom',Math.min((w-36)/500,(h-76)/320)/scale);
      if(mode===variant) return;
      variant=mode;
      room.dataset.layout=mode;
      room.classList.toggle('quiet-street',calm());
      host.style.width=cfg.w+'px';
      host.style.height=cfg.h+'px';
      project(screen,334,248,cfg.glass);
      rect(sign,cfg.sign); rect(slot,cfg.sign);
      sign.style.backgroundPosition=-cfg.sign[0]+'px '+(-cfg.sign[1])+'px';
      sign.style.backgroundSize=cfg.w+'px '+cfg.h+'px';
      rect(find('.cab-panel'),cfg.panel); rect(cycle,cfg.stick);
      const [x,y,width,height]=cfg.stick;
      rect(find('#cab-prev'),[x,y,width*.3,height]);
      rect(find('#cab-demo'),[x+width*.52,y,width*.48,height]);
      rect(cycle,[x+width*.3,y,width*.22,height]);
      rect(stage,cfg.player);
      host.querySelectorAll('.crt-tv').forEach((tv,i)=>{
        tv.hidden=!cfg.tv[i];
        if(!tv.hidden) rect(tv,cfg.tv[i]);
      });
      runner?.cancel();
      find('.aisle-life')?.remove();
      if(calm()) host.insertAdjacentHTML('afterbegin','<div class="aisle-life"><span class="open-sign"></span></div>');
      else runner=animateAisle(host,audio,tall);
      if(paused) runner?.pause();
      if(zoom) find('.aisle-life').inert=true;
    }
    fit();
    const observer=new ResizeObserver(fit);
    observer.observe(room);
    function refresh(){
      clearInterval(tick);
      attract.pause(paused || broken || !demo.hidden);
      if(paused || entering) return;
      function draw(){
        if(document.hidden) return;
        const ms=calm()?540:performance.now()-start;
        if(!broken) return spar(demo,render,ms);
        const span=map.width*glass.height/glass.width;
        glass.getContext('2d').drawImage(map,0,(map.height-span)*ms/5500,map.width,span,0,0,glass.width,glass.height);
      }
      if(broken || !demo.hidden){
        draw();
        if(!calm()) tick=setInterval(draw,66);
      }
    }
    cycle.onclick=()=>{
      if(attract.show) attract.show(!screen.classList.contains('show-save'));
      else {
        if(!demo.hidden) attract.changeTown(1);
        demo.hidden=!demo.hidden; start=performance.now(); refresh();
      }
    };
    find('#cab-prev').onclick=()=>{
      if(attract.show) return attract.show(false);
      demo.hidden=true;refresh();attract.changeTown(-1);
    };
    find('#cab-demo').onclick=()=>{
      if(attract.show) return attract.show(true);
      demo.hidden=false;start=performance.now();refresh();
    };
    function flip(){
      if(entering) return;
      clearTimeout(repairTimer);
      broken=!broken;
      host.classList.toggle('failed',broken);
      slot.hidden=glass.hidden=!broken;
      cycle.disabled=find('#cab-demo').disabled=find('#cab-prev').disabled=broken;
      sign.ariaLabel=broken?'Repair Anime VS+':'Anime VS+ marquee';
      keys.forEach((k,i)=>{
        k.disabled=broken;
        k.querySelector("strong").textContent=broken?'Out of Order':labels[i];
      });
      if(broken){
        const saved=window.AVAbyssView.loadRun({preview:true});
        seed=saved?.seed ?? ((Date.now() ^ 0xA5A5) >>> 0);
        map=window.AVAbyssView.previewMap(seed,saved?.depth ?? 0);
        crt.ariaLabel=saved?'Resume The Abyss':'Enter The Abyss';
        start=performance.now();
        repairTimer=setTimeout(flip,5000);
      } else {
        map=null; crt.ariaLabel=title;
      }
      refresh();
    }
    sign.onclick=slot.onclick=flip;
    crt.onclick=()=>{
      if(entering) return;
      if(!broken) return play();
      entering=true;
      clearTimeout(repairTimer);
      host.inert=true;
      host.classList.add('entering');
      refresh();
      portalTimer=setTimeout(()=>launch(seed),calm()?0:1100);
    };
    function focusDeck(value){
      zoom=value;
      find('#bb-inline').inert=false;
      host.classList.toggle('listening',value);
      for(const child of host.children) if(child!==stage) child.inert=value;
      find('.bb-return').hidden=!value;
      find('.bb-expand').hidden=value;
      find(value?'.bb-return':'.bb-expand').focus({preventScroll:true});
    }
    find('.bb-expand').onclick=()=>focusDeck(true);
    find('.bb-return').onclick=()=>focusDeck(false);
    stage.addEventListener('click',e=>{
      if(!zoom && e.target.closest('.bb-deck,.bb-skin-key')) focusDeck(true);
    });
    host.onkeydown=e=>{if(zoom && e.key==='Escape') focusDeck(false);};
    return {
      pause(v){paused=v; v?runner?.pause():runner?.play(); refresh();},
      destroy(){observer.disconnect();runner?.cancel();clearInterval(tick);clearTimeout(repairTimer);clearTimeout(portalTimer);}
    };
  }
  return {mount, mountPortrait, enter, leave, freeze};
})();
