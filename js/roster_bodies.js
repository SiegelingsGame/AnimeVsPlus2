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
  function register(name, family, bulk, colors, feature, variant = 0) {
    const key = 'cd_' + name;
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
  root.AVRosterBodies = bodies;
  const summons = new Set([...Object.keys(bodies), ...Object.keys(pets).map(name => 'cd_'+name)]);
  root.AVRosterPetScale = key => summons.has(key) ? C.bulkOf(key) : 1;
})(window);
