// Art source for the emblem set. Edit shapes here, then run `node tools/build_emblems.js`
// to regenerate js/emblem_data.js (plain data the game and the Godot port both read).
// Grid is centred, -32..32. Shape = [role, path, strokeWidth, tx, ty, scale, rot]; ['L'] starts a new layer.
// Roles: w main, s shade, c accent, d accent shade, g gold, a ink-tinted accent, k ink.
const f=(r,d)=>[r,d,0,0,0,1,0], l=(r,w,d)=>[r,d,w,0,0,1,0];
const L=['L'];
const at=(x,y,s,a,rot=0)=>a.map(([r,d,w,tx,ty,sc,ro])=>{if(r==='L')return L;const q=rot*Math.PI/180;return [r,d,w,x+s*(tx*Math.cos(q)-ty*Math.sin(q)),y+s*(tx*Math.sin(q)+ty*Math.cos(q)),s*sc,ro+rot]});
const as=(map,a)=>a.map(([r,...z])=>[map[r]||r,...z]);
const rr=(x,y,w,h,r=0)=>r?`M${x+r} ${y}h${w-2*r}a${r} ${r} 0 0 1 ${r} ${r}v${h-2*r}a${r} ${r} 0 0 1 -${r} ${r}h-${w-2*r}a${r} ${r} 0 0 1 -${r} -${r}v-${h-2*r}a${r} ${r} 0 0 1 ${r} -${r}Z`:`M${x} ${y}h${w}v${h}h-${w}Z`;
const ci=(x,y,r)=>`M${x-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 -${2*r} 0Z`;
const st=(n,R,r,o=0,x=0,y=0)=>'M'+Array.from({length:n*2},(_,i)=>{const a=(o-90+i*180/n)*Math.PI/180,q=i%2?r:R;return (x+q*Math.cos(a)).toFixed(1)+' '+(y+q*Math.sin(a)).toFixed(1)}).join('L')+'Z';
const po=(n,R,o=0)=>st(n/2,R,R,o);
const turn=(n,a,off=0)=>Array.from({length:n},(_,i)=>at(0,0,1,a,off+i*360/n)).flat();

const M={ // marks shared by every family
 fist:[f('w',rr(-13,10,26,14,3)),f('w',rr(-21,-8,42,24,8)),...[0,1,2,3].map(i=>f('w',rr(-21+i*10.5,-19,10.5,21,4.5))),f('s','M-21 8Q-10 14 21 6V8Q21 16 13 16H-13Q-21 16 -21 8Z'),l('k',2,'M-10.5 -14V0M0 -14V0M10.5 -14V0'),f('w','M-22 0Q-22 -4 -17 -4H4Q10 -4 10 2T4 8H-14Q-22 8 -22 0Z'),l('k',2,'M-20 -3H4Q10 -3 10 2T4 8H-10')],
 star:[f('w',st(4,26,8)),f('s','M0 -26L5.7 -5.7L0 0ZM26 0L5.7 5.7L0 0ZM0 26L-5.7 5.7L0 0ZM-26 0L-5.7 -5.7L0 0Z')],
 sword:[f('w','M0 -30L5.5 -22V8H-5.5V-22Z'),f('s','M0 -30L5.5 -22V8H0Z'),f('g',rr(-14,7,28,6,3)),f('s',rr(-3,13,6,10)),f('g',ci(0,25,4.5))],
 shield:[f('w','M-20 -21Q-8 -18 0 -25Q8 -18 20 -21V0Q19 17 0 27Q-19 17 -20 0Z'),f('s','M0 -25Q8 -18 20 -21V0Q19 17 0 27Z')],
 cross:[f('w','M-8 -23H8V-8H23V8H8V23H-8V8H-23V-8H-8Z'),f('s','M8 -8H23V8H8V23H-8V17H2V2H17V-2H8Z')],
 kunai:[l('w',3.5,ci(0,24,4.5)),f('s',rr(-3,4,6,16)),f('w','M0 -30L11 -5L0 7L-11 -5Z'),f('s','M0 -30L11 -5L0 7Z'),l('k',1.8,'M-3 10H3M-3 15H3')],
 heart:[f('w','M0 22C-30 2 -23 -20 -11 -19Q-3 -18 0 -9Q3 -18 11 -19C23 -20 30 2 0 22Z'),f('s','M0 22C30 2 23 -20 11 -19C20 -12 19 6 0 22Z')],
 bolt:[f('w','M8 -28L-16 5H-3L-8 28L16 -6H3Z'),f('s','M8 -28L-1 1H10L-8 28L16 -6H3Z')],
 drop:[f('w','M0 -27Q18 -1 18 8A18 17 0 0 1 -18 8Q-18 -1 0 -27Z'),f('s','M0 -27Q18 -1 18 8A18 17 0 0 1 -4 24.5Q14 16 0 -27Z')],
 flame:[f('w','M3 -29Q6 -17 14 -9Q22 0 19 11Q15 26 0 26Q-18 25 -19 9Q-19 -2 -11 -10Q-10 -3 -5 -2Q-6 -18 3 -29Z'),f('c','M1 -6Q3 1 8 5Q12 12 8 18Q5 23 0 23Q-9 22 -9 14Q-9 8 -4 5Q-1 1 1 -6Z')],
 moon:[f('w','M7 -25A26 26 0 1 0 25 10A21 21 0 0 1 7 -25Z'),f('s','M-15 19A26 26 0 0 0 25 10A21 21 0 0 1 14 15Q0 22 -15 19Z')],
 skull:[f('w','M0 -25C-16 -25 -23 -14 -23 -3Q-23 7 -14 11V22H14V11Q23 7 23 -3C23 -14 16 -25 0 -25Z'),f('s','M6 -24C18 -22 23 -12 23 -3Q23 7 14 11V22H7V10Q17 4 16 -6Q15 -17 6 -24Z'),f('k',ci(-9,-2,5.5)+ci(9,-2,5.5)+'M0 4L4 11H-4Z'),l('k',2.2,'M-6 15V22M0 15V22M6 15V22')],
 eye:[f('w','M-28 0Q0 -31 28 0Q0 31 -28 0Z'),f('c',ci(0,0,11)),f('k',ci(0,0,5.5)),f('w',ci(4,-4,2.6))],
 hour:[f('w','M-14 -19H14Q14 -6 4 0Q14 6 14 19H-14Q-14 6 -4 0Q-14 -6 -14 -19Z'),f('c','M-10 -11H10Q8 -5 0 0Q-8 -5 -10 -11ZM-11 19Q-9 10 0 8Q9 10 11 19Z'),f('g',rr(-19,-26,38,7,3)+rr(-19,19,38,7,3))],
 leaf:[f('w','M-22 22Q-28 -20 24 -26Q28 18 -8 18Z'),f('s','M24 -26Q28 18 -8 18L-16 15Z'),l('k',2.4,'M-25 26Q-10 2 13 -15M-9 5L-10 -8M-1 -3L12 -1')],
 peak:[f('w','M-29 21L-7 -24L4 -5L11 -14L29 21Z'),f('s','M-7 -24L4 -5L11 -14L29 21H6L-2 2Z'),f('c','M-7 -24L-14 -9L-8 -12L-4 -6L1 -10Z')],
 bow:[l('w',5,'M-12 -26Q22 0 -12 26'),l('s',2,'M-12 -26L-19 0L-12 26'),l('w',3.4,'M-24 0H18'),f('g','M29 0L15 -7V7Z'),f('g','M-29 -6L-21 0L-29 6Z')],
 cyl:[f('w',ci(0,0,26)),f('s','M18 -18A26 26 0 0 1 -18 18A30 30 0 0 0 18 -18Z'),f('k',[0,1,2,3,4,5].map(i=>ci(15*Math.sin(i*Math.PI/3),-15*Math.cos(i*Math.PI/3),5)).join('')),f('c',ci(0,0,5)),f('g',ci(0,-15,3))],
 bullet:[f('g','M-9 -6Q-9 -22 0 -29Q9 -22 9 -6Z'),f('w',rr(-9,-6,18,26,0)),f('s',rr(2,-6,7,26,0)),f('w',rr(-11,20,22,6,2)),l('k',2,'M-9 14H9')],
 planet:[l('g',4.5,'M-21 7Q-34 16 -26 18Q-14 19 8 4Q32 -11 28 -17Q25 -21 13 -15'),f('w',ci(0,0,18)),f('s','M13 -13A18 18 0 0 1 -13 13A24 24 0 0 0 13 -13Z'),l('g',4.5,'M-24 14Q-15 17 8 4Q24 -6 27 -13')],
 claw:[f('w','M-20 -26Q-2 -6 -15 26Q-23 6 -20 -26ZM-1 -28Q15 -4 1 28Q-7 6 -1 -28ZM18 -26Q31 -4 17 26Q10 4 18 -26Z')],
 fang:[f('w','M-28 -20Q0 -8 28 -20L23 -4L17 14L10 -5L0 0L-10 -5L-17 14L-23 -4Z'),f('s','M28 -20L23 -4L17 14L10 -5L18 -12ZM0 0L-10 -5L-17 14L-14 -8Z')],
 oni:[f('g','M-14 -12Q-31 -15 -24 -31Q-19 -20 -5 -19ZM14 -12Q31 -15 24 -31Q19 -20 5 -19Z'),f('w','M0 -21Q21 -20 21 0Q21 14 10 23H-10Q-21 14 -21 0Q-21 -20 0 -21Z'),f('s','M7 -20Q21 -17 21 0Q21 14 10 23H3Q18 4 7 -20Z'),f('k','M-17 -7L-4 0Q-9 7 -15 2ZM17 -7L4 0Q9 7 15 2ZM-12 10H12L9 18H-9Z'),f('w','M-10 10H-5L-7.5 17ZM10 10H5L7.5 17Z')],
 gate:[l('w',4.5,ci(0,0,25)),l('s',2.4,ci(0,0,18)),l('w',3.4,'M0 -18L15.6 9H-15.6Z'),f('g',ci(0,-25,4.5)+ci(21.6,12.5,4.5)+ci(-21.6,12.5,4.5))],
 pawn:[f('w',rr(-17,18,34,8,3)),f('w','M-6 -3H6Q7 10 13 18H-13Q-7 10 -6 -3Z'),f('s','M1 -3H6Q7 10 13 18H3Z'),f('w',rr(-11,-7,22,5,2.5)),f('w',ci(0,-17,10.5)),f('s','M7 -25A10.5 10.5 0 0 1 -4 -7.5Q8 -11 7 -25Z')],
 knight:[f('w',rr(-18,19,37,7,3)),f('w','M-14 19Q-12 7 -1 0Q-9 2 -14 5Q-20 6 -22 -1L-10 -17L-6 -28L1 -20Q20 -17 18 5L16 19Z'),f('s','M1 -20Q20 -17 18 5L16 19H7Q13 -4 1 -20Z'),f('k',ci(-5,-11,2.4)),l('k',2,'M-1 0Q5 -3 5 -9')],
 king:[f('w',rr(-17,18,34,8,3)),f('w','M-15 -9Q-8 -16 0 -9Q8 -16 15 -9Q16 0 9 6L12 18H-12L-9 6Q-16 0 -15 -9Z'),f('s','M8 -13Q15 -14 15 -9Q16 0 9 6L12 18H4Z'),f('g','M-3 -30H3V-25H8V-19H3V-11H-3V-19H-8V-25H-3Z')],
 z:[f('w','M-9 -9H9V-4L-1 5H9V10H-10V5L0 -4H-9Z')],
 plus:[f('g','M-3 -9H3V-3H9V3H3V9H-3V3H-9V-3H-3Z')],
 minus:[f('c',rr(-9,-3,18,6,1))],
 arrow:[f('g','M-11 -4H1V-11L13 0L1 11V4H-11Z')],
 burst:[f('c',st(10,30,19))],
 cycle:[l('g',5,'M-19 7A20 20 0 0 1 12 -16M19 -7A20 20 0 0 1 -12 16'),f('g','M8 -26L22 -14L6 -8ZM-8 26L-22 14L-6 8Z')],
 crown:[f('g','M-16 9L-19 -9L-8 -1L0 -14L8 -1L19 -9L16 9Z')],
 chain:[l('w',5,rr(-27,-8,24,16,8)),l('s',5,rr(3,-8,24,16,8)),l('w',5,'M-8 0H8')],
};
const crossed=(a,s=1)=>[...at(0,0,s,a,45),...at(0,0,s,a,-45)];

const ELEMENTS={
 PHYSICAL:['#d9a066',[
 f('w','M-27 -10L-9 -13L17 -11L28 -6L27 9L19 12L16 26L-5 28L-24 24L-25 8Z'),
 f('s','M17 -11L28 -6L27 9L19 12L16 26L-5 28L-24 24L-24.5 17L-4 21L10 18L13 6L20 3Z'),
 f('k','M-7 -13L7 -13L4 -4L9 3L4 10L8 17L4 28L1 28L4 17L-1 10L3 3L-2 -3Z'),
 l('k',2.6,'M1 -3L-10 2L-13 10L-22 13M-10 2L-18 -2M5 3L14 1L19 5M2 10L-7 15L-9 23'),
 f('g','M0 -9L-6 -14L-17 -12L-11 -19L-18 -26L-8 -24L0 -33L8 -24L18 -26L11 -19L17 -12L6 -14Z'),f('w',ci(0,-19,4))]],
 FIRE:['#ff5a36',M.flame], ICE:['#8fd8ff',[...turn(3,[l('w',4.5,'M0 -28V28M-8 -24L0 -16L8 -24M-8 24L0 16L8 24')]),f('c',po(6,8))]],
 WATER:['#3d8bff',[...M.drop,l('c',4,'M-13 8Q-7 2 0 8T13 8')]], EARTH:['#a0783c',M.peak], ELECTRIC:['#ffd93d',M.bolt],
 WIND:['#9be8c8',[l('w',5.5,'M-27 -7H9A9 9 0 1 0 0 -16M-20 4H18A9 9 0 1 1 9 13'),l('s',5.5,'M-27 15H-4A6 6 0 1 1 -10 21')]],
 PSYCHIC:['#c77dff',[f('g',st(3,31,16)),...at(0,3,.72,M.eye)]],
 DEATH:['#7a7a8c',M.skull], LIFE:['#ff6fa5',[...M.heart,l('k',3.2,'M-19 1H-9L-4 -8L3 10L8 1H18')]],
 LIGHT:['#fff2a8',[f('g',st(12,31,20)),f('w',ci(0,0,16)),f('s','M11 -11A16 16 0 0 1 -11 11A20 20 0 0 0 11 -11Z')]],
 DARK:['#5b4b8a',[f('c',ci(0,0,28)),f('k',ci(3,2,21)),f('w',st(4,13,3.6,0,3,2))]],
 ROT:['#9a8a4a',[...at(0,0,1,[f('w','M-5 -13V13Q-15 13 -13 22Q-9 28 0 22Q9 28 13 22Q15 13 5 13V-13Q15 -13 13 -22Q9 -28 0 -22Q-9 -28 -13 -22Q-15 -13 -5 -13Z'),f('c',ci(-1,-5,3.5)+ci(3,5,2.8)+ci(-7,18,3)+ci(7,-19,3))],35),l('k',2.6,'M-9 2L-1 -2L1 4L9 0')]],
 POISON:['#7bd148',[f('w','M-7 -21V-7L-21 16Q-24 26 -14 26H14Q24 26 21 16L7 -7V-21Z'),f('c','M-13 5H13L21 17Q23 26 14 26H-14Q-23 26 -21 17Z'),f('g',rr(-11,-28,22,7,3)),f('w',ci(-6,16,4)+ci(6,12,2.8)+ci(5,20,2))]],
 RANGED:['#c2b280',at(0,0,1,M.bow,-45)], GUN:['#9aa5b1',M.cyl], NATURE:['#4caf50',M.leaf],
 SLEEP:['#8ea6ff',[...at(-3,3,.92,M.moon),...at(13,-16,.95,as({w:'g'},M.z)),...at(1,-3,.6,as({w:'g'},M.z))]],
 BLEED:['#b3001b',[...at(0,-3,.9,M.claw),...at(16,17,.45,as({w:'c',s:'c'},M.drop))]], SWORD:['#e0e0e0',crossed(M.sword)],
 GRAVITY:['#6f5bd6',M.planet], TIME:['#e6c36a',M.hour],
 ENERGY:['#3be8ff',[...turn(3,[l('w',3.6,'M0 -28Q11 -28 11 0T0 28T-11 0T0 -28Z')]),f('g',ci(0,0,7))]],
 RECKLESS:['#ff9f1c',[f('g',st(8,18,8)),l('w',6,'M-8 -23A24 24 0 1 0 20 -13'),f('w','M10 -28L26 -18L10 -7Z'),f('k','M2 -8L-6 2H0L-3 9L6 -1H0Z')]],
 DRACONIC:['#ff3d7f',[f('g','M-19 -8Q-32 -18 -27 -31Q-19 -20 -8 -18ZM19 -8Q32 -18 27 -31Q19 -20 8 -18Z'),f('w','M0 -23L17 -14L20 0L9 12L7 26H-7L-9 12L-20 0L-17 -14Z'),f('s','M0 -23L17 -14L20 0L9 12L7 26H0Z'),f('k','M-15 -5L-4 0L-9 5ZM15 -5L4 0L9 5ZM-4 19L-2 16ZM-5 18H-2V22H-5ZM5 18H2V22H5Z'),f('c','M0 -17L5 -8L0 0L-5 -8Z')]],
};
const sw=M.sword, sh=M.shield, hp=M.heart, ap=as({w:'g',s:'s'},M.star), bt=M.bolt;
const up=(x,y,s=1)=>at(x,y,s,[f('g','M0 -12L12 1H5V11H-5V1H-12Z')]), dn=(x,y,s=1)=>at(x,y,s,[f('c','M0 12L12 -1H5V-11H-5V-1H-12Z')]);
const steal=[l('g',5,'M-22 20Q0 32 19 13'),f('g','M9 6L27 1L25 20Z')];
const trade=(a,b)=>[...at(-15,-9,.6,a),...at(15,9,.68,b),l('g',4,'M2 -22Q18 -24 20 -14'),f('g','M13 -15H28L20 -5Z'),l('c',4,'M-2 23Q-18 24 -20 15'),f('c','M-28 16H-12L-20 6Z')];
const ENHANCERS={
 ATK:[...at(-6,1,.95,sw,30),...up(17,12,1)], DEF:[...at(-4,-1,.92,sh),...up(18,14,1)], STAM:[...at(-5,-1,.95,bt),...up(17,13,1)], HLT:[...at(-3,-2,.98,hp),...at(17,14,1.15,M.plus)],
 LIFE:[...at(-2,-6,.8,hp),...steal], DRAIN:[...at(-2,-7,.75,bt),...steal], FLOG:[...at(-3,-5,.75,sw,35),...steal], WITHER:[...at(-3,-7,.72,sh),l('k',3,'M-3 -24L-8 -10L1 -6L-5 9'),...steal],
 RAGE:trade(sh,ap), BRACE:trade(at(0,0,1.05,sw,30),ap), BZRK:trade(hp,at(0,0,1.05,sw,30)), CRYSTAL:trade(hp,sh),
 GROWTH:[l('s',4.5,'M0 27V-6'),f('w','M0 6Q-26 6 -26 -16Q-3 -15 0 6ZM0 0Q2 -24 26 -27Q26 -1 0 0Z'),f('s','M0 6Q-10 -10 -26 -16Q-3 -15 0 6ZM0 0Q9 -15 26 -27Q26 -1 0 0Z'),f('g',rr(-18,21,36,6,3))],
 STANCE:[...at(-12,0,.66,sw),...at(13,0,.6,sh),l('g',3.6,'M-12 -24Q0 -33 11 -24M12 24Q0 33 -11 25'),f('g','M7 -30L18 -20L5 -18ZM-7 31L-18 20L-5 19Z')],
 CONFUSE:[l('w',5.5,'M1 0Q6 -6 9 2Q8 13 -3 12Q-16 9 -14 -4Q-9 -20 7 -18Q26 -13 23 6Q17 27 -5 26'),f('g',st(5,8,3.4,0,-19,-19)+st(5,6,2.6,0,23,23))],
 FEAR:[f('w','M0 -27Q21 -27 21 -3V24L13 17L7 25L0 17L-7 25L-13 17L-21 24V-3Q-21 -27 0 -27Z'),f('s','M8 -26Q21 -22 21 -3V24L13 17L9 22Q15 -8 8 -26Z'),f('k','M-14 -10L-4 -5Q-6 3 -11 1Q-15 -2 -14 -10ZM14 -10L4 -5Q6 3 11 1Q15 -2 14 -10ZM0 4Q6 5 5 12H-5Q-6 5 0 4Z')],
 WAVE:[f('w','M-28 22Q-26 -22 6 -24Q24 -22 24 -7Q16 -15 8 -9Q0 0 13 9Q21 13 28 12V22Z'),f('s','M-28 22Q-18 -4 2 -14Q-6 6 13 13L28 12V22Z'),l('c',3.4,'M-22 27H-4M4 27H12M20 27H23')],
 BLAST:[f('c',st(9,31,19)),f('g',st(9,20,12,20)),f('w',ci(0,0,8))],
 CREATION:[...at(0,4,.85,hp),f('g',st(4,11,3,0,0,-21)+st(4,8,2.4,0,-24,-12)+st(4,8,2.4,0,24,-12))],
 DESTRUCTION:[...at(0,0,1.05,hp),f('k','M2 -14L-6 -3L4 2L-5 12L0 23L3 23L1 12L11 1L1 -4L7 -17Z'),f('c','M-26 -22L-16 -26L-19 -17ZM26 -22L17 -27L19 -17ZM-26 20L-17 15L-16 24ZM26 20L17 15L16 24Z')],
 SOULCHAIN:[...at(0,0,1,M.chain,-35),...at(-15,-17,.42,bt),...at(17,18,.42,bt)],
 GAMBLE:[...at(-1,1,1,[f('w',rr(-19,-19,38,38,7)),f('s','M19 -10V12Q19 19 12 19H-10Q15 15 19 -10Z'),f('k',ci(-9,-9,4)+ci(9,9,4)+ci(9,-9,4)+ci(-9,9,4)),f('c',ci(0,0,5))],-14)],
};
const dagger=M.kunai;
const ABILITIES={
 Resolve:[f('g','M-4 6L-14 30L-5 24L0 32L5 24L14 30L4 6Z'),f('w','M0 12Q-14 14 -22 5L-17 4Q-27 0 -30 -10L-23 -8Q-30 -17 -28 -28Q-14 -22 -5 -7L0 -14L5 -7Q14 -22 28 -28Q30 -17 23 -8L30 -10Q27 0 17 4L22 5Q14 14 0 12Z'),f('s','M0 -14L5 -7Q14 -22 28 -28Q30 -17 23 -8L30 -10Q27 0 17 4L22 5Q14 14 0 12Z'),f('g','M0 -31Q8 -22 7 -14Q6 -7 0 -5Q-6 -7 -7 -14Q-8 -22 0 -31Z'),f('c','M0 0L5 7L0 15L-5 7Z')],
 Focus:[l('w',4,'M-24 12A26 26 0 1 1 24 12'),f('w',ci(0,-9,6.5)),f('w','M0 0Q11 0 12 11L22 17Q24 23 17 24H-17Q-24 23 -22 17L-12 11Q-11 0 0 0Z'),f('s','M4 0Q11 1 12 11L22 17Q24 23 17 24H6Q12 14 4 0Z'),l('k',2,'M-11 17H11')],
 Block:[...[-1,1].flatMap(m=>at(0,2,1,[f('w',rr(-7,-30,14,58,5)),f('s',rr(2,-30,5,58,3)),f('g',rr(-8,6,16,11,2)),f('w',rr(-9,-31,18,15,6))],m*42))],
 Blitz:[f('c','M-30 -14H-10L-14 -7H-30ZM-30 -2H-14L-18 5H-30ZM-30 10H-16L-20 17H-30Z'),f('w','M-12 -25H4L28 0L4 25H-12L10 0Z'),f('s','M10 0H28L4 25H-12Z')],
 Shield:[...M.shield,f('c','M0 -13Q5 -10 11 -11V0Q10 9 0 15Q-10 9 -11 0V-11Q-5 -10 0 -13Z')],
 Barrier:[f('w',po(6,28)),f('s','M24.2 -14V14L0 28V0Z'),f('c',po(6,16)),l('w',2.4,'M0 -16V16M-14 -8L14 8M14 -8L-14 8')],
 Parry:[...at(-4,2,.95,sw,42),l('g',5,'M10 24Q27 12 20 -8'),f('g','M9 -5L22 -23L29 -3Z'),f('c',st(4,10,3,20,-6,-4))],
 Critical:[l('w',4.5,ci(0,0,20)),l('w',4.5,'M0 -30V-14M0 30V14M-30 0H-14M30 0H14'),f('c',st(4,15,5)),f('g',ci(0,0,3.5))],
 'Sneak Attack':[f('c','M15 -10L31 -20L28 -9L32 1Z'),f('w','M0 -27Q23 -26 23 -2Q22 24 0 27Q-22 24 -23 -2Q-23 -26 0 -27Z'),f('s','M8 -26Q23 -22 23 -2Q22 24 0 27Q19 10 8 -26Z'),f('k','M-20 -11Q0 -5 20 -11Q23 0 18 6Q0 11 -18 6Q-23 0 -20 -11Z'),f('g','M-16 -5L-3 1Q-8 6 -13 4ZM16 -5L3 1Q8 6 13 4Z'),l('k',2,'M-15 15Q0 20 15 15')],
 'Double Strike':[f('w','M-25 21Q-12 -12 20 -28Q6 -4 -25 21Z'),f('s','M-16 28Q2 0 29 -14Q15 11 -16 28Z'),f('g',st(4,9,2.6,0,-14,-16)+st(4,7,2.2,0,19,17))],
 Summon:[f('g',st(6,30,24)),f('k',ci(0,0,19)),f('w','M0 -1Q10 0 12 9Q10 16 0 13Q-10 16 -12 9Q-10 0 0 -1Z'+ci(-12,-3,4)+ci(12,-3,4)+ci(-5,-10,4.2)+ci(5,-10,4.2))],
 Strategy:[...at(-9,1,.8,M.pawn),...at(14,-9,.62,M.arrow,-90),...at(14,14,.55,M.crown)],
 Title:[f('c','M-15 6L-20 30L-8 24L0 30L8 24L20 30L15 6Z'),f('g',st(12,24,20,0,0,-6)),f('w',ci(0,-6,14)),f('s',st(5,10,4.4,0,0,-6))],
 Talisman:[f('w',rr(-14,-28,28,56,3)),f('s','M14 -20V28H2Q12 6 14 -20Z'),l('c',3.2,ci(0,-10,8)),f('c',ci(0,-10,3)),l('c',3.6,'M0 4V21M-7 8V17M7 8V17')],
 Arm:[...at(0,0,1,[f('w','M-13 28V8Q-20 0 -18 -10L-10 -11V-24H-3V-13H0V-28H7V-13H10V-22H17V0Q17 7 12 11V28Z'),f('s','M10 -22H17V0Q17 7 12 11V28H4Q12 8 10 -22Z'),f('g',rr(-16,12,31,7,2)),f('c',ci(0,0,5))])],
 Trait:[...at(0,0,.95,M.chain,0),f('k',rr(-6,-6,12,12,0)),f('g',st(8,16,7))],
};
const RESOLVE={
 'Phoenix':['Back from the edge',[f('g','M-4 6L-14 30L-5 24L0 32L5 24L14 30L4 6Z'),f('w','M0 12Q-14 14 -22 5L-17 4Q-27 0 -30 -10L-23 -8Q-30 -17 -28 -28Q-14 -22 -5 -7L0 -14L5 -7Q14 -22 28 -28Q30 -17 23 -8L30 -10Q27 0 17 4L22 5Q14 14 0 12Z'),f('s','M0 -14L5 -7Q14 -22 28 -28Q30 -17 23 -8L30 -10Q27 0 17 4L22 5Q14 14 0 12Z'),f('g','M0 -31Q8 -22 7 -14Q6 -7 0 -5Q-6 -7 -7 -14Q-8 -22 0 -31Z'),f('c','M0 0L5 7L0 15L-5 7Z')]],
 'Broken chain':['Limits come off',[...at(-14,10,1,[l('w',6,rr(-13,-7,24,15,7.5))],-35),...at(14,-10,1,[l('s',6,rr(-11,-8,24,15,7.5))],-35),f('g',st(4,17,5,45)),f('c',ci(0,0,4))]],
 'Awakened eye':['Seeing the end of the fight',[f('c','M0 -31L7 -15H-7ZM-18 -25L-6 -14L-16 -8ZM18 -25L6 -14L16 -8Z'),...at(0,4,1,[f('w','M-29 0Q0 -24 29 0Q0 24 -29 0Z'),f('g',ci(0,0,10.5)),f('k','M0 -9Q5 0 0 9Q-5 0 0 -9Z')])]],
 'Rising crest':['One last climb',[f('c',st(4,31,9)),f('w','M0 -21L21 2V13L0 -8L-21 13V2Z'),f('s','M0 -21L21 2V13L0 -8Z'),f('g','M0 -1L16 16V25L0 9L-16 25V16Z')]],
};

// Class: [colour, frame, sigil, {subElement:[name, sigil]}]. Every subclass sigil reuses the class mark.
const E=k=>ELEMENTS[k][1];
const FR={
 FIGHTER:'M-19 -44H19L44 -19V19L19 44H-19L-44 19V-19Z', MAGE:st(8,48,39), RANGER:'M0 -49L42 -24V24L0 49L-42 24V-24Z',
 TANK:'M-41 -40Q-16 -38 0 -47Q16 -38 41 -40V2Q38 34 0 49Q-38 34 -41 2Z', HEALER:'M-18 -45H18Q21 -21 45 -18V18Q21 21 18 45H-18Q-21 21 -45 18V-18Q-21 -21 -18 -45Z',
 ASSASSIN:'M0 -50Q14 -29 45 -28Q36 0 45 28Q14 29 0 50Q-14 29 -45 28Q-36 0 -45 -28Q-14 -29 0 -50Z', SWORDSMAN:'M0 -50L34 -34L38 18L0 50L-38 18L-34 -34Z',
 MONSTROSITY:'M-30 -48L-14 -39L0 -46L14 -39L30 -48L36 -28L47 -14L40 4L43 24L25 32L14 47L0 41L-14 47L-25 32L-43 24L-40 4L-47 -14L-36 -28Z',
 SUMMONER:ci(0,0,44), TACTICIAN:'M-42 -43H-26V-36H-9V-43H9V-36H26V-43H42V36Q42 42 36 42H-36Q-42 42 -42 36Z'};
const CLASSES={
 FIGHTER:['#ff7a3d',M.fist,{PHYSICAL:['Brawler',[...M.burst,...at(0,1,.85,M.fist),]],RECKLESS:['Vanguard',[f('g','M0 -33L9 -12H-9ZM-23 -25L-6 -10L-18 0ZM23 -25L6 -10L18 0Z'),...at(0,8,.86,M.fist)]],SWORD:['Duelist',[f('w','M0 -34L7 -25V-4H-7V-25Z'),f('s','M0 -34L7 -25V-4H0Z'),f('g',rr(-17,-7,34,6,3)),f('g',ci(0,30,4)),...at(0,13,.72,[M.fist[1],...M.fist.slice(2)])]]}],
 MAGE:['#7b5cff',[...at(0,0,1.08,M.star),f('g',ci(0,0,6)),f('g',st(4,8,2.4,0,18,-18)+st(4,8,2.4,0,-18,18))],{FIRE:['Pyromancer',[...at(0,-1,1.12,as({c:'c'},M.flame)),...at(0,11,.55,as({w:'g'},M.star))]],WATER:['Tidecaller',[...at(0,3,1,ENHANCERS.WAVE),...at(-14,-18,.5,as({w:'g'},M.star))]],EARTH:['Geomancer',[...at(0,5,1,M.peak),...at(14,-18,.52,as({w:'g'},M.star))]]}],
 RANGER:['#2fae6b',[l('w',4.5,ci(0,0,22)),...at(0,0,1,[l('s',4,'M0 30V-8'),f('w','M0 -30L11 -8L0 -13L-11 -8Z'),f('g','M0 11L7 17V24L0 19L-7 24V17ZM0 20L7 26V33L0 28L-7 33V26Z')],45)],{RANGED:['Marksman',[l('w',4,ci(0,0,24)),l('s',3,ci(0,0,14)),f('g',ci(0,0,5)),...at(5,-5,.95,[l('w',4,'M0 0V-20'),f('g','M-6 -18L0 -13L6 -18V-28L0 -23L-6 -28Z')],45)]],GUN:['Gunslinger',[l('w',4,ci(0,0,23)),l('w',4,'M-31 0H-16M31 0H16M0 30V22'),...at(0,-3,.88,M.bullet)]],SLEEP:['Trapper',[l('w',4.5,'M-26 3A26 24 0 0 1 26 3M-26 3A26 24 0 0 0 26 3'),f('w','M-21 -11L-13 3L-9 -18L-3 0L3 -20L9 0L13 -17L18 2L23 -8L26 3H-26ZM-21 17L-14 6L-9 23L-3 8L3 25L9 8L13 22L18 7L23 15L26 3H-26Z'),f('g',rr(-29,0,58,6,3))]]}],
 TANK:['#3d7bd9',[...at(0,0,1.05,sh),f('g','M-20 -8L0 5L20 -8V1L0 14L-20 1Z'),f('g',ci(0,-10,4))],{PHYSICAL:['Juggernaut',[f('g','M-18 -14L-32 -22L-21 -2L-33 6L-16 11ZM18 -14L32 -22L21 -2L33 6L16 11Z'),...at(0,0,1,sh),f('c','M0 -15L11 2H4V15H-4V2H-11Z')]],LIFE:['Warden',[...at(0,0,1.08,sh),...at(0,-1,.58,as({w:'c',s:'d'},hp))]],EARTH:['Bulwark',[...at(0,0,1.1,sh),l('k',2.6,'M-20 -9H20M-20 3H20M-14 15H14M0 -24V-9M-11 -9V3M11 -9V3M0 3V15M0 15V26')]]}],
 HEALER:['#ff6fa5',M.cross,{LIFE:['Restorer',[...at(0,0,1.05,M.cross),...at(0,1,.6,as({w:'c',s:'d'},hp))]],DEATH:['Soulmender',[...at(0,2,1.1,M.cross),...at(0,0,.66,as({w:'g',s:'c'},M.skull))]],SLEEP:['Dreamkeeper',[...at(0,0,1.12,M.moon),...at(9,-9,.55,as({w:'g',s:'c'},M.cross))]]}],
 ASSASSIN:['#4b4270',at(0,0,1,dagger,45),{SWORD:['Shadowblade',[...at(-10,1,.9,dagger,16),...at(10,-1,.9,dagger,196)]],POISON:['Venomist',[...at(-3,-4,.95,dagger,205),...at(12,16,.4,as({w:'c',s:'d'},M.drop)),...at(16,-6,.28,as({w:'c',s:'d'},M.drop)),...at(-17,8,.28,as({w:'c',s:'d'},M.drop))]],GUN:['Hitman',[l('w',4,ci(0,0,22)),l('w',4,'M-30 0H-16M30 0H16'),...at(0,0,.95,dagger)]]}],
 SWORDSMAN:['#d9304a',at(0,0,1.02,sw),{SWORD:['Sword Saint',[l('g',4,ci(0,-6,21)),f('g',[0,1,2,3,4,5,6].map(i=>{const a=(180+i*30)*Math.PI/180;return ci(29*Math.cos(a),-6+29*Math.sin(a),2.6)}).join('')),...at(0,0,1,sw)]],RECKLESS:['Ravager',[f('w','M2 -31L10 -20L4 -15L11 -7L4 -3L9 4L6 8H-6L-5 -4L-11 -9L-4 -15L-8 -22Z'),f('s','M2 -31L10 -20L4 -15L11 -7L4 -3L9 4L6 8H1Z'),f('g','M-20 3L-12 7H12L20 3L15 15H-15Z'),f('s',rr(-3,14,6,10)),f('g',ci(0,26,4.5))]],BLEED:['Blood Knight',[f('c','M-4 8Q-30 12 -29 -14Q-22 -5 -6 0ZM4 8Q30 12 29 -14Q22 -5 6 0Z'),...at(0,0,1,sw),...at(0,8,.4,as({w:'c',s:'d'},M.drop))]]}],
 MONSTROSITY:['#8a3a9c',at(0,2,1,M.oni),{PHYSICAL:['Behemoth',[f('g','M-14 -6Q-36 -8 -30 14Q-22 2 -10 6ZM14 -6Q36 -8 30 14Q22 2 10 6Z'),...at(0,-1,.98,as({g:'w'},M.oni)),f('g','M-13 24L-10 7L-4 20ZM13 24L10 7L4 20Z')]],DARK:['Nightmare',[f('g','M-12 -14Q-32 -16 -22 -33Q-18 -22 -3 -22ZM12 -14Q32 -16 22 -33Q18 -22 3 -22Z'),f('w','M0 -22Q23 -20 22 4L25 25L14 18L7 27L0 19L-7 27L-14 18L-25 25L-22 4Q-23 -20 0 -22Z'),f('s','M8 -21Q23 -17 22 4L25 25L14 18L10 23Q17 0 8 -21Z'),...at(0,-1,.62,as({w:'k',c:'c'},M.eye).filter((_,i)=>i<3))]],BLEED:['Ravener',[f('w','M-26 -20Q0 -36 26 -20Q32 0 24 20Q0 34 -24 20Q-32 0 -26 -20Z'),f('k','M-20 -14Q0 -25 20 -14Q24 0 18 15Q0 24 -18 15Q-24 0 -20 -14Z'),f('c','M-11 16Q-8 4 0 8Q8 4 11 16Q0 21 -11 16Z'),f('w','M-20 -15L-15 3L-9 -18L-5 -8L0 -20L5 -8L9 -18L15 3L20 -15Q0 -26 -20 -15ZM-18 15L-13 1L-8 18L-3 11L0 20L3 11L8 18L13 1L18 15Q0 25 -18 15Z')]]}],
 SUMMONER:['#16a3a8',M.gate,{PSYCHIC:['Mindbinder',[...M.gate.slice(0,1),...M.gate.slice(3),l('w',3.4,'M0 -20L17.3 10H-17.3Z'),...at(0,1,.58,M.eye)]],ENERGY:['Arcanist',[...M.gate.slice(0,1),f('w',st(3,24,9)),f('s',st(3,24,9,180)),f('g',ci(0,0,6.5)+ci(0,-25,4.5)+ci(21.6,12.5,4.5)+ci(-21.6,12.5,4.5))]],TIME:['Chronomancer',[...M.gate.slice(0,1),f('g',ci(0,-25,4.5)+ci(21.6,12.5,4.5)+ci(-21.6,12.5,4.5)),...at(0,0,.6,M.hour)]]}],
 TACTICIAN:['#d99a1b',M.pawn,{TIME:['Strategist',[l('g',3.6,ci(0,1,28)),l('g',3.6,'M0 -27V-23M28 1H23M-28 1H-23'),...at(0,2,.86,M.king)]],POISON:['Saboteur',[...at(-1,0,1,M.knight),l('g',3,'M2 -20Q8 -31 17 -26'),f('c',st(6,8,3.5,0,19,-24))]],SLEEP:['Controller',[f('g','M-26 -31H26V-25H-26Z'),l('w',2.4,'M-20 -26L-12 14M20 -26L12 14M0 -26V-14'),...at(0,4,.86,M.pawn)]]}],
};

const COIN={ELEMENT:ci(0,0,43),ENHANCER:'M-26 -42H26Q42 -42 42 -26V26Q42 42 26 42H-26Q-42 42 -42 26V-26Q-42 -42 -26 -42Z',ABILITY:'M-31 -41H45L31 41H-45Z'};
const ENG={boost:['#2f9e6e','ATK DEF STAM HLT CREATION GROWTH'],steal:['#c2378d','LIFE DRAIN FLOG WITHER'],trade:['#d9722b','RAGE BRACE BZRK CRYSTAL STANCE'],hex:['#6a3fd6','CONFUSE FEAR SOULCHAIN GAMBLE'],strike:['#d43545','WAVE BLAST DESTRUCTION']};
const ENC=k=>Object.values(ENG).find(g=>g[1].split(' ').includes(k))[0];
const ABC={Basic:'#3d9bff',Special:'#ff9f1c',Ultimate:'#ff3d7f',Enhancer:'#7bd148',Resolve:'#e8408f',Focus:'#2f7fd6',Block:'#4a5a8c',Blitz:'#ff7a3d',Shield:'#3d7bd9',Barrier:'#16a3a8',Parry:'#d9304a',Critical:'#b3182f','Sneak Attack':'#4b4270','Double Strike':'#8a3a9c',Summon:'#138a8f',Strategy:'#b97c10',Title:'#8f3cc4',Talisman:'#c23b2a',Arm:'#5a6b85',Trait:'#6a3fd6'};
// ---- Clean-up pass: redrawn marks. Pieces separated by L get their own ink edge. ----
{
const S=(k,a)=>{ELEMENTS[k][1]=a}, sub=(c,e,a)=>{CLASSES[c][2][e][1]=a};
const sw=M.sword, sh=M.shield, hp=M.heart, bt=M.bolt, kn=M.kunai, gold=a=>as({w:'g',s:'g'},a), dim=a=>as({w:'s',g:'s',c:'s'},a);
const spark=(x,y,r)=>f('g',st(4,r,r*.3,0,x,y));
// Elements
S('PHYSICAL',at(0,0,1.12,[f('w',rr(-12,-3.5,24,7,1)),f('w',rr(-22,-15,10,30,3)+rr(12,-15,10,30,3)),f('s',rr(-22,6,10,9,3)+rr(12,6,10,9,3)),f('g',rr(-30,-9,6,18,2)+rr(24,-9,6,18,2))],-35));
S('EARTH',[M.peak[0],M.peak[1],l('k',2.2,'M-13.5 -10L-9.5 -14L-5.5 -9L-1.5 -13L1 -10')]);
S('PSYCHIC',[f('g',st(3,31,15.5)),L,...at(0,5,.5,M.eye)]);
S('ROT',at(0,0,1,[f('w','M-5 -13V13Q-15 13 -13 22Q-9 28 0 22Q9 28 13 22Q15 13 5 13V-13Q15 -13 13 -22Q9 -28 0 -22Q-9 -28 -13 -22Q-15 -13 -5 -13Z'),f('s','M1 -13V13H5V-13Z'),f('k','M-8 -4L-2 0L2 -4L8 0V5L2 1L-2 5L-8 1Z'),f('k',ci(-6,-19,2.6)+ci(6,19,2.6)+ci(5,-21,1.6))],35));
S('RANGED',at(0,0,1,[l('w',5,'M-10 -26Q24 0 -10 26'),l('w',2,'M-10 -26L-18 0L-10 26'),L,l('w',3.6,'M-24 0H16'),f('g','M29 0L14 -8V8Z'),f('g','M-30 -6L-22 0L-30 6Z')],-45));
S('SLEEP',[...at(-6,5,.8,M.moon),...at(11,-3,.8,gold(M.z)),...at(24,-21,.5,gold(M.z))]);
S('BLEED',[...at(0,-10,.7,M.claw),...at(0,22,.33,as({w:'c',s:'c'},M.drop))]);
S('SWORD',[...at(0,0,1,sw,45),L,...at(0,0,1,sw,-45)]);
S('RECKLESS',[f('g',st(8,14,6.5)),l('w',6,'M-8 -23A24 24 0 1 0 20 -13'),f('w','M10 -29L27 -18L10 -7Z')]);
S('DRACONIC',[f('g','M-19 -8Q-32 -18 -27 -31Q-19 -20 -8 -18ZM19 -8Q32 -18 27 -31Q19 -20 8 -18Z'),f('w','M0 -23L17 -14L20 0L9 12L7 26H-7L-9 12L-20 0L-17 -14Z'),f('s','M0 -23L17 -14L20 0L9 12L7 26H0Z'),f('k','M-15 -5L-4 0L-9 5ZM15 -5L4 0L9 5ZM-3 15L-1 21H-4ZM3 15L4 21H1Z'),f('c','M0 -17L5 -8L0 0L-5 -8Z')]);
// Enhancers: one item, one sign, nothing touching
const upA=(x,y,s=.85)=>at(x,y,s,[f('g','M0 -12L12 1H5V11H-5V1H-12Z')]);
const boost=a=>[...at(-7,-4,.8,a),...upA(18,14)];
const steal=a=>[...a,l('g',5,'M-24 16Q-2 31 20 15'),f('g','M12 9L29 3L27 21Z')];
const trade=(a,b)=>[...at(-14,-12,.55,dim(a)),...at(10,12,.6,b),l('g',4.5,'M4 -24Q22 -25 23 -15'),f('g','M15 -16H31L23 -6Z')];
const swordT=at(0,0,1,sw,30), ap=gold(M.star);
Object.assign(ENHANCERS,{
 ATK:boost(swordT), DEF:boost(sh), STAM:boost(bt), HLT:[...at(-7,-4,.8,hp),...at(18,14,1.3,M.plus)],
 LIFE:steal(at(0,-8,.72,hp)), DRAIN:steal(at(0,-9,.68,bt)), FLOG:steal(at(-1,-8,.7,swordT)), WITHER:steal([...at(0,-9,.68,sh),l('k',2.6,'M-1 -24L-6 -12L2 -8L-3 4')]),
 RAGE:trade(sh,ap), BRACE:trade(swordT,ap), BZRK:trade(hp,swordT), CRYSTAL:trade(hp,sh),
 STANCE:[...at(-14,0,.55,sw),...at(13,0,.55,sh),l('g',4,'M-14 -25Q0 -33 12 -25'),f('g','M8 -32L21 -22L6 -17Z'),l('g',4,'M13 25Q0 33 -12 25'),f('g','M-8 32L-21 22L-6 17Z')],
 CONFUSE:[...at(-3,3,.8,[l('w',5.5,'M1 0Q6 -6 9 2Q8 13 -3 12Q-16 9 -14 -4Q-9 -20 7 -18Q26 -13 23 6Q17 27 -5 26')]),f('g',st(5,7,3,0,-24,-23)+st(5,6,2.6,0,24,-24))],
 BLAST:[f('w',ci(-4,7,20)),f('k',ci(-4,7,15.5)),f('w','M-13 0Q-10 -5 -5 -5Q-10 -1 -11 4Z'),...at(6,-12,1,[f('w',rr(-6,-4,12,8,2))],35),l('w',3,'M10 -17Q13 -26 20 -23'),f('g',st(8,9,4,0,23,-23))],
 CREATION:[...at(0,8,.75,hp),spark(0,-23,8),spark(-22,-14,6),spark(22,-14,6)],
 DESTRUCTION:[...at(-6,0,1,[f('w','M0 22C-30 2 -23 -20 -11 -19Q-3 -18 0 -9L-5 -2L3 4L-4 11Z')],-8),L,...at(6,0,1,[f('w','M0 22C30 2 23 -20 11 -19Q3 -18 0 -9L-5 -2L3 4L-4 11Z'),f('s','M0 22C30 2 23 -20 11 -19C20 -12 19 6 0 22Z')],8)],
 SOULCHAIN:[...at(0,0,.8,M.chain,-35),...at(-18,-17,.4,gold(bt)),...at(18,17,.4,gold(bt))],
});
// Abilities
Object.assign(ABILITIES,{
 Block:at(0,-1,1.12,[f('w',rr(-13,-2,26,27,8)+rr(-13,-24,6.4,28,3.2)+rr(-6.4,-28,6.4,32,3.2)+rr(.2,-26.5,6.4,30,3.2)+rr(6.8,-21,6.2,26,3.1)+'M-12 9L-22 -1Q-26 -6 -22 -9Q-18 -11 -15 -7L-9 1Z'),f('s','M7 -2H13V17Q13 25 5 25H-2Q8 20 7 -2Z'),l('k',1.8,'M-6.5 -14V0M0 -16V0M6.7 -14V0'),f('a','M-6 8H6V12H-6Z')]),
 Blitz:[f('c','M-30 -14H-17L-20 -8H-30ZM-30 -3H-21L-24 3H-30ZM-30 8H-23L-26 14H-30Z'),f('w','M-12 -25H4L28 0L4 25H-12L10 0Z'),f('s','M10 0H28L4 25H-12Z')],
 // Shield (soaks damage) is a round buckler, so it never reads as DEF's pointed shield. Barrier (voids a hit) is a force-field honeycomb.
 // Parry (returns a hit) is a blade with the blow turning back round it. All three must read at 14px on a status chip.
 Shield:[f('w',ci(0,0,29)),f('s','M0 -29A29 29 0 0 1 0 29A36 36 0 0 0 0 -29Z'),l('a',5,ci(0,0,19)),f('g',st(5,13,6))],
 Barrier:[...at(0,0,1.14,[[0,-15],[-14.5,10],[14.5,10]].flatMap(([x,y],i)=>[f(i===2?'s':'w',st(3,15.5,15.5,0,x,y)),f(i?'c':'g',st(3,7,7,0,x,y))]))],
 Parry:[...at(-11,0,1.14,sw,0),L,l('g',7,'M24 -22L2 -3L15 9'),f('g','M25 -1L28 22L5 19Z')],
 'Double Strike':[f('w','M-25 21Q-12 -12 20 -28Q6 -4 -25 21Z'),f('s','M-16 28Q2 0 29 -14Q15 11 -16 28Z'),spark(-22,-20,7),spark(23,21,6)],
 Strategy:[f('w',rr(-18,-26,5,54,2)),f('g',ci(-15.5,-28,4)),f('g',rr(-26,24,21,6,2)),f('w','M-10 -24H24L15 -11L24 2H-10Z'),f('s','M-10 -5H19L24 2H-10Z'),f('a',st(5,7.5,3.2,0,3,-12))],
 Talisman:[f('w','M-12 -28H12V19L6 27L0 19L-6 27L-12 19Z'),f('s','M6 -28H12V19L6 27Z'),f('a',rr(-12,-22,24,5)),l('a',3,'M-5 -10H5M0 -10V10M-6 0H6'),f('a','M-5 9H5L0 15Z')],
 Arm:[f('w','M-20 -27H-6Q-2 -27 -2 -22V-16L-6 -14L-5 -3Q4 -19 16 -15Q28 -10 28 6V20Q28 26 22 26H-10Q-22 26 -22 14L-21 -12L-24 -16V-23Q-24 -27 -20 -27Z'),f('s','M28 6V20Q28 26 22 26H-10Q-18 26 -21 20Q8 24 20 12Q26 4 22 -11Q28 -4 28 6Z'),f('g','M-21.6 -9L-5.6 -11L-5.2 -5L-21.3 -3Z'),l('k',2,'M-5 -3Q0 8 12 6M-18 -21H-8')],
 Trait:[l('g',3,'M-9 -24H9M-9 0H9M-9 24H9'),l('w',5,'M-12 -29C-12 -13 12 -13 12 0C12 13 -12 13 -12 29'),L,l('w',5,'M12 -29C12 -13 -12 -13 -12 0C-12 13 12 13 12 29')],
});
// The four move slots and the Summon, in D.SLOT_COLOR colours. Basic is one slash, Special a comet, Ultimate an explosion,
// Enhancer a wand. They sit on slot tags at about 13px, so each is one big shape.
Object.assign(ABILITIES,{
 Basic:[f('w','M-27 25Q-24 -20 27 -28Q10 4 -27 25Z'),f('s','M27 -28Q10 4 -27 25Q-2 -2 27 -28Z'),spark(17,17,11)],
 Special:[l('g',6,'M-27 7L-10 -3M-25 25L-3 3M-7 27L3 10'),L,f('w',st(5,23,10.5,18,9,-9)),f('c',st(5,9,4.5,18,9,-9))],
 Ultimate:[f('g',st(9,33,20)),f('w',st(9,21,12.5,20)),f('c',st(4,11,4.5))],
 Enhancer:[...at(-7,8,1,[f('w',rr(-4.5,-17,9,38,3)),f('s',rr(0,-17,4.5,38,2)),f('c',rr(-4.5,10,9,11,3))],45),L,f('g',st(4,20,7.5,0,11,-10)),f('w',st(4,8,3,0,-17,-19)+st(4,8,3,0,20,20))],
 Summon:[f('w','M0 -3Q9 -3 13 7Q22 16 17 23Q11 29 0 24Q-11 29 -17 23Q-22 16 -13 7Q-9 -3 0 -3Z'),f('s','M3 -3Q10 -2 13 7Q22 16 17 23Q11 29 3 25Q14 14 3 -3Z'),f('g',ci(-23,-3,6.5)+ci(-9,-18,7.5)+ci(9,-18,7.5)+ci(23,-3,6.5))],
});
ABILITIES.Critical=[l('w',4.5,ci(0,0,19)),l('w',4.5,'M0 -30V-14M0 30V14M-30 0H-14M30 0H14'),f('c',st(4,11,4)),f('g',ci(0,0,3))];
// Classes
CLASSES.MAGE[1]=[...at(0,0,1.05,M.star),f('g',ci(0,0,5.5)),spark(20,-20,6.5),spark(-20,20,6.5)];
CLASSES.RANGER[1]=[l('w',4.5,ci(0,0,20)),L,...at(0,0,1,[f('w',rr(-2.2,-12,4.4,26)),f('w','M0 -31L10 -11H-10Z'),f('g','M0 9L7 15V22L0 17L-7 22V15ZM0 18L7 24V31L0 26L-7 31V24Z')],45)];
sub('FIGHTER','PHYSICAL',[f('g',st(10,31,21)),...at(0,1,.8,M.fist)]);
sub('FIGHTER','RECKLESS',[f('g','M0 -32L20 -17V-8L0 -22L-20 -8V-17Z'),...at(0,11,.72,M.fist)]);
sub('MAGE','WATER',[...at(1,4,.9,[f('w','M-28 22Q-26 -22 6 -24Q24 -22 24 -7Q16 -15 8 -9Q0 0 13 9Q21 13 28 12V22Z'),f('s','M-28 22Q-18 -4 2 -14Q-6 6 13 13L28 12V22Z')]),spark(-22,-22,7)]);
sub('MAGE','EARTH',[...at(-2,7,.92,M.peak),spark(17,-22,7)]);
sub('RANGER','SLEEP',[f('w','M-10 -13Q-7 14 7 25Q20 13 22 -13Q6 -3 -10 -13Z'),l('k',1.8,'M-7 -3L15 13M-2 -8L19 4M18 -5L-1 16M10 -8L-6 7'),L,l('w',4.5,'M-10 -13a16 9 0 1 0 32 0a16 9 0 1 0 -32 0Z'),L,l('g',5.5,'M-11 -8L-25 23')]);
sub('TANK','PHYSICAL',[f('g','M-18 -14L-32 -22L-21 -2L-33 6L-16 11ZM18 -14L32 -22L21 -2L33 6L16 11Z'),...sh,f('a','M0 -15L11 2H4V15H-4V2H-11Z')]);
sub('TANK','LIFE',[...at(0,0,1.08,sh),...at(0,-1,.58,as({w:'a',s:'a'},hp))]);
sub('HEALER','LIFE',[...at(0,0,1.05,M.cross),...at(0,1,.55,as({w:'a',s:'a'},hp))]);
sub('HEALER','SLEEP',[...at(-3,2,.95,M.moon),...at(14,-8,.42,as({w:'g',s:'g'},M.cross))]);
sub('ASSASSIN','SWORD',[...at(-10,3,.86,kn,25),L,...at(10,-3,.86,kn,25)]);
sub('ASSASSIN','POISON',[...at(-9,-3,.9,kn,180),...at(14,10,.45,as({w:'c',s:'d'},M.drop)),...at(15,-16,.3,as({w:'c',s:'d'},M.drop))]);
sub('SWORDSMAN','SWORD',[l('g',4.5,ci(0,-13,14)),L,...sw]);
sub('MONSTROSITY','PHYSICAL',[f('g','M-14 -6Q-36 -8 -30 14Q-22 2 -10 6ZM14 -6Q36 -8 30 14Q22 2 10 6Z'),...at(0,-1,.98,as({g:'w'},M.oni)),L,f('g','M-13 25L-10 8L-4 21ZM13 25L10 8L4 21Z')]);
sub('MONSTROSITY','DARK',[f('g','M-12 -14Q-32 -16 -22 -33Q-18 -22 -3 -22ZM12 -14Q32 -16 22 -33Q18 -22 3 -22Z'),f('w','M0 -22Q23 -20 22 4L25 25L14 18L7 27L0 19L-7 27L-14 18L-25 25L-22 4Q-23 -20 0 -22Z'),f('s','M8 -21Q23 -17 22 4L25 25L14 18L10 23Q17 0 8 -21Z'),f('k','M-17 -2Q0 -19 17 -2Q0 15 -17 -2Z'),f('a',ci(0,-2,6.5)),f('k',ci(0,-2,3))]);
sub('SUMMONER','PSYCHIC',[M.gate[0],l('w',3.4,'M0 -20L17.3 10H-17.3Z'),f('g',ci(0,-25,4.5)+ci(21.6,12.5,4.5)+ci(-21.6,12.5,4.5)),...at(0,2,.4,M.eye)]);
sub('TACTICIAN','TIME',[l('g',3.6,ci(0,0,27)),l('g',3.6,'M0 -27V-22M27 0H22M-27 0H-22'),L,...at(0,2,.8,M.king)]);
sub('TACTICIAN','SLEEP',[f('g',rr(-23,-31,46,6,3)),l('w',2.2,'M0 -25V-9M-20 -25L-8 6M20 -25L8 6'),...at(0,10,.68,M.pawn)]);
}

// Engagement bands (AVData.ENGAGEMENT.bands): how your ATK stands against a foe's DEF. One ladder of chevrons on a pennant:
// two down, one down, level bars, one up, two up. Colour runs red to teal.
const UPC='M-22 10L0 -10L22 10V-3L0 -23L-22 -3Z', DNC='M-22 -10L0 10L22 -10V3L0 23L-22 3Z';
const ENGAGEMENT={
 OUTMATCHED:['#c2263c',[...at(0,-9,.82,[f('w',DNC)]),...at(0,10,.82,[f('g',DNC)])]],
 DISADVANTAGE:['#d9722b',[f('w',DNC)]],
 EVEN:['#7d73a8',[f('w','M-22 -14H22V-3H-22ZM-22 3H22V14H-22Z')]],
 ADVANTAGE:['#2f9e6e',[f('w',UPC)]],
 OVERPOWER:['#12a0b0',[...at(0,10,.82,[f('w',UPC)]),...at(0,-9,.82,[f('g',UPC)])]],
};
COIN.ENGAGEMENT='M-38 -42H38V20L0 46L-38 20Z';

// Fighter stats: one bold mark each on a wide hexagon, read mostly at 12-16px on stat chips.
const STATS={
 atk:['ATK','#f0512f',at(1,-1,1.16,[f('w','M0 -33L8 -23V9H-8V-23Z'),f('s','M0 -33L8 -23V9H0Z'),f('g',rr(-17,8,34,8,3)),f('c',rr(-4,16,8,13,3))],45)],
 def:['DEF','#2f7fe0',[f('w','M0 -31L26 -22V-2Q24 20 0 32Q-24 20 -26 -2V-22Z'),f('s','M0 -31L26 -22V-2Q24 20 0 32Z'),f('g','M0 -17L14 -12V-1Q13 12 0 20Q-13 12 -14 -1V-12Z')]],
 spd:['SPD','#1fa866',at(0,2,.86,[f('w','M-6 -25H12V-2Q15 6 26 9Q32 11 32 20H-10V-6Z'),f('s','M-10 13H32V20H-10Z'),f('g','M-8 -24L-34 -19Q-30 -12 -25 -11L-31 -8Q-27 -1 -22 -1L-26 3Q-20 9 -8 5Z'),f('c',rr(-12,19,46,8,3))])],
};
COIN.STAT='M-25 -42H25L46 0L25 42H-25L-46 0Z';
module.exports={STATS,ENGAGEMENT,ELEMENTS,ENHANCERS,ABILITIES,CLASSES,FRAMES:FR,COIN,GROUPS:ENG,ABILITY_COLORS:ABC,CROWN:M.crown,INK:'#2a0f4a'};
