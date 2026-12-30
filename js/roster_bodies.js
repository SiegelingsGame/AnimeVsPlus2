// Original 64px encounter bodies. The shared creature renderer adds the ink edge,
// mirrors facings and caches frames. Ground contact is row 59, independent of bulk.
(function (root) {
  'use strict';
  const C = root.AVCustom;
  const bodies = {};
  const ink = '#20192f', ivory = '#fff4cf';
  // Each letter is one native pixel. Dark jaw gaps keep the fangs apart at icon size.
  const hound = [
    '.a........a',
    '.aa......aa',
    '.aba....aba',
    '.acbaaaabca',
    '.acbcbbcbbaa',
    '..bbccccbbba',
    '.abbbaabbbbbba',
    'abbbaaadddaaaaaaa',
    '.abbbbaeeabbcccaaa',
    '..abacbbbbbbbbbaa',
    '.abbbbaeeaaeaaaa',
    'aabbcaaeaadaaeaa',
    '.abcbaaaaaaaaaba',
    '..abaabbccccbba',
    '.aba.aaabbbbaa',
    '..a....aaaaa'
  ];
  const skull = [
    'ee...........',
    '.ecc.......c',
    '..bccc...cc',
    '...bbcbbbcba',
    '..ccbbbccbbba',
    'ccbbbbbbabcbaa',
    '.bbcbbaadddaaaa',
    '..bcbaaaeabbccaaa',
    '.bbbbaabbbbcbbaaaa',
    'bbbaabbbbbbbbbbbba',
    '..baaaeeaaaeaaaaa',
    '.baabaeaaaadaaa',
    '..abaaabaaaaaea',
    '...abbbccccbbba',
    '....aabbbbbaaa',
    '......aaaaa'
  ];
  // Shared 64px rig primitives. Only the feet advance during a walk. Contact
  // shadows, navigation and battle slots remain under the existing renderers.
  function giant({family, variant:v, dark, mid, light, glow, hit, strike, step,
    bob, lean, box, gem, shape, g, i}) {
    const eye=hit?dark:glow;
    function oval(x,y,w,h,color) {
      for(let row=-h;row<=h;row++) {
        const n=Math.round(w*Math.sqrt(1-row*row/(h+.35)**2));
        box(x-n,y+row,n*2+1,1,color);
      }
    }
    function rod(x,y,X,Y,r,c) {
      const n=Math.max(1,Math.abs(X-x),Math.abs(Y-y));
      for(let j=0;j<=n;j++) box(Math.round(x+(X-x)*j/n)-r,Math.round(y+(Y-y)*j/n)-r,2*r+1,2*r+1,c);
    }
    function horn(x,y,dir) {
      shape(light,x-4,y,x+dir*8,y-12,x+dir*4,y-3,x+3,y+1);
      shape(ivory,x-2,y-2,x+dir*8,y-12,x+1,y-2);
    }
    if(family==='crab') {
      for(const d of [-1,1]) {
        for(let j=0;j<3;j++) {
          const x=31+d*(24-5*j),y=56+j%2*2+step*d;
          rod(31+d*8,39,x,39+j*3,2,dark);
          rod(x,39+j*3,x+d*2,y,1,mid);
          box(x-1,39+j*3,3,3,light);
        }
        g.save();g.translate(31,0);g.scale(d,1);
        const lift=strike?7:d*bob;
        rod(11,38,24,29-lift,3,dark);
        oval(21,24-lift,7,7,mid);
        shape(mid,14,24-lift,15,11-lift,21,17-lift,23,25-lift,28,14-lift,28,27-lift);
        shape(light,15,11-lift,20,17-lift,16,19-lift);
        box(16,23-lift,3,4,light);
        rod(5,31,7,22+bob,2,dark);oval(7,21+bob,3,3,ink);box(6,20+bob,3,2,eye);
        g.restore();
      }
      oval(31,39+bob,17,10,dark);oval(31,36+bob,16,8,mid);
      shape(light,15,36+bob,23,28+bob,38,28+bob,26,32+bob);
      gem(31,37+bob,6,dark);gem(31,37+bob,4,glow);
      for(let j=0;j<3;j++) box(24+j*5,45+bob,3,2,ivory);
      return;
    }
    if(family==='root') {
      for(const d of [-1,1]) {
        const x=31+14*d;
        shape(dark,30,38,x,39,x+d*3,51,31+26*d,59,31+16*d,57,x-d*6,60,x-d*5,52);
        rod(x-d*4,42,x,54+step*d,2,mid);
        const y=strike?39:26+d*bob;
        rod(x,34,31+22*d,y,3,dark);
        for(let j=-1;j<=1;j++) rod(31+22*d,y,31+(23+j*4)*d,y-9+j*3,1,mid);
        rod(x-d*4,26,x+d*5,9,2,dark);rod(x,18,x-d,7,1,mid);
        oval(x+3*d,10,7,5,'#50734b');oval(x,9,5,3,'#96ad57');
      }
      g.translate(lean,bob);
      shape(mid,17,17,28,22,38,13,46,18,41,36,46,48,15,48,21,32);
      for(let j=0;j<5;j++) rod(20+5*j,43,23+4*j,32+j%2*4,1,dark);
      oval(31,11,12,7,'#415e45');oval(30,8,9,4,'#86a84e');
      for(const x of [24,36]) {oval(x,28,5,4,ink);box(x-2,28,5,2,eye);}
      gem(31,38,6,ink);gem(31,38,3,glow);
      return;
    }
    if(family==='boar') {
      for(const [j,x] of [11,20,33,42].entries()) {
        const k=x+(j%2?step:-step)*2;
        rod(x,40,k,56,3,j%2?mid:dark);box(k-3,55,8,5,ink);
      }
      g.translate(lean,bob);
      oval(26,36,21,15,dark);oval(26,33,20,12,mid);
      for(let j=0;j<6;j++) {
        const x=7+j*6,y=13+Math.abs(j-3)*3;
        shape('#386244',x,y,x+9,y+7,x+8,34,x+3,29);
        shape(glow,x,y,x+6,y+5,x+5,y+11);
      }
      oval(42,35,12,13,dark);shape(mid,32,20,45,27,37,34);
      box(43,32,8,4,ink);box(46,33,5,2,ivory);
      oval(52,42,6,5,light);box(51,40,2,4,ink);box(56,40,2,4,ink);
      shape(ivory,32,40,40,44,48,41,42,49,35,48);
      shape(ivory,53,46,58,41,59,33,59,45,55,49);
      return;
    }
    if(family==='centipede') {
      // Legs sweep perpendicular to the curved spine, under the overlapping plates.
      const path=[[9,44],[15,49],[23,52],[32,51],[39,47],[39,40],[32,36],[23,35],[16,32],[14,25],[18,18],[25,13],[33,12],[41,15],[46,22]];
      path.forEach(([x,y],j)=>{
        const [px,py]=path[j?j-1:1],a=Math.atan2(y-py,x-px);
        y+=Math.round(Math.sin(j+i*Math.PI/2));
        for(const d of [-1,1]) {
          const k=a+d*1.8+step*.18;
          const tx=Math.max(2,x+Math.round(11*Math.cos(k)));
          const ty=Math.max(2,Math.min(60,y+Math.round(11*Math.sin(k))));
          rod(x,y,tx,ty,0,light);box(tx,ty,2,2,glow);
        }
        oval(x,y,6,5,dark);oval(x,y-1,5,3,mid);box(x-2,y-3,4,2,j%3===i%3?glow:light);
      });
      g.translate(lean,bob);
      oval(47,28,9,8,dark);oval(47,26,8,6,mid);
      for(const d of [-1,1]) {
        const x=47+d*5;
        rod(x,22,x+d*4,11,0,ink);gem(x+d*4,11,2,glow);
        box(x-2,26,4,3,eye);
        shape(ivory,x-2,33,x+2,33,x+d*2,39,47+d,42);
      }
      return;
    }
    if(family==='sunwyrm') {
      // Layered wing fans hinge at the shoulders. The tail curls behind the talons.
      g.translate(lean,bob);
      const flap=[0,5,10,4][i];
      for(let j=0;j<32;j++) {
        const y=40+Math.round(14*Math.sin((j+step)/12));
        box(7+j,y,1,2+Math.floor(j/8),dark);box(7+j,y,1,2,light);
      }
      gem(8,40,4,glow);
      for(const d of [-1,1]) {
        for(let j=2;j>=0;j--) {
          const x=31+d*(27-j*2),y=6+flap+10*j;
          shape(dark,31,27,x,y,x-d*3,y+11,31+d*11,38+j*2);
          shape(mid,31+d*6,26,x,y,x-d*5,y+10,31+d*9,35+j*2);
          rod(31+d*8,26+j*4,x,y,0,ivory);
        }
        rod(31+d*5,35,31+d*11,44,3,dark);
        for(let k=0;k<3;k++) box(28+d*11+k*3,44,2,4-k%2,ivory);
      }
      oval(31,31,10,13,dark);
      for(let j=0;j<4;j++) shape(light,22+j,27+j*4,31,30+j*4,40-j,27+j*4,31,34+j*4);
      gem(31,32,5,glow);
      g.translate(0,strike?4:0);
      for(const d of [-1,1]) {
        horn(31+d*7,16,d);
        shape(light,31+d*6,18,31+d*18,12,31+d*12,23,31+d*16,25,31+d*6,27);
      }
      oval(31,19,11,9,dark);oval(31,16,9,7,mid);gem(31,13,5,glow);
      for(const x of [23,34]) {box(x,18,6,4,ink);box(x+1,19,4,2,eye);}
      box(26,22,11,4,light);box(26,26,11,strike?6:2,ink);
      for(const x of [27,34]) box(x,26,2,3,ivory);
      return;
    }
    if(family==='cobra') {
      g.translate(lean,0);
      for(let j=0;j<2;j++) {
        oval(29,53-j*8,21-j*5,6,dark);oval(28,51-j*8,19-j*5,4,mid);
        for(let k=0;k<5;k++) gem(17+6*k,51-j*8,2,light);
      }
      for(let y=43;y>=20;y--) {
        const x=29+Math.round(6*Math.sin((y-20)*.23+i*.4));
        box(x-5,y,12,1,dark);box(x-4,y,9,1,mid);box(x+2,y,4,1,y%4?light:dark);
      }
      g.translate(0,bob+(strike?4:0));
      for(const d of [-1,1]) {
        oval(31+d*10,23,9,13,dark);oval(31+d*11,21,7,10,mid);
        gem(31+d*12,20,6,light);gem(31+d*12,20,4,ink);
      }
      oval(31,20,11,9,dark);oval(31,18,10,7,mid);gem(31,14,4,glow);
      for(const x of [24,34]) {box(x,18,6,4,ink);box(x+1,19,4,2,eye);}
      box(25,24,13,5,ink);
      for(const x of [26,35]) shape(ivory,x,24,x+3,24,x+1,31);
      if(strike) {rod(31,27,32,34,0,glow);box(31,34,4,1,glow);}
      return;
    }
    if(family==='spider') {
      // Far pairs flex in opposition to the two foreground pairs on each side.
      function legs(pair) {
        for(const d of [-1,1]) for(let j=pair;j<pair+2;j++) {
          const x=31+d*(21-4*j), y=16+j*6+(j===0?bob*2:0);
          const foot=31+d*(26-6*j), toe=57-(j%2)*4-(step*d===(j%2?1:-1)?6:0);
          const hip=31+d*6+lean;
          rod(hip,39+bob,x,y,2,ink);rod(x,y,foot,toe,2,ink);
          rod(hip,38+bob,x,y,1,mid);rod(x,y,foot,toe-4,1,mid);
          rod(x,y,x+d,y+7,0,light);box(x-2,y-1,4,3,glow);
          box(foot-1,toe-6,3,2,light);
        }
      }
      legs(0);
      g.save();g.translate(lean,bob);
      oval(31,24,15,17,dark);oval(30,21,13,14,mid);
      if(v===1) {
        for(const d of [-1,1]) horn(31+d*10,18,d);
        gem(31,20,9,dark);gem(31,20,6,glow);
      } else if(v===2) {
        for(let j=0;j<3;j++) {
          oval(25+j*6,14+j%2*4,4,5,light);gem(25+j*6,14+j%2*4,3,glow);
        }
      } else {
        shape(light,22,11,40,11,32,19,40,27,22,27,30,19);
        gem(31,19,4,glow);
        if(v===3) for(let j=0;j<5;j++) gem(19+j*6,12+Math.abs(2-j)*3,3,ivory);
      }
      g.restore();
      legs(2);
      g.translate(lean,bob+(strike?4:0));
      oval(31,39,12,10,ink);oval(31,37,10,8,dark);
      for(const d of [-1,1]) {
        oval(31+d*5,38,3,3,eye);box(30+d*5,36,2,2,ivory);
        for(let j=0;j<3;j++) box(30+d*(2+j*3),31+j,2,2,eye);
        shape(light,31+d*4,45,31+d*9,44,31+d*8,51,31+d*3,55);
        box(30+d*6,46,2,4,ivory);
      }
      return;
    }
    if(family==='bear' || family==='hound') {
      const bear=family==='bear';
      for(const [j,x] of [12,21,35,44].entries()) {
        const toe=x+(j%2?step:-step)*2+(strike&&j===3?5:0);
        const y=strike&&j===3?46:57;
        rod(x,39,toe,y-2,bear?4:3,j%2?mid:dark);
        oval(toe+1,y,5,3,dark);
        for(let k=0;k<3;k++) box(toe+k*2,y,1,2,ivory);
      }
      g.translate(lean,bob);
      if(!bear) {
        shape(mid,16,42,6,33,4,15,11,24,11,20,16,32,22,35);
        shape(light,5,17,10,26,9,30);
      }
      oval(27,35,20,13,dark);oval(26,32,18,11,mid);
      oval(34,30,bear?15:12,bear?17:13,mid);
      for(let j=0;j<5;j++) {
        const x=15+j*5, y=23-Math.min(j,3)*2;
        shape(light,x,y,x+6,y-3,x+2,y+5);
        if(!bear || v===2) shape(glow,x,y,x-4,y-10+j%2*4,x+6,y-3);
      }
      for(let j=0;j<3;j++) {
          shape(dark,28+j*5,35,32+j*5,34,33+j*5,42);
          shape(dark,11+j*4,33-j,16+j*4,31-j,17+j*4,37-j);
          box(13+j*4,30-j,3,1,light);
        }
      if(bear) {
        for(const x of [33,49]) {oval(x,15,5,5,dark);oval(x,15,3,3,light);}
        oval(42,25,13,13,mid);oval(46,30,10,7,light);
        oval(51,28,5,3,ink);box(49,26,4,1,ivory);
        for(const x of [36,47]) {box(x,21,6,4,ink);box(x+2,22,3,2,eye);}
        box(43,33,11, strike?5:2,ink);
        for(const x of [44,51]) box(x,33,2,3,ivory);
        if(v===1) for(let j=0;j<3;j++) rod(26+j*4,29,22+j*4,36,0,glow);
        if(v===3) for(let j=0;j<3;j++) gem(22+j*5,31+j*3,3,glow);
      } else {
        shape(mid,31,30,30,8,40,16,49,9,52,25,57,28,51,37,33,34);
        shape(dark,32,12,39,18,34,21);shape(light,38,18,44,13,42,22);
        shape(ink,36,21,50,23,45,28,40,27);
        box(42,24,6,2,eye);box(46,24,1,2,ivory);
        box(42,29,15,6,light);box(53,28,6,4,ink);
        box(41,34,15,strike?7:4,ink);
        for(let j=0;j<4;j++) shape(ivory,42+3*j,34,45+3*j,34,43+3*j,39-j%2*2);
        box(40,strike?41:38,14,3,mid);
        for(let j=0;j<4;j++) box(29+j*2,32+j*3,4,3,glow);
        if(v===2) horn(40,18,1);
      }
      return;
    }
    // Skeleton and hovering skull share an articulated jaw and inset eye sockets.
    const flying=family==='skull';
    if(flying) {
      g.translate(lean, bob*2+(i===3?2:0));
      for(let j=0;j<7;j++) {
        const x=12+j*6;
        shape(mid,x-5,32,x,52+(j+i)%3*3,x+4,32);
        shape(glow,x-2,34,x,45+(j+i)%3*4,x+2,34);
      }
      if(v===1) {
        for(let j=0;j<12;j++) {
          const a=j*Math.PI/6;
          gem(30+Math.round(24*Math.cos(a)),26+Math.round(19*Math.sin(a)),2,glow);
        }
      } else {
        horn(18,18,-1);horn(43,18,1);
        for(const d of [-1,1]) shape(mid,31+d*11,22,31+d*27,12,31+d*23,27,31+d*28,30,31+d*14,36);
      }
    } else {
      for(const d of [-1,1]) {
        const foot=30+d*(9+step*2);
        rod(30+d*5,41,foot,56,2,dark);rod(30+d*5,42,foot,56,1,light);
        box(foot-2,56,8,4,light);oval(foot,49,3,2,mid);
      }
      g.translate(lean,bob);
      rod(30,23,30,44,2,mid);
      for(let j=0;j<4;j++) for(const d of [-1,1]) {
        const y=26+j*4;
        rod(30,y,30+d*(10-j),y-2,1,light);box(29+d*(10-j),y-1,3,2,mid);
      }
      box(21,40,19,4,dark);gem(31,42,4,glow);
      for(const d of [-1,1]) {
        rod(30+d*12,24,30+d*15,37,2,mid);
        oval(30+d*12,25,6,4,v?dark:light);
        box(26+d*12,24,8,2,glow);
      }
      if(v) {
        horn(23,16,-1);horn(39,16,1);
        for(const x of [9,41]) {box(x,34,12,12,dark);gem(x+6,40,5,glow);}
      } else {
        oval(14,37,10,12,dark);oval(14,37,8,10,mid);gem(14,37,7,dark);gem(14,37,4,glow);
        const x=strike?54:49;
        rod(45,42,x,17,1,mid);shape(ivory,x-3,30,x,6,x+3,30);box(x-6,30,12,3,glow);
      }
    }
    const y=flying?24:14, r=flying?17:10;
    oval(31,y,r,r-2,mid);oval(31,y-2,r-1,r-4,light);
    for(const d of [-1,1]) {
      const x=31+d*Math.floor(r/2);
      oval(x,y+1,flying?6:4,flying?5:3,ink);
      box(x-2,y+1,4,2,eye);
    }
    gem(31,y-4,3,glow);
    const jaw=y+r-4;
    box(31-r+3,jaw,2*r-6,strike?8:6,ink);
    for(let j=0;j<5;j++) {
      const x=31+(j-2)*(flying?5:3);
      box(x-1,jaw,2,3,ivory);box(x-1,jaw+(strike?7:4),2,2,mid);
    }
  }

  function register(name, family, bulk, colors, feature, variant = 0, key = 'cd_' + name) {
    const palette = colors.split(' ').map(c => '#' + c);
    bodies[key] = { family, bulk, palette, feature };
    C.registerSpecies(key, {
      size: 64, sideOnly: true, bulk, frames: { idle: 4, walk: 4, attack: 4, hurt: 2 },
      durations: { idle: [380,210,380,190], walk: [130,130,130,130], attack: [120,100,140,160], hurt: [160,170] },
      draw(g, state, i) {
        const [dark, mid, light, glow] = palette;
        const hit = state === 'hurt' && !i, strike = state === 'attack' && (i === 1 || i === 2);
        const step = state === 'walk' ? [0,1,0,-1][i] : 0;
        const bob = hit ? 1 : i === 1 ? -1 : 0;
        function box(x,y,w,h,c) { g.fillStyle = c; g.fillRect(x,y,w,h); }
        function stamp(rows,x,y) {
          const p = { a: ink, b: mid, c: light, d: hit ? dark : glow, e: ivory };
          rows.forEach((row,j) => [...row].forEach((c,k) => { if (p[c]) box(x+k,y+j,1,1,p[c]); }));
        }
        // Integer scan lines keep diagonal wing membranes crisp without antialiasing.
        function shape(c,...p) {
          const ys=p.filter((_,k)=>k%2);
          for(let y=Math.min(...ys); y<Math.max(...ys); y++) {
            const xs=[];
            for(let a=0,b=p.length-2;a<p.length;b=a,a+=2) {
              if((p[a+1]>y)!==(p[b+1]>y))
                xs.push(Math.round(p[a]+(p[b]-p[a])*(y+.5-p[a+1])/(p[b+1]-p[a+1])));
            }
            xs.sort((a,b)=>a-b);
            for(let a=0;a<xs.length;a+=2) box(xs[a],y,xs[a+1]-xs[a],1,c);
          }
        }
        function gem(x,y,r,c) {
          shape(c,x,y-r,x+r,y,x,y+r,x-r,y);
          box(x-1,y-r+1,1,r,ivory);
        }
        const lean = strike ? 2 : hit ? -1 : 0;
        const gold='#e9af52';
        if (family !== 'guardian' && family !== 'pack' && family !== 'wing') {
          return giant({family,variant,dark,mid,light,glow,hit,strike,step,bob,lean,box,gem,shape,g,i});
        }
        if (family === 'guardian') {
          for (const x of [16,34]) {
            box(x,40,13,18,dark);
            shape(mid,x,40,x+10,40,x+8,56,x,56);
            box(x+1,47,2,9,light);
            box(x-1,55,16,5,dark); box(x,55,14,2,light);
            for(let j=0;j<4;j++) box(x+1+j*3,57,2,2,mid);
          }
          g.translate(lean,bob);
          // Sun wheel with eight separate gold teeth and a recessed stone mask.
          for(let j=0;j<16;j++) {
            const a=j*Math.PI/8;
            box(30+Math.round(13*Math.cos(a)),15+Math.round(11*Math.sin(a)),3,3,j%2?gold:ivory);
          }
          box(23,11,17,14,ink);
          for(let j=-2;j<=2;j++) {
            const h=7-Math.abs(j)*2;
            box(24+j*3+6,12-h,3,h+2,mid);
            box(24+j*3+6,12-h,2,h,light);
          }
          gem(31,11,4,gold);
          box(25,15,13,2,hit?dark:glow); box(30,14,3,6,mid);
          for(let j=0;j<3;j++) box(27+j*4,19,2,5,light);
          shape(dark,10,23,20,19,31,25,43,19,53,23,44,49,31,53,18,49);
          for(const side of [-1,1]) {
            g.save();g.translate(31,0);g.scale(side,1);
            for(let j=0;j<3;j++) {
              const y=21+6*j;
              shape(mid,0,y+6,15,y-2,16,y+4,0,y+12);
              shape(light,0,y+6,15,y-2,14,y+1,0,y+8);
            }
            for(let j=0;j<3;j++) box(2+j*4,43,3,8-j,mid);
            box(1,41,14,2,gold);
            const y=strike && side===1?15:24;
            g.translate(0,y);
            shape(dark,13,2,19,-3,26,1,27,20,22,25,13,22);
            shape(light,12,2,19,-4,26,0,24,6,12,7);
            shape(mid,13,4,21,0,26,1,24,6,13,7);
            box(16,9,9,5,mid);box(17,9,2,5,light);box(15,14,11,2,gold);
            gem(21,4,3,glow);
            for(let j=0;j<4;j++) {
              box(15+j*3,17,2,5,mid);box(15+j*3,17,2,2,light);
            }
            g.restore();
          }
          gem(31,32,10,ink);gem(31,32,8,gold);gem(31,32,6,dark);gem(31,32,4,glow);
        } else if (family === 'pack') {
          for (const x of [12,21,34,43]) {
            const dx=x+(x%2?step:-step)*2;
            box(dx,41,7,17,dark);box(dx,47,5,7,mid);
            box(dx,51,7,2,gold);box(dx,55,9,5,mid);
            for(let j=0;j<3;j++) box(dx+2+j*3,58,1,2,ivory);
          }
          g.translate(lean,bob);
          shape(mid,16,45,5,37,4,26,9,32,10,28,12,36,20,39);
          shape(light,4,26,9,32,7,34);
          shape(dark,10,40,20,26,30,16,48,27,51,44,42,50,18,48);
          for(let j=0;j<3;j++) {
            const y=22+j*4;
            shape(mid,21,y,31,y+4,40,y,31,y+8);
            shape(light,25,y+2,31,y+4,37,y+2,31,y+5);
          }
          for(let j=0;j<8;j++) {
            const x=11+5*j, y=35+Math.min(j,7-j);
            shape(mid,x,y,x+7,y-2,x+3,y+9);
            shape(light,x,y,x+4,y,x+2,y+3);
          }
          box(22,39,24,3,ink);
          for(let j=0;j<6;j++) box(23+j*4,39,3,2,gold);
          gem(34,43,5,gold);gem(34,43,3,glow);
          stamp(hound,8,20+(i===3?2:0));
          stamp(hound,23,6);stamp(hound,40,20+(strike?2:0));
        } else {
          g.translate(lean,bob+(i===3?2:0));
          // A curled taper, segmented underbelly and articulated talons.
          for(let j=0;j<27;j++) {
            const y=36+Math.round(12*Math.sin(j/8))+(j<8?step:0);
            box(5+j,y,1,3+(j>>2),dark);box(5+j,y,1,2,light);
            if(j%5===0) box(5+j,y-2,1,3,glow);
          }
          shape(light,4,30,10,38,5,36,3,40);
          const lift=[0,4,10,5][i], peak=5+lift;
          shape(dark,29,38,31,15+lift,46,peak,41,25,43,34);
          shape(light,29,38,31,15+lift,46,peak,34,17+lift);
          shape(dark,18,38,31,30,43,27,45,39,36,49,22,47);
          shape(mid,19,37,34,32,40,36,32,44,21,43);
          for(const x of [21,35]) {
            shape(mid,x,42,x+8,43,x+4,51,x+9,54,x+1,54);
            for(let j=0;j<3;j++) box(x+3+j*3,53,2,2,ivory);
          }
          const tip=variant===3?5:9;
          shape(dark,33,40,17,36,6,40,10,23,tip,peak,25,13+lift);
          for(const [x,y] of [[7,39],[16,34],[25,36]]) {
            shape(mid,21,16+lift,x,y,x+4,y-5,x+8,y-4);
            shape(light,21,16+lift,x,y,x+2,y-7);
          }
          shape(mid,tip+1,peak+4,21,17+lift,10,29);
          shape(light,tip+1,peak+4,14,19+lift,9,29,11,19+lift);
          shape(mid,33,20+lift,42,peak+6,38,28,34,30);
          for(let j=0;j<3;j++) {
            box(25+j*3,37+j,2,1,light);
            box(25+j*3,39+j,2,1,dark);
          }
          shape(light,tip,peak,26,13+lift,33,40,22,16+lift);
          shape(ivory,tip,peak,25,13+lift,20,12+lift);
          shape(mid,31,40,38,23,46,23,43,41,35,47);
          for(let j=0;j<5;j++) box(40-j,28+j*4,5,2,light);
          if(variant===1) stamp(skull,24,10);
          if(variant===2) for(let j=0;j<4;j++) gem(32+j*2,30-j*4,3,glow);
          if(variant===3) shape(ivory,40,25,31,8,43,19);
          stamp(skull,39,strike?23:16);
          if(strike) box(51,36,6,1,glow);
        }

      }
    });
  }
  register('Cerberus','pack',1.34,'382338 824254 e09063 ffd24c','Three staggered muzzles and brass collar');
  register('Statue Of God','guardian',1.48,'313951 657992 c4d4cc 52ffec','Sun disk, visor and segmented basalt gauntlets');
  register('Ancient Wyvern','wing',1.37,'393348 827360 e5c894 ff693d','Ochre ribbed sails');
  register('Dragon Lord Placidusax','wing',1.37,'45362f 99704a f5d385 fff497','Twin horned heads',1);
  register('Dark Eater Midir','wing',1.35,'241738 594078 b294d6 ff77d0','Amethyst spine',2);
  register('Lichdragon Fortissax','wing',1.33,'442337 8b3844 e3a05f ff4242','Copper lance crest',3);
  register('Elder Dragon','wing',1.33,'183349 296683 8beaca e5ff90','Jade spine',2);
  register('Storm Dragon','wing',1.31,'242758 516ab1 92cbff ffea76','Thunder crest',3);
  register('White Ice Dragon','wing',1.31,'424274 7eb7d2 eafaff 6afff3','Frost spine',2);
  register('Scorch Dragon','wing',1.31,'672441 c34a30 ffb853 fff67b','Ember sails');
  register('Star King Dragon','wing',1.31,'32245d 7558b6 d5abff fff788','Star crest',3);
  register('Cinder Hound','hound',1.52,'4b2030 a23a2b ff9152 ffd452','Ember spine, split ears and chain collar');
  register('Frost Wolf','hound',1.49,'2c3857 698eae c7f1ff 52eaff','Ice mane and forehead spear',2);
  register('Brown Bear','bear',1.44,'392134 935034 e49652 ffd881','Chestnut hump and honey muzzle',0,'w_bear');
  register('Polar Bear','bear',1.46,'3e536d a1c3d5 f5fcff 56e8ff','Frost coat and shoulder scratches',1,'w_polarbear');
  register('Thunder Bear','bear',1.51,'233655 6684aa e1f6ff 73fff7','Thunder quills and black claws',2);
  register('Tank Shadow','bear',1.5,'18142f 423061 9987df 3cdfff','Violet pelt with three glowing seals',3);
  register('Spider Demon Father','spider',1.54,'321834 8e3151 fbbc74 ff4e3a','Horned crimson carapace',1);
  register('Spider Demon Mom','spider',1.43,'252545 6b4589 d6abff 64ffc5','Three opalescent sacs',2);
  register('Spider Demon Son','spider',1.38,'151b38 39518a b789ff f9d74d','Gold-eyed hourglass spider');
  register('Rom The Vaccous Spider','spider',1.52,'223051 438497 94eee9 e2ff78','Pearl ridge and turquoise hourglass',3);
  register('Skeletons','skeleton',1.3,'48253f b38b68 ffe8bd ff9132','Bone guard with kite shield and sword');
  register('Bone Colossus','skeleton',1.58,'482239 ad7870 ffe4c0 ff595c','Horned skull with ruby gauntlets',1);
  register('Chrono Wraith','skull',1.36,'281531 8251ad e6c7ff ffd75c','Floating skull with twelve clock sparks',1);
  register('Star Eater','skull',1.51,'261b45 3b417d b6c1ff 68ffff','Winged void skull with spectral fire');

  register('Thornback Boar','boar',1.31,'422a31 885038 eba87a 9fc94f','Leaf bristles and hooked ivory tusks');
  register('Sand Viper','cobra',1.33,'784236 c58b42 f9d885 f74a37','Amber hood with paired dark diamonds');
  register('Aurelion, Dragon of Eternity','sunwyrm',1.54,'734325 df942b ffe391 69fff9','Swept tail, six sun fans and twin horns');
  register('Crablante','crab',1.34,'74233b e24b39 ffad58 fff477','Twin pincers and stalk eyes');
  register('Elder Centipede','centipede',1.47,'2b1b39 705485 d09b69 85fff4','Fifteen jointed plates and forward mandibles');
  register('Curse Rotted Greatwood','root',1.49,'40263a 906242 d8af68 ff953d','Forked walking roots and hollow ember core');

  // Summon-only silhouettes. Keep the original map species and their movement untouched.
  const pets = {
    Cat:['#e7963c','#995139','#176869',[
      '...............b.....b',
      '...............cb...bc',
      '...............cwbcbwc',
      '.b............cccbcbcc',
      'bc...........bcccccwac',
      'bc...........bccwwcaaab',
      'bc............bcwwwwww',
      '.bc..........bbjjjjjb',
      '..bbccccccbcccjjjkg',
      '...bccbcccbbccbcww',
      '...bccbbcccbccccww',
      '...bcccbccccccwww',
      '....bbccccwwwwbc',
      '.....bbbbbb..bb'
    ]],
    Dog:['#bf7945','#693736','#c53945',[
      '...............bbbcww',
      '..............babbccww',
      '.............baabbccwwc',
      '.............baabcceawccaa',
      '..b..........baabcwaawwwaa',
      '.bc...........bbbcwwwwwwb',
      '..bc.........bjjjjjjjb.r',
      '...cccbbaabbccjjjkkkw',
      '...ccbbbbaabbccjjjgw',
      '...ccbbbbaabcccjjww',
      '...bcccccccccccwww',
      '...bcccccwwwwwbcc',
      '....bbbbbb...bbb'
    ]],
    Chick:['#ffcd4d','#c57a27','#e45a31',[
      '.............jj.jj',
      '............jjjjjjj',
      '...........wwwwwcc',
      '..........wwwwwwccc',
      '..........wwccccwac',
      '.........wwcccccaaajjj',
      '.........wcccccccccjj',
      'ww...wwwwwcccccccc',
      '.wcwwwcccccccccccb',
      '.cwccwwwcccccccccb',
      '..cccwwwwwwcccccb',
      '..bccbcccwwwcccb',
      '...bccbbcccccbb',
      '....bbbccccbb'
    ]]
  };
  for(const [name,[coat,shadow,trim,rows]] of Object.entries(pets)) {
    const bird=name==='Chick', key='cd_'+name;
    C.registerSpecies(key,{size:32,bulk:1.24,sideOnly:true,frames:{idle:4,walk:4,attack:4,hurt:2},
      draw(g,state,i) {
        const step=state==='walk'?[0,1,0,-1][i]:0;
        const dx=state==='attack'?[0,1,1,0][i]:state==='hurt'?-1:0;
        const dy=state==='idle' && i===2?1:0;
        const colors={a:ink,b:shadow,c:coat,w:ivory,j:trim,g:'#c68627',k:'#ffdc58',e:'#fcdf9d',r:'#ff847a'};
        g.translate(dx,0);
        (bird?[11,17]:[8,12,17,21]).forEach((x,j)=>{
          const foot=x+(j%2?step:-step);
          g.fillStyle=j%2?coat:shadow;g.fillRect(foot,22,bird?1:2,7);
          g.fillStyle=bird?trim:j%2?ivory:shadow;g.fillRect(foot,28,3,2);
        });
        rows.forEach((row,y)=>[...row].forEach((c,x)=>{
          if(colors[c]) {g.fillStyle=colors[c];g.fillRect(3+x,11+dy+y,1,1);}
        }));
      }
    });
  }
  // Scout's bow bends on release. Boots stay on row 29 through the walk cycle.
  C.registerSpecies('rec_tessa',{size:32,bulk:1.2,sideOnly:true,
    frames:{idle:4,walk:4,attack:4,hurt:2},
    draw(g,state,i) {
      const step=state==='walk'?[0,2,0,-2][i]:0;
      const shot=state==='attack' && i===2;
      const hurt=state==='hurt' && !i;
      const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
      for(const x of [10+step,16-step]) {
        rect(x,21,4,8,ink);rect(x,25,4,4,'#864635');rect(x,28,5,2,'#603038');rect(x,25,4,1,'#e99e52');
      }
      g.translate(hurt?-1:0,hurt?1:i===1?-1:0);
      const colors={a:ink,b:'#653034',c:'#ae4931',d:'#f38343',e:'#ffd7a1',f:'#ba765b',h:'#226050',j:'#459068',k:'#ffbf38',w:ivory};
      [
        '...cc...cccccc',
        '..cddckbccddddcc',
        '..cccbbccddcccccb',
        '..cb..bcccccbbbccb',
        '.ccb..bcccceeeece',
        '.ccb..bccbeeaeewa',
        '.cb..abcfbeewaeaa',
        'cb...abcebeeaeeae',
        'b.....bbbfbeeeeef',
        '........bbfffff',
        '.....kk.kkkkkkkk',
        '...kk..hhjkkkkaa',
        '..k...hjjjhkkjhh',
        '.....ahhjjjbkhhha',
        '.....abbhhhjbbhhb',
        '......abehjjjbbhbe',
        '.......aaaaakkaaa',
        '.......hjhhhkkjhh',
        '......hjjhhahhjhh',
        '......hhhaaaahhhh'
      ].forEach((row,y)=>[...row].forEach((c,x)=>{if(colors[c])rect(3+x,3+y,1,1,colors[c]);}));
      for(let j=-9;j<=9;j++) {
        const bend=Math.round((shot?4:6)*(1-j*j/81));
        rect(21+bend,17+j,2,1,'#a85d31');rect(21+bend,17+j,1,1,'#ffcc70');
        rect(21-(shot?0:Math.round(bend*.65)),17+j,1,1,ivory);
      }
      rect(17,17,11,1,ink);rect(23,16,4,3,'#eeb47b');
      if(shot)rect(28,16,2,3,ivory);
    }
  });
  // World bears use the same foot anchor and tile as before. Scale only their art.
  root.AVWildBulk = key => key==='w_bear' || key==='w_polarbear' ? C.bulkOf(key) : 1;
  root.AVRosterBodies = bodies;
  const summons = new Set([...Object.keys(bodies), ...Object.keys(pets).map(name => 'cd_'+name)]);
  root.AVRosterPetScale = key => summons.has(key) ? C.bulkOf(key) : 1;
})(window);
