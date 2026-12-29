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
    const lamps=[];
    const layout = portrait
      ? [[394,157,false,.57],[564,180,true,.54],[329,4,false,1],[561,115,true,.84]]
      : [[755,148,false,.55],[974,154,true,.58],[696,29,false,.91],[1020,97,true,.87]];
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
    const screens = portrait ? [[563,412,9,26,1,13],[580,402,13,40,2,15]] :
      [[666,354,26,62,0,-16],[706,360,22,51,1,-17],[747,370,19,44,2,-18],[772,381,16,30,3,-3],
       [911,381,16,30,0,3],[935,370,19,44,3,18],[967,360,22,51,2,17],[999,354,26,62,1,16]];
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
      : 'left:708px;top:202px;width:320px;height:248px;clip-path:polygon(0 0,100% 0,100% 40%,58% 100%,33% 100%,0 36%)';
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
      : [[635,426,1,-19],[493,52,1,7],[1050,391,.93,17],[826,355,.63,0],[0,44,.73,0]];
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
      heart.style.left=cat.offsetLeft+new DOMMatrix(getComputedStyle(cat).transform).m41+cat.parentElement.offsetLeft+'px';
      scene.append(heart); bonus(heart); heart.getAnimations()[0].onfinish=()=>heart.remove();
    });
    const street=nightStreet(scene,portrait),visit=catVisits(scene,run,portrait);
    const tick=setInterval(()=>{if(!document.hidden && run.playState==='running'){street(run.currentTime/1000);visit();}},50);
    return {pause:()=>run.pause(),play:()=>run.play(),cancel(){clearInterval(tick);run.cancel();}};
  }

  // Coordinates in the three approved paintings, at 823 or 450 design pixels high.
  // Wide retains the centre aisle with an extra 90px of wall on the left.
  const layouts = {
    tall: {w:380,h:823, glass:[58,205,237,207,254,341,68,342],
      sign:[59,135,195,59],panel:[68,412,226,147],player:[33,580,276,138],
      tv:[[313,174,51,52],[316,261,44,39]],stick:[81,348,194,48]},
    standard: {w:800,h:450,glass:[90,94,289,96,301,212,95,213],
      sign:[90,28,215,53],panel:[94,276,235,118],player:[559,268,167,95],
      tv:[[536,118,111,106],[680,114,78,48],[680,185,79,50]],stick:[109,219,188,40]},
    wide: {w:976,h:450,glass:[181,92,381,94,391,209,188,210],
      sign:[181,27,214,52],panel:[186,271,235,115],player:[650,263,162,93],
      tv:[[626,115,114,105],[771,112,76,46],[771,182,77,49]],stick:[201,216,188,40]}
  };
  function mount(host,attract,audio,render,calm,launch,play) {
    const room=host.parentElement, find=s=>host.querySelector(s);
    const sign=find('#cab-sign'), slot=find('#recess'), crt=find('#cab-play'), cycle=find('#cab-cycle');
    const screen=crt.parentElement, glass=find('.rift'), stage=find('.cab-player');
    const keys=[...host.querySelectorAll('.cab-key:not(#settings-path)')];
    const labels=keys.map(k=>k.textContent), title=crt.ariaLabel;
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
      const mode=w<h?'tall':w>=2*h?'wide':'standard';
      const cfg=layouts[mode], tall=mode==='tall';
      // Trim ceiling and carpet first on short phones. Keep the shelf in view.
      const scale=tall ? Math.min(w/cfg.w,h/710) : Math.min(w/cfg.w,h/cfg.h);
      const trim=Math.max(0,(cfg.h-h/scale)/2);
      const safe=getComputedStyle(room);
      const inset=name=>(parseFloat(safe.getPropertyValue(name))||0)/scale;
      host.style.setProperty('--utility',Math.max(74,trim+inset('--safe-top')+5)+'px');
      host.style.setProperty('--fall',Math.min(620,636-trim-inset('--safe-bottom'))+'px');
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
      find('#bb-inline').inert=!tall && !zoom;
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
        k.firstElementChild.textContent=broken?'Out of Order':labels[i];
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
      find('#bb-inline').inert=variant!=='tall' && !zoom;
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
  return {mount};
})();
