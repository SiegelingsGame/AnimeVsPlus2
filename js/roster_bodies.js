// Original 32px encounter bodies. The shared creature renderer adds the ink edge,
// mirrors facings and caches frames. Ground contact is row 29, independent of bulk.
(function (root) {
  'use strict';
  const C = root.AVCustom;
  const bodies = {};
  const ink = '#20192f', ivory = '#fff4cf';
  const hound = [
    '.a....a..',
    '.ba..ab..',
    '.bccbcb..',
    'abbbbbba.',
    '.baaddaaa',
    '.abaecccc',
    '..aaaeea.',
    '...ddaa..'
  ];
  const skull = [
    'cc.......',
    '.bc.cb...',
    '..bbbba..',
    'abbccbb..',
    '.baaddbba',
    '..aaaaabb',
    '...aeaea.',
    '....bbb..'
  ];
  function register(name, family, bulk, colors, feature, variant = 0) {
    const key = 'cd_' + name;
    const palette = colors.split(' ').map(c => '#' + c);
    bodies[key] = { family, bulk, palette, feature };
    C.registerSpecies(key, {
      size: 32, sideOnly: true, bulk, frames: { idle: 4, walk: 4, attack: 4, hurt: 2 },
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
        const lean = strike ? 2 : hit ? -1 : 0;
        if (family === 'guardian') {
          // Split basalt plinth, fluted mantle, suspended sun disk and articulated fists.
          for (const x of [9,17]) {
            box(x,21,6,8,dark); box(x+1,21,3,7,mid); box(x,28,7,2,light);
          }
          g.translate(lean,bob);
          stamp(['...ccccc...','.cc.....cc.','c...d.....c','c..bbb....c','c.bcccb...c','c.baaab...c','c.bdddb...c','.c.bbb...c.','..c.a...c..'],10,2);
          box(8,11,16,10,dark); box(10,11,12,8,mid);
          for (let j=0;j<5;j++) {
            box(9+j,11+j,3,2,light); box(20-j,11+j,3,2,light);
            box(9+3*j,20,2,5-j%2,mid);
          }
          box(14,15,4,4,ink); box(15,16,2,2,glow);
          box(9,19,14,1,light);
          for (const x of [4,22]) {
            const y = strike && x===22 ? 9 : 13;
            box(x, y,6,9,dark); box(x,y,5,6,mid); box(x,y,6,2,light);
            box(x+1,y+7,5,4,mid); box(x+1,y+7,5,1,glow);
            for (let j=0;j<3;j++) box(x+1+j*2,y+9,1,2,light);
          }
        } else if (family === 'pack') {
          for (const x of [8,12,18,22]) {
            const dx = x%3 ? step : -step;
            box(x+dx,22,3,7,dark); box(x+dx,28,4,2,mid); box(x+dx+3,29,1,1,ivory);
          }
          g.translate(lean,bob);
          box(3,15,2,5,mid); box(4,19,6,2,mid); box(7,16,17,8,dark);
          box(8,16,14,6,mid); box(11,21,10,2,dark);
          box(13,19,9,1,glow); box(16,20,2,2,ivory);
          stamp(hound,5,10+(i===3?1:0)); stamp(hound,12,4); stamp(hound,19,10+(strike?1:0));
        } else {
          // Tapered, jointed tail and a pair of folding sail wings.
          g.translate(lean, bob + (i===3 ? 1 : 0));
          for (let j=0;j<12;j++) {
            const y=19+Math.round(3*Math.sin(j/3))+(j<4?step:0);
            box(3+j,y,1,2+(j>>2),dark); box(3+j,y,1,1,light);
          }
          for (const side of [1,0]) {
            const lift = [0,3,6,2][i];
            for (let j=0;j<12;j++) {
              const x=side ? 15+Math.floor(j/2) : 14-j;
              const y=6+lift+Math.abs(j-7)-Math.floor(j/3);
              box(x,y,1,Math.max(1,18-y-j%4),side?dark:mid);
              box(x,y,1,2,side?mid:light);
              if (!(j%4)) box(x,y,1,Math.max(1,17-y),dark);
            }
          }
          box(10,17,11,7,dark); box(11,17,9,5,mid); box(14,21,6,2,light);
          for (const x of [11,18]) {
            box(x,23,2,3,mid); box(x,25,4,1,ivory);
          }
          box(18,13,4,8,mid); box(20,15,2,6,light);
          if (variant===1) stamp(skull,12,7);
          if (variant===2) for(let j=0;j<4;j++) box(10+j*2,15-j%2,1,3,glow);
          if (variant===3) box(17,6,2,8,ivory);
          stamp(skull,19,strike?13:9);
          if (strike) box(25,20,3,1,glow);
        }
      }
    });
  }
  register('Cerberus','pack',1.13,'382338 824254 e09063 ffd24c','Three staggered muzzles and brass collar');
  register('Statue Of God','guardian',1.23,'313951 657992 c4d4cc 52ffec','Sun disk, visor and segmented basalt gauntlets');
  register('Ancient Wyvern','wing',1.14,'393348 827360 e5c894 ff693d','Ochre ribbed sails');
  register('Dragon Lord Placidusax','wing',1.14,'45362f 99704a f5d385 fff497','Twin horned heads',1);
  register('Dark Eater Midir','wing',1.12,'241738 594078 b294d6 ff77d0','Amethyst spine',2);
  register('Lichdragon Fortissax','wing',1.1,'442337 8b3844 e3a05f ff4242','Copper lance crest',3);
  register('Elder Dragon','wing',1.1,'183349 296683 8beaca e5ff90','Jade spine',2);
  register('Storm Dragon','wing',1.08,'242758 516ab1 92cbff ffea76','Thunder crest',3);
  register('White Ice Dragon','wing',1.08,'424274 7eb7d2 eafaff 6afff3','Frost spine',2);
  register('Scorch Dragon','wing',1.08,'672441 c34a30 ffb853 fff67b','Ember sails');
  register('Star King Dragon','wing',1.08,'32245d 7558b6 d5abff fff788','Star crest',3);
  for (const [name,id] of Object.entries({Cat:'cat',Dog:'dog',Chick:'chicken'})) C.alias('cd_'+name,'beast_'+id);
  root.AVRosterBodies = bodies;
})(window);
