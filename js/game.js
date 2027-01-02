/* ANIME VS+ Adventure — UI, progression and save system. */
(function () {
  'use strict';
  const D = window.AVData;
  const E = window.AVEngine;
  const R = window.AVRender;
  const WD = window.AVWorld;
  const PK = window.AVPokemonRegion;
  const CF = window.AVCrystalfront;
  const SH = window.AVShinobi;
  const WM = window.AVWallMaria;
  const DW = window.AVDigital;
  const AJ = window.AVAnimeJourneys;
  const RS = window.AVRegionServices;
  const MS = window.AVMissions;
  const WQ = window.AVWillowmere;
  const CD = window.AVClassDeeds; // what only some classes can do there
  const PT = window.AVPathTitles; // the title each subclass and speciality earns
  const SITE = window.AVSiteScenes; // what happens at a quest marker
  const TL = window.AVTownLife, TT = window.AVTownTalk, RM = window.AVRumors;
  const RU = window.AVReunion; // how that search ends (js/reunion.js)
  const FW = window.AVFiveWorlds; // the five worlds themselves (js/five_worlds.js)
  const FS = window.AVFiveScenes; // what happens at each step of their trails (js/five_scenes.js)
  const EN = window.AVEnding; // the ending: the table, the dark doors and the three fights (js/ending.js)
  const BA = window.AVBastion; // the Rangers' home and the way to the five worlds (js/bastion.js)
  const UB = window.AVUnbound; // the search for the hero's sister (js/unbound.js)
  const PRO = window.AVPrologue; // a new game's prologue (js/prologue.js)
  const MM = window.AVMapMemory; // which parts of each map have been seen (js/map_memory.js)
  const WQS = window.AVWorldQuests; // one quest in every portal universe (js/world_quests.js)
  const OPS = window.AVOperations, J = window.AVJournal, AR = window.AVWorldAreas, SC = window.AVSeaChart;
  const AU = window.AVAudio || { music() {}, stopMusic() {}, sfx() {}, cycle() {}, icon: () => '', label: () => '' };
  // Soft UI click on every button (battle actions and dialog have their own sounds).
  document.addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.disabled && !b.closest('.actions') && !b.classList.contains('xsound')) AU.sfx('click'); }, true);
  // Highlight blip when the selection moves onto a menu button, by pointer or by keyboard focus.
  const SELECTABLE = '.land-menu button, .setup-shell button, .panel button, .seg button';
  let lastHover = null, lastHoverAt = 0;
  function selectSound(b) {
    if (!b || b.disabled || b === lastHover && performance.now() - lastHoverAt < 400) return;
    lastHover = b; lastHoverAt = performance.now();
    AU.sfx('select');
  }
  document.addEventListener('pointerover', e => { if (e.pointerType === 'touch') return; const b = e.target.closest(SELECTABLE); if (b) selectSound(b); }, true);
  document.addEventListener('focusin', e => { const b = e.target.closest && e.target.closest(SELECTABLE); if (b) selectSound(b); }, true);
  const ITEMS = WD.ITEMS;
  const { ELEMENTS, CLASSES, ENHANCERS, COST } = D;
  const SAVE_KEY = 'animevs_adventure_save_v1';
  const DEFAULTS_KEY = 'animevs_adventure_defaults_v1';
  const MAX_PARTY = 3;

  const $app = document.getElementById('app');
  const $modal = document.getElementById('modal-root');
  const $toast = document.getElementById('toast-root');

  // ------------------------------------------------------------------
  //  Utilities
  // ------------------------------------------------------------------
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = E.fmt;
  const elc = el => `--elc:${(ELEMENTS[el] || {}).color || '#888'}`;
  // Each 200 × 56 composition has a sky, horizon, shadow, midtone and highlight.
  // The focal point sits between the label and the right-hand cost badge.
  const EL_ART = {
    LIFE: ['ffdae6 ff6ca6 c81966 ff4385 fffadb',
      'M0 47Q43 18 91 40T200 3V56H0 M128 58C113 46 74 16 99 3Q114 -5 128 11Q150 -12 164 8C177 26 144 43 128 58',
      'M128 51C94 23 89 12 105 7Q118 5 128 20Q148 -4 158 12Q166 23 128 51',
      'M0 31H79L87 22L93 37L101 15L108 29H117L123 24L130 39L138 19L144 30H200V33H142L138 28L130 47L122 30L118 32H106L101 25L94 46L86 28L81 34H0 M127 16Q143 -6 156 9Q145 3 127 16'],
    BLEED: ['ffb8b4 f55569 840025 d60739 ffabb2',
      'M0 0H200V21Q176 2 160 13C145 19 162 42 149 43C137 43 151 9 135 10C117 10 137 34 123 35C110 35 127 6 107 9Q42 26 0 4 M0 55C109 69 122 12 200 40V56H0',
      'M0 0H200V8Q148 -1 145 15Q139 1 120 10Q115 3 83 10Q43 16 0 0 M0 55Q90 59 115 42T200 46V56H0 M100 16C101 22 111 32 101 34Q91 33 100 16',
      'M5 54Q68 53 112 41Q80 55 5 54 M146 28Q145 43 151 39Q148 38 146 28 M118 18Q117 33 123 31Q120 29 118 18 M123 48Q145 35 180 46Q152 41 123 48'],
    FIRE: ['ffd58a ff7540 ba2130 ff5115 fff36a',
      'M0 56V35Q47 48 68 7Q64 34 89 29Q116 19 104 -5Q142 9 125 34Q148 30 157 0Q177 43 200 9V56',
      'M0 56Q69 44 85 19Q77 47 103 34Q120 28 115 8Q136 25 117 46Q140 46 154 18Q156 47 200 29V56',
      'M19 56Q66 50 94 33Q80 54 113 33Q124 39 113 51Q148 42 148 30Q158 53 200 42V56 M87 18L94 4Q99 13 87 18'],
    ICE: ['b5faff 469ee8 2754a9 67e5ff efffff',
      'M0 0L74 21L94 0L117 35L131 2L146 17L140 42L200 3V56H0L65 40Z',
      'M0 56L94 0L84 38L116 56L131 2L139 40L180 0L160 42L200 33V56 M0 0L72 23L29 27Z',
      'M30 56L94 0L87 15Z M98 56L131 2L116 56 M133 56L180 0L147 50L200 42L154 56 M91 38L98 6L104 26Z'],
    WATER: ['adeaff 42cce9 174cbe 158cff f2ffff',
      'M0 20Q45 68 92 17Q131 -18 155 21Q118 5 127 36Q141 60 200 17V56H0',
      'M0 33Q45 65 87 30Q107 10 131 10Q98 29 129 47Q147 59 200 31V56H0',
      'M0 14Q47 64 91 13Q134 -18 155 21Q142 10 135 18Q136 12 126 16Q127 9 111 15Q99 14 83 29Q41 64 0 20 M90 56Q119 37 135 48T200 30Q163 62 131 51Q115 44 90 56 M77 9L87 2Q80 15 77 9'],
    EARTH: ['ffda8c d78850 6a392e bb6436 ffd578',
      'M0 27L59 16L73 22L97 12L121 9L131 23L154 5L200 0V56H0',
      'M0 42L70 30L95 35L108 24L91 21L116 12L129 29L109 42L97 56H0 M113 56L140 29L164 19L200 22V56',
      'M0 25L80 13L72 20L91 16L115 5L130 19L110 12L84 25L58 21L0 30 M130 24L154 3L200 0L162 11L149 14L140 33L118 50L135 28 M0 52L96 40L68 50Z'],
    ELECTRIC: ['fff098 ffad22 652397 ff8400 fffff2',
      'M0 34L83 9L101 19L119 0H151L123 21L148 16L110 56H85L112 33L55 50L70 32Z M142 26L200 4V15L166 22L180 36L141 34L160 56H148L129 29Z',
      'M0 39L83 15L105 24L127 0H142L114 25L139 21L98 56H89L123 28L102 32L81 21Z',
      'M0 37L82 17L104 25L128 0H139L111 27L134 24L96 56L120 29L101 30L81 20Z M130 28L178 13L152 26L178 32L141 31L155 48L132 30Z'],
    WIND: ['b6f9d7 39cdbc 158d92 78fadc f5fff7',
      'M0 7C84 56 112 -19 144 12C162 37 92 42 111 16Q103 40 136 21C151 9 116 9 89 24Q34 52 0 21 M0 51Q65 27 117 41T200 17V36Q159 64 106 49T0 56',
      'M0 0Q29 31 95 12Q34 42 0 9 M0 48Q85 19 130 36T200 6Q185 56 124 41T0 52',
      'M0 29C54 62 124 -19 148 14Q163 36 102 38Q152 31 143 16C117 -10 49 66 0 34 M20 55Q59 35 104 45T200 29Q161 65 104 49T20 55'],
    GRAVITY: ['caafff 5332bc 301067 9966ff ffc2ff',
      'M0 7Q87 51 200 2V21Q115 49 0 14 M0 42Q61 66 200 23V56H0 M93 31A32 26 0 1 0 157 21A32 26 0 1 0 93 31',
      'M44 55C198 64 186 -27 93 9C60 21 80 65 180 28C58 63 85 -5 146 9C189 37 83 56 44 55',
      'M0 50C72 76 136 -20 200 10C139 -10 74 78 0 53 M69 50C178 45 174 -15 75 17C163 -19 194 46 69 50 M0 33Q74 56 110 13Q76 62 0 33'],
    DARK: ['bb9bfa 30194b 180c37 573489 d7a2ff',
      'M0 0H200V56H68Q95 49 111 45C51 35 95 -19 161 10Q104 -5 100 27Q112 9 141 14Q163 23 200 5L200 0',
      'M0 0Q58 42 101 11Q69 46 0 15 M72 56Q106 47 99 26Q128 57 188 25Q157 52 132 46Q155 53 200 42V56 M118 11Q157 8 167 25L200 2Q142 16 183 0',
      'M105 30Q105 3 164 11Q115 -5 105 30 M89 25Q93 54 153 42Q96 48 89 25 M129 18L131 25L141 27L131 29L128 37L126 29L116 27L126 25Z'],
    LIGHT: ['fffbdc ffc343 e49126 ffe462 ffffff',
      'M0 0L124 27L53 0H83L126 25L140 0H161L131 26L200 3V11L130 29L200 53L135 36L158 56H140L127 32L95 56H48L119 29L0 44Z',
      'M0 3L126 24L100 0H117L128 19L139 0L133 23L200 12V25L132 28L200 47L128 33L138 56H113L124 32L0 56Z',
      'M0 29L109 24L121 20L128 0L134 20L148 25L200 28L147 30L134 34L128 56L121 35L107 30Z'],
    PSYCHIC: ['efbeff ad5de4 552887 a94df5 ffe2ff',
      'M0 28Q58 35 92 13Q124 -8 157 16L200 35Q176 28 153 40Q119 57 92 38Q53 16 0 28',
      'M78 26Q121 -8 165 29Q119 62 78 26 M101 27A20 20 0 1 0 141 27A20 20 0 1 0 101 27 M0 21Q63 22 96 0Q69 27 0 21',
      'M60 29Q123 -17 173 27Q122 -8 60 29 M108 27L120 12L133 27L120 42Z M118 27L120 17L123 27L120 37Z M32 25Q71 13 104 42T200 19Q154 69 102 45T32 25'],
    DEATH: ['d4d9ea 707088 302938 59526b f1efe9',
      'M0 56V34L32 25L50 35L77 20L92 26Q89 -7 122 0Q156 -4 151 30L178 16L200 28V56',
      'M0 14Q63 58 88 34L112 49L116 56H0 M140 56L152 33L184 28L200 3V56 M95 20Q95 0 123 3Q147 4 147 22L122 16Z',
      'M95 23Q94 -2 123 2Q150 1 148 29L138 36L136 49L130 53V41H126V54H120V41H116V51L108 48L105 37L95 33Z M101 17L118 24Q99 38 101 17 M142 17L126 24Q144 38 142 17 M122 28L116 36H127Z'],
    POISON: ['dcff76 8cde24 325328 65af22 e3ff72',
      'M0 38Q26 23 50 37T102 32T145 27T200 24V56H0 M119 13A13 13 0 1 0 145 13A13 13 0 1 0 119 13 M93 15A7 7 0 1 0 107 15A7 7 0 1 0 93 15',
      'M0 47Q40 19 73 46Q108 21 134 44Q178 32 200 39V56H0 M122 13A10 10 0 1 0 142 13A10 10 0 1 0 122 13',
      'M0 36Q32 19 55 36T104 29Q128 14 149 26T200 19Q182 40 150 31T107 35T55 40T0 39 M125 12Q128 2 136 7Q131 7 125 12 M82 56Q93 30 104 56Q94 44 82 56'],
    ROT: ['d6dd79 92883a 57411f 948331 f2dc75',
      'M0 0L41 14L76 5L106 22L100 39L116 25L125 3L141 0L133 21L164 11L159 28L200 10V56H71L109 42L115 35L60 47Z',
      'M0 49L78 31L114 34L136 48L175 31L200 46V56H0 M107 29Q109 4 140 7Q171 14 163 27Z',
      'M96 21Q124 -19 154 14L144 14L148 22L126 19L116 53L106 56L119 19Z M102 19L114 19L109 24Z M123 5L130 4L132 8H123Z M149 55L158 43L147 42Q165 25 182 38L164 43L156 56Z'],
    NATURE: ['cdf88f 39b976 127053 65d04f dbff93',
      'M0 56Q96 47 113 35Q89 22 79 1Q124 -5 121 31Q149 -4 200 0Q181 40 137 32Q171 38 194 56Z',
      'M0 56Q61 40 114 40Q123 55 155 54L126 38Q151 13 183 7Q169 28 126 38Q107 5 90 7Q95 24 119 38Z',
      'M14 56Q90 49 120 35Q143 12 190 4Q143 18 121 40Q74 53 14 56 M121 37L86 4Q114 20 121 37 M131 39Q168 34 183 56Q157 41 131 39'],
    SLEEP: ['e3d8ff 8b95ed 5252b8 a593fc fff5d8',
      'M0 56V25Q25 21 40 43Q71 14 91 43Q118 30 132 40Q143 15 159 24Q176 -5 200 12V56',
      'M0 56Q10 17 49 42Q89 29 111 51Q151 19 164 37Q175 12 200 26V56',
      'M137 0A23 23 0 1 0 147 36Q111 37 137 0 M0 50Q16 29 38 46Q54 24 79 43Q107 32 116 56Q95 41 78 50Q55 33 39 52Q15 37 0 50 M91 4L94 11L102 14L94 16L91 24L89 16L82 14L89 11Z'],
    PHYSICAL: ['ffdfac e5935f 8c3c27 e67930 fff4ce',
      'M0 4L91 18L77 0L121 21L135 0L134 20L200 2L151 29L200 54L139 38L138 56L118 40L68 56L93 33L0 49Z',
      'M0 17L110 25L90 0L124 23L132 11L134 25L173 13L144 28L179 43L132 33L135 52L119 36L83 51L106 32L0 41Z',
      'M0 28L114 26L106 16L123 26L131 20L130 26L155 21L136 29L158 35L127 31L128 42L119 32L92 42L110 31Z M80 7L91 10L86 15Z M160 49L176 55L156 56Z'],
    RANGED: ['fff1aa bbb46e 585932 a58b36 fff1a0',
      'M0 32L116 24L80 6L156 19L100 52L117 32L0 39 M84 0Q177 28 84 56Q191 31 104 0',
      'M0 24L108 23L92 14L146 20L108 42L118 29L0 36 M0 16L96 19L0 9 M0 52L90 37L0 45',
      'M0 32L126 24L110 19L145 21L115 34L126 27L0 35 M109 0Q180 22 104 56Q193 22 126 0'],
    GUN: ['cedfea 7b90a6 283b52 556c85 ffd67d',
      'M0 14L83 11L104 20V34L82 43L0 46 M133 0H200V8H145L131 19H116 M136 56H200V42H143L128 34H113Z',
      'M0 18H76L91 24V30L76 37H0 M120 0H134L119 16H109 M117 56L104 39H113L131 56 M144 12H200V16H140Z',
      'M0 24L98 26L81 8L115 23L111 4L127 22L200 27L126 32L119 50L111 32L85 45L99 30H0 M137 38L200 35V40Z'],
    SWORD: ['e9faff 9bb7e8 3a467f 8e99d5 ffffff',
      'M0 53L108 33L86 0L121 27L182 0L139 32L178 56L122 38L0 56 M49 0L111 29L89 25Z',
      'M0 56L114 33L62 0L121 30L162 0L130 34L164 56L119 36Z M95 56L108 43L158 30Z',
      'M0 56L111 33L58 0L119 30L177 0L129 32L170 56L121 35Z M87 56L116 38L183 22L123 41Z'],
    TIME: ['ffebae e59838 7f4130 f8aa39 fff7b5',
      'M0 0H127A42 42 0 1 0 169 56H0 M92 28A34 34 0 1 0 160 28A34 34 0 1 0 92 28 M96 28A30 30 0 1 0 156 28A30 30 0 1 0 96 28',
      'M0 6L98 17L0 16 M0 45L105 37L0 56 M126 28L155 0Q169 33 151 48Z M103 7L109 3L114 13L110 16Z M99 25H111V30H99Z M106 49L114 39L118 43L112 53Z',
      'M121 0L129 29L106 43L123 26Z M129 3L132 13L135 2 M142 12L149 6L145 16 M138 28H154V31H138 M0 30L93 26L0 23Z'],
    ENERGY: ['c2fbff 1499ff 293799 00c7ec ecffff',
      'M0 13L98 20A28 28 0 0 1 151 16L200 2V46L151 36A29 29 0 0 1 97 37L0 46Z',
      'M0 19L102 24A23 23 0 1 1 102 32L0 42Z M108 28A17 17 0 1 0 142 28A17 17 0 1 0 108 28',
      'M0 26L115 22L125 11L132 22L200 28L133 32L125 44L118 32L0 35Z M102 23Q118 -12 149 18Q118 -18 102 23 M102 38Q139 66 151 26Q144 70 102 38'],
    RECKLESS: ['ffdb69 fe652b 912441 fc471a fff295',
      'M0 0L95 9L71 0H108L137 26L102 56H52L91 43L0 49L79 28Z M129 0H154L191 23L141 56H112L148 26Z',
      'M0 10L93 18L76 4L122 25L68 52L95 34L0 38 M135 0L174 25L117 56L151 25Z',
      'M0 25L84 24L78 18L113 26L84 36L91 29Z M97 0L135 26L85 56L141 26Z M144 0L182 25L128 56L197 23Z'],
    DRACONIC: ['ffafb0 cb3766 551441 b52140 ffda62',
      'M0 0L108 19L94 0L143 12L200 0L156 22L174 32L144 34L115 56L81 48L98 40L75 19Z',
      'M0 7L120 25L111 11L139 16L188 3L137 25L163 30L128 33L107 52L86 48L107 39L87 25Z',
      'M95 24L138 30L112 37Z M111 27L116 29L114 35Z M129 18L167 2L139 22Z M91 48L121 42L111 50L112 45L105 52L104 46Z'],
  };
  // A shared instrument face keeps these effects distinct from elemental attacks.
  // HP = rose, stamina = cyan, attack = copper, defense = ivory, move power = gold.
  function enhancerFace(type) {
    const hp = '#ff628b', st = '#59e5eb', atk = '#ff9055', def = '#fff2d3', ap = '#ffd15e';
    const ink = '#101725', rim = '#8192a3', dim = '#435168';
    const fill = (color, d) => `<path fill="${color}" fill-rule="evenodd" d="${d}"/>`;
    const line = (color, width, d) => `<path fill="none" stroke="${color}" stroke-width="${width}" d="${d}"/>`;
    const ring = (x, y, r, color, width = 3) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${color}" stroke-width="${width}"/>`;
    const block = (x,y,w,h,c) => fill(c, `M${x} ${y}h${w}v${h}h-${w}Z`);
    const row = (n, fn) => Array.from({length:n}, (_,i) => fn(i)).join('');
    const at = (x,y,size,art) => `<g transform="translate(${x} ${y}) scale(${size})">${art}</g>`;
    const blade = (x,y,size,c=atk) => at(x,y,size,
      fill(c,'M2 26L9 19L5 15L8 12L12 16L26 2L35 0L32 10L18 22L22 26L19 29L15 25L8 32Z') +
      line(ink,2,'M14 21L30 6'));
    const plate = (x,y,size,c=def) => at(x,y,size,
      fill(c,'M0 4L16 0L32 4V14Q31 25 16 33Q1 25 0 14Z') +
      fill(ink,'M5 8L16 5L27 8V15Q25 23 16 27Q7 22 5 15Z') + fill(c,'M16 9L23 11V15L16 22Z'));
    const arrow = (x,y,c=def) => at(x,y,1,fill(c,'M0 5H10V0L20 8L10 16V11H0Z'));
    const gain = (x,y,c) => at(x,y,1,fill(c,'M0 5H5V0H10V5H15V10H10V15H5V10H0Z'));
    const charge = (x,y,n,c) => row(4,i=>block(x+7*i,y,5,14,i<n?c:dim));
    const hpCost = block(76,24,28,9,dim)+block(76,24,11,9,hp)+line(hp,3,'M92 19L100 37M100 19L92 37');
    const power = ring(142,28,14,ap,4)+fill(ap,'M133 31L142 17L151 31H146V38H138V31Z');
    const transfer = line(def,3,'M113 20L121 28L113 36M121 20L129 28L121 36');
    switch (type) {
      case 'ATK': return row(6,i=>block(71+i*14,43-i*6,10,5+i*6,i<3?dim:atk)) +
        line(ink,8,'M76 40L104 30L136 11') + blade(94,7,1.23,def) + gain(139,9,ap);
      case 'DEF': return plate(79,9,1.15,dim)+plate(94,8,1.2,rim)+plate(110,6,1.32,def) +
        line(st,3,'M108 44L130 51L153 40');
      case 'STAM': return line(rim,3,'M76 14H147V42H76ZM151 22V34') +
        row(7,i=>at(79+i*9,18,1,fill(i<5?st:dim,'M0 20L5 0H12L7 20Z'))) +
        line(def,2,'M68 9H115M124 47H163');
      case 'HLT': return block(58,22,110,13,dim)+block(58,22,46,13,hp)+
        row(4,i=>block(109+i*14,22,10,13,'#ae4a72'))+ring(124,28,18,ink,9)+
        ring(124,28,18,def,3)+block(111,15,26,26,ink)+at(113,17,1.45,gain(0,0,hp));
      case 'LIFE': return line(rim,3,'M79 10H102V46H79ZM133 10H156V46H133Z')+
        block(83,36,15,7,hp)+block(137,19,15,24,hp)+arrow(107,20,hp)+
        line(def,2,'M83 18H98M137 33H141L145 25L149 33H153');
      case 'DRAIN': return charge(75,14,1,st)+charge(130,29,4,st)+
        line(st,4,'M76 34H106L117 22H145')+arrow(131,14,st)+line(def,3,'M82 41H97');
      case 'FLOG': return blade(78,19,.68,rim)+transfer+blade(128,9,1.08)+
        line(atk,3,'M77 13H97M89 44H118M126 48H154');
      case 'WITHER': return plate(76,12,.98,rim)+
        line(ink,5,'M98 10L88 29L105 25')+transfer+
        row(3,i=>at(132+i*3,11+i*10,.78,fill(def,'M0 0L16 6L31 0V8L16 14L0 8Z')));
      case 'RAGE': return plate(79,12,.95)+line(hp,4,'M77 42L111 12')+arrow(109,20,atk)+power;
      case 'BRACE': return blade(76,11,1)+line(hp,4,'M78 12L107 42')+arrow(109,20,def)+power;
      case 'BZRK': return hpCost+arrow(108,20,hp)+blade(125,8,1.12)+
        line(ap,3,'M118 42L127 33L136 42M118 49L127 40L136 49');
      case 'CRYSTAL': return hpCost+arrow(107,20,hp)+plate(128,10,1.08)+
        line(st,3,'M124 12V29Q128 44 145 50Q161 44 165 29V12');
      case 'GROWTH': return hpCost+line(rim,3,'M105 28H117V14H125M117 28V42H125M117 28H125')+
        [atk,def,ap].map((c,i)=>block(125,10+14*i,21+i*7,8,c)).join('')+gain(151,7,ap);
      case 'STANCE': return blade(87,17,.7)+plate(135,16,.7)+
        line(st,4,'M81 20L92 11H130M159 35L148 45H108')+arrow(119,3,st)+
        fill(st,'M120 42H111V37L101 45L111 52V48H120Z')+gain(115,21,def);
      case 'CONFUSE': return blade(79,7,.75)+plate(132,27,.74)+
        line(hp,4,'M78 44H100L134 11H153M96 14L137 44')+
        fill(def,'M110 19L118 26L110 33ZM130 19L122 26L130 33Z')+block(136,15,18,4,hp);
      case 'FEAR': return fill(ink,'M64 0H180L152 27L140 8L105 10L90 30Z M77 56L98 36L156 56Z')+
        [atk,def,ap].map((c,i)=>block(103,13+i*12,41,7,dim)+block(103,13+i*12,29-i*10,7,c)).join('')+
        line(hp,4,'M151 12L141 22L151 32M158 12L148 22L158 32');
      case 'WAVE': return line(rim,2,'M0 28H200')+
        [21,12,7,4].map((h,i)=>at(85+i*20,28,1,line(i<2?ap:def,4,`M0 0H4V-${h}H12V${h}H18V0`))).join('');
      case 'BLAST': return [4,10,18].map((r,i)=>ring(78+i*30,28,r,[rim,def,ap][i],i+2)).join('')+
        ring(138,28,10,atk)+block(134,24,8,8,def)+line(atk,3,'M138 3V11M138 45V53M113 28H123M152 28H162');
      case 'CREATION': return line(def,3,'M64 18H111V38H64M118 18H153V38H118')+
        block(64,22,43,12,hp)+row(3,i=>block(116+i*11,22,8,12,st))+
        line(st,3,'M109 11H145M109 45H145')+arrow(136,3,st)+arrow(136,37,st);
      case 'DESTRUCTION': return line(def,3,'M70 17H115L109 26L117 31L110 39H70')+
        block(70,22,35,12,hp)+fill(hp,'M122 12L135 9L131 21L116 26ZM120 32L134 28L140 42L126 41ZM145 14L158 19L142 26Z')+
        line(def,3,'M105 10L96 17M105 47L96 40');
      case 'SOULCHAIN': return line(st,3,'M90 18V10H146V18M90 38V46H146V38')+
        charge(73,21,3,st)+charge(135,21,3,st)+ring(111,28,9,def)+ring(122,28,9,ap);
      case 'GAMBLE': return line(hp,3,'M57 28H95L111 12H165M95 28L111 44H165')+
        '<g transform="rotate(-12 110 28)">'+block(95,13,29,29,ap)+block(98,16,23,23,ink)+'</g>'+
        '<g transform="rotate(13 132 29)">'+block(116,13,32,32,def)+
        [[121,18],[138,18],[129,27],[121,35],[138,35]].map(([x,y])=>block(x,y,5,5,ink)).join('')+'</g>';
    }
  }

  function enhancerPanel(face) {
    const rails = '<path stroke="#e6b670" stroke-width="1.5" fill="none" d="M0 4H74L81 1H160L167 4H200M0 52H74L81 55H160L167 52H200"/>';
    const ticks = '<path stroke="#8192a3" opacity=".55" stroke-dasharray="2 6" stroke-width="4" d="M0 8H75M166 48H200"/>';
    return `<path fill="#283246" d="M0 0H200V56H0Z"/><path fill="#161d2b" d="M0 0H98L70 56H0ZM182 0H200V56H156Z"/>${rails}${ticks}${face}`;
  }
  const elementScenes = {};
  // An enhancer's type owns its entire scene, including its colors.
  function elementArt(key, move) {
    const type = move?.type;
    const id = type ? 'enh:' + type : key;
    if (!elementScenes[id]) {
      const face = type && enhancerFace(type);
      if (type ? !face : !EL_ART[key]) return '';
      const [palette, ...paths] = type ? ['161d2b 283246'] : EL_ART[key];
      const [start, end, ...inks] = palette.split(' ');
      const layers = type ? enhancerPanel(face) : paths.map((d, i) => `<path fill="#${inks[i]}" fill-rule="evenodd" d="${d}"/>`).join('');
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 56" preserveAspectRatio="xMaxYMid meet"><defs><linearGradient id="g" x2="1" y2=".4"><stop stop-color="#${start}"/><stop offset="1" stop-color="#${end}"/></linearGradient></defs><path fill="url(#g)" d="M0 0H200V56H0Z"/>${layers}</svg>`;
      elementScenes[id] = `--scene-base:#${start};--element-art:url('${encodeURI('data:image/svg+xml,' + svg).replaceAll('#', '%23')}')`;
    }
    return elementScenes[id];
  }
  /** Element / enhancer glyph + color for decorative row silhouettes. */
  function elFlair(key, move) {
    const el = !move?.type && ELEMENTS[key];
    if (el) return { glyph: el.emoji, color: el.color, motif: 'drift', key };
    const en = ENHANCERS[key];
    if (en) return { glyph: en.emoji, color: D.SLOT_COLOR.enhancer, motif: 'boost', key };
    return { glyph: '✨', color: '#9aa0c7', motif: 'drift', key: 'NONE' };
  }
  const elFlairStyle = (key, move) => {
    const f = elFlair(key, move);
    return `--elflair:'${f.glyph}';--elc:${f.color}`;
  };
  const EL_FLAIR_SVG = {
    drift: `<svg class="el-sil" viewBox="0 0 360 64" preserveAspectRatio="none" aria-hidden="true"><path d="M24 18 L32 8 L40 18 L32 28 Z M78 40 L88 28 L98 40 L88 52 Z M130 14 L142 2 L154 14 L142 26 Z M190 36 L204 20 L218 36 L204 52 Z M258 10 L274 0 L290 10 L274 28 Z M318 30 L336 14 L354 30 L336 50 Z"/><path d="M0 58 Q60 42 120 56 T240 48 T360 40 L360 64 L0 64 Z" opacity=".45"/></svg>`,
    boost: `<svg class="el-sil" viewBox="0 0 360 64" preserveAspectRatio="none" aria-hidden="true"><path d="M40 52 L70 28 L100 52 L88 52 L70 38 L52 52 Z" opacity=".4"/><path d="M120 48 L160 18 L200 48 L184 48 L160 30 L136 48 Z" opacity=".55"/><path d="M210 46 L260 8 L310 46 L290 46 L260 22 L230 46 Z"/><path d="M280 54 L320 28 L360 54 L346 54 L320 36 L294 54 Z" opacity=".7"/></svg>`,
  };
  const elFlairBg = (key, move) => {
    const art = elementArt(key, move);
    if (art) return `<span class="el-flair-bg" aria-hidden="true"><span class="el-sil element-scene${move?.type ? ' enh-face' : ''}" style="${art}"></span></span>`;
    const f = elFlair(key, move);
    const svg = EL_FLAIR_SVG[f.motif] || EL_FLAIR_SVG.drift;
    return `<span class="el-flair-bg el-motif-${f.motif}" aria-hidden="true">${svg}</span>`;
  };
  const buyBtn = (i, price, mv, disabled) => {
    const key = (mv && (mv.type || mv.element)) || 'PHYSICAL';
    return `<button class="btn small el-buy" style="${elFlairStyle(key, mv)}" data-buy="${i}" ${disabled ? 'disabled' : ''}>Buy 🪙${price}</button>`;
  };
  // Emblems (js/emblems.js) stand in for emoji. With no size they follow the text size (.emb in css/style.css).
  /** An element's rule for a card: the short line, with the full numbers behind a "Details" toggle. */
  const elRule = el => `<p class="rule-short">${esc(ELEMENTS[el].short)}</p><details class="rule-more"><summary>${esc(D.MENU_PANELS.rule.more)}</summary><p>${esc(ELEMENTS[el].desc)}</p></details>`;
  const EM = window.AVEmblems;
  const elEm = (el, size) => EM.element(el, size) || ELEMENTS[el]?.emoji || '';
  const enhEm = (type, size) => EM.enhancer(type, size) || ENHANCERS[type]?.emoji || '';
  const clsEm = (c, size) => EM.cls(c, size) || CLASSES[c]?.emoji || '';
  const elTag = el => `<span class="tag el" style="${elc(el)}" title="${esc(ELEMENTS[el].desc)}">${elEm(el)} ${el}</span>`;
  const clsTag = c => `<span class="tag" title="${esc(CLASSES[c].desc)}">${clsEm(c)} ${c}</span>`;
  function toast(msg) {
    // Never over a foe's last words, or the buttons of the panel before a fight: wait until they are gone.
    if (document.querySelector('.result-story, .modal.prebattle')) { setTimeout(() => toast(msg), 500); return; }
    const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = msg;
    $toast.appendChild(t); setTimeout(() => t.remove(), 2600);
  }
  let disposePager = null;
  function clearPager() {
    disposePager?.(); disposePager = null;
    if (TIP.panel?.classList.contains('guide-modal')) TIP.panel = null;
  }
  function modal(html, onMount) {
    clearPager();
    if (VIEW && VIEW.pause) VIEW.pause(true, 'modal');
    $modal.innerHTML = `<div class="modal-bg"><div class="modal">${html}</div></div>`;
    const bg = $modal.firstChild;
    bg.addEventListener('click', e => { if (e.target === bg && bg.dataset.dismiss !== 'no') closeModal(); });
    if (onMount) onMount($modal.querySelector('.modal'));
  }
  /** A panel over a menu screen: the focus goes in, Tab stays in, Escape closes it and the focus returns to `opener`. */
  function menuPanel(html, opener, first) {
    guardDoubleTap();
    modal(html, panel => {
      panel.classList.add('menu-panel');
      panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true');
      const title = panel.querySelector('h2');
      if (title) { title.id ||= 'menu-panel-title'; panel.setAttribute('aria-labelledby', title.id); }
      modalOpener = opener;
      panel.addEventListener('keydown', e => {
        if (e.key !== 'Tab') return;
        const all = [...panel.querySelectorAll('button:not(:disabled)')], at = all.indexOf(document.activeElement);
        e.preventDefault(); all[(at + (e.shiftKey ? -1 : 1) + all.length) % all.length]?.focus();
      });
      focusQuietly(panel.querySelector(first));
    });
  }
  /** Quit to the title screen after a confirmation. The game autosaves, so nothing is lost. */
  function confirmQuit() {
    modal(`<div class="quit-confirm"><div class="quit-icon">⏏</div><h2>Quit to title?</h2>
      <p>Your adventure is saved automatically. You can continue from the title screen any time.</p>
      <div class="row"><button class="btn" id="quit-stay">Keep playing</button><span class="spacer"></span><button class="btn primary danger" id="quit-go">Quit to title</button></div></div>`, panel => {
      on('#quit-stay', 'click', closeModal, panel);
      on('#quit-go', 'click', () => { closeModal(); S.inDojo = false; save(); titleScreen(); }, panel);
      panel.querySelector('#quit-stay')?.focus();
    });
  }
  function closeModal() {
    if ($modal.querySelector('.menu-panel')) guardDoubleTap();
    clearPager();
    $modal.innerHTML = ''; VIEW?.pause?.(false, 'modal');
    const opener = modalOpener; modalOpener = null;
    if (opener?.isConnected) opener.focus({ preventScroll: true });
  }
  let modalOpener = null; // the menu button a panel was opened from; it gets the focus back
  // Active canvas view (world map / battle scene) — destroyed when the screen changes.
  let VIEW = null;
  function setView(v) {
    if (VIEW !== v && $modal.querySelector('.guide-modal')) closeModal();
    if (VIEW && VIEW !== v) VIEW.destroy();
    VIEW = v;
    if (v) window.scrollTo(0, 0);
  }
  // One-tap mute on the menu screens (title, fighter start, create, settings): turns music and effects
  // off outright. The world and battle views have their own HUD, so the chip only shows while no view is up.
  function muteChip(show) {
    let el = document.getElementById('mute-chip');
    if (!show) { if (el) el.hidden = true; return; }
    if (!el) {
      el = document.createElement('button');
      el.id = 'mute-chip'; el.className = 'mute-chip'; el.type = 'button';
      el.addEventListener('click', () => { AU.toggleMute(); paintMuteChip(el); });
      document.body.appendChild(el);
    }
    el.hidden = false; paintMuteChip(el);
  }
  function paintMuteChip(el) {
    if (!el) return;
    const off = AU.muted, text = off ? 'Sound off - tap to unmute' : 'Mute all sound';
    document.querySelector('.sound-dial')?.classList.toggle('silent', off);
    el.textContent = AU.icon();
    el.classList.toggle('is-off', off);
    el.title = text;
    el.setAttribute('aria-label', text);
    el.setAttribute('aria-pressed', String(off));
    document.dispatchEvent(new CustomEvent('sound-changed')); // the Sound tile in Settings follows the chip
  }

  // ---------------- Menu screens before the world: keys, focus and arrival ----------------
  // Godot: Control focus neighbours, `ui_cancel` for Back and a Tween on the shared card scene for the arrival.
  let viaKeys = false; // was the last press a key? Only then does a new screen show a focus ring.
  document.addEventListener('keydown', () => { viaKeys = true; }, true);
  document.addEventListener('pointerdown', () => { viaKeys = false; }, true);
  // The second half of a double tap must not press whatever a new screen has put under the finger. Only a tap within
  // 350 ms and 24 px of the one that opened the screen is dropped: any other tap, and every key, goes through.
  // Godot: the same check on InputEventScreenTouch in the scene switcher.
  let lastTap = null, spentTap = null;
  const guardDoubleTap = () => { spentTap = lastTap; };
  addEventListener('click', e => { // on the window, so a dropped tap makes no click sound either
    if (!e.detail) return; // a key, or a click made by the game
    if (spentTap && e.timeStamp - spentTap.at < 350 && Math.hypot(e.clientX - spentTap.x, e.clientY - spentTap.y) < 24) { e.preventDefault(); e.stopImmediatePropagation(); return; }
    spentTap = null; lastTap = e.target.closest?.('#back') ? null : { at: e.timeStamp, x: e.clientX, y: e.clientY }; // two quick taps on Back may well mean two steps back
  }, true);
  const calmEffects = mode => { document.documentElement.dataset.fx = mode === 'reduced' ? 'calm' : ''; }; // no rise, hop or pop in menus
  function focusQuietly(el) { if (!el) return; lastHover = el; lastHoverAt = performance.now(); el.focus({ preventScroll: true }); }
  /**
   * Call when a menu screen has been drawn. `from` is the button that was used to leave it, when coming back: that
   * button gets the focus and the cards do not rise again.
   */
  function arrive(first, from) {
    const back = typeof from === 'string' && from, root = $app.firstElementChild;
    if (!back) { root.classList.add('arrive'); guardDoubleTap(); }
    if (viaKeys) return focusQuietly(root.querySelector(back || first));
    const title = root.querySelector('h1') || root; // read out by screen readers, no ring after a tap
    title.tabIndex = -1; title.focus({ preventScroll: true });
  }
  /** Redraw a screen without losing the button a keyboard player is on. */
  function keepingFocus(draw) {
    const id = viaKeys && $app.contains(document.activeElement) && document.activeElement.id;
    draw();
    const el = id && document.getElementById(id);
    if (el && !el.disabled) focusQuietly(el);
  }
  const ARROWS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] };
  /** The button to step to from `from`: the nearest one that way, or round to the far side. */
  function nextButton(root, from, [dx, dy]) {
    const all = [...root.querySelectorAll('button:not(:disabled)')].filter(b => b.offsetParent && getComputedStyle(b).visibility !== 'hidden');
    if (!all.includes(from)) return root.querySelector('[data-first]') || all[0];
    if (root.dataset.keys === 'list') return all[(all.indexOf(from) + dx + dy + all.length) % all.length];
    const mid = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r]; };
    const [x, y, r] = mid(from);
    const spots = all.filter(b => b !== from).map(b => {
      const [bx, by, br] = mid(b);
      const ahead = (bx - x) * dx + (by - y) * dy;
      const clear = dx ? (dx > 0 ? br.left - r.right : r.left - br.right) : (dy > 0 ? br.top - r.bottom : r.top - br.bottom);
      const aside = dx ? Math.max(0, br.top - r.bottom, r.top - br.bottom) : Math.max(0, br.left - r.right, r.left - br.right);
      return { b, ahead, clear, aside, off: Math.abs(dx ? by - y : bx - x) };
    });
    const best = list => list.sort((p, q) => p.score - q.score)[0]?.b;
    return best(spots.filter(s => s.clear > -8 && s.ahead > 0).map(s => ({ ...s, score: s.ahead + s.aside * 3 + s.off * 0.5 })))
      || best(spots.map(s => ({ ...s, score: s.ahead + s.aside * 3 + s.off * 0.5 }))); // wrap: the farthest the other way
  }
  // One listener for every menu screen. Enter and Space are left to the focused button itself.
  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const root = $app.querySelector(':scope > .landing:not(.boot), :scope > .setup-shell');
    if (!root || document.querySelector('.intro-video, .text-entry-overlay, #installGuide.ig-open')) return;
    if ($modal.firstChild) {
      if (e.key === 'Escape' && $modal.querySelector('.guide-modal, .menu-panel')) { e.preventDefault(); hideScanTooltip(); closeModal(); }
      return;
    }
    const at = document.activeElement, typing = at?.matches('input, textarea, select');
    if (e.key === 'Escape') { const b = root.querySelector('.bb-return:not([hidden]), .zoomed #sb-unzoom') || root.querySelector('#back'); if (b) { e.preventDefault(); b.click(); } return; }
    const way = ARROWS[e.key];
    if (!way || (typing && e.key !== 'ArrowDown') || (typing && at.type !== 'search')) return;
    if (way[0] && at?.dataset.setting) return; // Left and Right change the setting itself
    const to = nextButton(root, at, way);
    if (to) { e.preventDefault(); to.focus(); }
  }, true);
  // Card art takes precedence over generic class and enemy art when available.
  function cardSprite(c) {
    const key = 'cd_' + (c.card || c.name);
    return R.has(key) ? key : null;
  }
  function pokemonSprite(c) {
    const key = 'pk_' + (c.card || c.name);
    if (c.universe === 'Siegelings' && window.AVSiegelings) { const sg = window.AVSiegelings.spriteId(c.card || c.name); return sg && R.has('sg_' + sg) ? 'sg_' + sg : null; }
    return c.universe === 'Pokemon' && R.has(key) ? key : null;
  }
  // A Lv 5 specialty recolors the subclass look when its LPC set exists.
  // Sprite display modes (c.spriteMode): 'class' | 'subclass' | 'speciality' | 'custom' (a built look, c.look);
  // anything else keeps the sprite picked in the studio. Custom looks are composed in the browser (js/lpc_custom.js).
  const customPending = new Set();
  function ensureCustomSprite(c, force) {
    if (!window.AVLpcCustom || !c.look || (!force && customPending.has(c.id))) return null;
    customPending.add(c.id);
    return window.AVLpcCustom.register(c.id, c.look, { cls: c.cls, label: c.name }).then(k => { VIEW?.updateHud?.(); return k; }).catch(e => { console.warn('custom sprite', e); return null; });
  }
  const subclassSprite = c => (c.subclass && D.SUBCLASS_SPRITES[c.cls]?.[c.subclass.element]) || null;
  function spriteModes(c) {
    return [['auto', 'Auto'], ['class', 'Class'], ...(c.subclass ? [['subclass', 'Subclass']] : []), ...(c.speciality ? [['speciality', 'Speciality']] : []), ...(c.look ? [['custom', 'Custom']] : [])];
  }
  function spriteForChar(c) {
    const mode = c.spriteMode;
    if (mode === 'custom' && c.look) { if (window.AVLpcCustom && window.AVLpcCustom.ready(c.id)) return 'cu_' + c.id; ensureCustomSprite(c); }
    if (mode === 'class') return 'cls_' + c.cls;
    if (mode === 'subclass' && subclassSprite(c)) return subclassSprite(c);
    if (mode === 'speciality' && c.speciality) return (window.AVLpc && window.AVLpc.specialityKey(subclassSprite(c), c.speciality.element)) || subclassSprite(c) || 'cls_' + c.cls;
    return spriteForCharAuto(c);
  }
  function spriteForCharAuto(c) { const spec = window.AVLpc && c.speciality && window.AVLpc.specialityKey(c.sprite, c.speciality.element); if (spec) return spec; return c.sprite && R.has(c.sprite) ? c.sprite : pokemonSprite(c) || cardSprite(c) || (c.recruitId && R.has('rec_' + c.recruitId) ? 'rec_' + c.recruitId : 'cls_' + c.cls); }
  function spriteForUnit(u) {
    const evolved = u.tr?.digivolvedForm && cardSprite({ card: u.tr.digivolvedForm });
    if (evolved) return evolved;
    if (u.sprite) return u.sprite; return pokemonSprite(u) || cardSprite(u) || (R.has('en_' + u.name) ? 'en_' + u.name : 'cls_' + u.cls); }
  const pxIcon = (key, size = 32, extra = '') => `<span class="pxi" data-px="${esc(key)}" data-px-size="${size}" style="${R.spriteCss(key, size)}${extra}"></span>`;
  // ---- ANIME VS+ database (cards, arms, titles, summons, universes) ----
  const VS = window.AVVS, TR = window.AVTraits, P = window.AVUniverseProgression;
  const DISABLED_UNIVERSES = new Set(D.HIDDEN_UNIVERSES);
  const activeRiftBosses = VS.bosses.map((boss, index) => ({ boss, index })).filter(({ boss }) => !DISABLED_UNIVERSES.has(boss.u));
  const STARTER_GEAR = { title: 'Starter', arm: 'Stock', pet: null, talisman: null };
  const CHICK_RETRAIN_LEVEL = 5;
  const CHICK_RETRAIN_PRICE = 60;
  const traitOf = u => TR.get(u);
  const fighterTrait = fighter => fighter.universe === 'Unbound' && !fighter.unboundStarter ? null : traitOf(fighter.universe);
  const traitDesc = u => { const T = traitOf(u); return T ? `${T.name} — ${T.desc}` : 'This universe has no trait.'; };
  const uniTag = u => `<span class="tag uni${traitOf(u) ? '' : ' muted'}" title="${esc(traitDesc(u))}">✴️ ${esc(D.universeName(u || 'Unbound'))}</span>`;
  const cardName = (card, universe) => E.cardName(card, universe); // what a player reads; a card's `n` is only its id (js/engine.js)
  const riftBossName = b => { const c = E.cardById(b.card, b.u) || E.findCard(b.card); return c ? cardName(c) : b.n; }; // b.card can be a short name; b.n stays the key of S.rifts
  const ATTACK_ARMS = ['BASIC', 'SPECIAL', 'ULTIMATE'];
  // Fighting style choices (js/attack_styles.js prefs), shared by the Character Studio and the party menu.
  const FIGHT_STYLE_CHOICES = [['mixed', 'Combat style'], ['imbue', 'Imbuer · imbue every element'], ['cast', 'Elementalist · cast every element']];
  // Fighting style: how elemental attacks use the weapon (js/attack_styles.js); the finisher and aura are cosmetic.
  const FIGHT_STYLES = {
    mixed: ['⚖️', 'Combat style', cls => (window.AVAttackStyle?.CLASS_IMBUE[cls] ? `Your class decides: a ${cls[0] + cls.slice(1).toLowerCase()} imbues ${window.AVAttackStyle.CLASS_IMBUE[cls].map(e => e[0] + e.slice(1).toLowerCase()).join(', ')} into the weapon and casts the rest from the hands.` : 'Your class and weapon decide which elements are imbued into the weapon and which are cast.')],
    imbue: ['🗡️', 'Imbuer', () => 'Every element is imbued into your weapon: you close in and strike with it burning, frozen or crackling.'],
    cast: ['✋', 'Elementalist', () => 'Every element is cast: from your hands, or cut as a wave from your blade, while the weapon stays for physical blows.']
  };
  const CLASS_PREVIEW = { FIGHTER: 'Parry Counter', MAGE: 'Elemental Surge', RANGER: 'Barrier Defense', TANK: 'Shield Defense', HEALER: 'Stored Damage → Healing Focus', ASSASSIN: 'Sneak Attack', SWORDSMAN: 'Resolve → Critical Strike', MONSTROSITY: 'Resolve → Double Strike', SUMMONER: 'Summon Attack', TACTICIAN: 'Strategy Points → Protections' };
  const STYLE_FINISHERS = [['auto', 'Weapon default'], ['whirl', 'Whirlwind'], ['leapspin', 'Somersault slam'], ['warp', 'Teleport strike'], ['iai', 'Quick-draw']];
  const STYLE_AURAS = [['', 'Element colour'], ['#ff4a6a', 'Crimson'], ['#4ab0ff', 'Azure'], ['#ffd34a', 'Gold'], ['#b06aff', 'Violet'], ['#5affb0', 'Jade'], ['#ffffff', 'White']];
  const ARM_EMOJI = { BASIC: '🗡️', SPECIAL: '⚔️', ULTIMATE: '💥', ENHANCER: '🦠', SHIELD: '🌐', BARRIER: '💠', PARRY: '🔄', SIPHON: '🩸', ULTIMAX: '✴️', MANA: '🔮' };
  function armDesc(a) {
    if (!a) return '';
    if (a.move) return `${D.SLOT_LABEL[a.move.slot]} · Lv ${a.move.armLevel}`;
    const v = a.v;
    return ({
      SHIELD: `Start each battle with a Shield (${v} power, scales with max HP).`,
      BARRIER: `Start each battle with ${Math.min(3, Math.ceil(v / 3))} Barrier${Math.ceil(v / 3) > 1 ? 's' : ''}.`,
      PARRY: `Start each battle with ${Math.min(5, v)} Parr${Math.min(5, v) > 1 ? 'ies' : 'y'}.`,
      SIPHON: `Every hit siphons HP (${v} power).`,
      ULTIMAX: `+AP to every move and +${Math.round(v * 0.2)} ATK/DEF at battle start (${v} power).`,
      MANA: `Each Focus adds AP to every move (${v} power).`,
    })[a.k] || `${a.k[0] + a.k.slice(1).toLowerCase()} move · ${a.e} · ${v} power. Equip to add up to +22% AP to your ${a.k.toLowerCase()} move, or teach it as a new move.`;
  }
  const petDesc = p => p?.mix ? `${p.an} · your Basic and Special in one ${p.ty.toLowerCase()} hit, at ${Math.round(D.SUMMON_MIX.share * 100)}% of their power` : p ? `${p.an} · ${p.ty === 'HLT' ? 'heals an ally' : ['SHIELD', 'BARRIER', 'PARRY'].includes(p.ty) ? `grants ${p.ty.toLowerCase()}` : !p.attack && ENHANCERS[p.ty] ? `${D.enhancerTag(p.ty)} enhancer` : `${p.ty} damage`} · ${p.p} power` : '';
  const talismanName = element => `${element[0]}${element.slice(1).toLowerCase()} Talisman`;
  const talismanDesc = element => `Your ${element.toLowerCase()} attacks bypass resistance, immunity, absorption, and reflection. Shields, barriers, and parries still follow the move’s own rules.`;
  const gearOf = c => c.gear || (c.gear = { ...STARTER_GEAR });
  const activePet = c => { const n = gearOf(c).pet; return n ? E.findPet(n, S.chickMode) : E.starterSummon(c); };
  const moveArm = (m, universe) => ({ ...m, id: E.newId('arm'), universe: m.universe || universe, armLevel: 1, armXp: 0, signature: false, standard: false });
  const armRecord = m => ({ n: m.name, k: m.slot.toUpperCase(), u: m.universe, move: m });
  const ownedArm = id => {
    const m = S.moveArms.find(m => m.id === id);
    return m ? armRecord(m) : E.findArm(id);
  };
  // Gear › Arms sort & filter (UI.armView) and multi-dismantle selection (UI.armPick). Plain UI state, not saved.
  const ARM_SLOTS = ['basic', 'special', 'ultimate', 'enhancer', 'passive'];
  const ARM_SORTS = [['new', 'Found'], ['type', 'Type'], ['ap', 'AP'], ['level', 'Level']];
  const armInfo = id => {
    const r = ownedArm(id); if (!r) return null;
    const m = r.move;
    return { id, r, m, slot: m ? m.slot : 'passive', el: m ? m.element || m.type : r.e || r.k, ap: m ? m.ap || 0 : r.v || 0, lv: m ? m.armLevel : 0 };
  };
  /** An arm's icon: the emblem for a move slot or protection, an emoji for the rest. HTML. */
  const armIcon = k => (['BASIC', 'SPECIAL', 'ULTIMATE', 'ENHANCER', 'SHIELD', 'BARRIER', 'PARRY'].includes(k) ? EM.mark(k.toLowerCase()) : '') || ARM_EMOJI[k] || '';
  const armElLabel = el => `${ELEMENTS[el]?.emoji || ENHANCERS[el]?.emoji || armIcon(el) || '✦'} ${el[0] + el.slice(1).toLowerCase()}`;
  const armViewState = () => (UI.armView ||= { sort: 'new', els: [], slots: [] });
  // Gear › Arms shows one kind at a time: Moves (Move Arms) or Protections (Shield, Barrier, Parry, Siphon, Ultimax, Mana).
  const armKind = () => (UI.armKind === 'protections' ? 'protections' : 'moves');
  const armKindIds = (kind = armKind()) => kind === 'moves' ? S.moveArms.map(m => m.id) : S.gear.arms.filter(id => ownedArm(id) && !ownedArm(id).move);
  function armView(ids, v = armViewState()) {
    let list = ids.map(armInfo).filter(Boolean);
    if (v.els.length) list = list.filter(a => v.els.includes(a.el));
    if (v.slots.length) list = list.filter(a => v.slots.includes(a.slot));
    const bySlot = a => ARM_SLOTS.indexOf(a.slot);
    if (v.sort === 'type') list.sort((a, b) => bySlot(a) - bySlot(b) || b.ap - a.ap);
    else if (v.sort === 'ap') list.sort((a, b) => b.ap - a.ap);
    else if (v.sort === 'level') list.sort((a, b) => b.lv - a.lv || b.ap - a.ap);
    return list.map(a => a.id);
  }
  const armWorn = id => S.roster.some(x => gearOf(x).arm === id);
  function dismantleArms(ids) {
    let total = 0;
    for (const id of ids) {
      const a = ownedArm(id); if (!a) continue;
      total += a.move ? E.armEssence(a.move) : E.gearArmEssence(a);
      S.moveArms = S.moveArms.filter(m => m.id !== id);
      S.gear.arms = S.gear.arms.filter(name => name !== id);
      clearGear('arm', id);
    }
    S.essence += total;
    return total;
  }
  /** Sort & filter sheet for Gear › Arms: sort by found order, type, AP or level; filter by attack type and element. */
  function armFilterModal() {
    const all = armKindIds().map(armInfo).filter(Boolean);
    const v = JSON.parse(JSON.stringify(armViewState()));
    const slots = ARM_SLOTS.filter(k => all.some(a => a.slot === k));
    const els = [...new Set(all.map(a => a.el))].sort();
    const chip = (group, key, label, on) => `<button type="button" class="btn chip ${on ? 'sel' : ''}" data-af="${group}|${key}" aria-pressed="${on}">${label}</button>`;
    const draw = panel => {
      const n = armView(all.map(a => a.id), v).length;
      panel.innerHTML = `<div class="arm-filter"><h2>Sort &amp; filter</h2>
        <h3>Sort by</h3><div class="af-chips">${ARM_SORTS.map(([k, l]) => chip('sort', k, l, v.sort === k)).join('')}</div>
        <h3>Attack type</h3><div class="af-chips">${slots.map(k => chip('slots', k, k === 'passive' ? 'Passive' : `${EM.mark(k)} ${D.SLOT_LABEL[k]}`, v.slots.includes(k))).join('')}</div>
        <h3>Element</h3><div class="af-chips">${els.map(k => chip('els', k, armElLabel(k), v.els.includes(k))).join('')}</div>
        <div class="row"><button type="button" class="btn ghost" id="af-reset">Reset</button><span class="spacer"></span>
          <button type="button" class="btn primary" id="af-done" ${n ? '' : 'disabled'}>Show ${n} arm${n === 1 ? '' : 's'}</button></div></div>`;
      on('[data-af]', 'click', b => {
        const [group, key] = b.dataset.af.split('|');
        if (group === 'sort') v.sort = key;
        else v[group] = v[group].includes(key) ? v[group].filter(k => k !== key) : [...v[group], key];
        draw(panel);
      }, panel);
      on('#af-reset', 'click', () => { Object.assign(v, { sort: 'new', els: [], slots: [] }); draw(panel); }, panel);
      on('#af-done', 'click', () => { UI.armView = v; UI['gear-arms:pg'] = 0; closeModal(); hub('gear'); }, panel);
    };
    modal('', panel => { panel.classList.add('arm-filter-modal'); draw(panel); });
  }
  function clearGear(slot, id) {
    for (const c of S.roster) {
      if (gearOf(c)[slot] === id) gearOf(c)[slot] = null;
    }
  }
  // A Move Arm used MOVE_ARMS.learnUses times in battle is flagged learned by the engine; here it leaves Gear and
  // joins its wearer's moves, equipped in its slot. Returns [{ name, move }] for the battle results.
  function settleLearnedArms(st = S) {
    const learned = [];
    for (const m of st.moveArms.filter(arm => arm.learned)) {
      const c = st.roster.find(x => gearOf(x).arm === m.id) || st.roster.find(x => x.id === st.heroId) || st.roster[0];
      if (!c) continue;
      st.moveArms = st.moveArms.filter(arm => arm !== m);
      for (const x of st.roster) if (gearOf(x).arm === m.id) gearOf(x).arm = null;
      c.moves.push(m);
      if (E.canEquipMove(c, m, m.slot)) c.equipped[m.slot] = m.id;
      E.ensureUnlockedMoves(c);
      learned.push({ name: c.name, move: m });
    }
    return learned;
  }
  /** Add the route titles these fighters have earned to the party's gear. Returns the new title records. */
  function grantPathTitles(fighters = S.roster) {
    return fighters.flatMap(c => PT.earned(c)).map(title => grantGear('titles', title.n)).filter(got => got && got.isNew).map(got => got.rec);
  }
  const pathTitleLine = title => title ? `${EM.ability('title')} <small>${esc(D.MENU_PANELS.subclass.title)}</small> <b>${esc(title.n)}</b> <span>${esc(PT.words(title))}</span>` : '';
  function grantGear(kind, name) {
    if (!name) return null;
    const rec = kind === 'titles' ? E.findTitle(name) : kind === 'arms' ? E.findArm(name) : E.findPet(name);
    if (!rec) return null;
    if (kind === 'arms' && ATTACK_ARMS.includes(rec.k)) {
      S.moveArms.push(moveArm(E.moveFromArm(rec, partyAvgLevel())));
      return { kind, rec, isNew: true };
    }
    const list = S.gear[kind];
    const isNew = !list.includes(rec.n);
    if (isNew && kind === 'pets' && rec.n === 'Chick') return null;
    if (isNew) list.push(rec.n);
    return { kind, rec, isNew };
  }
  const gearLabel = g => `${{ titles: EM.mark('title') + ' Title', arms: armIcon(g.rec.k) + ' Arm', pets: EM.mark('summon') + ' Summon' }[g.kind]}: <b>${esc(g.rec.n)}</b>${g.isNew ? '' : ' <span class="muted small">(duplicate)</span>'}`;

  // Any [data-open-guide] button opens the Vs Guide on that tab (Character Studio and premade headers).
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-open-guide]'); if (b) { openGuide('vs', b.dataset.openGuide || 'start'); modalOpener = b; } });
  function on(sel, evt, fn, rootEl) { (rootEl || document).querySelectorAll(sel).forEach(el => el.addEventListener(evt, e => fn(el, e))); }

  // ------------------------------------------------------------------
  //  Save state
  // ------------------------------------------------------------------
  let S = null; // game state
  let wiped = false; // Settings → Clear data ran: write nothing more before the page reloads
  let practiceActive = false;
  let abyssActive = false; // The Abyss keeps its own run; never write that party over the adventure.
  let abyssHold = null; // adventure state set aside while an Abyss battle uses S
  function save() {
    if (wiped || practiceActive || abyssActive) return false; // Never write a borrowed or Abyss party into the adventure.
    if (S && unlockChick(S)) toast('🐥 Chick joined your party. Healing Chirp restores an ally’s HP.');
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { return false; }
    // Shops can cover the world or hub without remounting its header.
    for (const el of document.querySelectorAll('[data-wallet]')) {
      const value = fmt(el.dataset.wallet === 'gems' ? S.ws.gems : S[el.dataset.wallet]);
      if (el.textContent !== value) el.textContent = value;
    }
    return true;
  }
  // Player profile: progress that outlives a save file, like enhancers mastered per class.
  // Godot: user://profile.json with the same shape.
  const PROFILE_KEY = 'animevs_profile_v1';
  const PROFILE = (() => { let p = null; try { p = JSON.parse(localStorage.getItem(PROFILE_KEY) || 'null'); } catch (e) { /* storage unavailable */ } p = p || {}; p.enhMastery = Object.assign({ uses: {}, unlocked: {} }, p.enhMastery); return p; })();
  function saveProfile() { if (wiped) return; try { localStorage.setItem(PROFILE_KEY, JSON.stringify(PROFILE)); } catch (e) { /* storage unavailable */ } }
  // The sixth world is shown as "Unbound" until a save on this device has reached the beat that tells its own name (AVEnding.named).
  // Kept with the device, not the save: Select A Premade opens before any save is loaded. Godot: one bool in the user profile file.
  const unboundRevealed = () => PROFILE.unboundNamed === true;
  function revealUnbound(st) { if (unboundRevealed() || !EN.named(st)) return; PROFILE.unboundNamed = true; saveProfile(); }
  // Hidden fighters (the original game's Dungeon, Scenario, Destiny, Raid and Tales characters) join this list when you
  // meet them in battle: D.cardKey values, kept in the profile so they stay selectable in every new adventure.
  PROFILE.found = Array.isArray(PROFILE.found) ? PROFILE.found.filter(k => typeof k === 'string') : [];
  const FOUND = new Set(PROFILE.found);
  const cardPlayable = c => D.cardAvailable(c, FOUND);
  /** Mark the database fighters among `foes` as found. Returns the cards that were new. */
  function discoverFighters(foes) {
    const fresh = [];
    for (const foe of foes) {
      const card = foe && foe.card ? VS.cards.find(c => c.n === foe.card && c.u === foe.universe) : null;
      if (!card || !D.cardFindable(card) || DISABLED_UNIVERSES.has(card.u) || FOUND.has(D.cardKey(card))) continue;
      FOUND.add(D.cardKey(card)); PROFILE.found.push(D.cardKey(card)); fresh.push(card);
    }
    if (fresh.length) saveProfile();
    return fresh;
  }
  /** Fighters of a universe still hidden from the premade picker. */
  const unfoundCount = u => VS.cards.filter(c => c.u === u && D.cardFindable(c) && !FOUND.has(D.cardKey(c))).length;
  // ---- Boombox skins (D.MUSIC.skins). Owned skins are profile-wide: they carry over between adventures.
  const SKINS = D.MUSIC.skins;
  const skinOf = id => SKINS.find(k => k.id === id) || SKINS[0];
  PROFILE.boombox = Object.assign({ skins: SKINS.filter(k => k.starter).map(k => k.id), skin: SKINS[0].id, songs: D.MUSIC.songs.filter(x => x.starter).map(x => x.file) }, PROFILE.boombox);
  const ownsSkin = id => PROFILE.boombox.skins.includes(id);
  // ---- Song collection: a song joins the boombox the first time it plays in the game (AU.onSong). Collecting
  // songs unlocks the record skins (find: 'songs', collect = share of the catalog; Diamond = every song).
  const ownsSong = file => PROFILE.boombox.songs.includes(file);
  const songsOwned = () => D.MUSIC.songs.filter(x => ownsSong(x.file)).length;
  const songsNeeded = k => Math.ceil(k.collect * D.MUSIC.songs.length);
  // Gold and Diamond Records are earned by owning other skins (find: 'skins', own = how many; 'all' = every other skin).
  const otherSkinsOwned = k => PROFILE.boombox.skins.filter(id => id !== k.id && SKINS.some(x => x.id === id)).length;
  const skinsNeeded = k => k.own === 'all' ? SKINS.length - 1 : k.own;
  function checkSongSkins(quiet) {
    let again = true;
    while (again) {
      again = false;
      for (const k of SKINS.filter(x => !ownsSkin(x.id) && ((x.find === 'songs' && songsOwned() >= songsNeeded(x)) || (x.find === 'skins' && otherSkinsOwned(x) >= skinsNeeded(x))))) {
        PROFILE.boombox.skins.push(k.id); saveProfile(); again = true;  // a new skin can complete the next award
        if (!quiet) { AU.sfx('levelup'); toast(`🏆 <b>${esc(k.name)}</b> boombox skin unlocked! Pick it with 🎨.`); }
      }
    }
  }
  function collectSong(file) {
    if (practiceActive) return;
    const x = D.MUSIC.songs.find(y => y.file === file);
    if (!x || ownsSong(file)) return;
    PROFILE.boombox.songs.push(file); saveProfile();
    toast(`🎵 New song for your boombox: <b>${esc(x.title)}</b> (${songsOwned()}/${D.MUSIC.songs.length})`);
    checkSongSkins(false);
  }
  if (AU.onSong) AU.onSong(collectSong);
  /** Unlock a skin; returns a short line for dialogue/results, or null if it was already owned. */
  function grantSkin(id) {
    if (ownsSkin(id)) return null;
    PROFILE.boombox.skins.push(id); saveProfile();
    setTimeout(() => checkSongSkins(false), 1200);  // owning more skins can earn the Gold / Diamond Record
    return `🎨 a <b>${esc(skinOf(id).name)}</b> boombox skin`;
  }
  /** Roll for the next unowned skin found from `source` ('chest' | 'fish' | 'crystal' | 'brick' | 'rift'). */
  function findSkin(source) {
    const k = SKINS.find(x => x.find === source && !ownsSkin(x.id));
    return k && E.chance(k.chance) ? grantSkin(k.id) : null;
  }
  const discGradient = c => `conic-gradient(from 0deg, ${[...c, c[0], ...c, c[0]].join(', ')})`;
  /** CSS custom properties that paint a boombox (or a swatch) in a skin's colours. */
  const skinVars = k => ({ '--bb-top': k.top, '--bb-mid': k.mid, '--bb-bot': k.bot, '--bb-trim': k.trim, '--bb-handle': k.handle,
    '--bb-lcd': k.lcd, '--bb-ink': k.ink, '--bb-grille': k.grille, '--bb-disc': discGradient(k.disc) });
  const skinStyle = k => Object.entries(skinVars(k)).map(([n, v]) => `${n}:${v}`).join(';');
  checkSongSkins(true);  // thresholds may have changed since the profile was saved
  const skinSwatch = (k, size = 32) => `<span class="bb-swatch" data-pattern="${k.pattern || ''}" style="${skinStyle(k)};--sw:${size}px" aria-hidden="true"><i></i><i></i></span>`;
  /** Enhancers this class may pick at creation (two starters + mastered ones). */
  const allowedEnh = cls => E.classEnhancers(cls, PROFILE.enhMastery.unlocked);
  const masteredEnh = (cls, k) => !(D.CLASS_ENHANCERS[cls] || []).includes(k);
  function load() { try { const raw = localStorage.getItem(SAVE_KEY); return raw ? JSON.parse(raw) : null; } catch (e) { return null; } }
  function wipe() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ } }
  function defaultSettings() {
    try {
      const settings = { mobileMenu: 'arcade', speed: 1, auto: false, dialogueBeeps: true, dialogueCamera: true, cutscenes: 'all', graphics: 'sharp', battleView: 'vs', showFoeCards: false, ...JSON.parse(localStorage.getItem(DEFAULTS_KEY) || '{}') };
      if (settings.viewMode === 'offset') settings.viewMode = 'centered';
      return settings;
    }
    catch (e) { return { speed: 1, auto: false, dialogueBeeps: true, dialogueCamera: true, graphics: 'sharp', battleView: 'vs', showFoeCards: false }; }
  }
  function saveDefaults(value) { if (wiped) return; try { localStorage.setItem(DEFAULTS_KEY, JSON.stringify(value)); } catch (e) { /* storage unavailable */ } }
  // Effects intensity ('full' | 'reduced'): js/battle3d.js drops screen flashes, shake, flicker and vignettes when reduced.
  window.AVEffectsMode = defaultSettings().effects || 'full';
  calmEffects(window.AVEffectsMode);

  function newState(hero) {
    return {
      v: 27, battleCheckpoint: null, pendingPokemonCapture: null, cardSummons: [], affinityLog: {}, essence: D.ECONOMY.startEssence, field: { mats: {}, caught: {}, seen: {}, found: {} }, pokemonCaught: {}, pokemonTrainers: {}, crystalfront: { seals: {}, won: false }, heroId: hero.id, roster: [hero], party: [hero.id], gold: 200, moveArms: [],
      progress: {}, quests: {}, follow: null, recruited: [], tab: 'party', wins: 0, losses: 0, finished: false,
      settings: defaultSettings(),
      items: { herb: 3, potion: 1 }, world: { map: 'town:0', x: 15, y: 20, dir: 'up' }, lastInn: 0, shopSeed: 1, arcana: {}, dojoStock: {},
      ws: { gone: {}, searched: {}, mined: {}, tools: {}, keys: {}, gems: 0, visited: ['town:0'], mapSeen: {} },
      gear: { titles: ['Starter'], arms: ['Stock'], pets: [], talismans: [] }, chickMode: 'heal', abyss: 0, rifts: {}, universeProgress: P.restore(),
    };
  }
  function unlockChick(state) {
    if (state.gear.pets.includes('Chick')) return null;
    const members = state.party.map(id => state.roster.find(member => member.id === id)).filter(Boolean);
    const fighter = members.find(member => member.level >= D.RESOLVE_UNLOCK);
    if (!fighter) return null;
    state.gear.pets.push('Chick');
    state.chickMode = 'heal';
    const recipient = members.find(member => member.cls !== 'SUMMONER' && !gearOf(member).pet);
    if (recipient) gearOf(recipient).pet = 'Chick';
    return fighter;
  }
  function migrate(st) {
    st.settings = { ...defaultSettings(), ...(st.settings || {}) };
    if (st.settings.viewMode === 'offset') st.settings.viewMode = 'centered';
    st.items = st.items || { herb: 3, potion: 1 };
    st.world = st.world || { map: 'town:0', x: 15, y: 20, dir: 'up' };
    if (st.lastInn == null) st.lastInn = 0;
    st.shopSeed = st.shopSeed || 1; st.arcana = st.arcana || {}; st.dojoStock = st.dojoStock || {};
    if (!st.tab || st.tab === 'map') st.tab = 'party';
    // v3: the overworld layout changed to the adventure-mode maps — restart outside Willowmere's inn.
    if (!st.v || st.v < 3) { st.world = { map: 'town:0', x: 15, y: 20, dir: 'up' }; st.v = 3; }
    st.ws = Object.assign({ gone: {}, searched: {}, mined: {}, tools: {}, keys: {}, gems: 0 }, st.ws || {});
    st.ws.discovered ??= {};
    // v4: ANIME VS+ data — universes, gear and the Abyss.
    st.gear = st.gear || { titles: ['Starter'], arms: ['Stock'], pets: [] };
    st.gear.pets ||= [];
    st.gear.talismans ||= [];
    st.chickMode ??= 'heal';
    if (st.abyss == null) st.abyss = 0;
    st.rifts = st.rifts || {};
    st.universeProgress = P.restore(st.universeProgress);
    st.quests = st.quests || {};
    // Somebody who joined from a world that has since been rebuilt (the first world's old `an_` people) stays in the roster as an ordinary fighter: their recruit row is gone.
    for (const c of st.roster) if (c.recruitId && !D.RECRUITS[c.recruitId]) delete c.recruitId;
    // The first world (key `anchors`) was shown as Anchors, then Ele; the owner named it Siegelings (2027-01-01). A fighter's `universe` holds that shown name. No save version change:
    // nothing else in a save is keyed by it (universeProgress is keyed by the old universes, world progress by the key `anchors`).
    for (const c of st.roster) if (c.universe === 'Ele' || c.universe === 'Anchors') c.universe = 'Siegelings';
    if (st.recruited) st.recruited = st.recruited.filter(id => D.RECRUITS[id]);
    for (const c of st.roster) {
      if (!c.universe) c.universe = (c.recruitId && D.RECRUITS[c.recruitId] && D.RECRUITS[c.recruitId].universe) || 'Unbound';
      if (!c.gear) c.gear = { ...STARTER_GEAR };
      E.ensureUnlockedMoves(c);
    }
    if (st.v < 5) st.v = 5;
    if (st.v < 6) {
      const destination = (x, y) => x < 275 && y < 330 ? [x + 110, y + 110] : x >= 275 && y >= 330 ? [412, 247] : x >= 415 ? [192, 82] : x >= 275 ? [82, 137] : [247, 467];
      if (st.world.map === 'world') [st.world.x, st.world.y] = destination(st.world.x, st.world.y);
      else if (st.world.map.startsWith('int:')) {
        const parts = st.world.map.split(':');
        if (parts.length >= 5) {
          const x = +parts[3], y = +parts[4];
          if (x < 275 && y < 330) { [parts[3], parts[4]] = [String(x + 110), String(y + 110)]; st.world.map = parts.join(':'); }
          else st.world = { map: 'world', x: destination(x, y)[0], y: destination(x, y)[1], dir: 'down' };
        }
      }
      st.v = 6;
    }
    if (st.v < 7) {
      for (const c of st.roster) {
        c.pendingChoices ||= [];
        if (c.cardMoves) continue;
        const special = E.equippedMove(c, 'special');
        const branch = D.MOVE_TREES[c.cls]?.[special?.element];
        if (branch) {
          c.subclass ||= { element: special.element, name: branch[0] };
          const ultimate = E.equippedMove(c, 'ultimate');
          const match = branch[1].find(([element]) => element === ultimate?.element);
          if (match) c.speciality ||= { element: match[0], name: match[1] };
        }
      }
      st.v = 7;
    }
    // v8: created characters earn affinities (start neutral); card fighters keep their database ones.
    if (st.v < 8) { for (const c of st.roster) if (!c.aff && !c.affinity) c.affinity = E.newAffinity(); st.v = 8; }
    // v9: subclasses got their own animated sprites. Fighters still wearing the old stand-in art switch over.
    if (st.v < 9) {
      const OLD = ['cls_', 'rec_onimaru', 'rec_kaede', 'rec_lumi', 'en_Magma Golem', 'rec_garrow', 'en_Psi Agent', 'rec_brakk', 'en_Plague Doctor', 'en_Glacier Witch', 'en_Sand Viper', 'en_Syndicate Gunner', 'en_Grave Knight', 'en_Shade Stalker', 'en_Bone Colossus', 'en_Chrono Wraith', 'npc_scholar'];
      for (const c of st.roster) {
        const next = c.subclass && D.SUBCLASS_SPRITES[c.cls]?.[c.subclass.element];
        if (next && !c.card && (!c.sprite || OLD.some(k => c.sprite === k || (k === 'cls_' && c.sprite.startsWith('cls_'))))) c.sprite = next;
      }
      st.v = 9;
    }
    // v10: placeholder move names from the VS+ database (MOVE1, C1, …) become the class's signature name for that
    // move (or the element's first name when the class has none for it).
    if (st.v < 10) {
      for (const c of st.roster) for (const m of c.moves || []) {
        if (!(D.HIDDEN_ARMS || []).includes(m.name) || !m.element) continue;
        const used = new Set(c.moves.map(x => x.name)), sig = E.classMoveName(c.cls, m.slot, m.element);
        const tier = { basic: 0, special: 1, ultimate: 2 }[m.slot] ?? 0, fallback = D.MOVE_NAMES[m.element]?.[tier]?.[0] || `${m.element} Strike`;
        m.name = sig && !used.has(sig) ? sig : fallback; delete m.arm; delete m.universe;
      }
      st.v = 10;
    }
    unlockChick(st);
    st.pokemonCaught ||= {};
    if (st.v < 11) st.v = 11;
    st.crystalfront ||= { seals: {}, won: false };
    if (st.v < 13) {
      if (st.world.map === CF.id) st.world = { map: CF.id, ...CF.home };
      st.v = 13;
    }
    st.pokemonTrainers ||= {};
    if (st.v < 14) {
      if (st.world.map === PK.id) {
        const { x, y, dir } = PK.arrival;
        st.world = { map: PK.id, x, y, dir };
      }
      st.v = 14;
    }
    // v15: Essence wallet, and class tier becomes trained (keep the tier each fighter already had from its level).
    if (st.v < 15) {
      st.essence ??= D.ECONOMY.migrateEssence;
      for (const c of st.roster) c.classTier ??= D.tierForLevel(c.level);
      st.v = 15;
    }
    // v16: field work — materials, caught animals and dug-up finds (shovel, axe, net, traps).
    if (st.v < 16) { st.field ??= { mats: {}, caught: {}, seen: {}, found: {} }; st.v = 16; }
    // v17: growth points (one per level). Existing fighters get the Balanced plan, which spends their points now.
    if (st.v < 17) st.v = 17;
    for (const c of st.roster) { E.growthOf(c); E.autoGrowth(c); }
    // v18: replace loot scrolls and named attack equipment with individual Move Arms.
    st.moveArms ||= [];
    if (st.v < 18) {
      st.moveArms.push(...(st.scrolls || []).map(m => moveArm(m)));
      delete st.scrolls;
      const namedArms = new Set([...st.gear.arms, ...st.roster.map(c => gearOf(c).arm)]);
      for (const name of namedArms) {
        const arm = E.findArm(name);
        if (!arm || !ATTACK_ARMS.includes(arm.k)) continue;
        const wearers = st.roster.filter(c => gearOf(c).arm === name);
        const move = moveArm(E.moveFromArm(arm, wearers[0]?.level || 1));
        st.moveArms.push(move);
        for (const [i, c] of wearers.entries()) gearOf(c).arm = i === 0 ? move.id : null;
        st.gear.arms = st.gear.arms.filter(id => id !== name);
      }
      st.v = 18;
    }
    // v19: preserve the equipped universe trait as learned for created fighters.
    if (st.v < 19) {
      for (const c of st.roster) if (c.unboundStarter && P.byName.has(c.universe)) c.learnedTraits = [c.universe];
      st.v = 19;
    }
    // v20: summons built from cards by the win spin (plain pet records, registered with the engine), and
    // affinities learned by fighting: affinityLog[creatureKey] = { ELEMENT: 'weak'|'resist'|'immune'|'absorb'|'repel' }.
    st.cardSummons = Array.isArray(st.cardSummons) ? st.cardSummons.filter(pet => pet && pet.n && pet.fromCard) : [];
    E.registerPets(st.cardSummons);
    st.affinityLog = st.affinityLog && typeof st.affinityLog === 'object' && !Array.isArray(st.affinityLog) ? st.affinityLog : {};
    if (st.v < 20) st.v = 20;
    // v21: Souls scenarios became scene maps (js/souls_journey.js). A place whose old final fight was won keeps every
    // scene there cleared, with its scenario marked done on the Bonfire Pilgrimage.
    if (st.v < 21) {
      const SJ = window.AVSoulsJourney;
      for (const k of SJ?.migrate?.(st.ws.gone, (area, fight) => AJ.uid(AJ.id(area), fight)) || []) {
        const id = SJ.scenario(k)?.mission;
        if (id) st.ws.keys[MS.doneKey(id)] ||= 1;
      }
      st.v = 21;
    }
    // v22: the followed goal (`follow`, null = main story) and the towns a waystone can reach (`ws.visited`).
    // Towns the save shows signs of having been in count as visited, and their arrival scenes as already seen.
    if (st.v < 22) {
      st.follow = null;
      const been = new Set([0, st.lastInn]), here = /^(?:town|int):(\d+)(?::\w+)?$/.exec(st.world?.map || '');
      if (here) been.add(+here[1]);
      D.REGIONS.forEach((r, ri) => { if (st.progress?.[r.id] || st.quests?.[ri]) been.add(ri); });
      st.ws.visited = [...been].sort().map(ri => `town:${ri}`);
      for (const ri of been) st.ws.keys[TL.beatKey(`arrive:${ri}`)] = 1;
      st.v = 22;
    }
    // v23: the parts of each map walked past so far (`ws.mapSeen`, js/map_memory.js). Places an older save has clearly been to
    // are filled in when their map is first opened (see `seenMap`).
    if (st.v < 23) { st.ws.mapSeen = {}; st.v = 23; }
    if (st.v < 24) { st.battleCheckpoint = null; st.v = 24; }
    if (st.v < 25) { st.pendingPokemonCapture = null; st.v = 25; }
    // v26: the original roster (docs/ORIGINAL_ROSTER_SWITCH.md). A fighter made from a card takes the card's new name and move
    // names; a name the player typed stays. `card` and `universe` are ids and never change, so sprites, traits and progress hold.
    if (st.v < 26) {
      for (const c of st.roster) E.adoptOriginalNames(c);
      for (const u of st.battleCheckpoint?.B?.units || []) E.adoptOriginalNames(u);
      for (const pet of st.cardSummons || []) { const card = E.cardById(pet.fromCard, pet.u), i = card?.om ? card.om.indexOf(pet.an) : -1; if (i >= 0 && i < 3) pet.an = card.m[i][0]; }
      st.v = 26;
    }
    // v27: with the rift open the five worlds are the main story (js/journal.js). The cord's pull used to make the search for the sister
    // the followed goal by itself, which sent the chip to the older universes: hand it back to the story once. Picking the search again still works.
    if (st.v < 27) { if (st.follow === UB.id && P.portalFormed(st)) st.follow = st.followIn = null; st.v = 27; }
    // Recruits and Rangers who joined before this fix hold their trait's tuning key ('linkChain'), which the battle does not know. No save version change.
    for (const c of st.roster) if (c.recruitId && c.testTrait && !TR.NEW_TRAITS[c.testTrait]) { const t = E.recruitTrait(c.recruitId); if (t) c.testTrait = t; else delete c.testTrait; }
    // Mitsuri Kanroji's card once had SPD 770 (a typo for 77), and fighters keep a copy. No save version change.
    for (const c of st.roster) if (c.card && c.spd > D.BATTLE_RULES.track.maxSpeed) c.spd = E.findCard(c.card)?.spd ?? c.spd;
    const cp = st.battleCheckpoint;
    if (!cp?.B?.units?.length || cp.B.over || !cp.spec || !cp.enc) st.battleCheckpoint = null;
    // Guild membership lives in ws.keys.guild. A save that already climbed the Abyss or cleared a Crown Rift
    // used the hall before the fee, so it keeps access without paying again. No save version change.
    if (!st.ws.keys.guild && ((st.abyss || 0) > 0 || Object.values(st.rifts || {}).some(Boolean))) st.ws.keys.guild = 1;
    st.follow ??= null;
    st.ws.visited = Array.isArray(st.ws.visited) ? st.ws.visited : ['town:0'];
    st.ws.mapSeen = st.ws.mapSeen && typeof st.ws.mapSeen === 'object' && !Array.isArray(st.ws.mapSeen) ? st.ws.mapSeen : {};
    settleLearnedArms(st);
    st.essence ??= 0;
    st.field = Object.assign({ mats: {}, caught: {}, seen: {}, found: {} }, st.field || {});
    return st;
  }
  const char = id => S.roster.find(c => c.id === id);
  const maxHpOf = c => E.charStats(c).maxHp;
  const hpOf = c => (c.hp == null ? maxHpOf(c) : Math.min(c.hp, maxHpOf(c)));
  const conscious = () => partyChars().filter(c => hpOf(c) > 0);
  // battle canvas height in pixels from the Graphics setting (AVData.GRAPHICS)
  const battleRenderHeight = () => { const G = D.GRAPHICS; return (G.presets[S && S.settings && S.settings.graphics] || G.presets.sharp).battleHeight; };
  const partyChars = () => S.party.map(char).filter(Boolean);
  const isCaught = card => !!S.pokemonCaught[card];
  const pokemonBadge = () => S?.pokemonTrainers?.[PK.gym.id] ? PK.gym.badge : null;
  const riftSeals = () => CF.camps.filter(camp => S.crystalfront.seals[camp.id]).length;
  function riftStatus() {
    const count = riftSeals();
    if (S.crystalfront.won) return 'Enemy Nexus secured';
    if (count >= CF.sealsRequired) return `${count} seals · Nexus ward broken`;
    return `${count} / ${CF.sealsRequired} seals`;
  }
  const cleared = rid => S.progress[rid] || 0;
  function regionUnlocked() { return true; }

  // ------------------------------------------------------------------
  //  Title & creation
  // ------------------------------------------------------------------
  const settingTile = key => D.SETTINGS_BOARD.tiles.find(t => t.key === key);
  const soundWords = () => settingTile('sound').options.find(([v]) => v === AU.mode)[1];
  /** The town of a save, 0 to 5. Anything else counts as the first town. */
  const homeTown = save => WD.TOWNS[save?.lastInn] ? save.lastInn : 0;

  // ---- The Abyss: a separate descent. The adventure save stays in abyssHold during a fight. ----
  function abyssBattleState(run) {
    return {
      roster: run.fighters, party: run.party.slice(), heroId: run.heroId,
      settings: (S && S.settings) || defaultSettings(),
      affinityLog: {}, chickMode: 'heal', moveArms: [], cardSummons: [], wins: 1, gold: run.gold,
      gear: { titles: [], arms: [], pets: [], talismans: [] },
      world: { map: 'abyss', x: 1, y: 1, dir: 'up' }, items: {}, essence: 0, lastInn: 0,
      progress: {}, quests: {}, recruited: [],
      ws: { gone: {}, searched: {}, mined: {}, tools: {}, keys: {}, gems: 0, visited: [], mapSeen: {} },
      universeProgress: P.restore(),
    };
  }
  function openAbyss(from, previewSeed) {
    abyssActive = true;
    abyssHold = { adventure: S, from };
    setView(null);
    muteChip(false);
    AU.music('abyssDescent');
    window.AVAbyssView.open({
      from, previewSeed,
      host: {
        elFlairBg, elFlairStyle, summonSpriteFor,
        stopWorld() { setView(null); },
        music() { AU.music('abyssDescent'); },
        sfx(name, delay, step) { AU.sfx(name, delay, step); },
        sprite(c) { return spriteForChar(c); },
        icon(key, size) { return pxIcon(key, size); },
        toast(msg) { toast(esc(msg)); },
        fight(run, crossingFight) { startAbyssFight(run, crossingFight); },
        leave(back) { closeAbyss(back); },
        boombox() { jukeboxModal(); },
        openGuide() { openGuide('battle'); },
        settings() { return defaultSettings(); },
        setSetting(key, val) {
          if (key === 'sound') {
            AU.setMode(val);
            paintMuteChip(document.getElementById('mute-chip'));
            return;
          }
          const prefs = defaultSettings();
          prefs[key] = val;
          saveDefaults(prefs);
          if (key === 'effects') { window.AVEffectsMode = val; calmEffects(val); }
          const existing = load();
          if (existing) {
            existing.settings = { ...existing.settings, [key]: val };
            try { localStorage.setItem(SAVE_KEY, JSON.stringify(existing)); } catch (e) { /* storage unavailable */ }
          }
          if (S && S.settings) { S.settings[key] = val; save(); }
          if (abyssHold?.adventure?.settings) abyssHold.adventure.settings[key] = val;
        },
        soundState() {
          const np = AU.nowPlaying && AU.nowPlaying();
          const song = np ? D.MUSIC.songs.find(x => x.file === np.file) : null;
          return { mode: AU.mode, icon: AU.icon(), label: AU.label(), song: song ? song.title : null };
        },
        cycleSound() {
          AU.cycle();
          paintMuteChip(document.getElementById('mute-chip'));
          return { mode: AU.mode, icon: AU.icon(), label: AU.label() };
        },
      },
    });
  }
  function closeAbyss(back) {
    abyssActive = false;
    if (abyssHold) { S = abyssHold.adventure; abyssHold = null; }
    closeModal();
    if (back === 'arcade') fighterStartScreen('.abyss-switch');
    else if (back === 'guild' && S) withWorld(() => enterWorld(true));
    else titleScreen();
  }
  function startAbyssFight(run, crossingFight = false) {
    S = abyssBattleState(run);
    preBattle({ type: 'abyssRoom', depth: run.depth, biome: 'abyss', crossingFight });
  }
  const runPartyHas = row => {
    const run = window.AVAbyssView.current();
    return !!run && run.party.includes(row.id) && (row.hp == null || row.hp > 0);
  };
  const spendAbyssRevive = B => { if (B.units.some(u => u.abyssRevived)) window.AVAbyssView.current().pacts.revive = 0; };
  /** Retreat goes back to the Abyss room. S is the borrowed run party here, so it must never reach enterWorld or the save. */
  function retreatAbyss() {
    if (BT.B.over) return endBattle(); // already decided: a lost run can't be escaped while the last hit plays out
    if (!confirm(D.ABYSS.words.retreat)) return;
    clearTimeout(BT.timer); writeBackHp(BT.B); spendAbyssRevive(BT.B);
    BT.ended = true; BT = null;
    closeModal(); setView(null);
    if (abyssHold) S = abyssHold.adventure;
    window.AVAbyssView.retreat();
  }
  function finishAbyssBattle() {
    BT.ended = true; clearTimeout(BT.timer);
    const { B, enc, spec } = BT;
    const win = B.winner === 'party';
    writeBackHp(B);
    let xp = 0, gold = 0;
    for (const e of enc.enemies) { xp += E.foeXp(e.level, e.isBoss); gold += (8 + e.level * 6) * (e.isBoss ? 4 : 1); }
    if (!win) xp = Math.round(xp * 0.25);
    const xpRows = [];
    for (const c of S.roster) {
      const active = S.party.includes(c.id);
      const share = active ? xp : Math.round(xp / 2);
      const beforeLevel = c.level, beforeXp = c.xp, before = growthSnap(c);
      const r = E.gainXp(c, share);
      while (c.pendingChoices?.length) {
        const slot = c.pendingChoices[0], choice = E.standardChoices(c, slot)[0];
        if (!choice || !E.chooseStandardMove(c, slot, choice.type || choice.element)) break;
      }
      grantPathTitles([c]);
      if (r.levels) c.hp = null;
      xpRows.push({ c, active, share, beforeLevel, beforeXp, before, ...r });
    }
    const mvp = B.units.filter(u => u.side === 'party' && !u.tr?.copyOf).sort((a, b) => (b.stats?.dealt || 0) - (a.stats?.dealt || 0))[0] || null;
    AU.stopMusic(); AU.sfx(win ? 'victory' : 'defeat');
    const snapshot = S.roster.map(c => ({ id: c.id, hp: c.hp, level: c.level, xp: c.xp, moves: c.moves, equipped: c.equipped, bonus: c.bonus, gear: c.gear }));
    const curRun = window.AVAbyssView?.current?.();
    const prof = !spec.crossingFight && curRun && window.AVAbyss?.bossProfile?.(curRun.depth);
    const winNote = spec.crossingFight ? 'The party earned XP at this crossing.' : prof?.trueFinal
      ? 'You conquered Floor 100 and defeated the True Final Boss of the Abyss!'
      : prof?.layerClear
        ? (curRun.depth === 11
          ? 'Floor 12 Boss defeated! Claim your completion awards.'
          : curRun.depth === 93
            ? 'Floor 94 Final Boss defeated! Claim your Abyss victory awards.'
            : 'Layer Boss defeated! Claim your layer completion awards.')
        : 'Take one piece of loot. It replaces what that fighter carries.';
    const winBtn = spec.crossingFight ? 'Continue descent' : prof?.trueFinal ? 'True Victory' : prof?.layerClear ? 'Claim Awards' : 'Take loot';
    spendAbyssRevive(B);
    window.AVAbyssView.checkpointBattle(win && snapshot.some(runPartyHas), snapshot, spec.crossingFight);
    showBattleResults({
      win, title: enc.title, turns: B.turn, enemies: enc.enemies.length, mvp, fighters: fightRows(B), gold: win && !spec.crossingFight ? `+${fmt(gold)}` : '0',
      lost: null, xpRows, encounterXp: xp, baseXp: xp, xp, levelRewards: [], spoils: [],
      notes: [win ? winNote : 'The descent ends here. Your adventure save is unchanged.'],
      story: null, storyNote: null, spin: null,
      continueLabel: win ? winBtn : 'End run',
      onContinue: () => {
        BT = null; closeModal();
        if (abyssHold) S = abyssHold.adventure;
        window.AVAbyssView.afterBattle();
      },
      menuLabel: null, openMenu: null,
    });
  }

  // Create Your Fighter room backdrops (landscape aisle & portrait diorama): preloaded after the landing page settles and awaited before powering on the CRT screens.
  const arcadeBackdropPromise = { landscape: null, portrait: null };
  const arcadeBackdropReady = { landscape: false, portrait: false };
  // The fixed arcade is sized by the layout viewport. Safari can deliver the previous
  // visualViewport or screen orientation after CSS has already switched rooms.
  const isLandscapeViewport = () => {
    const { clientWidth: w, clientHeight: h } = document.documentElement;
    return w && h && w !== h ? w > h : matchMedia('(orientation: landscape)').matches;
  };
  /** The arcade room renders in both orientations unless Settings > Menu style is set to Simple.
   *  Godot: pick the Landscape or Portrait ArcadeRoom scene, or the Simple menu when opted out. */
  const arcadeRoomMode = (landscape = isLandscapeViewport()) =>
    defaultSettings().mobileMenu === 'simple' ? null : (landscape ? 'landscape' : 'portrait');
  const arcadeRoomFits = () => !!arcadeRoomMode();
  function preloadArcadeBackdrop(mode = arcadeRoomMode() || 'landscape') {
    const key = mode === 'portrait' ? 'portrait' : 'landscape';
    if (arcadeBackdropReady[key]) return Promise.resolve(true);
    if (arcadeBackdropPromise[key]) return arcadeBackdropPromise[key];
    const L = D.START_CARDS.lounge;
    arcadeBackdropPromise[key] = new Promise(resolve => {
      const img = new Image();
      let done = false;
      const finish = ok => { if (done) return; done = true; if (ok) arcadeBackdropReady[key] = true; else arcadeBackdropPromise[key] = null; resolve(ok); };
      img.onload = () => { if (img.decode) img.decode().then(() => finish(true), () => finish(true)); else finish(true); };
      img.onerror = () => finish(false);
      img.src = key === 'portrait' ? (L.portraitBackdropSrc || 'assets/arcade-aisle-portrait.webp') : (L.backdropSrc || 'assets/arcade-aisle.png');
      if (img.complete && img.naturalWidth) img.onload();
    });
    return arcadeBackdropPromise[key];
  }
  function ensureArcadeBackdrop(mode = arcadeRoomMode() || 'landscape') {
    const key = mode === 'portrait' ? 'portrait' : 'landscape';
    if (arcadeBackdropReady[key]) return Promise.resolve(true);
    const ms = D.START_CARDS.lounge.backdropTimeoutMs || 4000;
    return Promise.race([preloadArcadeBackdrop(key), new Promise(resolve => setTimeout(() => resolve(false), ms))]);
  }

  function titleScreen(from) {
    muteChip(false); // the title has its own Sound button
    setView(null);
    AU.music('title');
    const existing = load();
    revealUnbound(existing); // a save that finished before this record existed counts too
    const hero = existing ? (existing.roster.find(c => c.id === existing.heroId) || existing.roster[0]) : null;
    const counts = rosterCounts();
    const home = document.documentElement.dataset.homeTown = homeTown(existing); // which still (css .title-town); index.html does the same before this runs
    const T = D.TITLE_SCREEN, booted = !$app.querySelector('.boot'); // the first time, the same picture and logo are already up (index.html)
    const firstBoot = !booted;
    const abyssSave = window.AVAbyssView?.loadRun?.();
    const abyssLabel = () => {
      if (!abyssSave) return T.menu.find(m => m.id === 'abyss').small;
      if (abyssSave.phase === 'build') return 'Continue the build';
      const floor = abyssSave.depth + 1;
      if (window.AVAbyss.pending(abyssSave)) return `Crossing ${floor} → ${floor + 1}`;
      if (abyssSave.phase === 'loot') return `Floor ${floor} loot`;
      if (abyssSave.phase === 'layerClear') return `Floor ${floor} awards`;
      if (abyssSave.room.resolved && floor === abyssSave.rooms.length) return 'Finish descent';
      const shown = window.AVAbyss?.visibleTotal?.(abyssSave) || abyssSave.rooms.length;
      return `Floor ${floor + Number(abyssSave.room.resolved)} of ${shown}`;
    };
    const small = {
      adventure: !hero ? null : () => `<small><span class="lp-hero">${esc(hero?.name || 'Hero')}</span><span class="lp-hero-short">${esc((hero?.name || 'Hero').split(' ')[0].slice(0, 12))}</span> · Lv ${hero?.level || 1}</small>`,
      abyss: () => `<small>${esc(abyssLabel())}</small>`,
      sound: () => `<small id="land-snd">${esc(soundWords())}</small>`,
    };
    $app.innerHTML = `
      <div class="landing${firstBoot ? ' from-boot boot-gating' : ''}">
        <div id="attract-host" class="title-town"></div>
        <div class="lp-shade"></div>
        <div class="lp-dots lp-dots-a"></div><div class="lp-dots lp-dots-b"></div>
        <div class="lp-loc"><span class="lp-pin">📍</span><div><b id="cap-town">${esc(WD.TOWNS[home].name)}</b><small id="cap-what">${esc(T.still.waiting)}</small></div></div>
        <header class="lp-logo">
          <img class="lp-title-logo" src="assets/animevs-title-logo.webp?v=1" width="1520" height="760" alt="Anime Vs Adventure">
        </header>
        ${firstBoot ? `<div class="lp-gate" role="status"><span class="lp-gate-pill"><i class="lp-gate-dot" aria-hidden="true"></i><b>${esc(T.gate?.label || T.still.waiting)}</b><span class="lp-gate-bar" aria-hidden="true"><i></i></span></span></div>` : ''}
        <div class="lp-band">
          <ul class="lp-chips">${(premadeFromRecruits() ? T.chipsRecruits : T.chips).map(c => `<li>${esc(c.replace(/\{(\w+)\}/g, (_, k) => counts[k]))}</li>`).join('')}</ul>
          <nav class="land-menu lp-menu" aria-label="Main menu">
            ${T.menu.filter(m => (m.id !== 'theatre' || window.AVIntro)).map((m, i) => `<button type="button" class="lp-${m.id}${i ? '' : ' on lead'}${['adventure', 'abyss'].includes(m.id) ? ' xsound' : ''}" data-m="${m.id === 'adventure' ? (hero ? 'cont' : 'new') : m.id}" ${i ? '' : ' data-first'}><i aria-hidden="true">${m.id === 'sound' ? AU.icon() : m.icon}</i><span>${esc(m.label)}${small[m.id] ? small[m.id]() : `<small>${esc(m.small)}</small>`}</span></button>`).join('')}
          </nav>
        </div>
      </div>`;
    const landing = $app.querySelector('.landing');
    let gateDone = !firstBoot, gateTimers = [];
    const finishGate = () => {
      if (gateDone) return;
      gateDone = true;
      gateTimers.forEach(clearTimeout); gateTimers = [];
      if (landing?.isConnected) {
        landing.classList.remove('boot-gating');
        landing.classList.add('boot-open');
        const gate = landing.querySelector('.lp-gate');
        if (gate) gateTimers.push(setTimeout(() => gate.remove(), 280));
      }
      warmWorld();
      if (arcadeRoomFits()) preloadArcadeBackdrop();
    };
    const gateStart = performance.now(), minGate = T.gate?.minMs ?? 260, maxGate = T.gate?.maxMs ?? 1200;
    const onTitleLive = () => {
      if (gateDone) return;
      const wait = Math.max(0, minGate - (performance.now() - gateStart));
      if (wait) gateTimers.push(setTimeout(finishGate, wait)); else finishGate();
    };
    if (firstBoot) gateTimers.push(setTimeout(finishGate, maxGate));
    else { warmWorld(); if (arcadeRoomFits()) preloadArcadeBackdrop(); }
    // The live town, over the still picture that is the background of #attract-host.
    const attract = startAttract(document.getElementById('attract-host'), existing, { onLive: onTitleLive, immediateWalk: true });
    setView({
      destroy() { gateDone = true; gateTimers.forEach(clearTimeout); gateTimers = []; attract.destroy(); },
      pause(v) { attract.pause(v); },
      changeTown(step) { attract.changeTown(step); },
    });
    const items = [...$app.querySelectorAll('.land-menu button')];
    // The highlight is the focus, or the button under the mouse. There is no second idea of "selected".
    const light = b => items.forEach(x => x.classList.toggle('on', x === b));
    const run = (m, b) => {
      if (m === 'cont' || m === 'new') {
        AU.sfx('start');
        // Only the overworld preview needs the full map before the cabinet opens.
        warmWorld();
        if (hero && existing.world?.map === 'world' && arcadeRoomFits()) withWorld(() => fighterStartScreen(null, true));
        else fighterStartScreen(null, !!hero);
      } else if (m === 'abyss') {
        AU.sfx('start');
        openAbyss('title');
      } else if (m === 'rules') {
        openGuide('start'); modalOpener = b;
        if (viaKeys) $modal.querySelector('#start-go')?.focus({ preventScroll: true });
      } else if (m === 'settings') settingsScreen(() => titleScreen('.lp-settings'));
      else if (m === 'theatre') openTheatre(b);
      else if (m === 'sound') { AU.cycle(); document.getElementById('land-snd').textContent = soundWords(); b.querySelector('i').textContent = AU.icon(); }
    };
    items.forEach(b => {
      b.addEventListener('mouseenter', () => light(b)); b.addEventListener('focus', () => light(b));
      b.addEventListener('click', () => run(b.dataset.m, b));
    });
    if (typeof from === 'string') arrive('[data-first]', from);
    else if (booted) arrive('[data-first]');
  }

  /** The fighters on Select A Premade: playable, not a boss or a skin, from a universe that is switched on. */
  const premadeCards = () => VS.cards.filter(c => cardPlayable(c) && c.d !== 'BOSS' && c.d !== 'SKIN' && !DISABLED_UNIVERSES.has(c.u));
  /** Select A Premade offers the people who can be recruited (AVData.PREMADES.source), not the old cast. Read each time: tests switch it. */
  const premadeFromRecruits = () => D.PREMADES.source === 'recruits';
  /** A tile of Select A Premade as { key, name, ... }: one of the five worlds, or the sixth, whose name depends on what this device has seen. */
  const premadeWorld = key => key === D.PREMADES.unbound.key ? { key, name: D.unboundName(unboundRevealed()), line: D.PREMADES.unbound.line } : FW.worlds.find(w => w.key === key);
  /** The words and faces of the Select A Premade card, for whichever list is on. */
  const premadeStartCard = () => premadeFromRecruits() ? D.START_CARDS.premade : { ...D.START_CARDS.premade, ...D.START_CARDS.premade.cards };
  const rosterCounts = () => {
    if (premadeFromRecruits()) return { universes: D.PREMADES.worlds.length, fighters: E.premadeHeroCount().toLocaleString('en-US'), regions: D.REGIONS.length, level: D.PREMADE_LEVEL };
    const cards = premadeCards();
    return { universes: new Set(cards.map(c => c.u)).size, fighters: cards.length.toLocaleString('en-US'), regions: D.REGIONS.length, level: D.PREMADE_LEVEL };
  };
  const arcHead = (back, title, extra = '') => `<header class="arc-head"><button type="button" class="arc-back" id="back">← ${back}</button><h1>${title}</h1>${extra}</header>`;
  /** One of the big paper cards: words on the left (or below), a ray-burst panel with sprites beside them. */
  function pathCard(id, kind, card, i, counts = {}) {
    const words = text => esc(text.replace(/\{(\w+)\}/g, (_, k) => counts[k]));
    const sprites = list => list.filter(a => R.has(a.key)).map(a => pxIcon(a.key, a.size)).join('');
    const art = card.trio ? `<span class="trio">${sprites(card.trio)}</span>` : card.icon ? `<span class="path-icon">${card.icon}</span>` : `<span class="path-row">${sprites(card.art)}</span>`;
    return `<button type="button" class="path-card arc-press ${kind}" id="${id}" style="--i:${i}"${i ? '' : ' data-first'}>
      <span class="path-copy"><span class="path-step">${esc(card.step)}</span><strong>${esc(card.title)}</strong><small>${words(card.line)}</small></span>
      <span class="path-art" aria-hidden="true">${art}${(card.tags || []).map((t, n) => `<span class="path-tag" style="--n:${n}">${esc(t)}</span>`).join('')}</span></button>`;
  }

  function resumeAdventure(existing) {
    walking = null;
    S = migrate(existing);
    grantPathTitles(); // routes taken before path titles existed
    for (const c of S.roster) if (c.look) ensureCustomSprite(c);
    if (S.pendingPokemonCapture) {
      setView(null);
      $app.innerHTML = '<div class="capture-resume-room" aria-hidden="true"></div>';
      return showBattleResults({
        win: true, captureOnly: true, spin: S.pendingPokemonCapture, xpRows: [], levelRewards: [],
        onContinue: () => { closeModal(); withWorld(() => enterWorld()); },
      });
    }
    withWorld(() => {
      const fight = S.battleCheckpoint;
      if (fight) startBattle(fight.spec, fight.enc, null, fight);
      else enterWorld();
    });
  }

  // Godot: a read-only world or arena viewport. The pause card is drawn from
  // the same snapshot, never the live adventure or the title's town tour.
  function savedCabinet(host, state) {
    const fight = state.battleCheckpoint, pos = state.world;
    const map = WD.getMap(pos.map);
    const location = (map.kind === 'world' && map.areaAt?.(pos.x,pos.y)) || map.name || pos.map;
    const party = state.party.map(id=>state.roster.find(c=>c.id===id)).filter(Boolean);
    const living = party.filter(c=>hpOf(c)>0);
    const keys = (living.length ? living : party.slice(0,1)).map(spriteForChar);
    const noop = () => {};
    const screen = host.parentElement;
    const team = fight ? fight.B.units.filter(u=>u.side==='party') : party;
    const rows = team.map(c=>{
      const max=fight ? c.maxHp : maxHpOf(c), hp=fight ? c.hp : hpOf(c);
      return `<div class="save-member">${pxIcon(fight?spriteForUnit(c):spriteForChar(c),32)}
        <strong>${esc(c.name)}</strong><small>Lv ${c.level}</small>
        <i><b style="width:${Math.max(0,Math.min(100,100*hp/max))}%"></b></i><span>${hp} / ${max}</span></div>`;
    }).join('');
    screen.insertAdjacentHTML('beforeend',`<div class="save-place"><i></i>${esc(fight ? fight.enc.title : location)}</div>
      <section class="save-pause" aria-label="Saved party">
        <header><b>Ⅱ PAUSED</b><span>${fight ? 'TURN '+fight.B.turn : state.gold+' G'}</span></header>
        <div class="save-location">◆ ${esc(location)} <small>${pos.x} · ${pos.y}</small></div>
        <div class="save-team">${rows}</div>
      </section>`);
    let scene, timer, stopped = false, ready = false, wantsStatus = false;
    const portrait = !!host.closest('.portrait-lounge');
    host.classList.add('saved-game');
    function show(status) {
      wantsStatus = status;
      clearTimeout(timer);
      screen.classList.toggle('show-save', !ready || status);
      if (ready && !portrait && !stopped && !matchMedia('(prefers-reduced-motion: reduce)').matches && document.documentElement.dataset.fx !== 'calm')
        timer = setTimeout(() => show(!status), status ? 4700 : 6400);
    }
    const onFrame = (drawn = true) => {
      if (ready === drawn) return;
      ready = drawn;
      host.classList.toggle('live', ready);
      show(wantsStatus);
    };
    // Godot: show the saved party panel until the cabinet SubViewport draws a usable frame.
    show(false);
    try {
      if (fight) {
        const canvas = document.createElement('canvas');
        host.append(canvas);
        const opts = { ...battlePlace(fight.spec,state), view:battleView(state)[0], spriteFor:spriteForUnit, summonSpriteFor, onPick:noop, renderHeight:360, onFrame };
        try { scene = new R.Battle3D(canvas, fight.B, opts); }
        catch (_) {
          const fresh = canvas.cloneNode();
          canvas.replaceWith(fresh);
          scene = new R.BattleScene(fresh, fight.B, opts);
        }
      } else {
        scene = new window.AVExplore.Explorer(host, {
          state:{...pos}, quiet:true, demo:true, zoom:1.35, onFrame, onGraphics: kind => { if (kind === 'lost') onFrame(false); },
          partyKeys:()=>keys, cleared:ri=>state.progress[D.REGIONS[ri].id]||0,
          regionOpen:()=>true, gateOpen:()=>true, gateText:()=>'', onMove:noop, onMenu:noop, hud:noop,
          onEncounter:noop, onStage:noop, onShop:noop, onObject:noop, onFish:noop,
          isGone:uid=>uid===P.PORTAL.uid ? !P.portalFormed(state) : AR.isGone(state,uid) ?? !!(state.ws.gone[uid]||state.ws.mined[uid]),
          isSearched:uid=>!!state.ws.searched[uid], caveName:()=>map.name
        });
      }
    } catch (_) { onFrame(false); }
    return {
      show,
      pause(v) {
        stopped = v;
        if (fight) scene?.pause(v, 'cabinet'); else scene?.halt(v);
        show(wantsStatus);
      },
      destroy() { clearTimeout(timer); scene?.destroy(); }
    };
  }


  function fighterStartScreen(from, returning = false, opts = {}) {
    const rotating = !!opts.rotating;
    const roomMode = opts.chooser ? null : arcadeRoomMode();
    const pcLounge = !!roomMode, portraitLounge = roomMode === 'portrait';
    // Back from a menu the arcade zoomed into: keep that menu so it can shrink back into the cabinet.
    const backFrom = !rotating && pcLounge && ['#create-path', '#premade-path', '#settings-path'].includes(from)
      && !$app.classList.contains('tube-entry') && $app.firstElementChild;
    const menu = backFrom && !backFrom.classList.contains('has-lounge') ? window.AVArcade.freeze(backFrom) : null;
    muteChip(true);
    if (!rotating) AU.music('create');  // leaving the landing page: fade the title song into the character-select song
    setView(null);
    const C = D.START_CARDS, L = C.lounge, counts = rosterCounts(), existing = load();
    document.documentElement.dataset.homeTown = homeTown(existing);
    const snapshot = returning && existing ? migrate(existing) : null;
    const primary = snapshot ? {...C.create, title:'Continue', line:'Resume your adventure', art:[{key:spriteForChar(snapshot.roster.find(c=>c.id===snapshot.party[0]) || snapshot.roster[0]),size:52}]} : C.create;
    const premadeCard = premadeStartCard(), secondary = snapshot ? {...premadeCard, title:'New Game', line:'Choose a new fighter'} : premadeCard;
    const cardsHtml = `<div class="fighter-cards">
      ${pathCard('create-path', 'custom-path', primary, 0)}
      ${pathCard('premade-path', 'premade-path', secondary, 1, counts)}
      ${pathCard('settings-path', 'settings-path', C.settings, 2)}
    </div>`;
    const portraitPauseHtml = () => {
      const saveState = snapshot || (existing ? migrate(existing) : null);
      if (saveState) {
        const fight = saveState.battleCheckpoint, pos = saveState.world || { map: 'world', x: 0, y: 0 };
        const map = WD.getMap(pos.map);
        const location = (map?.kind === 'world' && map.areaAt?.(pos.x, pos.y)) || map?.name || pos.map;
        const party = (saveState.party || []).map(id => saveState.roster.find(c => c.id === id)).filter(Boolean);
        const team = fight ? fight.B.units.filter(u => u.side === 'party') : party;
        const rows = team.slice(0, 3).map(c => {
          const max = fight ? c.maxHp : maxHpOf(c), hp = fight ? c.hp : hpOf(c);
          return `<div class="save-member">${pxIcon(fight ? spriteForUnit(c) : spriteForChar(c), 32)}
            <strong>${esc(c.name)}</strong><small>Lv ${c.level}</small>
            <i><b style="width:${Math.max(0, Math.min(100, 100 * hp / Math.max(1, max)))}%"></b></i><span>${hp}/${max}</span></div>`;
        }).join('');
        return `<section class="cab-party-panel" data-crt-power="off" aria-label="Pause screen and party members">
          <div class="save-pause portrait-pause">
            <header><b>Ⅱ PAUSED</b><span>${fight ? 'TURN ' + fight.B.turn : (saveState.gold || 0) + ' G'}</span></header>
            <div class="save-location">◆ ${esc(location)} <small>${pos.x} · ${pos.y}</small></div>
            <div class="save-team">${rows}</div>
          </div>
          <div class="crt-fx" aria-hidden="true"></div>
          <span class="crt-power-beam" aria-hidden="true"></span>
        </section>`;
      }
      const town = WD.TOWNS[homeTown(existing)].name;
      const demo = [
        { key: 'rec_kaede', name: 'Kaede', lv: 1, hp: '110/110' },
        { key: 'cls_MAGE', name: 'Mage', lv: 1, hp: '95/95' },
        { key: 'rec_brakk', name: 'Brakk', lv: 1, hp: '130/130' },
      ];
      const rows = demo.map(m => `<div class="save-member">${pxIcon(m.key, 32)}
        <strong>${esc(m.name)}</strong><small>Lv ${m.lv}</small>
        <i><b style="width:100%"></b></i><span>${m.hp}</span></div>`).join('');
      return `<section class="cab-party-panel" data-crt-power="off" aria-label="Pause screen and party members">
        <div class="save-pause portrait-pause">
          <header><b>Ⅱ PAUSED</b><span>DEMO</span></header>
          <div class="save-location">◆ ${esc(town)} <small>READY</small></div>
          <div class="save-team">${rows}</div>
        </div>
        <div class="crt-fx" aria-hidden="true"></div>
        <span class="crt-power-beam" aria-hidden="true"></span>
      </section>`;
    };
    const cabLiveHtml = `<div class="arc-cab live" aria-label="Anime VS+">
      <div class="arc-cab-screen" data-crt-power="off">
        <div class="arc-cab-host title-town" id="fighter-attract-host"></div>
        <button type="button" id="play-crt" aria-label="${snapshot ? 'Continue adventure' : 'New game: choose a fighter'}"></button>
        <div class="crt-fx" aria-hidden="true"></div>
        <span class="crt-power-beam" aria-hidden="true"></span>
        <span class="arc-cab-live-pill"><i></i><span id="cap-town">${esc(WD.TOWNS[homeTown(existing)].name)}</span><span id="cap-what">${esc(L.liveTag)}</span></span>
      </div>
      <span class="arc-p-btns"><b>1P</b><b>2P</b></span>
      <span class="arc-stick"></span><span class="arc-stick second"></span>
      <span class="arc-btns">${[1,2,3,4,5,6].map(i=>`<i class="b${i}"></i>`).join('')}</span>
      ${portraitLounge ? portraitPauseHtml() : ''}
    </div>`;
    const cabBrokenHtml = `<div class="arc-cab broken" data-power="off">
      <div class="abyss-marquee" aria-hidden="true">${esc(D.ABYSS.words.title)}</div>
      <div class="arc-cab-screen broken-screen" data-crt-power="off">
        <canvas class="descent-preview" width="268" height="308" aria-hidden="true"></canvas>
        <div class="fault-bars"></div><div class="fault-light"></div><div class="broken-glitch"></div>
        <span class="descent-prompt" aria-live="polite"></span>
        <span class="broken-nosig">${esc(L.noSignal)}</span>
        <div class="ooo-note"><b>${esc(L.outOfOrder)}</b><small>${esc(L.outSub)}</small></div>
        <div class="crt-fx" aria-hidden="true"></div>
        <span class="crt-power-beam" aria-hidden="true"></span>
      </div>
      <button type="button" class="abyss-part turbo-stick" data-part="Joystick"><i></i></button>
      <button type="button" class="abyss-part turbo-coin left-coin" data-part="Left coin slot"><i></i></button>
      <button type="button" class="abyss-part turbo-coin right-coin" data-part="Right coin slot"><i></i></button>
      ${['Yellow','Pink','Blue'].map((color,i)=>`<button type="button" class="abyss-part turbo-key key-${i}" data-part="${color} button"><i></i></button>`).join('')}
      <button type="button" class="abyss-switch" aria-label="Try powering on VS Turbo II" title="Try powering on VS Turbo II"></button>
    </div>`;
    const crtHtml = slot => `<div class="crt-tv ${['main','mini pvm','mini retro'][slot]}" data-crt="${slot}" aria-label="Television ${slot+1}">
      <div class="crt-tube" data-crt-next="${slot}" data-crt-power="off" title="Click to change channel">
        <video class="crt-vid" muted playsinline preload="metadata"></video>
        <div class="crt-standby" hidden><b>${esc(L.crtWait)}</b></div>
        <div class="crt-osd" aria-hidden="true"><span class="crt-ch"></span><span class="crt-clip"></span></div>
        <div class="crt-static" aria-hidden="true"></div><div class="crt-fx" aria-hidden="true"></div>
        <span class="crt-power-beam" aria-hidden="true"></span>
      </div>
      <div class="tv-controls">
        <span class="crt-dial crt-ch-dial" data-crt-next="${slot}" title="Next Theatre clip"><i class="crt-knob sm"></i>CH</span>
        ${slot ? '' : `<span class="crt-dial sound-dial"><i class="crt-knob sm vol"></i>VOL</span>
        <span class="crt-theatre-btn" data-crt-theatre title="Open Theatre">${esc(L.theatreBtn)} ▸</span>
        <span class="vcr-key" data-crt-prev="0" title="Previous Theatre clip">◀◀</span>
        <span class="vcr-key" data-crt-next="0" title="Next Theatre clip">▶▶</span>`}
      </div>
    </div>`;
    const bgReady = roomMode && arcadeBackdropReady[roomMode];
    $app.innerHTML = `<main class="setup-shell fighter-start${pcLounge ? ' has-lounge' : ''}${portraitLounge ? ' portrait-lounge' : ''}${rotating ? ' rotate-in' : ''}"${pcLounge ? ` data-aisle-bg="${bgReady ? 'ready' : 'loading'}"` : ''}>
      <div class="fighter-start-inner">
        ${arcHead(opts.chooser ? 'Back' : 'Title', snapshot ? 'Continue <em>adventure</em>' : pcLounge ? 'Create your <em>fighter</em>' : 'Create your fighter')}
        ${portraitLounge ? `<section class="arcade-lounge portrait-diorama" id="arcade-lounge" aria-label="Retro arcade room">
          <div class="portrait-diorama-stage">
            ${cabLiveHtml}
            ${cabBrokenHtml}
            ${[0,1].map(crtHtml).join('')}
          </div>
        </section>
        ${cardsHtml}
        <div class="portrait-av-bay">
          <div class="fighter-boombox in-room" id="bb-inline"></div>
        </div>` : pcLounge ? `<section class="arcade-lounge" id="arcade-lounge" aria-label="Retro arcade room">
          ${cabLiveHtml}
          ${cabBrokenHtml}
          ${cardsHtml}
          ${[0,1,2].map(crtHtml).join('')}
          <div class="fighter-boombox in-room" id="bb-inline"></div>
        </section>` : `<div class="fighter-start-grid">
          ${cardsHtml}
          <div class="fighter-boombox" id="bb-inline"></div>
        </div>`}
      </div>
    </main>`;
    on('#back', 'click', () => opts.chooser ? fighterStartScreen('#play-crt') : titleScreen('.lp-adventure'));
    const choose = (id, open) => on(id, 'click', button => {
      if (pcLounge) window.AVArcade.enter($app, button, open);
      else open();
    });
    const resume = () => resumeAdventure(load() || snapshot);
    choose('#create-path', snapshot ? resume : () => lookChoiceScreen());
    // The projected glass contains the target, so it follows both room transforms.
    if (pcLounge) choose('#play-crt', snapshot ? resume : () => fighterStartScreen(null, false, {chooser:true}));
    if (snapshot) on('#premade-path', 'click', () => fighterStartScreen());
    else choose('#premade-path', () => createScreen('card'));
    choose('#settings-path', () => settingsScreen(() => fighterStartScreen('#settings-path', !!snapshot)));
    mountBoombox(document.getElementById('bb-inline'));
    const loungeView = pcLounge ? mountArcadeLounge(document.getElementById('arcade-lounge'), existing, snapshot, roomMode, { instantPower: rotating }) : null;
    if (menu) window.AVArcade.leave($app, menu);
    // Treat rotation signals as hints. Keep watching during image decode so a rapid
    // turn back cancels the old request. Never mount a room from a stale event.
    const shown = $app.firstElementChild;
    const signals = [
      [window, 'resize'], [window, 'orientationchange'], [window, 'pageshow'],
      [window.visualViewport, 'resize'], [window.screen?.orientation, 'change'],
      [matchMedia('(orientation: landscape)'), 'change'],
    ];
    let frame = 0, retry = 0, pending = null, stopped = false;
    const active = () => !stopped && $app.firstElementChild === shown && !shown.classList.contains('departing');
    function reconcile() {
      frame = 0;
      if (!active()) return;
      if (isLandscapeViewport() === (roomMode === 'landscape')) {
        pending = null;
        shown.classList.remove('is-rotating');
        return;
      }
      if (pending) return;
      const target = roomMode === 'portrait' ? 'landscape' : 'portrait';
      const request = pending = {};
      shown.classList.add('is-rotating');
      ensureArcadeBackdrop(target).then(() => {
        if (!active() || pending !== request) return;
        if (isLandscapeViewport() !== (target === 'landscape')) return reconcile();
        const focusId = shown.contains(document.activeElement) && document.activeElement.id;
        fighterStartScreen(null, returning, { rotating: true, focusId });
      });
    }
    function scheduleRotation() {
      if (!frame) frame = requestAnimationFrame(reconcile);
      clearTimeout(retry);
      retry = setTimeout(reconcile, 350);
    }
    const observer = roomMode && window.ResizeObserver && new ResizeObserver(scheduleRotation);
    if (roomMode) {
      for (const [source, type] of signals) source?.addEventListener?.(type, scheduleRotation);
      observer?.observe?.(shown);
      scheduleRotation();
    }
    function stopRotationWatch() {
      stopped = true;
      cancelAnimationFrame(frame);
      clearTimeout(retry);
      observer?.disconnect?.();
      for (const [source, type] of signals) source?.removeEventListener?.(type, scheduleRotation);
    }
    setView(loungeView ? {
      destroy() { stopRotationWatch(); loungeView.destroy(); },
      pause(v) { loungeView.pause(v); },
    } : { destroy: stopRotationWatch });
    if (rotating) {
      if (opts.focusId) focusQuietly(document.getElementById(opts.focusId));
      shown.addEventListener('animationend', e => {
        if (e.target === shown && e.animationName === 'arcadeRotateIn') shown.classList.remove('rotate-in');
      });
    } else {
      arrive('[data-first]', from);
    }
  }

  /** Retro arcade lounge (landscape aisle & portrait diorama): live 3D town gameplay inside the hero arcade cabinet
   *  (beside an out-of-order second cabinet) + independent CRT TVs cycling muted Theatre clips. Waits for the room
   *  illustration to exist on screen first, then powers the screens on last with a staggered classic white CRT pop-in.
   *  Cleans up WebGL, timers and all video decoders on view exit so zero contexts or streams leak.
   *  Godot: one SubViewport arcade cabinet + VideoStreamPlayer CRTs wearing a shared CRT scanline shader. */
  function mountArcadeLounge(host, existing, snapshot, roomMode = 'landscape', opts = {}) {
    if (!host) return null;
    const room = host.closest('.fighter-start');
    const clips = window.AVIntro?.clips || [];
    const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.fx === 'calm';
    const baseIdx = clips.length ? Math.floor(Math.random() * clips.length) : 0;
    const offsets = [0.14, 0.38, 0.6], cadences = [18000, 23500, 29000];
    const delays = D.START_CARDS.lounge.powerOnMs || { cab: 120, tv0: 250, tv1: 360, tv2: 470, broken: 560 };
    let dead = false, paused = false, attract = null, pendingPause = false, bootTimers = [], bootRafs = [];
    const startCabinetAttract = () => {
      if (dead || attract) return;
      const cabScreen = host.querySelector('.arc-cab.live .arc-cab-screen');
      if (cabScreen) cabScreen.dataset.crtPower = 'on';
      const partyPanel = host.querySelector('.cab-party-panel');
      if (partyPanel) partyPanel.dataset.crtPower = 'on';
      const glass = host.querySelector('#fighter-attract-host');
      attract = snapshot ? savedCabinet(glass, snapshot) : startAttract(glass, existing, { immediateWalk: true });
      if (pendingPause) attract.pause(true);
    };
    const attractProxy = {
      show: snapshot ? status => { startCabinetAttract(); attract?.show(status); } : null,
      pause(v) { pendingPause = !!v; attract?.pause(pendingPause); },
      changeTown(step) { startCabinetAttract(); attract?.changeTown(step); },
      destroy() { attract?.destroy?.(); attract = null; },
    };

    const cabinets = window.AVArcade.mount(host, attractProxy, AU, R, calm, seed => {
      AU.sfx('start');
      openAbyss('arcade', seed);
    });
    const sets = [];
    host.querySelectorAll('.crt-tv[data-crt]').forEach((tv, slot) => {
      const tube = tv.querySelector('.crt-tube'), vid = tv.querySelector('.crt-vid');
      const chEl = tv.querySelector('.crt-ch'), clipEl = tv.querySelector('.crt-clip');
      const staticEl = tv.querySelector('.crt-static'), standby = tv.querySelector('.crt-standby'), dial = tv.querySelector('.crt-knob:not(.vol)');
      const me = { slot, idx: clips.length ? (baseIdx + slot) % clips.length : 0, tube, started: false, zap: null, pause: null, destroy: null };
      let zapTimer = null, cycleTimer = null, deg = 0, needSeek = false;

      const flashStatic = () => {
        if (calm() || !staticEl) return;
        staticEl.classList.add('on');
        clearTimeout(zapTimer);
        zapTimer = setTimeout(() => staticEl.classList.remove('on'), 210);
      };
      const pickDistinct = (want, dir) => {
        if (!clips.length) return 0;
        let c = ((want % clips.length) + clips.length) % clips.length;
        if (clips.length <= 3) return c;
        const step = dir < 0 ? -1 : 1;
        for (let tries = 0; tries < clips.length; tries++) {
          if (!sets.some(s => s !== me && s.idx === c)) return c;
          c = (c + step + clips.length) % clips.length;
        }
        return c;
      };
      const tune = (nextIdx, withStatic, dir = 1) => {
        if (dead || !vid) return;
        me.started = true;
        if (tube) tube.dataset.crtPower = 'on';
        clearTimeout(cycleTimer);
        if (!clips.length) {
          vid.hidden = true; if (standby) standby.hidden = false;
          if (chEl) chEl.textContent = `AUX ${slot + 1}`; if (clipEl) clipEl.textContent = 'THEATRE';
          return;
        }
        me.idx = pickDistinct(nextIdx, dir);
        const clip = clips[me.idx], poster = `assets/video/${clip.id}.webp`;
        if (withStatic) flashStatic();
        if (chEl) chEl.textContent = `CH 0${me.idx + 1}`;
        if (clipEl) clipEl.textContent = clip.title.toUpperCase();
        if (tube) tube.style.backgroundImage = `url("${poster}")`;
        vid.hidden = false; vid.classList.remove('ready'); if (standby) standby.hidden = true;
        vid.poster = poster;
        if (calm()) {
          vid.pause(); vid.removeAttribute('src'); vid.load();
          return;
        }
        needSeek = true;
        vid.src = `assets/video/${clip.id}.mp4`;
        vid.muted = true;
        vid.play().catch(() => {});
        cycleTimer = setTimeout(() => { if (!dead && !paused) tune(me.idx + 1, true, 1); }, cadences[slot] || 22000);
      };
      me.zap = dir => {
        if (!clips.length) return;
        deg += dir * 45; if (dial) dial.style.transform = `rotate(${deg}deg)`;
        AU.sfx('click');
        tune(me.idx + dir, true, dir);
      };
      if (vid) {
        const reveal = () => { if (!dead && !needSeek && vid.readyState >= 2) vid.classList.add('ready'); };
        vid.addEventListener('loadedmetadata', () => {
          if (dead) return;
          if (vid.duration > 12) {
            try { vid.currentTime = Math.min(vid.duration - 6, vid.duration * (offsets[slot] || 0.15)); } catch { needSeek = false; reveal(); }
          } else { needSeek = false; reveal(); }
        });
        vid.addEventListener('seeked', () => { needSeek = false; reveal(); });
        vid.addEventListener('playing', reveal);
        vid.addEventListener('ended', () => { if (!dead && !paused) tune(me.idx + 1, true, 1); });
        vid.addEventListener('error', () => { if (!dead && standby) { vid.hidden = true; standby.hidden = false; } });
      }
      me.init = () => { if (!me.started) tune(me.idx, false, 1); };
      me.pause = v => { if (vid && me.started && clips.length && !calm()) { if (v) vid.pause(); else vid.play().catch(() => {}); } };
      me.destroy = () => { clearTimeout(zapTimer); clearTimeout(cycleTimer); if (vid) { vid.pause(); vid.removeAttribute('src'); vid.load(); } };
      sets.push(me);
    });

    // Wait for the arcade room background to exist and paint first, then pop each CRT screen on last.
    const instant = !!opts.instantPower;
    const schedule = (ms, fn) => {
      if (instant || calm() || ms <= 0) { if (!dead) fn(); return; }
      bootTimers.push(setTimeout(() => { if (!dead) fn(); }, ms));
    };
    const powerOnScreens = () => {
      if (dead) return;
      if (room) room.dataset.aisleBg = 'ready';
      // Warm the opposite orientation's backdrop quietly so phone rotation has zero blank-screen wait.
      preloadArcadeBackdrop(roomMode === 'portrait' ? 'landscape' : 'portrait');
      const afterPaint = () => {
        if (dead) return;
        schedule(delays.cab ?? 120, startCabinetAttract);
        sets.forEach((s, i) => schedule(delays[`tv${i}`] ?? (250 + i * 110), () => s.init()));
        schedule(delays.broken ?? 560, () => {
          const brokenScreen = host.querySelector('.arc-cab.broken .broken-screen');
          if (brokenScreen) brokenScreen.dataset.crtPower = 'on';
        });
      };
      if (instant) {
        afterPaint();
      } else {
        // Two rAFs ensure the browser composites the background room before the CRT screens begin popping in.
        bootRafs.push(requestAnimationFrame(() => { if (!dead) bootRafs.push(requestAnimationFrame(afterPaint)); }));
      }
    };
    ensureArcadeBackdrop(roomMode).then(powerOnScreens);

    host.querySelectorAll('[data-crt-next]').forEach(el => el.addEventListener('click', () => {
      const s = sets[+(el.dataset.crtNext || 0)]; if (s) s.zap(1);
    }));
    host.querySelectorAll('[data-crt-prev]').forEach(el => el.addEventListener('click', () => {
      const s = sets[+(el.dataset.crtPrev || 0)]; if (s) s.zap(-1);
    }));
    const thBtn = host.querySelector('[data-crt-theatre]');
    if (thBtn) {
      if (!window.AVIntro) thBtn.hidden = true;
      else thBtn.addEventListener('click', () => openTheatre(document.getElementById('settings-path')));
    }
    return {
      destroy() {
        dead = true;
        bootTimers.forEach(clearTimeout); bootTimers = [];
        bootRafs.forEach(cancelAnimationFrame); bootRafs = [];
        cabinets.destroy();
        attractProxy.destroy();
        sets.forEach(s => s.destroy());
      },
      pause(v) {
        paused = !!v;
        cabinets.pause(paused);
        sets.forEach(s => s.pause(paused));
      },
    };
  }

  // ---------------- Boombox (music player) ----------------
  // Two disc decks (A and B), each loaded with a song. Free on the fighter-select screen; in the world it needs
  // the Music Player tool (S.ws.tools.music). Two views: the boombox, and a song list for loading one deck.
  // Playback goes through AU.jukebox(song, [song, otherDeck]) so the decks alternate when a song ends.
  // Godot: a Boombox scene with two states (box / pick) and an AnimationPlayer for the eject/load transitions.
  const songOf = file => D.MUSIC.songs.find(x => x.file === file) || null;
  const DECK_KEY = 'animevs_boombox_v1';  // which songs are loaded on each deck (a per-player convenience)
  const DECKS = (() => {
    const def = { ...D.MUSIC.player.decks };
    try { const s = JSON.parse(localStorage.getItem(DECK_KEY) || '{}'); for (const d of ['A', 'B']) if (songOf(s[d]) && ownsSong(s[d])) def[d] = s[d]; } catch (e) { /* storage blocked */ }
    return def;
  })();
  let liveDeck = null;  // last deck started, to tell the decks apart when both hold the same song
  const saveDecks = () => { try { localStorage.setItem(DECK_KEY, JSON.stringify({ A: DECKS.A, B: DECKS.B })); } catch (e) { /* ignore */ } };
  const otherDeck = d => d === 'A' ? 'B' : 'A';
  /** Which deck is playing ('A' | 'B'), or null when the boombox is stopped. */
  function playingDeck() {
    const f = AU.jukeboxSong && AU.jukeboxSong();
    if (!f) return null;
    // the deck that was started stays on air even after a new disc is loaded into it (Play switches songs)
    if (liveDeck) return liveDeck;
    return DECKS.A === f ? 'A' : DECKS.B === f ? 'B' : null;
  }
  function playDeck(d) { liveDeck = d; AU.jukebox(DECKS[d], [DECKS[d], DECKS[otherDeck(d)]]); }
  const discHtml = (d, cls = '') => { const x = songOf(DECKS[d]); return `<span class="bb-disc ${cls}" aria-hidden="true"><span>${x ? x.code : d}</span></span>`; };
  /** The boombox in a pop-up (world: Bag / ⚙ Options). */
  function jukeboxModal(opts = {}) {
    modal('<div class="bb-host"></div>', m => {
      m.classList.add('jb-modal');
      mountBoombox(m.querySelector('.bb-host'), { onClose: () => { closeModal(); if (opts.onClose) opts.onClose(); } });
    });
  }
  /** Build the boombox inside `host`. With opts.onClose it gets a Close button (pop-up use). */
  function mountBoombox(host, opts = {}) {
    const songs = D.MUSIC.songs;
    let timer = null, busy = false, picking = null, lcdFile = null, lcdPlaying = false, shown = null;
    const spk = side => `<div class="bb-spk bb-spk-${side}" aria-hidden="true"><i class="bb-cone"></i><i class="bb-cone bb-cone-sm"></i></div>`;
    const deck = d => `<div class="bb-deck-wrap" data-deck-wrap="${d}">
        <button class="bb-deck" data-deck="${d}" type="button" aria-label="Deck ${d}: change song"><span class="bb-deck-tag">${d}</span>${discHtml(d)}</button>
        <div class="bb-deck-info"><b></b><small></small></div>
        <button class="jb-key bb-play" data-play="${d}" type="button"></button>
      </div>`;
    host.innerHTML = `<div class="jukebox boombox" data-view="box">
      <div class="bb-stage">
        <section class="bb-view bb-main" aria-label="Boombox">
          <div class="bb-handle" aria-hidden="true"></div>
          <div class="bb-body">
            <div class="bb-top"><span class="bb-brand"><small>ANIME VS+</small><b>BOOMBOX</b></span>
              <div class="jb-display"><span class="jb-led"></span><span class="jb-time"></span><div class="jb-marquee" aria-live="polite"><span></span></div><canvas class="jb-wave" aria-hidden="true"></canvas></div>
              <div class="bb-keys"><button class="jb-key bb-stop" id="jb-stop" type="button" aria-label="Stop">■</button><button class="jb-key bb-skin-key" id="jb-skin" type="button" aria-label="Boombox skins">🎨</button></div></div>
            <div class="bb-face">${spk('l')}${deck('A')}${deck('B')}${spk('r')}</div>
          </div>
          <p class="jb-note">Tap a disc to load a song, then ▶ Play · drag a disc to scratch.</p>
        </section>
        <section class="bb-view bb-pick" aria-label="Choose a song">
          <div class="bb-pick-head"><button class="jb-key bb-back" id="jb-back" data-back type="button" aria-label="Back to the boombox">‹</button><span class="bb-pick-disc"></span><div><small>LOAD DISC · <span class="bb-song-count"></span></small><b class="bb-pick-title"></b></div></div>
          <div class="jb-list" style="--rows:${Math.ceil(songs.length / 3)}"></div>
        </section>
        <section class="bb-view bb-skins" aria-label="Boombox skins">
          <div class="bb-pick-head"><button class="jb-key bb-back" data-back type="button" aria-label="Back to the boombox">‹</button><span class="bb-skin-now"></span><div><small>SKINS · <span class="bb-skin-count"></span></small><b>Pick a look</b></div></div>
          <div class="bb-skin-list" style="--rows:${Math.ceil(SKINS.length / 2)}"></div>
        </section>
      </div>
      ${opts.onClose ? '<button class="btn jb-close" id="jb-close" type="button">Close</button>' : ''}
    </div>`;
    {
      const m = host, box = m.querySelector('.boombox');
      const wait = ms => new Promise(r => setTimeout(r, ms));
      // ---- skins: paint the boombox, and the picker view (owned = tap to use, locked = where to find it)
      const applySkin = () => {
        const k = skinOf(PROFILE.boombox.skin);
        for (const [n, v] of Object.entries(skinVars(k))) box.style.setProperty(n, v);
        box.dataset.pattern = k.pattern || '';
        const room = box.closest('.fighter-start.has-lounge');
        if (room) room.style.setProperty('--room-bb-trim', k.trim);
      };
      const renderSkins = () => {
        const cur = PROFILE.boombox.skin;
        box.querySelector('.bb-skin-now').innerHTML = skinSwatch(skinOf(cur), 40);
        box.querySelector('.bb-skin-count').textContent = `${SKINS.filter(k => ownsSkin(k.id)).length} / ${SKINS.length} OWNED`;
        box.querySelector('.bb-skin-list').innerHTML = SKINS.map(k => {
          const own = ownsSkin(k.id), src = k.shop ? (k.shop.gold ? `${k.shop.gold}g · ` : `💎${k.shop.gems} · `) + D.MUSIC.skinSources[k.shop.at]
            : k.find === 'songs' ? `${D.MUSIC.skinSources.songs.replace('{n}', songsNeeded(k))} · ${songsOwned()}/${songsNeeded(k)}`
            : k.find === 'skins' ? `${k.own === 'all' ? 'Own every other skin' : D.MUSIC.skinSources.skins.replace('{n}', skinsNeeded(k))} · ${otherSkinsOwned(k)}/${skinsNeeded(k)}` : D.MUSIC.skinSources[k.find] || '';
          return `<button class="bb-skin${own ? '' : ' locked'}${k.id === cur ? ' on' : ''}" data-skin="${k.id}" type="button" ${own ? '' : 'aria-disabled="true"'} title="${esc(k.desc)}">${skinSwatch(k, 34)}
            <span class="bb-skin-txt"><b>${own ? '' : '🔒 '}${esc(k.name)}</b><small>${k.id === cur ? '✓ Equipped' : own ? 'Tap to use' : esc(src)}</small></span></button>`;
        }).join('');
      };
      const openSkins = async () => { if (busy) return; busy = true; renderSkins(); box.dataset.view = 'skins'; await wait(360); busy = false; };
      const pickSkin = async id => {
        if (busy) return;
        if (!ownsSkin(id)) { AU.sfx('bump'); const b = box.querySelector(`[data-skin="${id}"]`); b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope'); return; }
        busy = true; PROFILE.boombox.skin = id; saveProfile(); AU.sfx('enhance');
        applySkin(); box.dataset.view = 'box'; box.classList.remove('reskin'); void box.offsetWidth; box.classList.add('reskin');
        await wait(560); busy = false;
      };
      applySkin();
      // Update the boombox in place (never rebuilt, so the spinning discs and view transitions run smoothly).
      const refresh = () => {
        const live = playingDeck(), cur = live && songOf(AU.jukeboxSong());
        const np = AU.nowPlaying && AU.nowPlaying();
        // the boombox plays whatever you hear: the live deck spins, or for area music the deck loaded with that
        // song (deck A when neither holds it), at 33⅓ rpm
        const spinDeck = np && np.playing ? (live || ['A', 'B'].find(d => DECKS[d] === np.file) || 'A') : null;
        box.classList.toggle('on', !!live);
        for (const d of ['A', 'B']) {
          const x = songOf(DECKS[d]), w = box.querySelector(`[data-deck-wrap="${d}"]`);
          w.classList.toggle('live', live === d);
          w.classList.toggle('spinning', spinDeck === d);
          w.querySelector('.bb-disc span').textContent = x ? x.code : d;
          w.querySelector('.bb-deck-info b').textContent = x ? x.title : 'Empty';
          w.querySelector('.bb-deck-info small').textContent = x ? x.where : '';
          // ON AIR only while this deck's own disc is what you hear; a freshly loaded disc waits for Play
          const onAir = live === d && DECKS[d] === AU.jukeboxSong();
          w.classList.toggle('queued', live === d && !onAir);
          const p = w.querySelector('[data-play]'); p.textContent = onAir ? 'ON AIR' : `▶ PLAY`; p.setAttribute('aria-label', `Play deck ${d}`);
        }
        // the LCD names whatever song is really playing: a deck, or the area's own music
        const area = !live && np && songOf(np.file), song = cur || area;
        box.querySelector('.jb-display').classList.toggle('on', !!song);
        box.querySelector('.jb-led').textContent = live ? `▶ DECK ${live}` : area ? '♪ AREA' : '■ STOPPED';
        const label = song ? `${song.code} · ${song.title} · ${song.where}` : 'Press play';
        const mq = box.querySelector('.jb-marquee span'); if (mq.textContent !== label) mq.textContent = label;
        lcdFile = np && np.file; lcdPlaying = !!(np && np.playing);
        box.querySelector('.bb-stop').disabled = !(live || (np && np.playing));  // by class: the arcade strips ids from the outgoing room
      };
      const openPick = async d => {
        if (busy) return; busy = true; picking = d;
        const w = box.querySelector(`[data-deck-wrap="${d}"]`);
        w.classList.add('eject'); AU.sfx('door');
        await wait(320);
        box.querySelector('.bb-pick-disc').innerHTML = discHtml(d, 'spin');
        box.querySelector('.bb-pick-title').textContent = `Deck ${d}`;
        box.querySelector('.bb-song-count').textContent = `${songsOwned()} / ${songs.length} SONGS`;
        // locked songs show where to hear them; they join the collection the first time they play
        box.querySelector('.jb-list').innerHTML = songs.map((x, i) => ownsSong(x.file)
          ? `<button class="jb-song" data-song="${i}" type="button" title="${esc(x.title)} · ${esc(x.where)}"><span class="jb-code">${x.code}</span><span class="jb-title"><b>${esc(x.title)}</b></span></button>`
          : `<button class="jb-song locked" data-locked="${i}" type="button" aria-disabled="true" title="Hear it in: ${esc(x.where)}"><span class="jb-code">🔒</span><span class="jb-title"><b>???</b><small>${esc(x.where)}</small></span></button>`).join('');
        box.querySelectorAll('[data-song]').forEach(b => b.classList.toggle('on', songs[+b.dataset.song].file === DECKS[d]));
        box.dataset.view = 'pick'; w.classList.remove('eject');
        // Back is clickable as soon as the picker appears, even mid-transition.
        busy = false;
      };
      const backToBox = async load => {
        if (busy) return; busy = true;
        const d = picking; picking = null;
        // loading a disc never interrupts the music: press that deck's Play to hear it
        if (load) { DECKS[d] = load; saveDecks(); }
        refresh();
        box.dataset.view = 'box';
        const w = box.querySelector(`[data-deck-wrap="${d}"]`);
        if (w && load) { w.classList.add('loading'); AU.sfx('item'); }
        await wait(560); if (w) w.classList.remove('loading'); busy = false;
      };
      // DJ scratch: drag a disc round to scratch whatever is playing (clockwise = fast-forward, anticlockwise =
      // rewind, hold still = stop the record). A plain tap still opens the song list.
      // Godot: a TextureRect with _gui_input driving AudioStreamPlayer.pitch_scale / seek().
      const SPIN = 2 * Math.PI / 1.8;  // rad/s of the CSS spin (one turn per 1.8 s) = normal play speed
      let scr = null, suppressClick = false;
      box.querySelectorAll('.bb-deck').forEach(btn => {
        const disc = btn.querySelector('.bb-disc'), wrap = btn.closest('.bb-deck-wrap');
        btn.addEventListener('pointerdown', e => {
          if (busy || box.dataset.view !== 'box') return;
          const r = disc.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
          const tf = getComputedStyle(disc).transform, mtx = tf && tf !== 'none' ? new DOMMatrix(tf) : null;
          scr = { btn, cx, cy, rmin: r.width * 0.3, px: e.clientX, py: e.clientY, a: Math.atan2(e.clientY - cy, e.clientX - cx), rot: mtx ? Math.atan2(mtx.b, mtx.a) : 0, x0: e.clientX, y0: e.clientY, t: performance.now(), vel: SPIN, id: e.pointerId, started: false, still: null };
          // Touch gives the finger to the inner disc element; take it on the deck at once so the whole drag
          // (and the finger wandering off the disc) keeps reporting here.
          try { btn.setPointerCapture(e.pointerId); } catch (err) { /* capture is best-effort */ }
        });
        btn.addEventListener('pointermove', e => {
          if (!scr || scr.btn !== btn || e.pointerId !== scr.id) return;
          if (!scr.started) {
            if (Math.hypot(e.clientX - scr.x0, e.clientY - scr.y0) < 6) return;
            scr.started = true;
            wrap.classList.add('scratching'); AU.scratch.begin();
            // a finger held still stops the record
            scr.still = setInterval(() => { if (scr && performance.now() - scr.t > 90) { scr.vel = 0; AU.scratch.move(0); } }, 60);
          }
          e.preventDefault();
          // turn = the finger's sideways motion around the centre (cross product), with a minimum radius so a swipe
          // straight across the middle of the disc stays smooth instead of flipping the angle
          const rx = e.clientX - scr.cx, ry = e.clientY - scr.cy, mx = e.clientX - scr.px, my = e.clientY - scr.py;
          const d = (rx * my - ry * mx) / Math.max(rx * rx + ry * ry, scr.rmin * scr.rmin);
          scr.px = e.clientX; scr.py = e.clientY;
          const a = Math.atan2(ry, rx);
          const t = performance.now(), dt = Math.max(8, t - scr.t) / 1000;
          scr.a = a; scr.rot += d; scr.t = t; scr.vel = scr.vel * 0.45 + (d / dt) * 0.55;
          disc.style.transform = `rotate(${scr.rot}rad)`;
          AU.scratch.move(scr.vel / SPIN);
        });
        const end = e => {
          if (!scr || scr.btn !== btn || (e.pointerId != null && e.pointerId !== scr.id)) return;
          if (scr.started) {
            suppressClick = true; clearInterval(scr.still); AU.scratch.end();
            // carry on spinning from where the hand left the disc
            const turn = ((scr.rot % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
            disc.style.animationDelay = `${-(turn / (2 * Math.PI)) * 1.8}s`; disc.style.transform = '';
            wrap.classList.remove('scratching');
          }
          scr = null;
        };
        btn.addEventListener('pointerup', end); btn.addEventListener('pointercancel', end);
        // only the deck's own capture ending counts: the disc's implicit touch capture bubbles a lostpointercapture
        // up here the moment the deck takes the finger, which used to end the scratch after one nudge
        btn.addEventListener('lostpointercapture', e => { if (e.target === btn) end(e); });
      });
      on('[data-deck]', 'click', b => { if (suppressClick) { suppressClick = false; return; } openPick(b.dataset.deck); }, m);
      on('[data-play]', 'click', b => { AU.sfx('click'); playDeck(b.dataset.play); shown = AU.jukeboxSong(); refresh(); }, m);
      // Stop silences whatever plays (a deck or the area's song) until Play or the next area
      on('#jb-stop', 'click', () => { AU.sfx('click'); liveDeck = null; AU.stopAll(); setTimeout(refresh, 650); refresh(); }, m);
      on('#jb-back', 'click', () => { AU.sfx('blip'); backToBox(null); }, m);
      on('#jb-skin', 'click', () => { AU.sfx('click'); openSkins(); }, m);
      on('.bb-skins [data-back]', 'click', () => { AU.sfx('blip'); box.dataset.view = 'box'; }, m);
      box.querySelector('.bb-skin-list').addEventListener('click', e => { const b = e.target.closest('[data-skin]'); if (b) pickSkin(b.dataset.skin); });
      box.querySelector('.jb-list').addEventListener('click', e => {
        const b = e.target.closest('[data-song], [data-locked]'); if (!b) return;
        if (b.dataset.locked != null) { AU.sfx('bump'); b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope'); return; }
        AU.sfx('coin'); backToBox(songs[+b.dataset.song].file);
      });
      on('#jb-close', 'click', () => { clearInterval(timer); opts.onClose(); }, m);
      refresh();
      // follow the decks when a song ends and the other one takes over; stop once the modal is gone
      shown = AU.jukeboxSong();
      timer = setInterval(() => {
        if (!box.isConnected) { clearInterval(timer); return; }
        const f = AU.jukeboxSong(); if (f !== shown) { shown = f; if (f) liveDeck = DECKS[otherDeck(liveDeck)] === f ? otherDeck(liveDeck) : liveDeck; refresh(); }
        else { const n = AU.nowPlaying?.(); if ((n?.file || null) !== (lcdFile || null) || !!n?.playing !== lcdPlaying) refresh(); }  // area song changed, started or paused
      }, 700);
      boomboxVisuals(box);
    }
  }
  // Pre-simulated visuals (js/music_waves.js, built by tools/build_waveforms.py): band levels per song, sampled at
  // the real playback position so the speakers, LCD waveform and deck glow move with the actual music.
  // Godot: sample the same tracks from AudioStreamPlayer.get_playback_position() in _process.
  const WAVE_VAL = (() => { const W = window.AVMusicWaves, m = {}; if (W) [...W.alphabet].forEach((c, i) => { m[c] = i / 63; }); return m; })();
  function waveAt(track, frame) {
    const i = Math.floor(frame), t = frame - i;
    const a = WAVE_VAL[track[i]] || 0, b = WAVE_VAL[track[i + 1]] || 0;
    return a + (b - a) * t;
  }
  const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  function boomboxVisuals(box) {
    const W = window.AVMusicWaves, cv = box.querySelector('.jb-wave'), g = cv.getContext('2d'), timeEl = box.querySelector('.jb-time');
    const lv = { kick: 0, bass: 0, mid: 0, treb: 0 };
    let lastClock = '';
    const frame = () => {
      if (!box.isConnected) return;
      requestAnimationFrame(frame);
      const np = AU.nowPlaying && AU.nowPlaying(), data = np && np.playing && W && W.songs[np.file];
      const f = data ? np.time * W.rate : 0;
      const tgt = data ? { kick: waveAt(data.k, f), bass: waveAt(data.b, f), mid: waveAt(data.m, f), treb: waveAt(data.h, f) } : { kick: 0, bass: 0, mid: 0, treb: 0 };
      // fast attack, slower release, like a real meter
      for (const k in lv) lv[k] = tgt[k] > lv[k] ? lv[k] + (tgt[k] - lv[k]) * 0.6 : lv[k] * 0.86 + tgt[k] * 0.14;
      box.style.setProperty('--kick', lv.kick.toFixed(3));
      box.style.setProperty('--bass', lv.bass.toFixed(3));
      box.style.setProperty('--treb', lv.treb.toFixed(3));
      const room = box.closest('.fighter-start.has-lounge');
      if (room) { room.style.setProperty('--kick', lv.kick.toFixed(3)); room.style.setProperty('--bass', lv.bass.toFixed(3)); }
      const c = np ? `${clock(np.time)} / ${np.duration ? clock(np.duration) : '--:--'}` : '';
      if (c !== lastClock) { timeEl.textContent = c; lastClock = c; }
      // LCD waveform: ~6 s window scrolling past a playhead; played part bright, upcoming dim
      const dpr = Math.min(2, window.devicePixelRatio || 1), w = Math.round(cv.clientWidth * dpr), h = Math.round(cv.clientHeight * dpr);
      if (!w || !h) return;
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      g.clearRect(0, 0, w, h);
      const span = W ? W.rate * 6 : 90, head = Math.round(w * 0.35), step = Math.max(2, Math.round(3 * dpr)), mid = h / 2;
      const ink = box.style.getPropertyValue('--bb-ink').trim() || '#4bffb0';  // the skin's LCD colour (6-digit hex)
      g.fillStyle = ink + '33'; g.fillRect(0, mid - 0.5 * dpr, w, dpr);
      if (!np || !W || !W.songs[np.file]) return;
      const S = W.songs[np.file];
      for (let x = 0; x < w; x += step) {
        const fr = f + (x - head) / w * span;
        if (fr < 0 || fr >= S.n) continue;
        const amp = Math.max(0.04, waveAt(S.m, fr) * 0.55 + waveAt(S.b, fr) * 0.45) * (mid - dpr);
        g.fillStyle = x <= head ? ink : ink + '55';
        g.fillRect(x, mid - amp, step - dpr, amp * 2);
      }
      g.fillStyle = '#ffcf4a'; g.fillRect(head, 0, dpr * 1.5, h);
    };
    requestAnimationFrame(frame);
  }
  /** The Music Player tool: opens the boombox in the world, or explains where to buy one. */
  function musicPlayer() {
    if (S.ws.tools.music) return jukeboxModal();
    toast(`You need a ${D.MUSIC.player.emoji} ${D.MUSIC.player.name}. General Stores (🏪) sell them.`);
  }

  /** Theatre: pick a fight, then its landscape or portrait cut. Closing it returns to `opener`. */
  function openTheatre(opener) {
    const intro = window.AVIntro;
    modal('', panel => {
      panel.classList.add('theatre');
      panel.setAttribute('role', 'dialog');
      panel.setAttribute('aria-labelledby', 'theatre-title');
      let picked = null; // index of the fight whose formats are showing
      modalOpener = opener; guardDoubleTap();
      const close = closeModal; // puts the focus back on the opener
      const page = (title, body, back) => {
        panel.innerHTML = `<div class="row">${back ? '<button class="btn" id="theatre-back">← Back</button>' : `<h2 id="theatre-title">${title}</h2>`}
            <span class="spacer"></span><button class="btn" id="theatre-close">Close ✕</button></div>
          ${back ? `<h2 id="theatre-title">${title}</h2>` : ''}${body}`;
        on('#theatre-close', 'click', close, panel);
      };
      const list = () => {
        const from = picked;
        picked = null;
        page('Theatre', `<div class="theatre-list">${intro.clips.map((clip, i) => `
          <button type="button" class="btn" data-film="${i}">
            <img src="assets/video/${clip.id}.webp" alt="">
            <span>${clip.title}</span><small>${clip.time}</small>
          </button>`).join('')}</div>`);
        on('[data-film]', 'click', button => formats(+button.dataset.film), panel);
        panel.querySelector(from === null ? '#theatre-close' : `[data-film="${from}"]`).focus();
      };
      const formats = i => {
        const clip = intro.clips[picked = i];
        page(clip.title, `<div class="theatre-formats">
          <button type="button" class="btn" data-format="wide"><img src="assets/video/${clip.id}.webp" alt=""><span>Landscape</span></button>
          ${clip.portrait
            ? `<button type="button" class="btn" data-format="tall"><img src="assets/video/${clip.id}-portrait.webp?v=2" alt=""><span>Portrait</span></button>`
            : '<button type="button" class="btn" data-format="tall" disabled><i>Not added yet</i><span>Portrait</span></button>'}
        </div>`, true);
        on('#theatre-back', 'click', list, panel);
        on('[data-format]', 'click', button => {
          intro.play(failed => {
            button.focus({ preventScroll: true });
            if (failed) toast('This video could not play. Try again.');
          }, clip, button.dataset.format);
        }, panel);
        panel.querySelector('[data-format]').focus();
      };
      panel.addEventListener('keydown', e => {
        if (e.key === 'Escape') { e.preventDefault(); if (picked === null) close(); else list(); }
      });
      list();
    });
  }

  /** The options board. Every tile is a button: a tap moves to the next choice and the green screen says what it does. */
  /**
   * Settings → Clear data: ask first, then wipe everything the game keeps on this device and start again from the
   * title. Saves are stopped first so nothing in memory is written back before the page reloads.
   * Godot: a ConfirmationDialog, then the user:// reset and get_tree().reload_current_scene().
   */
  function confirmClearData(opener) {
    const C = D.SETTINGS_BOARD.clear, ask = C.ask;
    AU.sfx('click');
    menuPanel(`<div class="quit-confirm clear-confirm"><div class="quit-icon" aria-hidden="true">${C.icon}</div><h2>${esc(ask.title)}</h2><p>${esc(ask.text)}</p>
      <div class="row"><button class="btn" id="clear-stay">${esc(ask.stay)}</button><span class="spacer"></span><button class="btn primary danger" id="clear-go">${esc(ask.go)}</button></div></div>`, opener, '#clear-stay');
    on('#clear-stay', 'click', closeModal, $modal);
    on('#clear-go', 'click', async () => {
      wiped = true; // save(), saveProfile() and saveDefaults() write nothing from here on
      let result = null;
      try { result = await window.AVDeviceData.reset('device'); } catch (e) { result = null; }
      if (!result || result.failed.length) { wiped = false; closeModal(); toast(esc(C.failed)); return; }
      closeModal(); toast(esc(C.done));
      setTimeout(() => location.reload(), 700);
    }, $modal);
  }
  function settingsScreen(back = () => fighterStartScreen('#settings-path')) {
    muteChip(true);
    setView(null);
    const prefs = defaultSettings(), IG = window.AVInstallGuide, DD = window.AVDeviceData, B = D.SETTINGS_BOARD;
    const now = key => key === 'sound' ? AU.mode : key === 'showFoeCards' ? prefs[key] === true : prefs[key];
    const at = t => Math.max(0, t.options.findIndex(([v]) => v === now(t.key)));
    const face = (t, value, pips = '') => `<i class="set-ico" aria-hidden="true">${t.icon}</i><span class="set-label">${esc(t.label)}</span><b class="set-value">${esc(value)}</b>${pips}`;
    const app = IG && (IG.isStandalone() ? B.app.installed : IG.canInstall() ? B.app.install : B.app.steps);
    const tiles = [
      ...B.tiles.map(t => ({ t, attrs: `data-setting="${t.key}"`, html: face(t, '', `<span class="set-pips" aria-hidden="true">${t.options.map(() => '<u></u>').join('')}</span>`) })),
      ...(IG ? [{ t: B.app, attrs: `id="install-guide"${IG.isStandalone() ? ' disabled' : ''}`, html: face(B.app, app) }] : []),
      ...(window.AVIntro ? [{ t: B.theatre, attrs: 'id="open-theatre"', html: face(B.theatre, B.theatre.value, '<span class="set-film" aria-hidden="true"></span>') }] : []),
    ];
    // Godot: a GridContainer of Buttons and one Label, all from AVData.SETTINGS_BOARD.
    $app.innerHTML = `<main class="setup-shell settings-shell" data-keys="list">
      ${arcHead('Back', 'Settings', DD ? `<button type="button" class="arc-clear" id="clear-data" aria-label="${esc(B.clear.aria)}" aria-describedby="set-says"><i aria-hidden="true">${B.clear.icon}</i><span>${esc(B.clear.label)}</span></button>` : '')}
      <div class="settings-grid" role="group" aria-label="Settings">${tiles.map(({ t, attrs, html }, i) =>
        `<button type="button" class="setting-tile arc-press xsound" data-group="${t.group}" ${attrs} aria-describedby="set-says" style="--i:${Math.floor(i / 2)}">${html}</button>`).join('')}</div>
      <p class="set-screen" id="set-says" aria-live="polite"><b></b><span>${esc(B.rest)}</span></p>
      <button type="button" class="arc-go" id="done">Done</button>
    </main>`;
    const screen = document.getElementById('set-says');
    const say = (head, text) => { screen.firstChild.textContent = head; screen.lastChild.textContent = text; };
    const words = t => { const i = at(t); say(`${t.label} · ${i + 1} of ${t.options.length}`, t.options[i][2]); };
    /** Put the current choice on a tile. The tile itself stays, so it keeps the focus. */
    const paint = tile => {
      const t = settingTile(tile.dataset.setting), i = at(t), [value, name] = t.options[i];
      tile.dataset.value = value;
      tile.setAttribute('aria-label', `${t.label}: ${name}, ${i + 1} of ${t.options.length}`);
      tile.querySelector('.set-value').textContent = name;
      tile.querySelectorAll('.set-pips u').forEach((pip, n) => pip.classList.toggle('on', n === i));
    };
    const change = (tile, step) => {
      const t = settingTile(tile.dataset.setting), n = t.options.length, i = (at(t) + step + n) % n, value = t.options[i][0], field = t.key;
      if (field === 'sound') { AU.setMode(value); paintMuteChip(document.getElementById('mute-chip')); }
      else {
        if (field === 'effects') { window.AVEffectsMode = value; calmEffects(value); }
        prefs[field] = value; saveDefaults(prefs);
        const existing = load();
        if (existing) { existing.settings = { ...existing.settings, [field]: value }; try { localStorage.setItem(SAVE_KEY, JSON.stringify(existing)); } catch (e) { /* storage unavailable */ } }
        if (S) { S.settings[field] = value; save(); }
      }
      paint(tile); words(t);
      AU.sfx('blip', 0, i);
      tile.classList.remove('changed'); void tile.offsetWidth; tile.classList.add('changed');
    };
    const board = [...$app.querySelectorAll('[data-setting]')];
    board.forEach(tile => {
      paint(tile);
      tile.addEventListener('click', () => change(tile, 1));
      // Left and Right step through the choices; Up and Down go to the next tile (the menu key handler).
      tile.addEventListener('keydown', e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); change(tile, e.key === 'ArrowLeft' ? -1 : 1); } });
      for (const ev of ['focus', 'mouseenter']) tile.addEventListener(ev, () => words(settingTile(tile.dataset.setting)));
    });
    for (const [id, t] of [['install-guide', B.app], ['open-theatre', B.theatre]]) for (const ev of ['focus', 'mouseenter']) on(`#${id}`, ev, () => say(t.label, t.says));
    const follow = () => { if (screen.isConnected) paint(board.find(b => b.dataset.setting === 'sound')); else document.removeEventListener('sound-changed', follow); };
    document.addEventListener('sound-changed', follow);
    on('#back, #done', 'click', () => back());
    on('#install-guide', 'click', () => { AU.sfx('click'); IG.open(); });
    on('#open-theatre', 'click', b => { AU.sfx('click'); openTheatre(b); });
    for (const ev of ['focus', 'mouseenter']) on('#clear-data', ev, () => say(B.clear.label, B.clear.says));
    on('#clear-data', 'click', b => confirmClearData(b));
    arrive('.setting-tile');
  }

  /**
   * Attract mode: the party tours the towns, visiting shops while the camera cuts between characters.
   * The host shows a still picture of the town in the save (css .title-town). The moving town fades in over it once two frames
   * have really been drawn, and the still comes back if the phone takes the graphics away, so the title is never empty.
   * Godot: a TextureRect behind the SubViewport, hidden after its first drawn frame. Losing the graphics is web only.
   */
  function startAttract(host, save, opts = {}) {
    const showParty = save && save.party ? save.party.map(id => save.roster.find(c => c.id === id)).filter(Boolean).map(spriteForChar) : ['rec_kaede', 'cls_MAGE', 'rec_brakk'];
    const towns = WD.TOWNS.map((t, i) => i), STILL = { town: WD.TOWNS[homeTown(save)].name, ...D.TITLE_SCREEN.still };
    let townI = homeTown(save);
    const noop = () => {};
    const narrow = window.innerWidth < 760;
    let ex = null, dead = false, paused = false, live = false, drawn = 0, rebuilds = 0, lossTimer = null, notifiedLive = false;
    const cap = (town, what) => { const a = document.getElementById('cap-town'), b = document.getElementById('cap-what'); if (a) { a.textContent = town; b.textContent = what; } };
    const setLive = on => {
      if (live === on) return;
      live = on; host.classList.toggle('live', on);
      if (on) {
        clearTimeout(lossTimer); lossTimer = null; townSince = camUntil = performance.now(); /* stay on the party first: the still shows it */
        cap(ex.map.name, 'Welcome to town');
        if (opts.immediateWalk && !paused && ex && !ex._dead && !ex.path.length && !ex.p.mv) pick();
        if (!notifiedLive) { notifiedLive = true; opts.onLive?.(); }
      }
      else cap(STILL.town, STILL.waiting);
    };
    const build = () => {
      if (dead) return;
      ex?.destroy();
      drawn = 0; target = null; waitUntil = 0; camUntil = 0;
      ex = new window.AVExplore.Explorer(host, {
        state: { map: `town:${townI}`, dir: 'down' }, quiet: true, demo: true, dusk: 0.42, viewMode: () => 'centered', zoom: narrow ? 1.15 : 1.35,
        partyKeys: () => showParty, cleared: () => 0, regionOpen: () => true, gateOpen: () => true, gateText: () => '',
        onMove: noop, onMenu: noop, hud: noop, onEncounter: noop, onStage: noop, onShop: noop, isGone: () => false, isSearched: () => false,
        onObject: noop, onFish: noop, caveName: () => 'Cave',
        onFrame: ok => { drawn = ok ? drawn + 1 : 0; if (drawn === 2) setLive(true); },
        onGraphics: what => { if (what === 'lost') lost(); },   // given back: three.js starts again by itself and onFrame notices
      });
      if (paused) ex.halt(true);
    };
    const graphicsGone = () => !!ex?.v3?.active && !ex.v3.drawing;
    /** The browser took the graphics. It often gives them back; if not, start over on a new canvas, twice at most. */
    const renew = () => {
      lossTimer = null;
      if (dead || !graphicsGone() || document.hidden) return;
      if (rebuilds++ < 2) build(); else { ex.destroy(); cap(STILL.town, STILL.resting); }
    };
    const lost = () => { drawn = 0; setLive(false); lossTimer ||= setTimeout(renew, 3000); };
    const seen = () => { if (!document.hidden && graphicsGone()) { clearTimeout(lossTimer); renew(); } };
    document.addEventListener('visibilitychange', seen);
    const NAMES = { inn: 'the Inn', item: 'the Item Shop', arcana: 'the Arcana', dojo: 'the Dojo', guild: 'the Guild Hall', general: 'the General Store', outfitter: 'the Outfitter', healer: 'the Clinic' };
    let target = null, waitUntil = 0, townSince = performance.now(), camUntil = 0;
    const doors = () => ex.map.buildings.filter(b => b.door && !b.noDoor).map(b => ({ x: b.door.x, y: b.door.y + 1, name: NAMES[b.type] || (b.name ? `the ${b.name}` : 'a house'), type: b.type }));
    const pick = () => {
      const list = doors();
      // a shop door most of the time, otherwise a stroll to a random open spot
      for (let tries = 0; tries < 12; tries++) {
        let t;
        if (list.length && Math.random() < 0.8) t = list[Math.floor(Math.random() * list.length)];
        else { const x = 2 + Math.floor(Math.random() * (ex.map.w - 4)), y = 2 + Math.floor(Math.random() * (ex.map.h - 4)); t = { x, y, name: null }; }
        if (target && t.x === target.x && t.y === target.y) continue;
        if (ex.blocked(t.x, t.y)) continue;
        const path = ex.findPath(ex.p.x, ex.p.y, t.x, t.y, false);
        if (path && path.length > 3) { ex.path = path; target = t; cap(ex.map.name, t.name ? `Heading to ${t.name}…` : 'Taking a stroll…'); return; }
      }
      waitUntil = performance.now() + 800;
    };
    const changeTown = step => {
      if (dead) return;
      townI = (townI + step + towns.length) % towns.length;
      townSince = performance.now();
      target = null; waitUntil = townSince + 1200;
      cap(WD.TOWNS[townI].name, 'Welcome to town');
      if (!ex || ex._dead) return;
      ex.camFollow = null;
      ex.fade(() => ex.load(`town:${townI}`, undefined, undefined, 'down', true));
    };
    const tick = () => {
      if (!live || paused || ex._dead) return; // nobody is said to be about while nobody can be seen
      const now = performance.now();
      // camera cuts: sometimes follow a villager for a few seconds
      if (ex.camFollow && now > camUntil) { ex.camFollow = null; }
      if (!ex.camFollow && now > camUntil + 7000 && ex.npcs.length && Math.random() < 0.08) {
        const n = ex.npcs[Math.floor(Math.random() * ex.npcs.length)];
        ex.camFollow = n; camUntil = now + 4500; cap(ex.map.name, `${n.name || 'A villager'} is out and about`);
      }
      if (now - townSince > 50000 && !ex.p.mv) { changeTown(1); return; }
      if (ex.path.length || ex.p.mv || now < waitUntil) return;
      if (target) {
        // arrived: face the door, do a little shopping, then move on
        if (target.name) { ex.p.dir = 'up'; ex.sparkle(target.x, target.y - 1); if (!ex.camFollow) cap(ex.map.name, `Shopping at ${target.name}`); }
        target = null; waitUntil = now + 1800 + Math.random() * 2200; return;
      }
      pick();
    };
    const timer = setInterval(tick, 200);
    // No picture after a while (the sprite sheet will not load): stop promising one.
    const restTimer = setTimeout(() => { if (!live) cap(STILL.town, STILL.resting); }, 15000);
    // Building the town holds the page for about a second, so let the still, logo and buttons be painted first.
    requestAnimationFrame(() => setTimeout(build));
    return {
      destroy() { dead = true; clearInterval(timer); clearTimeout(restTimer); clearTimeout(lossTimer); document.removeEventListener('visibilitychange', seen); ex?.destroy(); },
      changeTown,
      // A guide or an opening covers the title: the town stands still until it is closed.
      pause(v) { paused = !!v; ex?.halt(paused); },
    };
  }

  // ---------------- Sprite builder (custom LPC look) ----------------
  /** After "Create your VS fighter": keep the class look (the classic studio) or design a custom sprite first. */
  function lookChoiceScreen(from) {
    muteChip(true);
    setView(null);
    const C = D.LOOK_CARDS;
    $app.innerHTML = `<main class="setup-shell fighter-start look-choice">
      <div class="fighter-start-inner">
        ${arcHead('Back', 'Choose your look')}
        <div class="fighter-start-grid">
          ${pathCard('look-class', 'custom-path', C.class, 0)}
          ${pathCard('look-custom', 'premade-path', C.design, 1)}
        </div>
        <p class="look-note">${esc(C.note)}</p>
      </div>
    </main>`;
    const builder = look => spriteBuilder({ look, onBack: () => lookChoiceScreen('#look-custom'), onDone: made => createScreen('custom', { look: made, onBack: () => builder(made) }) });
    on('#back', 'click', () => fighterStartScreen('#create-path'));
    on('#look-class', 'click', () => createScreen('custom', { onBack: () => lookChoiceScreen('#look-class') }));
    on('#look-custom', 'click', () => builder());
    arrive('[data-first]', from);
  }

  /** The builder: tabs for each body area, colour swatches, and a live animated preview. */
  function spriteBuilder({ look, onDone, onBack, title = 'Design your sprite', doneLabel = 'Use this sprite ✓' }) {
    AU.music('create');
    const K = window.AVLpcKit, CU = window.AVLpcCustom;
    if (!K || !CU) { toast('The sprite builder needs the LPC kit.'); return onBack(); }
    muteChip(true);
    setView(null);
    const L = CU.normalize(look || K.defaults);
    const ui = { skin: 'light', step: 0, seen: new Set([0]), anim: 'idle', cur: null, t0: performance.now(), busy: 0 };
    const MOTION = { slash: 'Slash', slash_oversize: 'Heavy slash', slash_reverse_oversize: 'Overhead smash', slash_128: 'Long slash', dual: 'Two-blade combo', whirl: 'Cyclone', thrust: 'Thrust', thrust_oversize: 'Staff strike', shoot: 'Shoot', shoot_pistol: 'Aim and fire', shoot_twin: 'Alternating fire', box: 'Jab, cross, uppercut', kick: 'Front kick, high kick', reverse: 'Backhand cuts', twirl: 'Spin and strike', gunsword: 'Cuts and a shot' };
    // One part at a time, in this order: part, icon, name, card colour, and the square of the 64px frame its pictures show.
    const STEPS = [['body', '🧍', 'Body', '#ffe066', [9, 10, 62]], ['height', '📏', 'Height', '#ffb3a7', [9, 10, 62]], ['head', '🙂', 'Face', '#ff9ccb', [15, 9, 34]], ['hair', '💇', 'Hair', '#7be0a8', [11, 6, 42]], ['headwear', '🎩', 'Hat', '#ffd08a', [13, 3, 38]],
      ['torso', '👕', 'Top', '#8fb8ff', [14, 28, 36]], ['cape', '🧥', 'Cape', '#d7a6ff', [10, 26, 38]], ['hands', '🧤', 'Gloves', '#a8e05f', [14, 30, 30]], ['legs', '👖', 'Legs', '#ffb877', [17, 38, 26]], ['feet', '👢', 'Feet', '#7fd6e8', [20, 46, 18]], ['weapon', '⚔️', 'Weapon', '#c9a6ff', null]];
    const mid = ramp => ramp[Math.min(ramp.length - 1, Math.floor(ramp.length * 0.6))];
    /** What a step offers, in order: each option, then its ready-coloured pieces. `set` is what picking it changes. */
    function choicesOf(part) {
      if (part === 'body') return K.builds.flatMap(w => K.bodies.map((b, i) => ({ label: `${w.label} ${'AB'[i]}`, attr: `data-part="body" data-val="${b.id}" data-build="${w.id}"`, id: b.id, build: w.id })));
      if (part === 'height') return K.heights.map(h => ({ label: h.label, attr: `data-part="height" data-val="${h.id}"`, id: h.id }));
      return K.options[part].flatMap(o => [{ label: o.label, attr: `data-part="${part}" data-val="${o.id}"`, id: o.id, color: o.tint },
        ...(K.pieces[part] || []).flatMap((p, i) => (p.of === o.id ? [{ label: p.label, attr: `data-piece="${part}:${i}"`, id: p.of, color: p.color, piece: true }] : []))]);
    }
    const skinOf = head => K.options.head.find(o => o.id === head).skin;
    /** A look with choice `c` on. A zombie or robot brings its own skin colour, and the player's comes back with the next plain face. */
    const wear = (look, part, c) => {
      const colors = c.color ? { ...look.colors, [part]: c.color } : { ...look.colors };
      if (part === 'head') { const now = skinOf(look.head), own = now === colors.skin ? ui.skin : colors.skin; colors.skin = skinOf(c.id) || own; }
      return { ...look, [part]: c.id, ...(c.build && { build: c.build }), colors };
    };
    /** The choice that is on: a piece wins over its plain option when its colour is on. */
    function chosen(part, list) {
      if (part === 'body') return list.findIndex(c => c.id === L.body && c.build === L.build);
      const i = list.findIndex(c => c.piece && c.id === L[part] && c.color === L.colors[part]);
      return i >= 0 ? i : list.findIndex(c => !c.piece && c.id === L[part]);
    }
    const swatches = (slot, material, label) => !material ? '' : `<div class="sb-row"><h4>${label}</h4><div class="sb-swatches">${Object.entries(K.swatches[material]).map(([name, ramp]) => `<button class="sb-swatch ${L.colors[slot] === name ? 'sel' : ''}" data-color="${slot}" data-val="${name}" title="${name.replace(/_/g, ' ')}" aria-label="${label}: ${name.replace(/_/g, ' ')}" style="background:linear-gradient(135deg, ${mid(ramp)} 55%, ${ramp[Math.max(0, Math.floor(ramp.length * 0.3))]})"></button>`).join('')}</div></div>`;
    const partMat = part => (K.materials[part] || {})[L[part]] || null;
    const headUses = slot => K.layers[L.body].head[L.head].some(r => r.channels.some(c => c.use === slot));
    /** What a fighting style is called under its name: its own note, or its attack. */
    const styleNote = g => g.note || MOTION[g.motion] || '';
    /** The row under the pictures: the part's colours, or the ways a weapon fights (a shield's or book's colours after them). */
    function extrasHtml(part) {
      const styles = part === 'weapon' ? K.styles[L.weapon] || [] : [];
      if (styles.length > 1) {
        const grip = CU.normalize(L).grip, mat = partMat('weapon');
        const colours = mat ? Object.entries(K.swatches[mat]).map(([name, ramp]) => `<button class="sb-swatch ${L.colors.weapon === name ? 'sel' : ''}" data-color="weapon" data-val="${name}" title="${name.replace(/_/g, ' ')}" aria-label="Colour: ${name.replace(/_/g, ' ')}" style="background:linear-gradient(135deg, ${mid(ramp)} 55%, ${ramp[Math.max(0, Math.floor(ramp.length * 0.3))]})"></button>`).join('') : '';
        return `<div class="sb-row"><h4>Style</h4><div class="sb-grips">${styles.map(g => `<button class="btn chip ${grip === g.id ? 'sel' : ''}" data-part="grip" data-val="${g.id}">${esc(g.label)} <small>${esc(styleNote(g))}</small></button>`).join('')}${colours}</div></div>`;
      }
      const row = part === 'body' || part === 'height' ? swatches('skin', 'body', 'Skin') : part === 'head' ? (headUses('eye') ? swatches('eye', 'eye', 'Eyes') : swatches('skin', 'body', 'Skin'))
        : part === 'hair' ? swatches('hair', L.hair === 'none' && !headUses('hair') ? null : 'hair', L.hair === 'none' ? 'Beard' : 'Colour') : swatches(part, partMat(part), part === 'weapon' ? 'Shield' : 'Colour');
      return row || '<p class="sb-none">No colours to pick for this one.</p>';
    }
    const noteOf = part => { if (part !== 'weapon') return ''; const list = K.styles[L.weapon] || [], g = list.find(x => x.id === CU.normalize(L).grip) || list[0]; return g ? ` · ${styleNote(g)}` : ''; };
    // Godot: a Control scene — header, a stage (AnimatedSprite2D + an HBox of animation toggles), a row of
    // steps, a name between two arrows, a horizontal ScrollContainer of TextureButtons, and Previous / Next / Finish.
    $app.innerHTML = `<main class="setup-shell sprite-builder">
      <header class="sb-head"><button class="btn ghost" id="back">← Back</button><div class="sb-title"><small>ANIME VS+ / SPRITE BUILDER</small><h1>${esc(title)}</h1></div></header>
      <div class="sb-body">
        <section class="sb-stage" aria-label="Sprite preview">
          <button class="sb-zoom" id="sb-zoom" type="button" title="Look closer" aria-label="See the sprite full screen"><span aria-hidden="true">🔍</span></button>
          <button class="sb-unzoom" id="sb-unzoom" type="button" aria-label="Back to building">← Back</button>
          <button class="sb-dice" id="sb-random" type="button" title="Random look"><span aria-hidden="true">🎲</span> Random</button>
          <div class="sb-busy" id="sb-busy" hidden>Building…</div>
          <canvas id="sb-canvas" width="240" height="200" aria-label="Sprite preview"></canvas>
          <div class="sb-anim" role="group" aria-label="Preview animation">${[['idle', 'Idle'], ['move', 'Walk'], ['attack', 'Attack'], ['cast', 'Cast'], ['ko', 'Hurt']].map(([k, l]) => `<button class="sb-anim-btn ${ui.anim === k ? 'sel' : ''}" type="button" data-anim="${k}">${l}</button>`).join('')}</div>
        </section>
        <section class="sb-panel">
          <nav class="sb-tabs" id="sb-tabs" aria-label="Sprite parts">${STEPS.map(([k, ico, l, c]) => `<button class="sb-tabbtn" type="button" data-tab="${k}" title="${l}" aria-label="${l}" style="--tabc:${c}"><span aria-hidden="true">${ico}</span><b>${l}</b></button>`).join('')}</nav>
          <div id="sb-tab" class="sb-tab">
            <div class="sb-name"><button class="sb-arrow" id="sb-less" type="button" aria-label="Previous option">◀</button><div aria-live="polite"><small id="sb-where"></small><strong id="sb-label"></strong></div><button class="sb-arrow" id="sb-more" type="button" aria-label="Next option">▶</button></div>
            <div class="sb-strip" id="sb-strip"></div>
            <div id="sb-extras"></div>
          </div>
        </section>
      </div>
      <footer class="sb-foot"><button class="btn" id="sb-prev" type="button"></button><button class="btn primary" id="sb-next" type="button"></button><button class="btn" id="sb-done" type="button"></button></footer>
    </main>`;
    const strip = document.getElementById('sb-strip'), extras = document.getElementById('sb-extras'), cv = document.getElementById('sb-canvas'), g = cv.getContext('2d');
    g.imageSmoothingEnabled = false;
    const bowArrow = window.AVAttackStyle?.projectile('arrow');
    let list = [];
    /** Pictures are drawn as they scroll into view: the fighter as they are now, wearing that option (a weapon on its own). */
    const watcher = new IntersectionObserver(seen => { for (const e of seen) if (e.isIntersecting) { watcher.unobserve(e.target); picture(e.target); } }, { root: strip, rootMargin: '120px' });
    async function picture(btn) {
      const [part, , , , box] = STEPS[ui.step], look = wear(L, part, list[+btn.dataset.i]);
      const c = await CU.still(part === 'weapon' ? look : { ...look, weapon: 'none' }, part === 'weapon' ? 'weapon' : null, part === 'body' || part === 'height').catch(() => null);
      const to = btn.isConnected && btn.querySelector('canvas'); if (!c || !to) return;
      let [x, y, s] = box || [0, 0, 0];
      if (!box) { // fit the picture to the weapon
        const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let l = c.width, r = -1, t = c.height, b = -1;
        for (let i = 3; i < d.length; i += 4) if (d[i]) { const px = (i >> 2) % c.width, py = Math.floor((i >> 2) / c.width); l = Math.min(l, px); r = Math.max(r, px); t = Math.min(t, py); b = Math.max(b, py); }
        if (r < 0) { to.replaceWith(Object.assign(document.createElement('i'), { textContent: '👊' })); return; }
        s = Math.max(r - l, b - t) + 5; x = Math.round((l + r - s) / 2); y = Math.round((t + b - s) / 2);
      }
      const o = to.getContext('2d'); to.width = to.height = s * 4; o.imageSmoothingEnabled = false; o.drawImage(c, x, y, s, s, 0, 0, s * 4, s * 4);
    }
    const repaint = () => strip.querySelectorAll('.sb-thumb').forEach(b => { watcher.unobserve(b); watcher.observe(b); });
    /** Show what is picked: the highlighted picture, its name, and the row that goes with it. */
    function paint() {
      const [part, , name] = STEPS[ui.step], at = chosen(part, list);
      strip.querySelectorAll('.sb-thumb').forEach((b, i) => { b.classList.toggle('sel', i === at); b.setAttribute('aria-pressed', i === at); });
      document.getElementById('sb-label').textContent = list[at].label;
      document.getElementById('sb-where').textContent = `${name} · ${at + 1} of ${list.length}${noteOf(part)}`;
      const row = extras.querySelector('.sb-swatches'), left = row ? row.scrollLeft : 0;
      extras.innerHTML = extrasHtml(part);
      if (extras.querySelector('.sb-swatches')) extras.querySelector('.sb-swatches').scrollLeft = left;
      on('[data-color]', 'click', b => { L.colors[b.dataset.color] = b.dataset.val; rebuild(); paint(); repaint(); keepOn(b); }, extras);
      on('[data-part]', 'click', b => { L.grip = b.dataset.val; rebuild(); paint(); keepOn(b); }, extras);
    }
    // the row is drawn again after a pick; a keyboard player stays on the same button
    const keepOn = b => { if (viaKeys) focusQuietly(extras.querySelector(b.dataset.color ? `[data-color="${b.dataset.color}"][data-val="${b.dataset.val}"]` : `[data-part="grip"][data-val="${b.dataset.val}"]`)); };
    /** Bring the picked picture to the middle of the strip (or into view where the pictures are a grid). */
    function centre(smooth) {
      const b = strip.querySelector('.sel'); if (!b) return;
      strip.scrollTo({ left: b.offsetLeft - (strip.clientWidth - b.offsetWidth) / 2, top: b.offsetTop - (strip.clientHeight - b.offsetHeight) / 2, behavior: smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto' });
    }
    function choose(i) { const [part] = STEPS[ui.step]; if (skinOf(L.head) !== L.colors.skin) ui.skin = L.colors.skin; Object.assign(L, CU.normalize(wear(L, part, list[i]))); rebuild(); paint(); }
    function renderStep() {
      const [part, , , color] = STEPS[ui.step], last = ui.step === STEPS.length - 1;
      ui.seen.add(ui.step); list = choicesOf(part);
      watcher.disconnect();
      strip.innerHTML = list.map((c, i) => `<button class="sb-thumb" type="button" data-i="${i}" ${c.attr}><canvas width="8" height="8" aria-hidden="true"></canvas><span>${esc(c.label)}</span></button>`).join('');
      on('.sb-thumb', 'click', b => choose(+b.dataset.i), strip);
      document.querySelectorAll('#sb-tabs [data-tab]').forEach((b, i) => { b.classList.toggle('sel', i === ui.step); b.classList.toggle('seen', i !== ui.step && ui.seen.has(i)); if (i === ui.step) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
      document.querySelector('.sb-panel').style.setProperty('--tabc', color);
      const prev = document.getElementById('sb-prev'), next = document.getElementById('sb-next'), done = document.getElementById('sb-done');
      prev.disabled = !ui.step; prev.textContent = '←'; prev.setAttribute('aria-label', ui.step ? `Previous part: ${STEPS[ui.step - 1][2]}` : 'Previous part');
      next.hidden = last; if (!last) next.textContent = `Next: ${STEPS[ui.step + 1][2]} →`;
      done.classList.toggle('primary', last); done.textContent = last ? doneLabel : 'Finish ✓';
      paint(); centre(false); repaint();
    }
    function goStep(i) {
      ui.step = Math.max(0, Math.min(STEPS.length - 1, i)); renderStep();
      if (ui.step === STEPS.length - 1) { guardDoubleTap(); if (viaKeys) focusQuietly(document.getElementById('sb-done')); } // Finish takes Next's place
    }
    let timer = null;
    function rebuild() {
      clearTimeout(timer);
      timer = setTimeout(async () => {
        const sign = document.getElementById('sb-busy'); if (!sign) return; // left the builder meanwhile
        const id = ++ui.busy; sign.hidden = false;
        const r = await CU.compose(L, { cls: 'FIGHTER' });
        if (id === ui.busy) { ui.cur = r; ui.t0 = performance.now(); sign.hidden = true; }
      }, 60);
    }
    const shell = document.querySelector('.sprite-builder'), stage = shell.querySelector('.sb-stage');
    /** Full screen and back. The builder stays as it is underneath, so nothing chosen is lost. */
    function zoom(open) {
      if (open === shell.classList.contains('zoomed')) return;
      shell.classList.toggle('zoomed', open);
      guardDoubleTap(); // Back sits where the magnifier and the builder's own Back were
      focusQuietly(document.getElementById(open ? 'sb-unzoom' : 'sb-zoom'));
    }
    /** Where the fighter stands and how large one sprite pixel is: { S, feet }, in canvas pixels. */
    function framing(frame) {
      const full = shell.classList.contains('zoomed'), dpr = Math.min(3, window.devicePixelRatio || 1);
      const w = Math.max(1, Math.round(cv.clientWidth * dpr)), h = Math.max(1, Math.round(cv.clientHeight * dpr));
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; g.imageSmoothingEnabled = false; }
      // whole pixels stay sharp; the wide weapon swings step back so more of the blade is in view
      const floor = Math.min(h * (full ? 0.78 : 0.88), h - (full ? 76 : 58) * dpr); // clear of the animation buttons
      const S = Math.max(1, Math.floor(Math.min(w / (frame > 128 ? 136 : frame > 64 ? 78 : 60), floor / (58 + Math.max(0, ui.cur?.record.rise || 0)))));
      return { S, feet: Math.min(floor, Math.round(Math.max(h * 0.74, h / 2 + S * 29))) }; // in the middle, standing 50 or so pixels tall
    }
    // Godot: an AnimatedSprite2D playing the composed SpriteFrames, with a separate preview arrow on release.
    function frameLoop() {
      if (!document.getElementById('sb-canvas')) return;
      const { S, feet } = framing(ui.cur ? Math.max(...Object.entries(ui.cur.record.clips).map(([k, c]) => [k, c.right.f - ui.cur.record.pad]).map(([k, f]) => (k === ui.anim || f <= 128 ? f : 128))) : 64);
      g.clearRect(0, 0, cv.width, cv.height);
      g.fillStyle = 'rgba(42,15,74,.25)'; g.beginPath(); g.ellipse(cv.width / 2, feet - S * 0.8, S * 17.7, S * 3.5, 0, 0, Math.PI * 2); g.fill();
      if (ui.cur) {
        const clip = ui.cur.record.clips[ui.anim], c = clip.right, t = (performance.now() - ui.t0) / 1000;
        // The final bow frame nocks the next arrow. Hold the empty-bow recovery before replaying the shot.
        const bowShot = ui.anim === 'attack' && ui.cur.record.weapon === 'bow';
        const n = bowShot ? c.n - 1 : c.n;
        const elapsed = t % (n / clip.fps + (clip.loop ? 0 : 0.6));
        const i = Math.min(n - 1, Math.floor(elapsed * clip.fps));
        const x = Math.round(cv.width / 2 - c.f * S / 2), y = Math.round(feet - c.feet * S);
        g.drawImage(ui.cur.canvas, i * c.f, c.y, c.f, c.f, x, y, c.f * S, c.f * S);
        if (bowShot && bowArrow) {
          // The first empty-arrow frame is 9. Launch from the last nocked arrow's position.
          const flight = elapsed - 9 / clip.fps;
          const arrowX = x + 23 * S + flight * 246 * S;
          if (flight >= 0 && arrowX < cv.width) g.drawImage(bowArrow, Math.round(arrowX), Math.round(y + 15 * S), 32 * S, 32 * S);
        }
      }
      requestAnimationFrame(frameLoop);
    }
    on('#sb-tabs [data-tab]', 'click', b => goStep(STEPS.findIndex(([k]) => k === b.dataset.tab)));
    on('#sb-prev', 'click', () => goStep(ui.step - 1));
    on('#sb-next', 'click', () => goStep(ui.step + 1));
    for (const [id, by] of [['#sb-less', -1], ['#sb-more', 1]]) on(id, 'click', () => { choose((chosen(STEPS[ui.step][0], list) + by + list.length) % list.length); centre(true); });
    on('[data-anim]', 'click', b => { ui.anim = b.dataset.anim; ui.t0 = performance.now(); document.querySelectorAll('[data-anim]').forEach(x => x.classList.toggle('sel', x === b)); });
    on('#sb-zoom', 'click', () => zoom(true));
    on('#sb-unzoom', 'click', () => zoom(false));
    stage.addEventListener('click', e => { if (!e.target.closest('button, .sb-anim')) zoom(true); });
    on('#sb-random', 'click', () => { Object.assign(L, CU.randomLook()); rebuild(); renderStep(); });
    on('#back', 'click', onBack);
    on('#sb-done', 'click', () => onDone(CU.normalize(L)));
    renderStep(); rebuild(); requestAnimationFrame(frameLoop);
    arrive('#sb-tabs .sel');
  }

  function previewStrike(scene, element, actor, target, now, options = {}) {
    if (element === 'DRACONIC' && options.comboElements) {
      options.comboElements.forEach((source, i) => previewStrike(scene, source, actor, target, now, { delay: (options.delay || 0) + i * 120, special: i === 1 }));
      return now + (options.delay || 0) + 1200;
    }
    const effect = scene.elFx(element);
    const start = now + (options.delay || 0);
    // The fighter's own weapon plays the attack exactly as in battle (js/attack_styles.js): the bow draws and
    // fires, a mace is hurled, a GUN move draws a pistol, a staff flares as the element's catalyst.
    const type = options.ultimate ? 'ultimate' : options.special ? 'special' : 'basic';
    const W = scene.weaponAttack(actor, target, element, type, start + 250, 900);
    const { melee, hit, projStart } = W;
    if (effect) {
      if (effect.cast) scene.fxSheet((options.ultimate && effect.castUlt) || effect.cast, { mode: 'cast', from: actor, to: target, t0: projStart - 70 });
      // the element's own projectile, unless the weapon itself is the missile (arrow, thrown blade, bullet)
      if (effect.proj && !melee && !W.ownMissile && !W.noElementProj) {
        const count = W.volley || (options.ultimate ? effect.volley || 1 : 1);
        for (let i = 0; i < count; i++) scene.fxSheet(effect.proj, { mode: 'travel', from: actor, to: target, t0: projStart + i * 85, dur: Math.max(140, hit - projStart - i * 85), size: W.volley ? 0.75 : options.ultimate ? 1.15 : 1, origin: W.origin, trail: element === 'GUN' ? null : element, trailColor: W.style && W.style.aura });
      }
      const impact = (options.ultimate && effect.ult) || (options.special && effect.special) || effect.hit;
      if (impact) scene.fxSheet(impact, { at: target, from: actor, t0: hit, align: 'hit', size: options.ultimate ? 1.25 : 1 });
      if (effect.after) scene.fxSheet(effect.after, { mode: 'status', at: target, t0: hit + 260, y: 0.7 });
      if (options.double) scene.fxSheet(effect.hit, { at: target, from: actor, t0: hit + 320, align: 'hit', size: 0.85 });
    } else {
      if (!melee && !W.ownMissile && !W.noElementProj) scene.addFx({ kind: 'proj', key: `fx_${element}`, from: actor, to: target, t0: projStart, dur: Math.max(140, hit - projStart), size: 1.25 });
      scene.addFx({ kind: 'burst', key: `fx_${element}`, at: target, t0: hit, dur: 620, size: 2 });
    }
    // the target reacts as in battle (crushed, frozen, jolted, launched, ... — or an uppercut / shield bash)
    scene.motion.set(target, scene.hitMotion(element, hit, false, W.reaction, target));
    return hit;
  }
  function previewEnhancer(scene, type, actor, target, now) {
    const id = scene.enhFx(type, scene.units.get(actor) && scene.units.get(actor).u.cls);
    if (id && scene.fxSheet(id, { mode: target === actor ? 'status' : 'impact', at: target, from: actor, t0: now + 550, y: target === actor ? 0.75 : undefined, size: 1.1 })) return;
    scene.fxSheet(scene.evFx(target === actor ? 'buff' : 'debuff'), { at: target, t0: now + 550 });
  }

  function createScreen(mode = 'custom', opts = {}) {
    muteChip(true);
    AU.music('create');
    setView(null);
    const st = { look: opts.look || null, mode, step: 'cls', name: '', cls: 'FIGHTER', element: D.STARTER_ELEMENTS.FIGHTER[0], enh: 'ATK', universe: 'Unbound', sprite: 'cls_FIGHTER', fight: 'mixed', finisher: 'auto', aura: '', spriteGroup: 'All', spriteQuery: '', card: null, uf: 'Naruto', q: '', uq: '', presetStage: 'universe' };
    const presets = premadeCards().sort((a, b) => a.t - b.t || cardName(a).localeCompare(cardName(b)));
    const presetUnis = [...new Set(presets.map(c => c.u))].sort((a, b) => D.universeName(a).localeCompare(D.universeName(b)));
    // Search finds a chapter by its shown name or its world. The key is only matched where it is also the shown name (Unbound, Siegelings).
    const uniMatches = query => { const q = query.trim().toLowerCase(); return presetUnis.filter(u => !q || D.universeName(u).toLowerCase().includes(q) || D.universeWorld(u).toLowerCase().includes(q) || (!D.universeWorld(u) && u.toLowerCase().includes(q))); };
    const leave = () => opts.onBack ? opts.onBack() : fighterStartScreen(mode === 'card' ? '#premade-path' : '#create-path');
    // LPC class loadouts (weapon variants) first, then the atlas sprites.
    const lpcKeys = window.AVLpc ? window.AVLpc.allKeys() : [];
    // animated monsters drawn in code (js/custom_sprites.js) join the atlas sprites
    // a look designed in the sprite builder is offered first, as the draft key 'cu_draft'
    if (st.look && window.AVLpcCustom) { st.sprite = 'cu_draft'; window.AVLpcCustom.register('draft', st.look, { cls: st.cls, label: 'Your custom sprite' }).then(() => { if (document.querySelector('.custom-studio')) render(); }); }
    const spriteChoices = (st.look ? ['cu_draft'] : []).concat(lpcKeys).concat(Object.keys(window.AVSprites.frames).filter(k => /^(rec_|npc_|en_|pk_|cd_)/.test(k) || (/^cls_/.test(k) && !lpcKeys.length)), window.AVCustom ? window.AVCustom.MONSTERS : []);
    const spriteGroup = k => k === 'cu_draft' ? 'Classes' : k.startsWith('lpc:') ? 'Classes' : ({ cls: 'Classes', rec: 'Heroes', npc: 'Townsfolk', en: 'Enemies', pk: 'Pokémon', cd: 'Roster', mon: 'Monsters' })[k.split('_')[0]] || 'Other';
    const spriteLabel = k => (window.AVLpc && window.AVLpc.label(k)) || (window.AVCustom && window.AVCustom.label(k)) || k.replace(/^[a-z]+_/, '').replaceAll('_', ' ');
    st.card = presets.find(c => c.n === 'Naruto Uzumaki') || presets[0];
    // No sprite step: the look was settled on the look-choice screen (class sprite, following the class you pick,
    // or the custom sprite from the builder). The Party menu can still switch it later.
    // Combat style (fight / finisher / aura) is not a creation step: a new fighter starts on the defaults (the class
    // and weapon decide) and can change them later from Party → Style. The 'style' branches below stay for that data.
    const studioSteps = [['cls', 'Class'], ['el', 'Element'], ['uni', 'Starting trait']];
    const FINISHERS = STYLE_FINISHERS, AURAS = STYLE_AURAS;
    const fightStyle = () => ({ fight: st.fight, finisher: st.finisher, aura: st.aura || null });
    const mobileTextEntry = () => window.matchMedia('(max-width: 900px) and (pointer: coarse)').matches;
    function openTextEntry(field, renderPage) {
      if (document.querySelector('.text-entry-overlay')) return;
      const kind = field.id;
      const words = D.MENU_PANELS, own = words.typing[kind];
      if (!own) return;
      const title = own.title.replace('{world}', D.universeName(st.uf));
      const startHeight = window.visualViewport?.height || window.innerHeight;
      const scrollY = window.scrollY;
      const oldBody = { position: document.body.style.position, top: document.body.style.top, width: document.body.style.width };
      document.body.classList.add('text-entry-open');
      document.body.style.setProperty('--text-entry-stage-height', `${window.innerHeight}px`);
      document.body.style.position = 'fixed'; document.body.style.top = `-${scrollY}px`; document.body.style.width = '100%';
      const overlay = document.createElement('div'); overlay.className = 'text-entry-overlay'; overlay.setAttribute('role', 'dialog'); overlay.setAttribute('aria-modal', 'true'); overlay.setAttribute('aria-label', title);
      overlay.innerHTML = `<div class="text-entry-panel"><header class="text-entry-head"><div class="text-entry-title"><small>${esc(own.from)}</small><h2>${esc(title)}</h2></div><button type="button" class="text-entry-close" aria-label="Cancel text entry">✕</button></header><div class="text-entry-field"><input id="text-entry-input" type="${kind === 'nm' ? 'text' : 'search'}" autocomplete="off" autocapitalize="${kind === 'nm' ? 'words' : 'off'}" enterkeyhint="done" ${kind === 'nm' ? 'maxlength="24"' : ''} placeholder="${esc(field.placeholder)}" value="${esc(field.value)}" aria-label="${esc(title)}"><button type="button" class="text-entry-clear" aria-label="Clear text" data-word="${esc(words.clear)}"></button></div><div class="text-entry-summary" aria-live="polite"></div><div class="text-entry-results"></div><footer class="text-entry-actions"><button type="button" class="btn ghost" data-text-cancel>${esc(words.cancel)}</button><button type="button" class="btn primary" data-text-done>${esc(own.done)} →</button></footer></div>`;
      document.body.appendChild(overlay);
      const input = overlay.querySelector('#text-entry-input'), results = overlay.querySelector('.text-entry-results'), summary = overlay.querySelector('.text-entry-summary');
      let matches = [], closing = false;
      const worldColors = u => { const [dark, main, glow] = D.universeColors(u); return `--dark:${dark};--main:${main};--glow:${glow}`; };
      const place = () => { const v = window.visualViewport; overlay.style.top = `${v?.offsetTop || 0}px`; overlay.style.left = `${v?.offsetLeft || 0}px`; overlay.style.width = `${v?.width || window.innerWidth}px`; overlay.style.height = `${v?.height || window.innerHeight}px`; };
      const choices = query => {
        const q = query.trim().toLowerCase();
        if (kind === 'q') { const found = presets.filter(c => c.u === st.uf && (!q || cardName(c).toLowerCase().includes(q))); return { total: found.length, items: found.slice(0, 100).map(c => ({ key: c.n, world: c.u, label: cardName(c), detail: `Tier ${c.t} · ${c.c} · ${E.cardElement(c)}`, icon: pxIcon(spriteForUnit({ name: c.n, card: c.n, universe: c.u, cls: c.c }), 44) })) }; }
        if (kind === 'universe-query') { const found = uniMatches(q); return { total: found.length, items: found.slice(0, 100).map(u => ({ key: u, world: u, label: D.universeName(u), detail: `${presets.filter(c => c.u === u).length} fighters`, icon: pxIcon(uniSprite(u), 44) })) }; }
        if (kind === 'sprite-query') { const found = spriteChoices.filter(k => (st.spriteGroup === 'All' || spriteGroup(k) === st.spriteGroup) && (!q || spriteLabel(k).toLowerCase().includes(q))); return { total: found.length, items: found.slice(0, 100).map(k => ({ key: k, label: spriteLabel(k), detail: spriteGroup(k), icon: pxIcon(k, 44) })) }; }
        return { total: 0, items: [] };
      };
      const update = () => {
        const value = input.value;
        overlay.querySelector('.text-entry-clear').hidden = !value;
        if (kind === 'nm') { summary.textContent = words.letters.replace('{n}', value.length).replace('{max}', 24); results.innerHTML = `<div class="text-entry-name-preview"><span class="text-entry-result-icon">${pxIcon(st.sprite, 64)}</span><span><small>${esc(words.yours)}</small><strong>${esc(value.trim() || words.yours)}</strong></span></div>`; return; }
        const found = choices(value); matches = found.items;
        summary.textContent = words.found.replace('{n}', found.total).replace('{what}', found.total === 1 ? own.one : own.many) + (found.total ? ` · ${words.pick}` : '');
        results.innerHTML = matches.length ? matches.map((item, i) => `<button type="button" class="text-entry-result" data-text-pick="${i}"${item.world ? ` style="${worldColors(item.world)}"` : ''}><span class="text-entry-result-icon">${item.icon}</span><span class="text-entry-result-copy"><strong>${esc(item.label)}</strong><small>${esc(item.detail)}</small></span><span class="text-entry-result-arrow">›</span></button>`).join('') : `<p class="text-entry-empty">${esc(words.none)}</p>`;
      };
      const finish = (commit, picked) => {
        if (closing) return; closing = true; input.blur();
        const complete = () => {
          window.visualViewport?.removeEventListener('resize', onViewport); window.visualViewport?.removeEventListener('resize', place); window.visualViewport?.removeEventListener('scroll', place); window.removeEventListener('resize', place); clearTimeout(fallback);
          overlay.remove(); document.body.classList.remove('text-entry-open'); document.body.style.removeProperty('--text-entry-stage-height');
          document.body.style.position = oldBody.position; document.body.style.top = oldBody.top; document.body.style.width = oldBody.width;
          window.scrollTo(0, scrollY);
          if (!commit) return;
          const value = input.value;
          if (kind === 'nm') st.name = value;
          else if (kind === 'q') { st.q = value; if (picked) st.card = presets.find(c => c.u === st.uf && c.n === picked) || st.card; }
          else if (kind === 'universe-query') { st.uq = value; if (picked) { st.uf = picked; st.card = presets.find(c => c.u === picked); st.q = ''; st.presetStage = 'fighter'; } }
          else if (kind === 'sprite-query') { st.spriteQuery = value; if (picked) st.sprite = picked; }
          renderPage();
          if (kind === 'universe-query' && picked) arrive('#choice-next');
        };
        let done = false;
        const once = () => { if (done) return; done = true; complete(); };
        const onViewport = () => { place(); if ((window.visualViewport?.height || window.innerHeight) >= startHeight - 40) once(); };
        window.visualViewport?.addEventListener('resize', onViewport);
        const fallback = setTimeout(once, 450);
        onViewport();
      };
      overlay.querySelector('.text-entry-close').addEventListener('click', () => finish(false));
      overlay.querySelector('[data-text-cancel]').addEventListener('click', () => finish(false));
      overlay.querySelector('[data-text-done]').addEventListener('click', () => finish(true));
      overlay.querySelector('.text-entry-clear').addEventListener('click', () => { input.value = ''; update(); input.focus({ preventScroll: true }); });
      results.addEventListener('click', e => { const button = e.target.closest('[data-text-pick]'); if (button) finish(true, matches[+button.dataset.textPick]?.key); });
      input.addEventListener('input', update);
      input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); finish(true); } else if (e.key === 'Escape') { e.preventDefault(); finish(false); } });
      window.visualViewport?.addEventListener('resize', place); window.visualViewport?.addEventListener('scroll', place); window.addEventListener('resize', place);
      place(); update(); input.focus({ preventScroll: true }); input.select();
    }
    function bindMobileTextFields(renderPage) {
      if (!mobileTextEntry()) return;
      for (const field of $app.querySelectorAll('#nm, #q, #universe-query, #sprite-query')) {
        field.readOnly = true; field.setAttribute('aria-haspopup', 'dialog');
        field.addEventListener('pointerdown', e => e.preventDefault());
        field.addEventListener('click', e => { e.preventDefault(); openTextEntry(field, renderPage); });
        field.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openTextEntry(field, renderPage); } });
      }
    }
    function studioOptions() {
      if (st.step === 'cls') return Object.keys(CLASSES);
      if (st.step === 'el') return D.STARTER_ELEMENTS[st.cls];
      if (st.step === 'enh') return allowedEnh(st.cls);
      if (st.step === 'uni') return ['Unbound'];
      if (st.step === 'style') return Object.keys(FIGHT_STYLES);
      return spriteChoices.filter(k => (st.spriteGroup === 'All' || spriteGroup(k) === st.spriteGroup) && (!st.spriteQuery || spriteLabel(k).toLowerCase().includes(st.spriteQuery.toLowerCase())));
    }
    function studioValue() { return ({ cls: st.cls, el: st.element, enh: st.enh, uni: st.universe, sprite: st.sprite, style: st.fight })[st.step]; }
    function studioLabel(key) { return st.step === 'sprite' ? spriteLabel(key) : st.step === 'style' ? FIGHT_STYLES[key][1] : key; }
    function studioIcon(key) {
      if (st.step === 'cls') return CLASSES[key].emoji;
      if (st.step === 'el') return ELEMENTS[key].emoji;
      if (st.step === 'enh') return ENHANCERS[key].emoji;
      if (st.step === 'sprite') return pxIcon(key, 38);
      if (st.step === 'style') return FIGHT_STYLES[key][0];
      return '✴️';
    }
    function studioInfo(key) {
      if (st.step === 'cls') return { name: CLASS_PREVIEW[key], desc: CLASSES[key].desc, color: '#ffcf4a' };
      if (st.step === 'el') return { name: E.classMoveName(st.cls, 'basic', key) || D.MOVE_NAMES[key]?.[1]?.[0] || `${key} Strike`, desc: ELEMENTS[key].desc, color: ELEMENTS[key].color };
      if (st.step === 'enh') return { name: D.CLASS_ENHANCER_NAMES?.[st.cls]?.[key] || D.ENHANCER_NAMES[key]?.[0] || key, desc: `${ENHANCERS[key].desc} ${masteredEnh(st.cls, key) ? `★ Mastered by ${st.cls}s.` : `Starting enhancer for ${st.cls}s.`} Learn more enhancers by travelling, questing and in stories, then use one ${D.ENHANCER_MASTERY} times with this class to unlock it here forever.`, color: ['enemy', 'any'].includes(ENHANCERS[key].target) ? '#ff779e' : '#69e3be' };
      if (st.step === 'uni') { const t = traitOf(key); return { name: t?.name || `${key} attunement`, desc: t?.desc || 'This universe has no unique battle trait.', color: '#c58cff' }; }
      if (st.step === 'style') return { name: `${FIGHT_STYLES[key][1]} · ${ELEMENTS[st.element].emoji} ${st.element}`, desc: `${FIGHT_STYLES[key][2](st.cls)} Ultimate finisher and aura colour are below. Specials with a signature weapon + element pairing play their own combo.`, color: st.aura || ELEMENTS[st.element].color };
      return { name: spriteLabel(key), desc: 'This is how your fighter will appear in the world and in battle.', color: ELEMENTS[st.element].color };
    }
    function chooseStarterClass(cls) {
      if (st.sprite === 'cls_' + st.cls || st.sprite.startsWith('lpc:' + st.cls + '_')) st.sprite = 'cls_' + cls;
      st.cls = cls;
      const starters = D.STARTER_ELEMENTS[cls];
      if (!starters.includes(st.element)) st.element = starters[0];
    }
    function chooseStudio(delta) {
      const options = studioOptions(); if (!options.length) return;
      const index = Math.max(0, options.indexOf(studioValue()));
      const next = options[(index + delta + options.length) % options.length];
      if (st.step === 'cls') chooseStarterClass(next);
      else if (st.step === 'el') st.element = next;
      else if (st.step === 'enh') st.enh = next;
      else if (st.step === 'style') st.fight = next;
      else st.sprite = next;
      keepingFocus(renderCustom);
    }
    function mountStudioPreview(info) {
      const canvas = document.getElementById('studio-arena');
      if (!canvas || !R.Battle3D?.supported()) return;
      // cls: the class decides which elements the fighter imbues into the weapon and which it casts (js/attack_styles.js)
      const hero = { uid: 'studio-hero', side: 'party', cls: st.cls, fightStyle: fightStyle(), name: st.name.trim() || 'Your fighter', hp: 2100, maxHp: 2100, stamina: 100, spd: CLASSES[st.cls].spd, dead: false, barrier: 0, shield: 0, parry: 0 };
      const foe = { uid: 'studio-foe', side: 'enemy', name: 'Training Dummy', hp: 1800, maxHp: 1800, stamina: 100, spd: 40, dead: false, barrier: 0, shield: 0, parry: 0 };
      const summon = st.step === 'cls' && st.cls === 'SUMMONER' ? { uid: 'studio-summon', side: 'party', name: 'Summon', hp: 900, maxHp: 900, stamina: 100, spd: 55, dead: false, barrier: 0, shield: 0, parry: 0 } : null;
      const battle = { units: summon ? [hero, summon, foe] : [hero, foe], events: [], anims: [], current: null, over: false };
      try {
        const scene = new R.Battle3D(canvas, battle, { biome: 'outskirts', preview: true, spriteFor: u => u === summon ? 'en_Moss Sprite' : u.side === 'party' ? st.sprite : 'en_Hill Bandit' });
        if (summon) {
          const summonView = scene.units.get(summon.uid);
          summonView.home.set(-1.3, 0, -1.8);
          summonView.g.position.copy(summonView.home);
        }
        const V3 = window.THREE.Vector3;
        const actionCaption = document.getElementById('studio-preview-action');
        const points = document.getElementById('studio-preview-points');
        const delayed = new Set();
        const later = (ms, fn) => { const timer = setTimeout(() => { delayed.delete(timer); if (!scene._dead) fn(); }, ms); delayed.add(timer); };
        const caption = value => { if (actionCaption?.isConnected) actionCaption.textContent = value; };
        scene.shots.length = 0; scene.shot = null;
        scene.play({ name: 'orbit', dur: Infinity, startAngle: Math.PI / 2, fn: (_, elapsed) => {
          const angle = Math.PI / 2 + elapsed * 0.00024;
          return { pos: new V3(Math.cos(angle) * 11.2, 5.1, Math.sin(angle) * 11.2), look: new V3(0, 0.9, 0), fov: 38, pullback: 1 };
        } });
        const action = () => {
          if (scene._dead) return;
          const now = performance.now(), key = studioValue(), target = st.step === 'enh' && !['enemy', 'any'].includes(ENHANCERS[key].target) ? 'studio-hero' : 'studio-foe';
          caption(info.name);
          if (points) { points.hidden = key !== 'TACTICIAN' || st.step !== 'cls'; points.textContent = `0 / ${D.TACTICIAN_STRATEGY.max} STRATEGY`; }
          hero.parry = st.step === 'cls' && key === 'FIGHTER' ? 1 : 0;
          hero.barrier = st.step === 'cls' && key === 'RANGER' ? 1 : 0;
          hero.shield = st.step === 'cls' && key === 'TANK' ? 450 : 0;
          const ring = (at, color, delay = 200) => scene.addFx({ kind: 'ring', at, color, t0: now + delay, dur: 850 });
          const pulse = (at, color, delay = 0, event = 'focus') => { ring(at, color, delay + 200); scene.fxSheet(scene.evFx(event), { at, t0: now + delay + 220 }); };
          const strike = (element, double = false, delay = 0, actor = hero.uid) => {
            previewStrike(scene, element, actor, foe.uid, now, { delay, double, ultimate: double });
          };
          const dummyAttack = (delay, result, defended = true) => later(delay, () => {
            const hit = performance.now() + 760;
            scene.motion.set(foe.uid, { kind: 'dash', t0: performance.now(), dur: 960, to: hero.uid });
            scene.motion.set(hero.uid, { kind: defended ? 'guard' : 'hit', t0: hit - 100, dur: 600 });
            scene.fxSheet(scene.evFx(defended ? hero.parry ? 'parry' : hero.barrier ? 'barrier' : 'block' : 'crit'), { at: hero.uid, t0: hit });
            scene.pops.push({ uid: hero.uid, text: result, color: defended ? '#8beaff' : '#ff8f8f', big: false, n: 0, t0: hit, dur: 1100 });
            caption('Training Dummy attacks → ' + result);
          });
          if (st.step === 'cls') {
            if (['FIGHTER', 'RANGER', 'TANK'].includes(key)) {
              dummyAttack(260, { FIGHTER: 'PARRY', RANGER: 'NULLIFIED', TANK: 'ABSORBED' }[key]);
              if (key === 'FIGHTER') later(1320, () => { scene.fxSheet(scene.evFx('parry'), { at: foe.uid, t0: performance.now() }); scene.pops.push({ uid: foe.uid, text: 'REFLECT', color: '#e1a1ff', big: false, n: 0, t0: performance.now(), dur: 950 }); caption('Parry reflects the strike'); });
              return;
            }
            if (key === 'TACTICIAN') {
              dummyAttack(180, 'BLOCK');
              later(1150, () => { caption('Spend the last of your stamina on Block'); });
              ring(hero.uid, '#ffcf4a', 1550);
              later(1550, () => {
                points.textContent = `1 / ${D.TACTICIAN_STRATEGY.max} STRATEGY`;
                Object.assign(hero, E.strategyProtection(1), { strategy: 1 });
                scene.fxSheet(scene.evFx('shield'), { at: hero.uid, t0: performance.now() });
                caption('Focus → Point 1: Shield · Barrier · Parry');
              });
              return;
            }
            if (key === 'HEALER') { dummyAttack(240, 'DAMAGE STORED', false); pulse(hero.uid, '#6cf0a5', 1450, 'heal'); later(1450, () => { scene.pops.push({ uid: hero.uid, text: '+HP', color: '#6cf0a5', big: false, n: 0, t0: performance.now() + 300, dur: 1100 }); caption('Focus restores stored damage'); }); return; }
            if (key === 'SWORDSMAN' || key === 'MONSTROSITY') {
              pulse(hero.uid, '#ffd36b', 0, 'resolve'); caption('Resolve activates');
              strike(key === 'SWORDSMAN' ? 'SWORD' : 'PHYSICAL', key === 'MONSTROSITY', 950);
              later(1900, () => caption(key === 'SWORDSMAN' ? 'Guaranteed Critical Strike' : 'Double Strike · hit 1 + hit 2'));
              const impact = now + 2210;
              scene.pops.push({ uid: foe.uid, text: key === 'SWORDSMAN' ? 'CRITICAL!' : 'HIT 1', color: '#ffcf4a', big: true, n: 0, t0: impact, dur: 1200 });
              if (key === 'SWORDSMAN') scene.addFx({ kind: 'flash', t0: impact, dur: 170 });
              else scene.pops.push({ uid: foe.uid, text: 'HIT 2', color: '#ffcf4a', big: true, n: 1, t0: impact + 320, dur: 1200 });
              return;
            }
            if (key === 'SUMMONER' && summon) { pulse(summon.uid, '#c48bff', 0, 'summon'); caption('Summon enters battle'); strike(st.element || 'ENERGY', false, 600, summon.uid); later(1250, () => caption('Summon attacks the dummy')); return; }
            if (key === 'MAGE') pulse(hero.uid, ELEMENTS[st.element].color);
            // the Assassin shows its Sneak Attack as a Bleed dagger strike: it teleports behind the target (shadowstep)
            strike(key === 'ASSASSIN' ? 'BLEED' : st.element);
          } else if (st.step === 'el') {
            // Show the element's full kit: basic hit, special, then the ultimate effect.
            // the class's signature names where it has one for this element (D.CLASS_MOVE_NAMES), else the element's
            const moves = D.MOVE_NAMES[key] || [], sig = slot => E.classMoveName(st.cls, slot, key);
            previewStrike(scene, key, hero.uid, foe.uid, now, {});
            caption(`Basic · ${sig('basic') || moves[0]?.[0] || key + ' Strike'}`);
            later(1700, () => { previewStrike(scene, key, hero.uid, foe.uid, performance.now(), { special: true }); caption(`Special · ${sig('special') || moves[1]?.[0] || info.name}`); });
            later(3400, () => { previewStrike(scene, key, hero.uid, foe.uid, performance.now(), { ultimate: true }); caption(`Ultimate · ${sig('ultimate') || moves[2]?.[0] || key + ' Ultimate'}`); });
          }
          else if (st.step === 'enh') {
            scene.motion.set(hero.uid, { kind: 'cast', t0: now + 250, dur: 700, to: target });
            previewEnhancer(scene, key, hero.uid, target, now);
            if (target === hero.uid) { ring(hero.uid, info.color); if (['HLT', 'CREATION'].includes(key)) scene.pops.push({ uid: hero.uid, text: '+HP', color: '#6cf0a5', big: false, n: 0, t0: now + 650, dur: 1100 }); }
            else { scene.motion.set(foe.uid, { kind: 'hit', t0: now + 1150, dur: 390 }); ring(foe.uid, info.color, 550); }
          } else if (st.step === 'uni') {
            strike(st.element);
            caption('Basic attack · 0 ST');
          } else if (st.step === 'style') {
            const moves = D.MOVE_NAMES[st.element] || [];
            previewStrike(scene, st.element, hero.uid, foe.uid, now, {});
            caption(`Basic · ${moves[0]?.[0] || st.element + ' Strike'}`);
            later(1900, () => { previewStrike(scene, st.element, hero.uid, foe.uid, performance.now(), { special: true }); caption(`Special · ${moves[1]?.[0] || info.name}`); });
            later(3900, () => { previewStrike(scene, st.element, hero.uid, foe.uid, performance.now(), { ultimate: true }); caption(`Ultimate · ${moves[2]?.[0] || st.element + ' Ultimate'}`); });
          } else strike(st.element);
        };
        action();
        const timer = setInterval(action, st.step === 'cls' ? 5500 : st.step === 'el' ? 5600 : st.step === 'style' ? 6200 : 4300);
        setView({ destroy() { clearInterval(timer); for (const pending of delayed) clearTimeout(pending); scene.destroy(); } });
      } catch (e) { console.warn('Studio battle preview unavailable', e); canvas.parentElement.classList.add('studio-preview-fallback'); canvas.parentElement.insertAdjacentHTML('beforeend', pxIcon(st.sprite, 128)); }
    }
    function renderCustom() {
      setView(null);
      const options = studioOptions();
      if (options.length && !options.includes(studioValue())) {
        if (st.step === 'sprite') st.sprite = options[0];
      }
      const current = studioValue(), index = Math.max(0, options.indexOf(current));
      const info = studioInfo(current), stepIndex = studioSteps.findIndex(([key]) => key === st.step);
      const prev = options.length ? options[(index - 1 + options.length) % options.length] : null;
      const next = options.length ? options[(index + 1) % options.length] : null;
      $app.innerHTML = `<main class="create setup-shell custom-studio" data-stage="${st.step}" style="--studio-accent:${info.color}">
        <header class="create-head studio-head"><button class="btn ghost" id="back">← Back</button><div class="create-title"><small>ANIME VS+ / CHARACTER STUDIO</small><h1>Create Your Vs Fighter</h1></div></header>
        <div class="studio-progress"><span>STEP ${stepIndex + 1} OF ${studioSteps.length}</span><div class="studio-progress-track">${studioSteps.map(([key, label], i) => `<span class="${i === stepIndex ? 'active' : i < stepIndex ? 'done' : ''}" title="${label}"></span>`).join('')}</div><strong>${studioSteps[stepIndex][1]}</strong></div>
        <section class="studio-preview" aria-label="3D battle preview"><div class="studio-arena"><canvas class="arena" id="studio-arena"></canvas></div><div class="studio-preview-badge">${esc(D.STUDIO_EASE.studio)}</div><div class="studio-preview-points" id="studio-preview-points" hidden></div><div class="studio-preview-action" id="studio-preview-action">${esc(info.name)}</div></section>
        <div class="studio-namebar"><button type="button" class="studio-icon-btn guide-btn" data-open-guide="${VS_TABS.some(([k]) => k === st.step) ? st.step : 'start'}" aria-label="Open the Vs Guide" title="Vs Guide">📘</button><button type="button" class="studio-icon-btn studio-sound" id="studio-sound"></button><input class="name-input" id="nm" maxlength="24" placeholder="Name your fighter" value="${esc(st.name)}" aria-label="Fighter name"></div>
        <section class="studio-detail"><div class="studio-detail-title"><span>${studioIcon(current)}</span><div><small>${studioSteps[stepIndex][1]}${options.length > 1 ? ` · ${index + 1} / ${options.length}` : ''}</small><h2>${esc(studioLabel(current))}</h2></div><button class="studio-more" id="studio-more">${esc(D.MENU_PANELS.details.open)}</button></div><p>${esc(info.desc)}</p></section>
        ${st.step === 'uni' ? '' : `<section class="studio-select" aria-label="Choose ${studioSteps[stepIndex][1].toLowerCase()}">
          ${st.step === 'style' ? `<div class="studio-sprite-filters"><select id="style-finisher" aria-label="Ultimate finisher">${FINISHERS.map(([v, l]) => `<option value="${v}" ${st.finisher === v ? 'selected' : ''}>Finisher: ${l}</option>`).join('')}</select><select id="style-aura" aria-label="Aura colour">${AURAS.map(([v, l]) => `<option value="${v}" ${st.aura === v ? 'selected' : ''}>Aura: ${l}</option>`).join('')}</select></div>` : ''}
          ${st.step === 'sprite' ? `<div class="studio-sprite-filters"><select id="sprite-group" aria-label="Sprite category">${['All', 'Classes', 'Heroes', 'Townsfolk', 'Enemies', 'Monsters', 'Pokémon'].map(g => `<option ${st.spriteGroup === g ? 'selected' : ''}>${g}</option>`).join('')}</select><input id="sprite-query" type="search" placeholder="Find a sprite" value="${esc(st.spriteQuery)}" aria-label="Search sprites"></div>` : ''}
          <div class="studio-carousel"><button class="studio-arrow" id="choice-prev" aria-label="Previous ${studioSteps[stepIndex][1]}">‹</button><span class="studio-adjacent">${prev ? esc(studioLabel(prev)) : ''}</span><div class="studio-current">${studioIcon(current)} <b>${esc(studioLabel(current))}</b></div><span class="studio-adjacent">${next ? esc(studioLabel(next)) : ''}</span><button class="studio-arrow" id="choice-next" aria-label="Next ${studioSteps[stepIndex][1]}">›</button></div>
        </section>`}
        <footer class="studio-footer ${stepIndex === studioSteps.length - 1 ? 'studio-final' : ''}"><button class="btn ghost" id="step-prev" aria-label="Previous" ${stepIndex === 0 ? 'disabled' : ''}>←<span class="step-word">&nbsp;Previous</span></button><span class="spacer"></span>${stepIndex < studioSteps.length - 1 ? `<button class="btn primary" id="step-next">Next: ${studioSteps[stepIndex + 1][1]}&nbsp;→</button>` : lastStepButtons()}</footer>
      </main>`;
      mountStudioPreview(info);
      // The studio carries its own sound button beside the name box, so the floating mute chip stays hidden here.
      muteChip(false);
      const sound = document.getElementById('studio-sound'); paintMuteChip(sound);
      sound.addEventListener('click', () => { AU.toggleMute(); paintMuteChip(sound); });
      const nm = document.getElementById('nm'); nm.addEventListener('input', () => { st.name = nm.value; });
      on('#studio-more', 'click', b => {
        const progression = st.step === 'cls' ? classProgression(current) : '';
        const close = `<button class="btn primary" id="close-studio-detail">${esc(D.MENU_PANELS.details.close)}</button>`;
        const show = (html, first) => {
          menuPanel(html, b, first);
          $modal.querySelector('.modal').classList.add('studio-guide-modal');
          on('#close-studio-detail', 'click', closeModal, $modal);
          // A subclass card (or a tab on the subclass page) opens that subclass's own page.
          $modal.querySelectorAll('[data-subclass]').forEach(card => {
            const open = () => showSubclass(card.dataset.subclass);
            card.addEventListener('click', open);
            card.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
          });
        };
        const showClass = () => show(`<h2>${esc(studioLabel(current))}</h2><p class="class-profile-description">${esc(info.desc)}</p>${progression}<div class="studio-modal-footer">${close}</div>`, '#close-studio-detail');
        const showSubclass = element => {
          show(`${subclassPage(current, element)}<div class="studio-modal-footer"><button class="btn" id="subclass-back">← ${esc(D.MENU_PANELS.subclass.back)}</button>${close}</div>`, '#subclass-back');
          on('#subclass-back', 'click', showClass, $modal);
        };
        showClass();
      });
      on('#choice-prev', 'click', () => chooseStudio(-1)); on('#choice-next', 'click', () => chooseStudio(1));
      const carousel = document.querySelector('.studio-carousel'); let touchX = null;
      carousel?.addEventListener('touchstart', e => { touchX = e.touches[0].clientX; }, { passive: true });
      carousel?.addEventListener('touchend', e => { if (touchX != null && Math.abs(e.changedTouches[0].clientX - touchX) > 35) chooseStudio(e.changedTouches[0].clientX < touchX ? 1 : -1); touchX = null; }, { passive: true });
      on('#step-prev', 'click', () => { st.step = studioSteps[stepIndex - 1][0]; keepingFocus(renderCustom); });
      on('#step-next', 'click', () => { st.step = studioSteps[stepIndex + 1][0]; keepingFocus(renderCustom); });
      on('#back', 'click', leave);
      on('#go', 'click', b => begin(false, b)); on('#tutorial', 'click', b => begin(true, b));
      on('#sprite-group', 'change', b => { st.spriteGroup = b.value; renderCustom(); });
      on('#style-finisher', 'change', b => { st.finisher = b.value; renderCustom(); });
      on('#style-aura', 'change', b => { st.aura = b.value; renderCustom(); });
      const sq = document.getElementById('sprite-query');
      if (sq) sq.addEventListener('input', () => { st.spriteQuery = sq.value; renderCustom(); const next = document.getElementById('sprite-query'); next.focus(); next.setSelectionRange(next.value.length, next.value.length); });
      bindMobileTextFields(renderCustom);
    }
    /** Tutorial or straight in. Somebody without a save has never played here, so the pink button is the tutorial. */
    function lastStepButtons(off = false) {
      const fresh = !load(), no = off ? ' disabled' : '';
      return `<button class="btn${fresh ? ' primary' : ''}" id="tutorial"${no}>Play Tutorial</button><button class="btn${fresh ? '' : ' primary'} xsound" id="go"${no}>Enter The World →</button>`;
    }
    /** Into the world, or the lesson first. With a save, ask before it is replaced. */
    function begin(tutorial, opener) {
      if (!load()) return start(tutorial);
      const ask = D.MENU_PANELS.newGame;
      AU.sfx('click');
      menuPanel(`<div class="quit-confirm"><h2>${esc(ask.title)}</h2><p>${esc(ask.text)}</p>
        <div class="row"><button class="btn" id="newgame-stay">${esc(ask.stay)}</button><span class="spacer"></span><button class="btn primary xsound" id="newgame-go">${esc(ask.go)}</button></div></div>`, opener, '#newgame-stay');
      on('#newgame-stay', 'click', closeModal, $modal);
      on('#newgame-go', 'click', () => { closeModal(); start(tutorial); }, $modal);
    }
    function start(tutorial) {
      AU.sfx('start');
      const creature = st.mode === 'card' && onCreature() || null;
      const recruit = st.mode === 'card' && premadeFromRecruits() && !creature ? st.recruit : null;
      const name = st.name.trim() || (creature ? cardName(creature) : recruit ? D.RECRUITS[recruit].name : st.mode === 'card' ? cardName(st.card) : 'Hero');
      const hero = creature ? creatureHero(creature) : recruit ? heroOf(recruit) : st.mode === 'card'
        ? E.charFromCard(st.card, { name, isHero: true, level: D.PREMADE_LEVEL, gear: { ...STARTER_GEAR } })
        : E.createCharacter({ name, cls: st.cls, element: st.element, isHero: true, universe: st.universe, gear: { ...STARTER_GEAR } });
      if (st.mode === 'custom') { hero.sprite = st.sprite === 'cu_draft' ? 'cls_' + hero.cls : st.sprite; hero.fightStyle = fightStyle(); }
      if (st.look) { hero.look = st.look; if (st.sprite === 'cu_draft') hero.spriteMode = 'custom'; }
      if (st.mode === 'card') hero.classTier = D.tierForLevel(hero.level);
      S = newState(hero); S.tutorial = tutorial;
      if (hero.recruitId) S.recruited.push(hero.recruitId); // already with you: nobody stands in their world waiting to be asked, and their partner is not left there alone
      unlockChick(S); save();
      openingDue = true; walking = null;
      if (hero.look) ensureCustomSprite(hero, true);
      if (tutorial) startPractice('world'); else beginAdventure(false);
    }
    function premadeRoster() {
      const query = st.q.trim().toLowerCase();
      return presets.filter(c => c.u === st.uf && (!query || cardName(c).toLowerCase().includes(query)));
    }
    function choosePremade(delta) {
      const list = premadeRoster(); if (!list.length) return;
      const index = Math.max(0, list.indexOf(st.card));
      st.card = list[(index + delta + list.length) % list.length];
      keepingFocus(renderPremade);
    }
    function mountPremadePreview(c, o = {}) {
      const canvas = document.getElementById('premade-arena');
      if (!canvas || !R.Battle3D?.supported()) return;
      const hero = { uid: 'premade-hero', side: 'party', name: o.name || cardName(c), hp: 2100, maxHp: 2100, stamina: 100, spd: c.spd, dead: false, barrier: 0, shield: 0, parry: 0, cls: c.c, strategy: 0, tr: {}, counters: {} };
      const foe = { uid: 'premade-foe', side: 'enemy', name: 'Training Dummy', hp: 1800, maxHp: 1800, stamina: 100, dead: false, barrier: 0, shield: 0, parry: 0, tr: {}, counters: {} };
      const summon = c.c === 'SUMMONER' ? { uid: 'premade-summon', side: 'party', name: 'Summon', hp: 800, maxHp: 800, stamina: 100, dead: false, barrier: 0, shield: 0, parry: 0, tr: {}, counters: {} } : null;
      const battle = { units: summon ? [hero, summon, foe] : [hero, foe], events: [], anims: [], current: null, over: false };
      const sprite = o.sprite || spriteForUnit({ name: c.n, card: c.n, universe: c.u, cls: c.c }), ownElement = o.element || E.cardElement(c);
      try {
        const scene = new R.Battle3D(canvas, battle, { biome: 'outskirts', preview: true, spriteFor: u => u === summon ? 'en_Moss Sprite' : u.side === 'party' ? sprite : 'en_Hill Bandit' });
        if (summon) { const v = scene.units.get(summon.uid); v.home.set(-1.3, 0, -1.8); v.g.position.copy(v.home); }
        const V3 = window.THREE.Vector3;
        scene.shots.length = 0; scene.shot = null;
        scene.play({ name: 'orbit', dur: Infinity, startAngle: Math.PI / 2, fn: (_, elapsed) => { const angle = Math.PI / 2 + elapsed * 0.00022; return { pos: new V3(Math.cos(angle) * 11.5, 5.2, Math.sin(angle) * 11.5), look: new V3(0, 0.9, 0), fov: 38, pullback: 1 }; } });
        const actions = c.m.map((m, i) => ({ kind: 'attack', name: m[0], element: ELEMENTS[m[2]] ? m[2] : 'PHYSICAL', label: ['BASIC', 'SPECIAL', 'ULTIMATE'][i] || 'ATTACK', detail: `${['Basic', 'Special', 'Ultimate'][i] || 'Attack'} · ${ELEMENTS[m[2]] ? m[2] : 'PHYSICAL'} · unlocks Lv ${D.SLOT_UNLOCK[['basic', 'special', 'ultimate'][i]] || 1}` }));
        actions.push({ kind: 'enhancer', name: c.e[0], label: 'ENHANCER', detail: `${D.enhancerTag(c.e[1])} · ${ENHANCERS[c.e[1]]?.desc || 'Enhancer ability'}` });
        actions.push({ kind: 'class', name: c.c, label: 'CLASS', detail: CLASSES[c.c].desc });
        if (traitOf(c.u)) actions.push({ kind: 'trait', name: traitOf(c.u).name, label: o.traitLabel || 'UNIVERSE TRAIT', detail: traitOf(c.u).desc });
        let phase = 0;
        const badge = document.getElementById('premade-preview-phase'), caption = document.getElementById('premade-preview-action'), detail = document.getElementById('premade-current-detail');
        const delayed = new Set();
        const later = (ms, fn) => { const id = setTimeout(() => { delayed.delete(id); if (!scene._dead) fn(); }, ms); delayed.add(id); };
        const strike = (el, now, actor = hero.uid, options = {}) => previewStrike(scene, el, actor, foe.uid, now, options);
        const play = () => {
          if (scene._dead) return;
          const now = performance.now(), a = actions[phase++ % actions.length];
          badge.textContent = `${a.label} · ${phase % actions.length || actions.length} / ${actions.length}`;
          caption.textContent = a.name; if (detail) detail.textContent = a.detail;
          hero.shield = hero.barrier = hero.parry = 0; hero.strategy = 0; hero.resolved = false; hero.frozen = false;
          if (a.kind === 'attack') { strike(a.element, now, hero.uid, { special: a.label === 'SPECIAL', ultimate: a.label === 'ULTIMATE', comboElements: a.element === 'DRACONIC' ? [c.m[0][2], c.m[1][2]] : null }); return; }
          if (a.kind === 'enhancer') {
            const type = ENHANCERS[c.e[1]] || ENHANCERS.ATK;
            scene.motion.set(hero.uid, { kind: 'cast', t0: now + 220, dur: 750, to: ['enemy', 'any'].includes(type.target) ? foe.uid : hero.uid });
            previewEnhancer(scene, c.e[1], hero.uid, ['enemy', 'any'].includes(type.target) ? foe.uid : hero.uid, now);
            return;
          }
          if (a.kind === 'class') {
            if (['FIGHTER', 'RANGER', 'TANK', 'TACTICIAN', 'HEALER'].includes(c.c)) {
              if (c.c === 'FIGHTER') hero.parry = 1;
              if (c.c === 'RANGER') hero.barrier = 1;
              if (c.c === 'TANK') hero.shield = 450;
              scene.motion.set(foe.uid, { kind: 'dash', t0: now + 250, dur: 900, to: hero.uid });
              scene.motion.set(hero.uid, { kind: 'guard', t0: now + 850, dur: 600 });
              scene.fxSheet(scene.evFx(c.c === 'FIGHTER' ? 'parry' : c.c === 'RANGER' ? 'barrier' : 'block'), { at: hero.uid, t0: now + 980 });
              if (c.c === 'TACTICIAN') later(1250, () => { Object.assign(hero, E.strategyProtection(D.tierForLevel(c.level || 1)), { strategy: 1 }); caption.textContent = 'Block into Focus → Shield, Barrier and Parry'; });
              if (c.c === 'HEALER') later(1250, () => { scene.fxSheet(scene.evFx('heal'), { at: hero.uid, t0: performance.now() }); caption.textContent = 'Stored damage becomes healing'; });
            } else if (c.c === 'SUMMONER' && summon) { scene.fxSheet(scene.evFx('summon'), { at: summon.uid, t0: now }); strike('ENERGY', now, summon.uid); }
            else if (['SWORDSMAN', 'MONSTROSITY'].includes(c.c)) { hero.resolved = true; scene.fxSheet(scene.evFx('resolve'), { at: hero.uid, t0: now }); strike(c.c === 'SWORDSMAN' ? 'SWORD' : 'PHYSICAL', now + 350, hero.uid, { double: c.c === 'MONSTROSITY', ultimate: true }); }
            else strike(ownElement, now);
            return;
          }
          scene.fxSheet(scene.traitFx({ universe: c.u }) || scene.evFx(traitOf(c.u)?.resolve ? 'resolve' : traitOf(c.u)?.block ? 'block' : 'focus'), { at: hero.uid, t0: now + 240 });
          if (c.u === 'Naruto' || traitOf(c.u)?.substitute) scene.motion.set(hero.uid, { kind: 'dodge', t0: now + 470, dur: 800 });
          else if (traitOf(c.u)?.block) { scene.motion.set(hero.uid, { kind: 'guard', t0: now + 450, dur: 800 }); hero.shield = 350; }
          else if (traitOf(c.u)?.resolve) hero.resolved = true;
        };
        play();
        const timer = setInterval(play, 3000);
        setView({ destroy() { clearInterval(timer); for (const id of delayed) clearTimeout(id); scene.destroy(); } });
      } catch (e) { console.warn('Premade battle preview unavailable', e); canvas.parentElement.classList.add('studio-preview-fallback'); canvas.parentElement.insertAdjacentHTML('beforeend', pxIcon(sprite, 128)); }
    }
    /** The face of a world on its tile. Late sprites (own drawings) fall back to the first fighter's picture. */
    function uniSprite(u) {
      const key = D.UNIVERSE_SELECT[u]?.sprite;
      if (key && R.has(key)) return key;
      const lead = presets.find(c => c.u === u);
      return spriteForUnit({ name: lead.n, card: lead.n, universe: lead.u, cls: lead.c });
    }
    /** Select A Universe: a wall of worlds. Only the wall scrolls; a tap goes straight to that world's fighters. */
    function renderWall(from) {
      const tile = (u, i) => {
        const n = presets.filter(c => c.u === u).length, more = unfoundCount(u), [dark, main, glow] = D.universeColors(u), name = D.universeName(u);
        return `<button type="button" class="uni-tile arc-press" data-preset-uni="${esc(u)}" aria-label="${esc(name)}, ${n} fighter${n === 1 ? '' : 's'}${more ? `, ${more} to find` : ''}" style="--dark:${dark};--main:${main};--glow:${glow};--i:${Math.min(5, i % 6)}">
          <span class="uni-art">${pxIcon(uniSprite(u), 72)}</span><em class="uni-count">${n}</em><span class="uni-name"><b>${esc(name)}</b>${more ? `<small>${more} to find</small>` : ''}</span></button>`;
      };
      const choose = u => {
        st.wallTop = document.querySelector('.uni-wall')?.scrollTop || 0;
        st.uf = u; st.card = presets.find(c => c.u === u); st.q = ''; st.presetStage = 'fighter'; renderPremade();
        arrive('#choice-next');
      };
      // Godot: a GridContainer in a ScrollContainer, filled from AVData.UNIVERSE_SELECT.
      $app.innerHTML = `<main class="setup-shell premade-universe">
        ${arcHead('Back', 'Select A Universe')}
        <div class="uni-tools"><input id="universe-query" class="arc-input" type="search" placeholder="Search ${presetUnis.length} worlds…" value="${esc(st.uq)}" aria-label="Search worlds" enterkeyhint="go">
          <button type="button" class="arc-icon" data-open-guide="start" aria-label="Vs Guide" title="Vs Guide">📘</button><button type="button" class="arc-icon lucky" id="uni-random" aria-label="Surprise me: a random world" title="Surprise me">🎲</button></div>
        <div class="uni-wall"></div></main>`;
      const wall = document.querySelector('.uni-wall'), query = document.getElementById('universe-query');
      const paint = () => {
        const shown = uniMatches(st.uq);
        wall.innerHTML = shown.length ? `<div class="uni-grid">${shown.map(tile).join('')}</div>`
          : '<div class="uni-none"><p>No world by that name. Try a shorter word.</p><button type="button" class="arc-back" id="uni-clear">Clear</button></div>';
        wall.querySelector('[data-preset-uni]')?.setAttribute('data-first', '');
        on('[data-preset-uni]', 'click', b => choose(b.dataset.presetUni), wall);
        on('#uni-clear', 'click', () => { st.uq = query.value = ''; paint(); if (!query.readOnly) query.focus(); }, wall);
      };
      paint();
      query.addEventListener('input', () => { st.uq = query.value; paint(); });
      query.addEventListener('keydown', e => { const hit = e.key === 'Enter' && !query.readOnly && st.uq.trim() && uniMatches(st.uq)[0]; if (hit) { e.preventDefault(); choose(hit); } }); // or the same Enter would press the button that gets the focus
      on('#uni-random', 'click', () => choose(presetUnis[Math.floor(Math.random() * presetUnis.length)]));
      on('#back', 'click', leave);
      bindMobileTextFields(renderPremade);
      const back = from && `[data-preset-uni="${CSS.escape(from)}"]`, seat = back && wall.querySelector(back);
      if (seat) {
        wall.scrollTop = st.wallTop || 0;
        const r = seat.getBoundingClientRect(), w = wall.getBoundingClientRect(), y = r.top + r.height / 2;
        if (y < w.top || y > w.bottom) seat.scrollIntoView({ block: 'center' }); // reached by the dice or the search
      }
      arrive('[data-first]', seat && back);
    }
    // ---- Select A Premade from the people who can be recruited (AVData.PREMADES.source 'recruits') ----
    // Godot: two scenes filled from AVData.PREMADES, AVData.RECRUITS and the worlds' `dressed` looks; the hero is AVEngine.heroFromRecruit.
    const worldOf = premadeWorld, worldIds = D.premadeWorldIds;
    const TEN = 10; // chips on a page of the hero screen: the 5 x 2 grid (.premade-ten)
    const heroes = {}; // built once each, so the moves on the screen are the moves you start with
    const heroOf = id => heroes[id] || (heroes[id] = E.heroFromRecruit(id, { level: D.PREMADE_LEVEL, gear: { ...STARTER_GEAR } }));
    // A tile's creature cards (AVEngine.premadeCreatures: the ones with an animated sheet), offered after its people. st.group says which group is on.
    const creatureHeroes = {};
    const creatureOf = id => E.premadeCreatures(st.world).find(c => c.id === id) || null;
    const creatureHero = c => creatureHeroes[c.id] || (creatureHeroes[c.id] = E.heroFromCard(c, { gear: { ...STARTER_GEAR } }));
    const creatureFace = c => spriteForUnit({ name: c.n, card: c.n, universe: c.u, cls: c.c });
    const onCreature = () => premadeFromRecruits() && st.group === 'creatures' && creatureOf(st.creature);
    const worldTraits = key => [...new Set(worldIds(key).map(id => E.recruitTrait(id)).filter(Boolean))];
    const equippedMove = (ch, slot) => ch.moves.find(m => m.id === ch.equipped[slot]);
    /** The sprite somebody wears in their world and in battle. Their own clothes are dressed on first use; until then (or if that fails) it is their stand-in, and the page is patched when the clothes are ready. */
    function recruitFace(id) {
      const def = D.RECRUITS[id], d = def.ranger ? dressRanger(id) : fiveClothes(worldOf(def.world), def.name);
      if (d && !d.key && !(d.asked || (d.asked = new Set())).has(st)) {
        d.asked.add(st);
        d.done.then(() => {
          if (!d.key || !document.querySelector('.premade-universe, .premade-studio') || !premadeFromRecruits()) return;
          for (const el of document.querySelectorAll(`[data-face="${CSS.escape(id)}"]`)) el.innerHTML = pxIcon(d.key, +el.dataset.size);
          if (st.presetStage === 'fighter' && st.recruit === id) { setView(null); mountRecruitPreview(id); }
        });
      }
      return d?.key || (def.sprite && R.has(def.sprite) ? def.sprite : 'cls_' + def.cls);
    }
    const face = (id, size) => `<span class="premade-face" data-face="${esc(id)}" data-size="${size}">${pxIcon(recruitFace(id), size)}</span>`;
    function mountRecruitPreview(id) {
      const ch = heroOf(id), enh = equippedMove(ch, 'enhancer');
      const card = { n: ch.name, u: ch.testTrait || ch.universe, c: ch.cls, spd: E.charStats(ch).spd, level: ch.level,
        m: ['basic', 'special', 'ultimate'].map(slot => equippedMove(ch, slot)).filter(Boolean).map(m => [m.name, m.ap, m.element]), e: [enh?.name || 'Enhancer', enh?.type || 'ATK'] };
      mountPremadePreview(card, { name: ch.name, sprite: recruitFace(id), element: ch.element, traitLabel: 'TRAIT' });
    }
    /** Select A World: the five worlds, each with its two traits, and the sixth with the Rangers (its `line` in place of traits). */
    function renderWorlds(from) {
      const W = D.MENU_PANELS.premadeRecruits;
      const tile = (key, i) => {
        const w = worldOf(key), ids = worldIds(key), count = E.premadeHeroCount(key), traits = w.line ? [w.line] : worldTraits(key), [dark, main, glow] = D.PREMADES.colors[key] || D.universeColors(w.name);
        return `<button type="button" class="uni-tile world-tile arc-press" data-preset-uni="${esc(key)}"${i ? '' : ' data-first'} aria-label="${esc(w.name)}, ${count} heroes. ${w.line ? esc(w.line) : `Traits: ${esc(traits.join(' and '))}`}" style="--dark:${dark};--main:${main};--glow:${glow};--i:${i}">
          <span class="uni-art">${face(ids[0], 72)}${face(ids[1], 72)}</span><em class="uni-count">${count}</em><span class="uni-name"><b>${esc(w.name)}</b><small>${esc(traits.join(' · '))}</small></span></button>`;
      };
      const choose = key => { st.world = key; st.recruit = worldIds(key)[0]; st.group = 'people'; st.creature = null; st.peoplePage = 0; st.presetStage = 'fighter'; renderPremade(); arrive('.ten-chip.on'); };
      $app.innerHTML = `<main class="setup-shell premade-universe premade-worlds">
        ${arcHead('Back', esc(W.worlds), '<button type="button" class="arc-icon lucky" data-open-guide="start" aria-label="Vs Guide" title="Vs Guide">📘</button>')}
        <p class="world-lead">${esc(W.lead.replace('{worlds}', D.PREMADES.worlds.length).replace('{heroes}', E.premadeHeroCount()))}</p>
        <div class="uni-wall"><div class="uni-grid world-grid">${D.PREMADES.worlds.filter(worldOf).map(tile).join('')}</div></div></main>`;
      on('[data-preset-uni]', 'click', b => choose(b.dataset.presetUni));
      on('#back', 'click', leave);
      const back = from && `[data-preset-uni="${CSS.escape(from)}"]`;
      arrive('[data-first]', back && document.querySelector(back) && back);
    }
    /** The two groups of a tile that also offers creatures (AVData.PREMADES.creatures): its people and its creatures, ten chips a page. Nothing for the other tiles. */
    function groupBar() {
      const cfg = D.PREMADES.creatures[st.world], list = E.premadeCreatures(st.world), W = D.MENU_PANELS.premadeRecruits; if (!cfg || !list.length) return '';
      const on = st.group === 'creatures', pages = Math.ceil(list.length / TEN), pg = Math.min(st.tenPage || 0, pages - 1);
      const tab = (key, label, n) => `<button type="button" class="ten-group${(key === 'creatures') === on ? ' on' : ''}" role="tab" aria-selected="${(key === 'creatures') === on}" data-ten-group="${key}">${esc(label)} <em>${n}</em></button>`;
      return `<div class="ten-groups" role="tablist" aria-label="${esc(W.groups)}">${tab('people', cfg.people, worldIds(st.world).length)}${tab('creatures', cfg.heading, list.length)}${on && pages > 1
        ? `<span class="ten-pager"><button type="button" class="ten-page" data-ten-page="-1" aria-label="${esc(W.prev)}"${pg ? '' : ' disabled'}>‹</button><b>${esc(W.page.replace('{n}', pg + 1).replace('{max}', pages))}</b><button type="button" class="ten-page" data-ten-page="1" aria-label="${esc(W.next)}"${pg < pages - 1 ? '' : ' disabled'}>›</button></span>` : ''}</div>`;
    }
    function bindGroups() {
      on('[data-ten-group]', 'click', b => { const to = b.dataset.tenGroup; if (to === (st.group || 'people')) return; const list = E.premadeCreatures(st.world);
        st.group = to; if (to === 'creatures') { if (!creatureOf(st.creature)) st.creature = list[0].id; st.tenPage = Math.floor(list.findIndex(c => c.id === st.creature) / TEN); }
        AU.sfx('click'); keepingFocus(renderPremade); });
      on('[data-ten-page]', 'click', b => { st.tenPage = Math.max(0, (st.tenPage || 0) + +b.dataset.tenPage); AU.sfx('click'); keepingFocus(renderPremade); });
    }
    /** One of a tile's creatures (a card with an animated sheet): the same screen as a person, filled from the card. The hero is AVEngine.heroFromCard. */
    function renderCreature() {
      const W = D.MENU_PANELS.premadeRecruits, T = D.MENU_PANELS.premade, cfg = D.PREMADES.creatures[st.world], list = E.premadeCreatures(st.world), c = creatureOf(st.creature), ch = creatureHero(c), w = worldOf(st.world);
      const trait = traitOf(c.u), index = list.indexOf(c), sprite = creatureFace(c), pages = Math.ceil(list.length / TEN), pg = st.tenPage = Math.min(st.tenPage || 0, pages - 1);
      const slots = ['basic', 'special', 'ultimate', 'enhancer'].map(slot => [slot, equippedMove(ch, slot)]).filter(([, m]) => m);
      const blurb = cfg.about.replace('{rarity}', W.rarity[c.rarity] || '').replace('{element}', ch.element[0] + ch.element.slice(1).toLowerCase());
      $app.innerHTML = `<main class="create setup-shell custom-studio premade-studio premade-recruit premade-creature" style="--studio-accent:${ELEMENTS[ch.element].color}">
        <header class="arc-head"><button type="button" class="arc-back" id="back">← Back</button><div class="arc-title"><h1>${esc(W.hero)}</h1><p class="premade-crumb">${esc(w.name)} · ${esc(D.STUDIO_EASE.premade)}</p></div><button type="button" class="arc-icon lucky" data-open-guide="start" aria-label="Vs Guide" title="Vs Guide">📘</button></header>
        <section class="studio-preview" aria-label="Premade hero battle preview"><div class="studio-arena"><canvas class="arena" id="premade-arena"></canvas></div><div class="studio-preview-badge" id="premade-preview-phase">BASIC · 1 / 6</div><div class="studio-preview-action" id="premade-preview-action">${esc(slots[0][1].name)}</div></section>
        <section class="studio-detail premade-detail"><div class="studio-detail-title"><span>${pxIcon(sprite, 38)}</span><div><small>${index + 1} / ${list.length} · ${esc(cfg.heading)} · LV ${ch.level}</small><h2>${esc(ch.name)}</h2></div><button class="studio-more" id="premade-more">${esc(D.MENU_PANELS.details.open)}</button></div>
          <div class="premade-tags">${clsTag(ch.cls)} ${elTag(ch.element)}${trait ? ` <span class="tag premade-trait-tag" title="${esc(trait.desc)}">✴️ ${esc(trait.name)}</span>` : ''}</div>
          <p id="premade-blurb">${esc(blurb)}</p>
          <div class="premade-moves">${slots.map(([slot, m]) => `<span title="${esc(m.name)}">${esc(T.slots[slot])} · ${esc(m.name)}</span>`).join('')}</div></section>
        <section class="studio-select premade-select" aria-label="${esc(W.pick.replace('{world}', w.name))}">${groupBar()}<div class="premade-ten">${list.slice(pg * TEN, pg * TEN + TEN).map(x => `<button type="button" class="ten-chip${x === c ? ' on' : ''}" id="ten-sg-${esc(x.id)}" data-creature="${esc(x.id)}" aria-pressed="${x === c}" aria-label="${esc(cardName(x))}, ${esc(className(x.c))}">${pxIcon(creatureFace(x), 36)}<small>${esc(cardName(x))}</small></button>`).join('')}${'<span class="ten-chip ten-gap" aria-hidden="true"></span>'.repeat(Math.max(0, TEN - (list.length - pg * TEN)))}</div></section>
        <footer class="studio-footer studio-final">${lastStepButtons()}</footer>
      </main>`;
      mountPremadePreview(c, { name: ch.name, sprite, element: ch.element }); bindGroups();
      on('[data-creature]', 'click', b => { if (b.dataset.creature === st.creature) return; st.creature = b.dataset.creature; AU.sfx('click'); keepingFocus(renderPremade); });
      on('#premade-more', 'click', b => {
        menuPanel(`${premadePage(c, sprite, E.charStats(ch), trait)}<div class="studio-modal-footer"><button class="btn primary" id="close-premade-detail">${esc(D.MENU_PANELS.details.close)}</button></div>`, b, '#close-premade-detail');
        $modal.querySelector('.modal').classList.add('studio-guide-modal'); on('#close-premade-detail', 'click', closeModal);
      });
      on('#back', 'click', () => { st.presetStage = 'universe'; renderPremade(st.world); });
      on('#go', 'click', b => begin(false, b)); on('#tutorial', 'click', b => begin(true, b));
    }
    /** One of a world's ten: the battle preview in their own look, who they are, and the other nine to tap. */
    function renderRecruit() {
      const W = D.MENU_PANELS.premadeRecruits, ids = worldIds(st.world);
      if (!ids.includes(st.recruit)) st.recruit = ids[0];
      const id = st.recruit, def = D.RECRUITS[id], ch = heroOf(id), w = worldOf(st.world), T = traitOf(ch.testTrait), kind = recruitKind(def), index = ids.indexOf(id);
      const slots = ['basic', 'special', 'ultimate', 'enhancer'].map(slot => [slot, equippedMove(ch, slot)]).filter(([, m]) => m);
      // more than ten people on a tile (the thirteen Rangers): the same ten chips a page, with the creatures' pager
      const pages = Math.ceil(ids.length / TEN), pg = st.peoplePage = Math.min(st.peoplePage ?? Math.floor(index / TEN), pages - 1), shown = pages > 1 ? ids.slice(pg * TEN, pg * TEN + TEN) : ids;
      const pager = pages > 1 ? `<div class="ten-groups"><span class="ten-group on ten-label">${esc(st.world === D.PREMADES.unbound.key ? D.PREMADES.unbound.line : w.name)} <em>${ids.length}</em></span><span class="ten-pager"><button type="button" class="ten-page" data-people-page="-1" aria-label="${esc(W.prev)}"${pg ? '' : ' disabled'}>‹</button><b>${esc(W.page.replace('{n}', pg + 1).replace('{max}', pages))}</b><button type="button" class="ten-page" data-people-page="1" aria-label="${esc(W.next)}"${pg < pages - 1 ? '' : ' disabled'}>›</button></span></div>` : groupBar();
      $app.innerHTML = `<main class="create setup-shell custom-studio premade-studio premade-recruit" style="--studio-accent:${ELEMENTS[ch.element].color}">
        <header class="arc-head"><button type="button" class="arc-back" id="back">← Back</button><div class="arc-title"><h1>${esc(W.hero)}</h1><p class="premade-crumb">${esc(w.name)} · ${esc(D.STUDIO_EASE.premade)}</p></div><button type="button" class="arc-icon lucky" data-open-guide="start" aria-label="Vs Guide" title="Vs Guide">📘</button></header>
        <section class="studio-preview" aria-label="Premade hero battle preview"><div class="studio-arena"><canvas class="arena" id="premade-arena"></canvas></div><div class="studio-preview-badge" id="premade-preview-phase">BASIC · 1 / 6</div><div class="studio-preview-action" id="premade-preview-action">${esc(slots[0][1].name)}</div></section>
        <section class="studio-detail premade-detail"><div class="studio-detail-title"><span>${face(id, 38)}</span><div><small>${index + 1} / ${ids.length} · ${esc(w.name)} · LV ${ch.level}</small><h2>${esc(ch.name)}</h2></div><button class="studio-more" id="premade-more">${esc(D.MENU_PANELS.details.open)}</button></div>
          <div class="premade-tags">${clsTag(ch.cls)} ${elTag(ch.element)}${kind ? ` <span class="tag" title="${esc(kind.text)}">${esc(W.kind)}: ${esc(kind.name)}</span>` : ''}${T ? ` <span class="tag premade-trait-tag" title="${esc(T.desc)}">✴️ ${esc(T.name)}</span>` : ''}</div>
          <p id="premade-blurb">${esc(def.blurb)}</p>
          <div class="premade-moves">${slots.map(([slot, m]) => `<span title="${esc(m.name)}">${esc(D.MENU_PANELS.premade.slots[slot])} · ${esc(m.name)}</span>`).join('')}</div></section>
        <section class="studio-select premade-select" aria-label="${esc(W.pick.replace('{world}', w.name))}">${pager}<div class="premade-ten">${shown.map(x => `<button type="button" class="ten-chip${x === id ? ' on' : ''}" id="ten-${esc(x)}" data-recruit="${esc(x)}" aria-pressed="${x === id}" aria-label="${esc(D.RECRUITS[x].name)}, ${esc(className(D.RECRUITS[x].cls))}">${face(x, 36)}<small>${esc(D.RECRUITS[x].name)}</small></button>`).join('')}${pages > 1 ? '<span class="ten-chip ten-gap" aria-hidden="true"></span>'.repeat(TEN - shown.length) : ''}</div></section>
        <footer class="studio-footer studio-final">${lastStepButtons()}</footer>
      </main>`;
      mountRecruitPreview(id); bindGroups();
      on('[data-people-page]', 'click', b => { st.peoplePage = Math.max(0, pg + +b.dataset.peoplePage); AU.sfx('click'); keepingFocus(renderPremade); });
      on('[data-recruit]', 'click', b => { if (b.dataset.recruit === st.recruit) return; st.recruit = b.dataset.recruit; AU.sfx('click'); keepingFocus(renderPremade); });
      on('#premade-more', 'click', b => {
        menuPanel(`${recruitPage(id, ch, recruitFace(id))}<div class="studio-modal-footer"><button class="btn primary" id="close-premade-detail">${esc(D.MENU_PANELS.details.close)}</button></div>`, b, '#close-premade-detail');
        $modal.querySelector('.modal').classList.add('studio-guide-modal'); on('#close-premade-detail', 'click', closeModal);
      });
      on('#back', 'click', () => { st.presetStage = 'universe'; renderPremade(st.world); });
      on('#go', 'click', b => begin(false, b)); on('#tutorial', 'click', b => begin(true, b));
    }
    function renderPremade(from) {
      setView(null);
      if (premadeFromRecruits()) return st.presetStage === 'universe' ? renderWorlds(from) : onCreature() ? renderCreature() : renderRecruit();
      if (st.presetStage === 'universe') return renderWall(from);
      const list = premadeRoster();
      if (!list.includes(st.card) && list.length) st.card = list[0];
      const c = st.card, index = Math.max(0, list.indexOf(c)), prev = list.length ? list[(index - 1 + list.length) % list.length] : null, next = list.length ? list[(index + 1) % list.length] : null;
      const sprite = spriteForUnit({ name: c.n, card: c.n, universe: c.u, cls: c.c });
      const T = traitOf(c.u);
      const sc = E.charStats({ level: 1, cls: c.c, statMul: null, spd: c.spd, ...(() => { const ch = { level: 1 }; E.applyCardTemplate(ch, c); return ch; })() });
      $app.innerHTML = `<main class="create setup-shell custom-studio premade-studio" style="--studio-accent:${ELEMENTS[E.cardElement(c)].color}">
        <header class="arc-head"><button type="button" class="arc-back" id="back">← Back</button><div class="arc-title"><h1>Select A Fighter</h1><p class="premade-crumb">${esc(D.universeName(st.uf))} · ${esc(D.STUDIO_EASE.premade)}</p></div><button type="button" class="arc-icon lucky" data-open-guide="start" aria-label="Vs Guide" title="Vs Guide">📘</button></header>
        <section class="studio-preview" aria-label="Premade fighter battle preview"><div class="studio-arena"><canvas class="arena" id="premade-arena"></canvas></div><div class="studio-preview-badge" id="premade-preview-phase">BASIC · 1 / 6</div><div class="studio-preview-action" id="premade-preview-action">${esc(c.m[0]?.[0] || cardName(c))}</div></section>
        <section class="studio-detail premade-detail"><div class="studio-detail-title"><span>${pxIcon(sprite, 38)}</span><div><small>TIER ${c.t} · ${index + 1} / ${list.length} · ${esc(D.universeName(c.u))}</small><h2>${esc(cardName(c))}</h2></div><button class="studio-more" id="premade-more">${esc(D.MENU_PANELS.details.open)}</button></div><div class="premade-tags">${clsTag(c.c)} ${elTag(E.cardElement(c))} <span class="tag">SPD ${c.spd}</span>${FOUND.has(D.cardKey(c)) ? ' <span class="tag" title="Hidden until you met it in the world">🔎 Found</span>' : ''}</div><p id="premade-current-detail">${esc(c.m[0]?.[0] || CLASSES[c.c].desc)}</p><div class="premade-moves">${c.m.map((m, i) => `<span title="${esc(m[0])}">${['Basic', 'Special', 'Ultimate'][i] || 'Move'} · ${esc(m[0])}</span>`).join('')}<span title="${esc(c.e[0])}">Enhancer · ${esc(c.e[0])}</span></div><div class="premade-trait" title="${esc(T?.desc || '')}">✴️ ${esc(T?.name || c.u)}</div></section>
        <section class="studio-select premade-select" aria-label="Choose a premade fighter"><input id="q" class="name-input" type="search" placeholder="Search ${esc(D.universeName(st.uf))} fighters…" value="${esc(st.q)}" aria-label="Search fighters">${list.length ? `<div class="studio-carousel"><button class="studio-arrow" id="choice-prev" aria-label="Previous fighter">‹</button><span class="studio-adjacent">${esc(prev ? cardName(prev) : '')}</span><div class="studio-current">${pxIcon(sprite, 28)} <b>${esc(cardName(c))}</b></div><span class="studio-adjacent">${esc(next ? cardName(next) : '')}</span><button class="studio-arrow" id="choice-next" aria-label="Next fighter">›</button></div>` : '<p class="premade-empty">No fighters match. Clear the search to browse.</p>'}</section>
        <footer class="studio-footer studio-final">${lastStepButtons(!list.length)}</footer>
      </main>`;
      mountPremadePreview(c);
      on('#choice-prev', 'click', () => choosePremade(-1)); on('#choice-next', 'click', () => choosePremade(1));
      const carousel = document.querySelector('.studio-carousel'); let touchX = null;
      if (carousel) {
        carousel?.addEventListener('touchstart', e => { touchX = e.touches[0].clientX; }, { passive: true });
        carousel?.addEventListener('touchend', e => { if (touchX != null && Math.abs(e.changedTouches[0].clientX - touchX) > 35) choosePremade(e.changedTouches[0].clientX < touchX ? 1 : -1); touchX = null; }, { passive: true });
      }
      on('#premade-more', 'click', b => {
        menuPanel(`${premadePage(c, sprite, sc, T)}<div class="studio-modal-footer"><button class="btn primary" id="close-premade-detail">${esc(D.MENU_PANELS.details.close)}</button></div>`, b, '#close-premade-detail');
        $modal.querySelector('.modal').classList.add('studio-guide-modal'); on('#close-premade-detail', 'click', closeModal);
      });
      const q = document.getElementById('q'); q.addEventListener('input', () => { st.q = q.value; renderPremade(); const next = document.getElementById('q'); next.focus(); next.setSelectionRange(next.value.length, next.value.length); });
      bindMobileTextFields(renderPremade);
      on('#back', 'click', () => { st.presetStage = 'universe'; renderPremade(st.uf); });
      on('#go', 'click', b => begin(false, b)); on('#tutorial', 'click', b => begin(true, b));
    }
    function render() { return st.mode === 'custom' ? renderCustom() : renderPremade(); }
    render();
    if (st.mode === 'custom') arrive(opts.look ? '#step-next' : '#choice-next');
  }


  // ------------------------------------------------------------------
  //  Hub
  // ------------------------------------------------------------------
  const TABS = [['map', '🗺️ Map'], ['party', '👥 Party'], ['bag', '🎒 Bag'], ['quests', '◇ Quests'], ['codex', '📖 Codex']];
  // ---------------- Hub page helpers ----------------
  // Sub-tabs and pages keep every hub screen inside one phone screen instead of a long scroll.
  // UI holds the current sub-tab and page per screen; it is view state only and is not saved.
  const UI = {};
  function subnav(key, items, def, cls = '') {
    const cur = items.some(([k]) => k === UI[key]) ? UI[key] : def;
    UI[key] = cur;
    return { cur, html: `<div class="subnav ${cls}" role="tablist">${items.map(([k, l]) => `<button class="btn chip ${k === cur ? 'sel' : ''}" role="tab" aria-selected="${k === cur}" data-sub="${key}|${k}">${l}</button>`).join('')}</div>` };
  }
  /** Rows of about rowH px that fit below the hub header, sub-tabs and pager. */
  function fitRows(rowH, reserved = 0) {
    return Math.max(3, Math.floor(((window.innerHeight || 800) - 250 - reserved) / rowH));
  }
  // Measured page sizes for lists marked data-fit (see fitPagedList), by list key and window height.
  const FIT = {};
  function paged(key, list, per, fitKey = key) {
    const fit = FIT[fitKey];
    if (fit && fit.h === window.innerHeight) per = fit.per;
    const pages = Math.max(1, Math.ceil(list.length / per));
    const pg = Math.min(Math.max(0, UI[key + ':pg'] || 0), pages - 1);
    UI[key + ':pg'] = pg;
    return {
      items: list.slice(pg * per, pg * per + per), offset: pg * per, per,
      html: pages > 1 ? `<div class="pager"><button class="btn" data-pg="${key}|-1" ${pg ? '' : 'disabled'} aria-label="Previous page">◀</button><span><span class="pg-word">Page </span>${pg + 1} / ${pages}</span><button class="btn" data-pg="${key}|1" ${pg < pages - 1 ? '' : 'disabled'} aria-label="Next page">▶</button></div>` : '',
    };
  }
  /** Fighter picker for hub pages. Up to ROSTER_CHIPS fighters show as name chips in one row; a bigger roster gets a
   *  one-row switcher (◀ current fighter ▶) whose middle opens a grid of everyone, so the thumb bar never grows. */
  const ROSTER_CHIPS = 3;
  function rosterChips(c) {
    if (S.roster.length < 2) return '';
    if (S.roster.length > ROSTER_CHIPS) {
      const n = S.roster.length, i = Math.max(0, S.roster.indexOf(c));
      const prev = S.roster[(i - 1 + n) % n], next = S.roster[(i + 1) % n];
      return `<div class="subnav roster-chips roster-step">
        <button class="btn chip rs-arrow" data-ch="${prev.id}" aria-label="Previous fighter: ${esc(prev.name)}">◀</button>
        <button class="btn chip sel rs-cur" data-roster-pick aria-label="Choose a fighter">${pxIcon(spriteForChar(c), 22, 'vertical-align:-5px;')}<span class="rs-name">${esc(c.name)}</span><span class="rs-meta">${i + 1}/${n} · ${S.party.includes(c.id) ? 'Active' : 'Bench'} ▾</span></button>
        <button class="btn chip rs-arrow" data-ch="${next.id}" aria-label="Next fighter: ${esc(next.name)}">▶</button></div>`;
    }
    return `<div class="subnav roster-chips">${S.roster.map(x => `<button class="btn chip ${x.id === c.id ? 'sel' : ''}" data-ch="${x.id}">${pxIcon(spriteForChar(x), 18, 'vertical-align:-4px;')} ${esc(x.name)}${S.party.includes(x.id) ? '' : ' <span class="muted small">bench</span>'}</button>`).join('')}</div>`;
  }
  /** Grid of every fighter (active first) for the roster switcher. Godot: a PopupPanel with a GridContainer. */
  function rosterPicker() {
    const cur = S.editChar;
    const list = [...S.roster].sort((a, b) => S.party.includes(b.id) - S.party.includes(a.id));
    modal(`<h2>Choose a fighter</h2><div class="roster-grid">${list.map(x => `<button class="btn rg-item ${x.id === cur ? 'sel' : ''} ${S.party.includes(x.id) ? '' : 'bench'}" data-pick="${x.id}">
        ${pxIcon(spriteForChar(x), 40)}<b>${esc(x.name)}</b><small>Lv ${x.level} · ${S.party.includes(x.id) ? '🟢 Active' : 'Bench'}</small></button>`).join('')}</div>
      <div class="row" style="justify-content:flex-end;margin-top:10px"><button class="btn" id="rg-close">Close</button></div>`, m => {
      on('[data-pick]', 'click', b => { S.editChar = b.dataset.pick; closeModal(); hub(S.tab); }, m);
      on('#rg-close', 'click', closeModal, m);
    });
  }
  const tabParts = l => { const i = l.indexOf(' '); return [l.slice(0, i), l.slice(i + 1)]; };

  function hub(tab) {
    // Godot: keep one suspended exploration node for a quick trip through the menu.
    // A preview, battle or other scene replacement still destroys it via setView.
    if (VIEW instanceof window.AVExplore.Explorer && !walking && !VIEW.paused && !VIEW.dialog && !VIEW.switchingView) {
      const world = VIEW;
      world.pause(true, 'hub');
      VIEW = { world, party: S.party.join(','), destroy: () => world.destroy() };
    } else if (!VIEW?.world) setView(null);
    // Older saves and post-battle move rewards may still request the former tab.
    const requested = tab || S.tab;
    if (requested === 'moves' || requested === 'gear') { UI.partyView = requested; tab = 'party'; }
    if (requested === 'map' && S.tab !== 'map') UI.mapReturn = S.tab;
    if (tab && tab !== S.tab) window.scrollTo(0, 0);
    if (tab) S.tab = tab;
    if (S.tab === 'dojo' && !S.inDojo) S.tab = 'party';
    save();
    setTimeout(promptGrowth, 0);
    const tabs = S.inDojo ? [['dojo', '🏯 Dojo'], ...TABS] : TABS;
    const scrollY = document.getElementById('tab')?.scrollTop || 0;
    $app.innerHTML = `
      <div class="hub-shell">
        <div class="topbar hub-top">
          <div class="hub-row">
            <button class="btn primary hub-back" id="back" title="${S.inDojo ? 'Leave Dojo' : 'Back to world'}">◀ <span>${S.inDojo ? 'Leave Dojo' : 'World'}</span></button>
            <h2 class="hub-title">${tabParts(tabs.find(([k]) => k === S.tab)[1])[1]}</h2>
            <span class="gold hub-gold" title="Gold · Gems · Essence">${pxIcon('ui_coin', 18, 'vertical-align:-3px;')} <span data-wallet="gold">${fmt(S.gold)}</span><span class="hub-cur gem">${pxIcon('i_gem', 15, 'vertical-align:-2px;')} <span data-wallet="gems">${fmt(S.ws.gems)}</span></span><span class="hub-cur ess">✨ <span data-wallet="essence">${fmt(S.essence)}</span></span></span>
            <button class="btn hub-quit" id="menu" title="Quit to the title screen">⏏ <span>Quit</span></button>
          </div>
        </div>
        <div class="wrap hub-page" id="tab"></div>
        <nav class="hub-tabs" style="--n:${tabs.length}" role="tablist" aria-label="Menu pages">
          <button class="hub-tab hub-dock-back" data-back title="${S.inDojo ? 'Leave Dojo' : 'Back to world'}"><i aria-hidden="true">◀</i><span>${S.inDojo ? 'Leave' : 'World'}</span></button>
          ${tabs.map(([k, l]) => { const [icon, name] = tabParts(l); return `<button class="hub-tab ${S.tab === k ? 'sel' : ''}" role="tab" aria-selected="${S.tab === k}" data-tab="${k}"><i aria-hidden="true">${icon}</i><span>${name}</span>${k === 'party' && S.moveArms.length ? `<em>${S.moveArms.length}</em>` : ''}</button>`; }).join('')}
        </nav>
      </div>`;
    on('[data-tab]', 'click', b => {
      if (b.dataset.tab === 'party') UI.partyView = 'list';
      hub(b.dataset.tab);
    });
    on('#back, [data-back]', 'click', () => { S.inDojo = false; enterWorld(true); });
    on('#menu', 'click', confirmQuit);
    const t = document.getElementById('tab');
    ({ map: pauseMap, party: partyTab, bag: bagTab, quests: questsTab, dojo: dojoTab, codex: codexTab })[S.tab](t);
    on('[data-sub]', 'click', b => { const [k, v] = b.dataset.sub.split('|'); UI[k] = v; UI[k + ':pg'] = 0; hub(S.tab); }, t);
    on('[data-pg]', 'click', b => { const [k, d] = b.dataset.pg.split('|'); UI[k + ':pg'] = (UI[k + ':pg'] || 0) + Number(d); hub(S.tab); }, t);
    on('[data-roster-pick]', 'click', () => rosterPicker(), t);
    // Thumb reach: every page's buttons (pager, card actions, sub-tabs, fighter chips) move into one bar just above the dock.
    // Listeners are already bound, so moving the nodes keeps them working. Godot: a bottom VBoxContainer filled by each page.
    const ctl = [...t.querySelectorAll('.pager'), ...t.querySelectorAll('.sprite-modes'), ...t.querySelectorAll('.card-actions'),
      ...t.querySelectorAll('.subnav.mini'), ...t.querySelectorAll('.roster-chips'), ...t.querySelectorAll('.subnav:not(.mini):not(.roster-chips)')];
    if (ctl.length) {
      const bar = document.createElement('div');
      bar.className = 'hub-controls';
      ctl.forEach(el => bar.appendChild(el));
      // A lone back chip (Gear › ◀ Loadout) shares the pager's row, on its left; page tools (.pager-extra) go on its right.
      const back = bar.querySelector(':scope > .gear-back'), extra = t.querySelector('.pager-extra');
      if (back) {
        let pager = bar.querySelector(':scope > .pager');
        if (!pager) { pager = document.createElement('div'); pager.className = 'pager'; bar.prepend(pager); }
        const group = document.createElement('span'); group.className = 'pg-group';
        group.append(...pager.childNodes);
        pager.classList.add('with-back');
        pager.append(back.firstElementChild, group);
        if (extra) pager.append(extra);
        back.remove();
        const actions = bar.querySelector(':scope > .card-actions'); if (actions) bar.insertBefore(actions, pager);
      }
      t.after(bar);
    }
    if (fitPagedList(t)) return;
    if (tab === undefined || tab === S.tab) t.scrollTop = scrollY;
    // Growth arrow on character portraits (Party, Moves): opens the growth points modal.
    on('[data-grow-open]', 'click', b => growthModal(char(b.dataset.growOpen)), t);
    fitCharView(t);
  }
  /** Lists marked data-fit never scroll: measure the rendered rows and redraw with as many per page as fit.
   *  Returns true when it redrew. Godot: an ItemList page size from the container's height / row height. */
  function fitPagedList(t) {
    const list = t.querySelector('[data-fit]');
    if (!list || !list.children.length) return false;
    const key = list.dataset.fit, per = Number(list.dataset.per), total = Number(list.dataset.total);
    const rows = [...list.children], gap = parseFloat(getComputedStyle(list).rowGap) || 0;
    const rowH = (rows.at(-1).getBoundingClientRect().bottom - rows[0].getBoundingClientRect().top + gap) / rows.length;
    // Real content height from the children's boxes: scrollHeight never drops below the page height, which made a
    // short list measure its own height as the free space and never grow into the room below it.
    const tr = t.getBoundingClientRect(), padB = parseFloat(getComputedStyle(t).paddingBottom) || 0;
    const contentH = Math.max(...[...t.children].map(ch => ch.getBoundingClientRect().bottom)) - tr.top + t.scrollTop + padB;
    const free = t.clientHeight - (contentH - list.offsetHeight) + gap;
    let fit = Math.max(1, Math.floor(free / rowH));
    if (fit >= total) fit = total;
    const prev = FIT[key];
    if (fit === per || (prev && prev.h === window.innerHeight && prev.tries > 2)) return false;
    FIT[key] = { per: fit, h: window.innerHeight, tries: (prev && prev.h === window.innerHeight ? prev.tries : 0) + 1 };
    hub(S.tab);
    return true;
  }
  /** The Party character view and the Party list never scroll: if the card is taller than the page, shrink it to fit.
   *  Godot: a container with stretch-shrink / scale-to-fit on the card scene. */
  function fitCharView(t) {
    const card = t.querySelector(':scope > .ccard, :scope > .party-list');
    if (!card) return;
    card.style.zoom = '';
    const fit = () => {
      if (!card.isConnected) return;
      card.style.zoom = '';
      const free = t.clientHeight - (t.scrollHeight - card.offsetHeight);
      if (card.offsetHeight > free && free > 0) card.style.zoom = String(Math.max(0.6, Math.floor(free / card.offsetHeight * 100) / 100));
    };
    fit();
    requestAnimationFrame(fit);   // again once fonts and sprites have settled
  }

  /** Comic-style up arrow on a portrait; pink and bouncing with a count when growth points are waiting. */
  function growArrow(c) {
    const free = E.growthFree(c);
    return `<button class="grow-arrow${free ? ' has' : ''}" data-grow-open="${c.id}" title="Growth points${free ? `: ${free} to spend` : ''}" aria-label="Growth points${free ? `, ${free} to spend` : ''}">
      <svg viewBox="-4 -4 40 44" aria-hidden="true"><path class="burst" d="M16 -2 L20 7 L30 3 L27 13 L36 17 L27 22 L31 32 L21 29 L16 38 L11 29 L1 32 L5 22 L-4 17 L5 13 L2 3 L12 7 Z" /><path class="arrow" d="M16 4 L28 17 L21 17 L21 31 L11 31 L11 17 L4 17 Z" /><path class="shine" d="M16 8 L24 15.5 L19 15.5 L19 28 L16 28 Z" /></svg>${free ? `<span class="ga-n">${free > 99 ? '99+' : free}</span>` : ''}</button>`;
  }
  function charCard(c, extra = '', talk = false) {
    const s = E.charStats(c);
    const need = E.xpToNext(c.level);
    return `<div class="panel ccard" style="${elc(c.element)}">
      <div class="head"><div class="avatar">${pxIcon(spriteForChar(c), 40)}${growArrow(c)}</div>
        <div><b>${esc(c.name)}</b> ${talk ? '<button type="button" class="companion-talk">Talk</button>' : ''}${c.isHero ? '<span class="tag">⭐ You</span>' : ''}${c.card && cardName(c.card, c.universe) !== c.name ? ` <span class="muted small">as ${esc(cardName(c.card, c.universe))}</span>` : ''}<div class="row" style="gap:4px;margin-top:3px"><span class="tag lv">Lv ${c.level}</span><span class="tag tier" title="Class tier: raise it with a Dojo Specialist">Tier ${E.classTier(c)}</span>${clsTag(c.cls)}${elTag(c.element)}${uniTag(c.universe)}</div></div></div>
      <div class="stats"><div>HP<b>${fmt(hpOf(c))}<span class="muted small">/${fmt(s.maxHp)}</span></b></div><div>ATK<b>${s.atk}</b></div><div>DEF<b>${s.def}</b></div><div>SPD<b>${s.spd}</b></div></div>
      <div class="xpbar hpbar" title="HP"><i style="width:${Math.max(0, 100 * hpOf(c) / s.maxHp)}%"></i></div>${hpOf(c) <= 0 ? '<div class="small" style="color:var(--bad);margin-top:4px">💀 Knocked out — rest at an Inn or use a Spirit Orb.</div>' : ''}
      <div class="xpbar" title="${c.xp}/${need} XP"><i style="width:${Math.min(100, 100 * c.xp / need)}%"></i></div>
      <div class="movelist">${D.SLOT_ORDER.map(slot => moveRow(c, slot)).join('')}</div>
      ${affinityLine(c)}
      <div class="gearrow small">${(() => { const g = gearOf(c), a = ownedArm(g.arm), p = activePet(c); return `<span class="${g.title ? '' : 'off'}" title="${esc(TR.titleDesc(E.findTitle(g.title)))}">${EM.mark('title')} <small>Title</small> ${esc(g.title || '—')}</span><span class="${g.arm ? '' : 'off'}" title="${esc(armDesc(a))}">${a ? armIcon(a.k) : EM.mark('arm')} <small>Arm</small> ${esc(a?.n || '—')}</span><span class="${p ? '' : 'off'}" title="${esc(petDesc(p))}">${EM.mark('summon')} <small>Summon</small> ${esc(p?.n || '—')}</span>`; })()}</div>
      ${extra}
    </div>`;
  }
  /** Affinity lists for a fighter: earned (created characters) or from the database card. */
  function affinityOf(c) {
    if (c.affinity) return c.affinity;
    const x = c.aff || {};
    return { weak: x.w || [], resist: x.r || [], immune: x.im || [], repel: x.rp || [], absorb: x.ab || [], choose: [], card: true };
  }
  const AFF_KINDS = [['weak', '⚠️', 'Weak'], ['resist', '🛡️', 'Resists'], ['immune', '🚫', 'Immune'], ['repel', '↩️', 'Repels'], ['absorb', '🌀', 'Absorbs']];
  function affinityLine(c) {
    const a = affinityOf(c);
    const parts = AFF_KINDS.filter(([k]) => (a[k] || []).some(e => ELEMENTS[e])).map(([k, icon, label]) => `<span class="aff aff-${k}" title="${label}: ${a[k].filter(e => ELEMENTS[e]).join(', ')}">${icon} <small>${label}</small> ${a[k].filter(e => ELEMENTS[e]).map(e => ELEMENTS[e].emoji).join('')}</span>`);
    return parts.length ? `<div class="affline small">${parts.join('')}</div>` : '';
  }
  function affinityPanel(c) {
    const a = affinityOf(c), el = e => `${elEm(e)} <b>${e}</b>`;
    if (a.card) return `<div class="panel"><h3>🧬 Affinities</h3><p class="muted small">Card fighters keep the affinities from their card.</p>${affinityLine(c) || '<p class="muted small">None.</p>'}</div>`;
    const A = D.AFFINITY, rm = E.affinityCost(c, 'remove'), rs = E.affinityCost(c, 'resist');
    const bar = (n, need) => `<div class="xpbar aff-bar"><i style="width:${Math.min(100, 100 * (n || 0) / need)}%"></i></div><span class="small muted">${fmt(n || 0)} / ${fmt(need)}</span>`;
    const rows = [
      ...a.choose.map(e => `<div class="mv aff-row aff-choose">✨ ${el(e)} <span class="small muted">immunity mastered</span><span class="spacer"></span><button class="btn small primary" data-final="${e}|repel">↩️ Repel</button><button class="btn small primary" data-final="${e}|absorb">🌀 Absorb</button></div>`),
      ...a.weak.map(e => `<div class="mv aff-row aff-weak">⚠️ ${el(e)} <span class="small muted">weak</span><span class="spacer"></span><button class="btn small" data-aff="${e}|remove" ${S.gold >= rm ? '' : 'disabled'}>Remove 🪙${fmt(rm)}</button><button class="btn small" data-aff="${e}|resist" ${S.gold >= rs ? '' : 'disabled'}>Resist 🪙${fmt(rs)}</button></div>`),
      ...a.resist.map(e => `<div class="mv aff-row">🛡️ ${el(e)} <span class="small muted">resists · to immunity</span><span class="spacer"></span>${bar(a.resisted[e], A.immunityDamage(c.level))}</div>`),
      ...a.immune.filter(e => !a.choose.includes(e)).map(e => `<div class="mv aff-row">🚫 ${el(e)} <span class="small muted">immune · to Repel/Absorb</span><span class="spacer"></span>${bar(a.blocked[e], A.finalDamage(c.level))}</div>`),
      ...a.repel.map(e => `<div class="mv aff-row">↩️ ${el(e)} <span class="small muted">repels</span></div>`),
      ...a.absorb.map(e => `<div class="mv aff-row">🌀 ${el(e)} <span class="small muted">absorbs</span></div>`),
    ];
    const pg = paged('dojo-aff', rows, fitRows(52, 170));
    return `<div class="panel"><h3>🧬 Affinities · ${esc(c.name)}</h3>
      <p class="muted small" style="margin-top:0">A critical hit can leave you <b>weak</b> to its element (${Math.round(A.weakChance * 100)}% chance). Pay to remove a weakness, or (×${A.resistMult}) turn it into a <b>resistance</b>. Each fix costs more. Resist enough damage to earn <b>immunity</b>; block enough while immune to choose <b>Repel</b> or <b>Absorb</b>.</p>
      <div class="movelist">${pg.items.join('') || '<div class="muted small">No affinities yet.</div>'}</div>${pg.html}</div>`;
  }
  function slotTag(slot) {
    const color = D.SLOT_COLOR[slot] || 'var(--muted)';
    return `<span class="slot-tag" style="--slotc:${color}">${EM.mark(slot)}${D.SLOT_LABEL[slot] || slot}</span>`;
  }
  function costTag(slot) {
    const color = D.SLOT_COLOR[slot] || 'var(--st)';
    return `<span class="cost" style="--slotc:${color}">${COST[slot]}</span>`;
  }
  function moveRow(c, slot) {
    if (!E.slotUnlocked(c, slot)) return `<div class="mv locked">🔒 ${slotTag(slot)} <span class="muted small">— unlocks at Lv ${D.SLOT_UNLOCK[slot]}</span>${costTag(slot)}</div>`;
    const shown = E.loadoutMove(c, slot, wornArmMove(c));
    if (!shown) return `<div class="mv">${slotTag(slot)}: <span class="muted">empty</span>${costTag(slot)}</div>`;
    if (!shown.arm) return moveLine(shown.move, c);
    // The worn Move Arm replaces this slot in battle (engine applyGear), so show it here with an ARM tag.
    const own = E.equippedMove(c, slot);
    return moveLine(shown.move, c, `<span class="arm-tag" title="Equipped arm${own ? `: replaces ${esc(own.name)} in battle` : ''}">🦾 Arm</span>`, 'arm-move');
  }
  /** The Move Arm a fighter wears as gear (null for protection arms or none). */
  const wornArmMove = c => ownedArm(gearOf(c).arm)?.move || null;
  /** who: a fighter (AP with their level and growth), a level, or null for the stored AP. */
  function moveLine(m, who, extra = '', cls = '') {
    const ap = !who ? m.ap : typeof who === 'object' ? E.moveApFor(who, m) : E.moveApAt(m, who);
    const rank = m.armLevel ? ` · Lv ${m.armLevel}` : '';
    const en = m.slot === 'enhancer' && ENHANCERS[m.type];
    const key = en ? m.type : m.element;
    const info = en || ELEMENTS[key];
    // Enhancers carry their keyword as a badge; the full rule is in the tooltip.
    const power = key === 'DRACONIC' ? 'Basic + Special AP' : `AP ${ap}`;
    return `<div class="mv el-flair move-line ${cls}" style="${elFlairStyle(key, m)}" title="${esc(en ? D.enhancerWords(m.type, ap) : info.desc)}">${elFlairBg(key, m)}
      <b>${en ? enhEm(key) : elEm(key)} ${esc(m.name)}</b>
      <span class="move-info"><span class="muted small">${en ? `<span class="enh-tag">${esc(en.tag)}</span>` : slotTag(m.slot)}${rank}</span>
        <span class="move-ap">${power}</span>
      </span><span class="move-side"><span class="cost">${COST[m.slot]} ST</span>${extra}</span></div>`;
  }

  // ---------------- Growth points ----------------
  /** Growth modal: one point per level, spent on Power / Guard / Speed / Technique / Spirit (D.GROWTH).
   *  Auto plans spend points on level up; Manual banks them. Godot: a Control scene over the same engine calls. */
  /** After any level-up (battle, trainer, tome, event) ask the player where each new growth point goes.
   *  Every roster fighter uses the Manual plan by default (D.GROWTH.playerPlan); growth.askedLv is the last level we
   *  prompted for, so each level asks once and "Done" with points left keeps them banked. Godot: a signal from the
   *  level-up, handled by a popup queue. */
  /** Fighters who were never asked start on the Manual plan, so new points wait for the player. */
  function askGrowth(c) {
    const g = E.growthOf(c);
    if (g.askedLv == null) { g.plan = D.GROWTH.playerPlan; g.askedLv = c.level; }
    return g;
  }
  function promptGrowth() {
    if ($modal.innerHTML || BT || !document.querySelector('.hub-shell')) return;
    for (const c of S.roster) {
      const g = askGrowth(c);
      if (g.askedLv < c.level && E.growthFree(c) > 0) {
        g.askedLv = c.level; save();
        const free = E.growthFree(c);
        return growthModal(c, `⬆️ <b>Level up!</b> ${esc(c.name)} reached Lv ${c.level}. Spend ${free} new point${free > 1 ? 's' : ''}.`);
      }
      if (g.askedLv < c.level) g.askedLv = c.level;
    }
  }
  function growthModal(c, msg = '') {
    const G = D.GROWTH, g = E.growthOf(c), free = E.growthFree(c), lv = E.growthLevels(c);
    const now = E.charStats(c), plain = E.charStats({ ...c, growth: null });
    const pct = (a, b) => `+${Math.round((a / b - 1) * 100)}%`;
    const effect = {
      atk: `ATK ${now.atk} (+${now.atk - plain.atk})`,
      def: `DEF ${now.def} (+${now.def - plain.def}) · HP +${fmt(now.maxHp - plain.maxHp)}`,
      spd: `SPD ${now.spd} (+${now.spd - plain.spd})`,
      tech: `Attack AP ${pct(D.moveAP('special', lv.tech), D.moveAP('special', c.level))}`,
      enh: `Enhancer AP ${pct(ENHANCERS.ATK.ap(lv.enh), ENHANCERS.ATK.ap(c.level))}`,
    };
    const manual = g.plan === 'manual', cost = E.respecCost(c), spent = E.growthSpent(c);
    modal(`<div class="growth">
      <div class="gr-head"><h2>📈 Growth</h2><div class="gr-who"><b>${esc(c.name)}</b> · Lv ${c.level}</div><span class="gr-free${free ? ' has' : ''}" title="One point per level (${c.level - 1} earned)"><b>${free}</b> pts</span></div>
      <div class="gr-msg${msg ? '' : ' empty'}">${msg || 'Each point makes its track grow faster than a normal level-up.'}</div>
      <div class="gr-tracks">${G.order.map(k => { const T = G.tracks[k], room = E.growthRoom(c, k); return `<div class="gr-track" title="${esc(T.desc)}">
        <span class="gr-ico">${EM.mark(k) || T.icon}</span>
        <div class="gr-info"><b>${T.name} <span class="gr-pts">${g.pts[k]}${T.maxPoints ? `/${T.maxPoints}` : ''}</span></b><span class="gr-eff">${effect[k]}</span></div>
        <div class="gr-add"><button class="btn small" data-grow="${k}|1" ${free && room ? '' : 'disabled'}>+1</button><button class="btn small" data-grow="${k}|5" ${free > 1 && room > 1 ? '' : 'disabled'}>+5</button></div>
      </div>`; }).join('')}</div>
      <div class="gr-plan"><span class="gr-plan-l" title="${manual ? 'Manual: points wait for you' : 'Spends new points on level up'}">Auto</span><div class="subnav mini">${Object.entries(G.plans).map(([k, p]) => `<button class="btn chip ${g.plan === k ? 'sel' : ''}" data-plan="${k}">${p.name}</button>`).join('')}</div></div>
      <div class="gr-foot"><button class="btn ghost small" id="gr-respec" ${spent ? '' : 'disabled'} title="Refund every point and switch to Manual">↺ Respec · ${pxIcon('i_gem', 14, 'vertical-align:-2px;')} ${cost}</button><span class="spacer"></span><button class="btn primary" id="gr-done">Done</button></div>
    </div>`, m => {
      m.classList.add('growth-modal');
      // One page: if the modal is still taller than the screen, shrink it to fit instead of scrolling. Godot: scale the panel.
      requestAnimationFrame(() => { const over = m.scrollHeight / m.clientHeight; if (over > 1.01) m.firstElementChild.style.zoom = (1 / over).toFixed(3); });
      const redo = text => { save(); if (document.querySelector('.hub-shell') && S.tab) hub(S.tab); growthModal(c, text); };
      on('#gr-done', 'click', () => { closeModal(); if (document.querySelector('.hub-shell') && S.tab) hub(S.tab); }, m);
      on('[data-grow]', 'click', b => { const [k, n] = b.dataset.grow.split('|'); const got = E.spendGrowth(c, k, +n); if (got) AU.sfx('item'); redo(got ? `${EM.mark(k) || G.tracks[k].icon} +${got} ${G.tracks[k].name}` : ''); }, m);
      on('[data-plan]', 'click', b => { g.plan = b.dataset.plan; const got = E.autoGrowth(c); redo(`Plan: <b>${G.plans[g.plan].name}</b>${got ? ` · spent ${got} point${got > 1 ? 's' : ''}` : ''}`); }, m);
      on('#gr-respec', 'click', () => {
        if (S.ws.gems < cost) return redo(`Respec costs ${cost} gems. You have ${fmt(S.ws.gems)}.`);
        if (!confirm(`Refund all ${spent} points for ${cost} gems? The plan switches to Manual so you can spend them again.`)) return;
        S.ws.gems -= cost; E.respecGrowth(c); g.plan = 'manual'; AU.sfx('coin'); redo(`Refunded ${spent} points. Spend them, or pick a plan.`);
      }, m);
    });
  }

  // ---------------- Party ----------------
  /** Party tab, list view: every fighter as a battle-style card, the active three first, then the bench.
   *  Tapping a card opens the detail view (UI.partyView = 'detail').
   *  Godot: a paged VBoxContainer of the party-card scene; the detail view is a separate Control swapped in. */
  function partyList(t) {
    // Only the active team, never paged (fitPartyList shrinks it on short phones); the bench opens from the thumb bar.
    const bench = S.roster.filter(x => !S.party.includes(x.id));
    t.innerHTML = `<div class="pcards party-list">${partyChars().map(c => partyCard(c, true)).join('')}</div>
      ${bench.length ? `<div class="row card-actions"><button class="btn bench-open" id="bench-open">🪑 Bench <span class="bench-n">${bench.length}</span></button></div>` : ''}`;
    on('[data-open-char]', 'click', b => { S.editChar = b.dataset.openChar; UI.partyView = 'detail'; hub('party'); }, t);
    on('#bench-open', 'click', benchModal, t);
  }
  /** Bench fighters with Swap in (or Add while the team has room) and View. Godot: a PopupPanel with a GridContainer. */
  function benchModal() {
    const bench = S.roster.filter(x => !S.party.includes(x.id));
    const full = S.party.length >= MAX_PARTY;
    modal(`<h2>🪑 Bench</h2><p class="muted small" style="margin-top:0">Benched fighters earn half XP. ${full ? 'Swap one in for an active fighter.' : 'Your team has room: add one.'}</p>
      <div class="roster-grid bench-grid">${bench.map(x => `<div class="rg-item">${pxIcon(spriteForChar(x), 40)}<b>${esc(x.name)}</b><small>Lv ${x.level} · ${esc(x.cls[0] + x.cls.slice(1).toLowerCase())}</small>
        <span class="rg-acts"><button class="btn small primary" data-swap-in="${x.id}">${full ? '⇄ Swap in' : '＋ Add'}</button><button class="btn small" data-view="${x.id}">View</button></span></div>`).join('')}</div>
      <div class="row" style="justify-content:flex-end;margin-top:10px"><button class="btn" id="bn-close">Close</button></div>`, m => {
      on('#bn-close', 'click', closeModal, m);
      on('[data-view]', 'click', b => { closeModal(); S.editChar = b.dataset.view; UI.partyView = 'detail'; hub('party'); }, m);
      on('[data-swap-in]', 'click', b => { closeModal(); addToParty(b.dataset.swapIn); }, m);
    });
  }
  /** Put a bench fighter on the team: straight in while there's room, otherwise pick the active fighter to swap out. */
  function addToParty(id) {
    const c = char(id);
    if (!c || S.party.includes(id)) return;
    if (S.party.length < MAX_PARTY) { S.party.push(id); save(); toast(`${esc(c.name)} joined the team.`); return hub('party'); }
    modal(`<h2>⇄ Swap in ${esc(c.name)}</h2><p class="muted small" style="margin-top:0">Choose who goes to the bench.</p>
      <div class="roster-grid">${partyChars().map(x => `<button class="btn rg-item" data-swap-out="${x.id}">${pxIcon(spriteForChar(x), 40)}<b>${esc(x.name)}</b><small>Lv ${x.level} · to bench</small></button>`).join('')}</div>
      <div class="row" style="justify-content:flex-end;margin-top:10px"><button class="btn" id="sw-cancel">Cancel</button></div>`, m => {
      on('#sw-cancel', 'click', closeModal, m);
      on('[data-swap-out]', 'click', b => {
        const out = char(b.dataset.swapOut), i = S.party.indexOf(b.dataset.swapOut);
        if (i < 0) return;
        S.party[i] = id;   // same slot, so battle order stays the same
        closeModal(); save();
        toast(`${esc(c.name)} swapped in for ${esc(out.name)}.`);
        hub('party');
      }, m);
    });
  }
  const Beats = window.AVBeats, Arcs = window.AVArcs;
  const introKey = id => 'beat:companion:' + id + ':pending';
  const queuedKey = id => 'beat:interlude:' + id;
  // Queue only freshly crossed milestones. Older saves can replay what they already earned.
  function queueBeats(before) {
    if (UB.isHome(S) || UB.seen(S, 'table')) return;
    for (const b of Beats.scenes(S)) if (!before.some(old => old.id === b.id)) S.ws.keys[queuedKey(b.id)] = 1;
  }
  function showMemory(scene, opener, done, replay = false) {
    if (!replay || S.ws.keys[queuedKey(scene.id)] || !UB.seen(S, "campaign:" + scene.id)) {
      Beats.mark(S, scene.id);
      delete S.ws.keys[queuedKey(scene.id)];
      save();
    }
    window.AVMemoryStage.play(scene, html => {
      menuPanel(html, opener, '.next');
      $modal.firstChild.dataset.dismiss = 'no';
      $modal.querySelector('.modal').classList.add('memory-stage');
    }, closeModal, done, cutsceneMode() === 'off');
  }
  // Leave the explorer in charge until dialogue, site aftermath and portal formation are over.
  function waitForStory(exp) {
    if (exp.waitingForStory) return;
    const recruit = () => S.roster.find(c => c.recruitId && S.ws.keys[introKey(c.recruitId)]);
    const next = () => !UB.isHome(S) && !UB.seen(S, 'table') && Beats.scenes(S).find(b => S.ws.keys[queuedKey(b.id)]);
    if (!recruit() && !next()) return;
    exp.waitingForStory = true;
    let map = exp.map, since = performance.now();
    function check() {
      if (VIEW !== exp) return;
      if (map !== exp.map || exp.dialog || exp.paused || exp.switchingView || exp.arriving || exp.sceneFocus ||
          exp.wildWarningMs > 0 || exp.mapExpanded || exp.p.mv || $modal.firstChild || BT || walking || openingDue ||
          BA.freeable(S) || document.querySelector('.cine')) {
        map = exp.map; since = performance.now();
      }
      if (performance.now() - since < 1250) return setTimeout(check, 300);
      exp.waitingForStory = false;
      const c = recruit(), b = next();
      if (c) {
        delete S.ws.keys[introKey(c.recruitId)];
        save();
        companionCard(c, window.AVCompanionStories[c.recruitId]);
      } else if (b) showMemory(b);
    }
    setTimeout(check, 300);
  }

  function arcPanel(id, opener, back) {
    const a = Arcs.view(S, id);
    if (!a) return;
    const late = UB.seen(S, 'campaign:chair') || UB.seen(S, 'table') || UB.isHome(S);
    const options = [];
    if (!a.started) options.push(['Take the request', () => { Arcs.start(S, id); save(); arcPanel(id, opener, back); }]);
    if (late && a.done && a.response === null) a.choices.forEach(({label}, i) => options.push([label, () => {
      Arcs.respond(S, id, i); save(); arcPanel(id, opener, back);
    }]));
    options.push([back ? 'Back to the others' : 'Close', () => { closeModal(); back?.(); }]);
    const paragraphs = [...a.lines];
    if (!a.done) paragraphs.push(a.objective);
    if (late && !UB.isHome(S)) paragraphs.push(a.temptation);
    if (UB.isHome(S) && a.response !== null) paragraphs.push(a.postgame);
    if (late && a.done && a.response === null) paragraphs.push(a.offer);
    menuPanel(`<h2>${esc(a.name)} · ${esc(a.title)}</h2>
      <small>${a.done ? 'Complete' : a.started ? 'In progress' : 'Personal request'}</small>
      ${paragraphs.filter(Boolean).map(line => '<p>' + esc(line) + '</p>').join('')}
      ${options.map(([label],i) => `<button class="btn" data-reply="${i}">${esc(label)}</button>`).join('')}`, opener, '[data-reply]');
    const panel = $modal.querySelector('.modal');
    panel.classList.add('arc-panel');
    on('[data-reply]', 'click', b => options[b.dataset.reply][1](), panel);
  }

  function council(exp, proceed) {
    const all = Arcs.list(S);
    if (!all.length) return proceed();
    function onward() {
      const line = Arcs.echo(S);
      if (line) exp.say('You', [line], proceed);
      else proceed();
    }
    const lines = Arcs.council(all);
    exp.choose('At the Orrery', lines, [
      { label: 'Listen to the others', next: () => roster() },
      { label: 'Go to her', next: onward },
      { label: 'Come back later', next: () => {} }
    ]);
    function roster() {
      const rows = Arcs.list(S);
      menuPanel(`<h2>Aurelion’s offer</h2>${rows.map(a => `<button class="btn" data-voice="${a.id}">${esc(a.name)} · ${esc(a.title)}${a.response !== null ? ' ✓' : ''}</button>`).join('')}
        <button class="btn primary" data-leave>Go to her</button><button class="btn" data-rest>Come back later</button>`, null, '[data-voice]');
      const panel = $modal.querySelector('.modal');
      panel.classList.add('arc-panel');
      on('[data-voice]', 'click', b => arcPanel(b.dataset.voice, null, roster), panel);
      on('[data-leave]', 'click', () => { closeModal(); onward(); }, panel);
      on('[data-rest]', 'click', () => closeModal(), panel);
    }
  }
  function beforeTable(exp, proceed) {
    const next = Beats.scenes(S).find(b => ['boy', 'chair'].includes(b.id) && !UB.seen(S, 'campaign:' + b.id));
    if (next) return showMemory(next, null, () => exp.choose('The Orrery', ['Your hand is still on the ring. You can let go.'], [
      { label: 'Keep going', next: () => beforeTable(exp, proceed) },
      { label: 'Step away', next: () => {} }
    ]));
    council(exp, proceed);
  }

  function companionCard(c, story, opener) {
    if (S.ws.keys[introKey(c.recruitId)]) { delete S.ws.keys[introKey(c.recruitId)]; save(); }
    const def = D.RECRUITS[c.recruitId];
    menuPanel(`<header>${Arcs.view(S, c.recruitId) ? '<button class="btn arc-talk">Journey</button>' : '<span></span>'}<button class="story-skip">Close ×</button></header>
      <div class="story-art">${window.AVCompanionArt(c.recruitId)}${pxIcon(spriteForChar(c), 112)}
        <span>${esc(def.cls)} · ${esc(def.universe || 'Unbound')}</span></div>
      <section><h2>${esc(c.name)}</h2><b>${esc(story.title)}</b>
        <p aria-live="polite">${esc(story.intro)}</p></section>
      <footer>${story.questions.map(([q], i) => `<button class="btn" data-ask="${i}" aria-pressed="false">${esc(q)}</button>`).join('')}
        <button class="btn primary story-done">Let’s go ›</button></footer>`, opener, '[data-ask]');
    const panel = $modal.querySelector('.menu-panel');
    panel.classList.add('companion-card');
    on('.arc-talk', 'click', () => arcPanel(c.recruitId, opener), panel);
    on('.story-skip, .story-done', 'click', closeModal, panel);
    panel.addEventListener('keydown', e => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeModal(); }
    });
    on('[data-ask]', 'click', button => {
      const ask = button.getAttribute('aria-pressed') !== 'true';
      for (const b of panel.querySelectorAll('[data-ask]')) b.setAttribute('aria-pressed', String(ask && b === button));
      panel.querySelector('p').textContent = ask ? story.questions[button.dataset.ask][1] : story.intro;
    }, panel);
  }

  function partyTab(t) {
    if (UI.partyView === 'gear') return gearTab(t);
    if (UI.partyView === 'moves') return movesTab(t);
    if (UI.partyView !== 'detail') return partyList(t);
    const c = char(S.editChar) || S.roster[0];
    S.editChar = c.id;
    const inParty = S.party.includes(c.id);
    const story = c.recruitId && D.RECRUITS[c.recruitId] && window.AVCompanionStories?.[c.recruitId];
    t.innerHTML = `
      ${rosterChips(c)}
      ${charCard(c, `${c.subclass ? `<div class="path-badges"><span class="pbadge sub" data-path-page role="button" tabindex="0" aria-label="${esc(D.MENU_PANELS.subclass.view)}: ${esc(c.subclass.name)}">${EM.subclass(c.cls, c.subclass, 34)}<span><small>Subclass</small><b>${esc(c.subclass.name)}</b></span></span>${c.speciality ? `<span class="pbadge spec" data-path-page role="button" tabindex="0" aria-label="${esc(D.MENU_PANELS.subclass.view)}: ${esc(c.speciality.name)}">${EM.speciality(c.cls, c.subclass, c.speciality.element, 34)}<span><small>Speciality</small><b>${esc(c.speciality.name)}</b></span></span>` : `<span class="pbadge spec off"><span><small>Speciality</small><b>Unlocks at Lv ${D.SLOT_UNLOCK.ultimate}</b></span></span>`}</div>` : ''}<div class="row card-actions">
        <button class="btn party-back" data-sub="partyView|list" title="Back to the party list" aria-label="Back to the party list">◀</button>
        <button class="btn" id="sprite-pick" title="Choose which sprite this fighter uses">🎨 Sprite</button>
        ${c.pendingChoices?.length ? '<button class="btn" data-learn>Learn</button>' : ''}
        <button class="btn" id="party-gear">Gear${S.moveArms.length ? ` · ${S.moveArms.length}` : ''}</button>
        <button class="btn ${inParty ? '' : 'primary'}" data-toggle="${c.id}" title="Active fighters ${S.party.length} / ${MAX_PARTY}. Benched fighters earn half XP.">${inParty ? 'Bench' : 'Add'}</button></div>`, !!story)}`;
    if (story) on('.companion-talk', 'click', button => companionCard(c, story, button), t);
    on('[data-ch]', 'click', b => { S.editChar = b.dataset.ch; hub('party'); }, t);
    // The path badges open the fighter's subclass page.
    t.querySelectorAll('[data-path-page]').forEach(badge => {
      const open = () => openSubclass(c.cls, c.subclass.element, badge);
      badge.addEventListener('click', open);
      badge.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
    });
    on('[data-toggle]', 'click', b => {
      const id = b.dataset.toggle;
      if (S.party.includes(id)) {
        if (S.party.length <= 1) return toast('You need at least one fighter in your party.');
        S.party = S.party.filter(x => x !== id);
      } else {
        return addToParty(id);   // full team: pick who to swap out
      }
      hub('party');
    }, t);
    const openMoves = slot => {
      UI['moves-slot'] = slot;
      UI['moves-' + slot + ':pg'] = 0;
      hub('moves');
    };
    on('[data-learn]', 'click', () => openMoves('basic'), t);
    t.querySelectorAll('.ccard .movelist > .mv').forEach((row, i) => {
      const slot = D.SLOT_ORDER[i];
      row.dataset.manageMove = slot;
      row.setAttribute('role', 'button');
      row.tabIndex = 0;
      row.onclick = () => openMoves(slot);
      row.onkeydown = e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); row.click(); }
      };
    });
    on('#party-gear', 'click', () => {
      UI.gear = 'loadout'; UI.armPick = null; hub('gear');
    }, t);
    t.insertAdjacentHTML('beforeend', `<div class="train-room" style="height:0"><span class="tr-tag">Training room</span></div>`);
    // Mount after hub() has moved the controls into the thumb bar and fitCharView has sized the card.
    requestAnimationFrame(() => requestAnimationFrame(() => mountTrainingRoom(t, c)));
    on('#sprite-pick', 'click', () => spriteMenu(c, designSprite), t);
    const designSprite = () => spriteBuilder({ look: c.look, title: `${c.name}'s sprite`, doneLabel: 'Save sprite',
      onBack: () => hub('party'),
      onDone: look => { c.look = look; c.spriteMode = 'custom'; save(); (ensureCustomSprite(c, true) || Promise.resolve()).then(() => hub('party')); } });
  }
  /** The spare space between the character card and the thumb bar becomes a 3D training-room viewport with the
   *  fighter's sprite (js/training_room.js). Too little room (small phones) or no WebGL: no viewport. */
  function mountTrainingRoom(t, c) {
    const el = t.querySelector(':scope > .train-room');
    if (!el || !el.isConnected || S.tab !== 'party') return;
    // From the viewport's top to the page's inner bottom edge (scrollHeight can't go below the page height).
    const pad = parseFloat(getComputedStyle(t).paddingBottom) || 0;
    const free = Math.floor(t.getBoundingClientRect().bottom - pad - el.getBoundingClientRect().top - 6);   // 6px: ink drop shadow
    if (free < D.UI_LAYOUT.trainRoomMin || !window.AVTrainingRoom?.supported()) return el.remove();
    el.style.height = `${free}px`;
    const arm = wornArmMove(c);
    const moves = D.SLOT_ORDER.flatMap(slot => {
      const shown = E.loadoutMove(c, slot, arm);
      return shown ? [{ slot, name: shown.move.name, element: shown.move.element, type: shown.move.type, arm: shown.arm }] : [];
    });
    setView(null);
    window.AVWorld3D?.releaseParked();
    const room = window.AVTrainingRoom.mount(el, { key: spriteForChar(c), draw: R.drawSprite,
      accent: ELEMENTS[c.element]?.color, cls: c.cls, fightStyle: c.fightStyle, moves });
    if (!room) return el.remove();
    setView(room);
    if ($modal.firstChild) room.pause(true);
  }
  /** Fighting style for one fighter: how elements use the weapon, the Ultimate finisher and the aura colour. */
  function spriteMenu(c, designSprite) {
    if (!c) return;
    const fs = Object.assign({ fight: 'mixed', finisher: 'auto', aura: '' }, c.fightStyle || {});
    const opt = (list, v) => list.map(([k, l]) => `<option value="${k}" ${(v || '') === k ? 'selected' : ''}>${esc(l)}</option>`).join('');
    const imbue = window.AVAttackStyle?.CLASS_IMBUE[c.cls];
    const classNote = imbue ? `Combat style: a ${c.cls[0] + c.cls.slice(1).toLowerCase()} imbues ${imbue.map(e => e[0] + e.slice(1).toLowerCase()).join(', ')} into the weapon and casts the rest.` : 'Combat style: the class and weapon decide which elements are imbued into the weapon and which are cast.';
    let mode = c.spriteMode || 'auto';
    modal(`<section class="sprite-editor">
      <h2>Sprite &amp; style · ${esc(c.name)}</h2>
      <div class="sprite-stage"></div>
      <div class="sprite-modes">${spriteModes(c).map(([k,l]) => `<button class="btn chip" data-smode="${k}">${l}</button>`).join('')}
        ${c.isHero ? `<button class="btn chip" id="design-sprite">🎨 ${c.look ? 'Edit' : 'Design'} sprite</button>` : ''}</div>
      <h3>Fighting style</h3>
      <p class="muted small">${esc(classNote)}</p>
      <div class="setting-row"><label for="fs-fight">Elements</label><select id="fs-fight">${opt(FIGHT_STYLE_CHOICES, fs.fight)}</select></div>
      <div class="setting-row"><label for="fs-finisher">Ultimate finisher</label><select id="fs-finisher">${opt(STYLE_FINISHERS, fs.finisher)}</select></div>
      <div class="setting-row"><label for="fs-aura">Aura colour</label><select id="fs-aura">${opt(STYLE_AURAS, fs.aura)}</select></div>
      <div class="row sprite-actions"><button class="btn ghost" id="fs-cancel">Cancel</button><button class="btn primary" id="fs-save">Save</button></div>
    </section>`, m => {
      const field = key => m.querySelector('#fs-' + key);
      const preview = () => {
        const stage = m.querySelector('.sprite-stage');
        stage.style.setProperty('--aura', field('aura').value || ELEMENTS[c.element].color);
        stage.innerHTML = pxIcon(spriteForChar({ ...c, spriteMode: mode }), 76) +
          `<span>${esc(field('fight').selectedOptions[0].text)}<br>${esc(field('finisher').selectedOptions[0].text)}</span>`;
        for (const b of m.querySelectorAll('[data-smode]')) {
          b.classList.toggle('sel', b.dataset.smode === mode);
          b.setAttribute('aria-pressed', String(b.dataset.smode === mode));
        }
      };
      on('[data-smode]', 'click', b => { mode = b.dataset.smode; preview(); }, m);
      on('select', 'change', preview, m);
      on('#design-sprite', 'click', () => { closeModal(); designSprite(); }, m);
      on('#fs-cancel', 'click', closeModal, m);
      on('#fs-save', 'click', () => {
        c.spriteMode = mode === 'auto' ? undefined : mode;
        c.fightStyle = { fight: field('fight').value, finisher: field('finisher').value, aura: field('aura').value || null };
        closeModal(); hub('party');
      }, m);
      preview();
    });
  }

  // ---------------- Gear (titles, arms, summons) ----------------
  function gearTab(t) {
    const c = char(S.editChar) || S.roster[0];
    S.editChar = c.id;
    const g = gearOf(c);
    const kinds = {
      titles: ['title', '🎖️ Titles', 'Passive effects every turn, or a rule that always applies.', n => E.findTitle(n), r => TR.titleDesc(r)],
      arms: ['arm', '🦾 Arms', 'Equip a Move Arm and use it in battle: it levels up, and after enough uses (📘) your fighter learns it for good. 🔨 Dismantle spare arms for Essence.', ownedArm, armDesc],
      pets: ['pet', '🧬 Summons', `Unlock at level ${D.RESOLVE_UNLOCK} (Summoners start with an elemental familiar at level 1). Focus recharges your summon. Summoners get two charges.`, n => E.findPet(n, S.chickMode), petDesc],
      talismans: ['talisman', '🔶 Talismans', 'Craft talismans with ✨ Essence in Arcana and equip one per fighter.', element => D.PLAYABLE_ELEMENTS.includes(element) ? { n: talismanName(element), element } : null, entry => talismanDesc(entry.element)],
    };
    // No sideways chip strip: the loadout is a grid of slot tiles; tapping one opens that list (◀ Loadout goes back).
    const sub = subnav('gear', [['loadout', '◀ Loadout'], ...Object.keys(kinds).map(k => [k, k]), ['universe', 'universe'], ...(D.NEW_TRAITS.on ? [['newtraits', 'newtraits']] : [])], 'loadout', 'gear-back');
    if (sub.cur !== 'loadout') sub.html = `<div class="subnav gear-back"><button class="btn chip" data-sub="gear|loadout">◀ Loadout</button></div>`;
    else sub.html = `<div class="subnav gear-back"><button class="btn chip" data-sub="partyView|detail">◀ ${esc(c.name)}</button></div>`;
    let body;
    if (sub.cur === 'loadout') {
      const st = E.charStats(c), arm = ownedArm(g.arm), pet = activePet(c), petLocked = c.cls !== 'SUMMONER' && c.level < D.RESOLVE_UNLOCK;
      const tile = (k, icon, label, name, desc, n, extra = '') => `<button class="gtile ${name ? '' : 'empty'} ${extra}" data-sub="gear|${k}">
        <span class="gt-top"><i aria-hidden="true">${icon}</i><span>${label}</span>${n != null ? `<em>${n}</em>` : ''}</span>
        <b>${esc(name || 'Empty')}</b><small>${esc(desc || '')}</small></button>`;
      body = `<div class="panel gear-who" style="${elc(c.element)}"><div class="avatar">${pxIcon(spriteForChar(c), 40)}</div>
          <div class="gw-main"><b>${esc(c.name)}</b><div class="row" style="gap:4px"><span class="tag">Lv ${c.level}</span>${clsTag(c.cls)}${elTag(c.element)}</div></div>
          <div class="gw-stats"><span>ATK<b>${st.atk}</b></span><span>DEF<b>${st.def}</b></span><span>SPD<b>${st.spd}</b></span></div></div>
        <div class="gear-tiles">
          ${tile('titles', EM.mark('title'), 'Title', g.title, g.title ? TR.titleDesc(E.findTitle(g.title)) : 'Tap to equip a title.', S.gear.titles.length)}
          ${tile('arms', arm ? armIcon(arm.k) : EM.mark('arm'), 'Arm', arm?.n, arm ? armDesc(arm) : 'Tap to equip an arm.', S.gear.arms.length + S.moveArms.length)}
          ${tile('pets', EM.mark('summon'), 'Summon', pet?.n, petLocked ? `Unlocks at Lv ${D.RESOLVE_UNLOCK}.` : pet ? petDesc(pet) : 'Tap to equip a summon.', S.gear.pets.length)}
          ${tile('talismans', '🔶', 'Talisman', g.talisman ? talismanName(g.talisman) : null, g.talisman ? talismanDesc(g.talisman) : 'Craft one with Essence in Arcana.', S.gear.talismans.length)}
          ${tile('universe', '✴️', 'Universe trait', c.universe, fighterTrait(c)?.desc || 'No universe trait.', null, 'wide')}
          ${D.NEW_TRAITS.on ? tile('newtraits', '🧪', 'Playtest trait', c.testTrait, c.testTrait ? `${TR.NEW_TRAITS[c.testTrait]?.desc} Replaces your universe trait in battle.` : 'Try one of the ten new traits. Free to swap.', null, 'wide') : ''}
        </div>`;
    }
    else if (sub.cur === 'newtraits') {
      const pg = paged('gear-newtraits', Object.keys(TR.NEW_TRAITS), fitRows(120, 170));
      body = `<div class="panel" id="new-traits"><h3>🧪 Playtest traits</h3>
        <p class="muted small">Free to swap between battles. A playtest trait replaces ${esc(D.universeName(c.universe))} in battle; your own trait is kept.</p>
        ${c.testTrait ? `<button class="btn small" data-newtrait="">Use my own trait (${esc(D.universeName(c.universe))})</button>` : ''}
        <div class="movelist">${pg.items.map(name => `<div class="mv"><div><b>${esc(name)}</b><div class="small muted">${esc(TR.NEW_TRAITS[name].desc)}</div></div><span class="spacer"></span>
          ${c.testTrait === name ? '<span class="tag">Equipped</span>' : `<button class="btn small" data-newtrait="${esc(name)}">Equip</button>`}</div>`).join('')}</div>${pg.html}</div>`;
    }
    else if (sub.cur === 'universe') {
      const earned = P.entries.map(entry => entry.name).filter(name => P.attuneCost(S.universeProgress, c, name) !== null);
      const choices = c.unboundStarter ? ['Unbound', ...earned] : earned;
      const pg = paged('gear-universe', choices, fitRows(72, 155));
      body = `<div class="panel" id="universe-traits"><h3>✴️ ${esc(D.universeName(c.universe))}</h3><p class="small">${esc(fighterTrait(c)?.desc || 'This fighter has no universe trait.')}</p>
        <p class="muted small">${c.unboundStarter ? 'Switch between learned traits for free. Learn additional unlocked traits' : 'Equip an earned trait'} from level ${P.EQUIP_LEVEL} for ${P.ESSENCE_COST} matching Essence.</p>
        <div class="movelist">${pg.items.map(name => {
          const cost = P.attuneCost(S.universeProgress, c, name);
          const essence = S.universeProgress.essence[name] || 0;
          const ready = cost === 0 || (c.level >= P.EQUIP_LEVEL && essence >= cost);
          const status = name === 'Unbound' ? 'Starting trait' : `${cost === 0 ? 'Learned · ' : ''}💠 ${fmt(essence)} Essence`;
          const action = cost > 0 && c.unboundStarter ? `Learn · ${cost}` : 'Equip trait';
          return `<div class="mv"><div><b>${esc(name)}</b><div class="small muted">${status}</div></div><span class="spacer"></span>
            ${c.universe === name ? '<span class="tag">Equipped</span>' : `<button class="btn small" data-attune="${esc(name)}" ${ready ? '' : 'disabled'}>${action}</button>`}</div>`;
        }).join('')}</div>${pg.html}${earned.length ? '' : '<p class="muted small">Defeat a boss through Willowmere’s rift to earn a new trait.</p>'}</div>`;
    }
    else {
      const [slot, label, help, find, desc] = kinds[sub.cur];
      const ids = slot === 'arm' ? [...S.moveArms.map(m => m.id), ...S.gear.arms] : S.gear[sub.cur];
      const picking = slot === 'arm' && Array.isArray(UI.armPick);
      const shown = slot === 'arm' ? armView(armKindIds()) : ids.filter(n => find(n));
      const fitKey = 'gear-' + sub.cur + (picking ? ':pick' : '');
      const pg = paged('gear-' + sub.cur, shown, fitRows(slot === 'arm' ? 62 : 78, 90), fitKey);
      let tools = '';
      if (slot === 'arm') {
        const v = armViewState(), active = v.els.length + v.slots.length + (v.sort !== 'new' ? 1 : 0);
        tools = `<div class="pager-extra"><button class="btn chip arm-tool ${active ? 'sel' : ''}" id="arm-sort" aria-label="Sort and filter arms${active ? ` (${active} active)` : ''}" title="Sort & filter">⇅${active ? `<i class="arm-badge">${active}</i>` : ''}</button>
          <button class="btn chip arm-tool ${picking ? 'sel' : ''}" id="arm-pick" aria-pressed="${picking}" aria-label="${picking ? 'Stop selecting' : 'Dismantle several arms'}" title="Multi-dismantle">${picking ? '✕' : '🔨<i class="arm-badge">＋</i>'}</button></div>`;
        if (picking) {
          UI.armPick = UI.armPick.filter(id => ids.includes(id) && !armWorn(id));
          const essence = UI.armPick.reduce((sum, id) => { const a = ownedArm(id); return sum + (a.move ? E.armEssence(a.move) : E.gearArmEssence(a)); }, 0);
          const pagePick = pg.items.filter(id => !armWorn(id));
          const allOn = pagePick.length && pagePick.every(id => UI.armPick.includes(id));
          tools += `<div class="card-actions arm-pick-bar"><button class="btn ghost" id="arm-pick-page" ${pagePick.length ? '' : 'disabled'}>${allOn ? 'Clear page' : 'Select page'}</button>
            <button class="btn primary danger" id="arm-pick-go" ${UI.armPick.length ? '' : 'disabled'} aria-label="Dismantle ${UI.armPick.length} selected for ${essence} Essence">🔨 ${UI.armPick.length} · ✨+${essence}</button></div>`;
        }
      }
      const kindBtn = (k, icon, text, n) => `<button type="button" class="arm-kind-btn kind-${k} ${armKind() === k ? 'on' : ''}" data-arm-kind="${k}" aria-pressed="${armKind() === k}"><span class="akb-icon">${icon}</span><span class="akb-text">${text}</span><span class="akb-n">${n}</span></button>`;
      const head = slot === 'arm'
        ? `<div class="arm-head"><h3>${label}</h3><div class="arm-kinds" role="group" aria-label="Show arms">
            ${kindBtn('moves', '⚔️', 'Moves', armKindIds('moves').length)}${kindBtn('protections', '🛡️', 'Protections', armKindIds('protections').length)}</div></div>`
        : `<h3>${label} <span class="muted small">(${ids.length})</span></h3>`;
      const innatePet = slot === 'pet' ? E.starterSummon(c) : null;
      const helpText = slot === 'arm' && armKind() === 'protections'
        ? 'Protections guard you from the first turn: a Shield, Barriers, Parries, Siphon, Ultimax or Mana. Equip one, or 🔨 dismantle it for Essence.'
        : innatePet ? `${help} Default familiar when unequipped: ${innatePet.n} (${petDesc(innatePet)}).` : help;
      body = `<div class="panel">${head}<p class="muted small gear-help">${helpText}</p>
        <div class="movelist gearlist" data-fit="${fitKey}" data-per="${pg.per}" data-total="${shown.length}">${pg.items.map(n => {
          const r = find(n), m = r.move, eq = g[slot] === n;
          const user = S.roster.find(x => x.id !== c.id && gearOf(x)[slot] === n);
          const locked = m && !E.slotUnlocked(c, m.slot);
          const detail = m ? (m.armLevel === E.MAX_ARM_LEVEL ? 'Mastered' : `${m.armXp}/${E.armXpToNext(m)} XP`) : '';
          const equip = eq
            ? (slot === 'talisman' ? '<button class="btn small ghost" id="remove-talisman">Unequip</button>'
              : slot === 'arm' ? '<button class="btn small ghost" data-unequip-arm>Unequip</button>'
              : slot === 'pet' ? '<button class="btn small ghost" data-unequip-pet>Unequip</button>' : '<span class="tag">Equipped</span>')
            : `<button class="btn small" data-eq="${slot}|${esc(n)}" ${locked ? 'disabled' : ''}>${locked ? `Lv ${D.SLOT_UNLOCK[m.slot]}` : 'Equip'}</button>`;
          if (slot === 'arm') {
            // Compact arm row on its element backdrop (same flair as move rows); dismantle is an icon button.
            const key = m ? m.type || m.element : r.e || r.k;
            const essence = m ? E.armEssence(m) : E.gearArmEssence(r);
            const armSub = m ? [`📘 ${m.armUses || 0}/${E.armUsesToLearn(m)} uses`, `Lv ${m.armLevel}`, detail, r.u].filter(Boolean).join(' · ') : desc(r);
            const en = m?.slot === 'enhancer' && ENHANCERS[m.type];
            const ap = en ? E.moveApFor(c, m) : m?.ap || 0;
            const effect = en && en.tag;
            // AP (moves) or Power (protections) as a starburst / shield badge on the name line.
            const badge = m
              ? `<span class="arm-ap" title="Attack Power ${fmt(ap)}" aria-label="AP ${fmt(ap)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5l2.6 6.3 6.9-1.6-4.9 5.1 4.9 5.1-6.9-1.6L12 22.5l-2.6-7.7-6.9 1.6 4.9-5.1-4.9-5.1 6.9 1.6z"/></svg><b>${fmt(ap)}</b></span>`
              : `<span class="arm-ap guard" title="Power ${fmt(r.v || 0)}" aria-label="Power ${fmt(r.v || 0)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l8 3v6c0 5.2-3.4 9.4-8 11-4.6-1.6-8-5.8-8-11V5z"/></svg><b>${fmt(r.v || 0)}</b></span>`;
            const heading = `<div class="arm-name"><b>${en ? en.emoji : armIcon(r.k) || '🦾'} ${esc(r.n)}</b>${m && !en ? slotTag(m.slot) : ''}${badge}</div>
              ${en ? `<span class="enh-tag arm-effect" title="${esc(en.desc)}">${esc(effect)}</span>` : ''}`;
            if (picking) {
              const worn = armWorn(n), on = UI.armPick.includes(n);
              return `<button type="button" class="mv el-flair arm-row picking ${on ? 'picked' : ''}" style="${elFlairStyle(key, m)}" ${worn ? 'disabled' : `data-pick-arm="${esc(n)}"`} role="checkbox" aria-checked="${on}">${elFlairBg(key, m)}
                <div class="arm-main">${heading}
                  <div class="arm-sub">${esc(armSub)}</div></div>
                <span class="arm-acts">${worn ? '<span class="tag">Worn</span>' : `<span class="arm-essence">✨+${essence}</span><span class="pick-box" aria-hidden="true">${on ? '✓' : ''}</span>`}</span></button>`;
            }
            return `<div class="mv el-flair arm-row" style="${elFlairStyle(key, m)}">${elFlairBg(key, m)}
              <div class="arm-main">${heading}
                <div class="arm-sub" title="${esc(armSub)}">${esc(armSub)}</div>
                ${user ? `<div class="arm-sub arm-worn">Worn by ${esc(user.name)}</div>` : ''}</div>
              <span class="arm-acts">${equip}
                <button class="btn small ghost arm-dismantle" data-dismantle-arm="${esc(n)}" title="Dismantle for ${essence} Essence" aria-label="Dismantle ${esc(r.n)} for ${essence} Essence">🔨</button>
              </span></div>`;
          }
          return `<div class="mv gear-entry"><div><b>${slot === 'arm' ? armIcon(r.k) + ' ' : ''}${esc(r.n)}</b>
            ${r.u ? `<span class="muted small">${esc(D.universeName(r.u))}</span>` : ''}<div class="small muted">${esc(desc(r))}${m ? ` · ${detail}` : ''}</div>
            ${user ? `<div class="small" style="color:var(--gold)">Worn by ${esc(user.name)}</div>` : ''}</div><span class="spacer"></span>
            <span class="mv-actions">${equip}
              ${slot === 'arm' ? `<button class="btn small ghost" data-dismantle-arm="${esc(n)}">Dismantle ✨+${m ? E.armEssence(m) : E.gearArmEssence(r)}</button>` : ''}
            </span></div>`;
        }).join('') || `<div class="muted small">${ids.length ? 'No arms match this filter.' : 'Nothing here yet. Win battles and explore to find gear.'}</div>`}</div>${pg.html}${tools}</div>`;
    }
    t.innerHTML = `${rosterChips(c)}${sub.html}${body}`;
    on('[data-ch]', 'click', b => { S.editChar = b.dataset.ch; hub('gear'); }, t);
    on('[data-eq]', 'click', b => {
      const [slot, n] = b.dataset.eq.split(/\|(.*)/s);
      const m = slot === 'arm' && ownedArm(n)?.move;
      if (m && !E.slotUnlocked(c, m.slot)) return;
      clearGear(slot, n);
      g[slot] = n; hub('gear');
    }, t);
    on('#remove-talisman', 'click', () => { g.talisman = null; hub('gear'); }, t);
    on('[data-newtrait]', 'click', button => {
      const name = button.dataset.newtrait;
      if (name) c.testTrait = name; else delete c.testTrait;
      toast(name ? `🧪 ${esc(c.name)} is testing ${esc(name)}.` : `✴️ ${esc(c.name)} is back to ${esc(D.universeName(c.universe))}.`);
      hub('gear');
    }, t);
    on('[data-attune]', 'click', button => {
      const name = button.dataset.attune;
      if (!P.attune(S.universeProgress, c, name)) return;
      toast(`✴️ ${esc(c.name)} equipped ${esc(traitOf(name).name)}.`);
      hub('gear');
    }, t);
    on('[data-unequip-arm]', 'click', () => { g.arm = null; hub('gear'); }, t);
    on('[data-unequip-pet]', 'click', () => { g.pet = null; hub('gear'); }, t);
    on('#arm-sort', 'click', armFilterModal, t.parentElement);
    on('[data-arm-kind]', 'click', b => {
      if (UI.armKind === b.dataset.armKind) return;
      UI.armKind = b.dataset.armKind; UI['gear-arms:pg'] = 0;
      // Filters that don't exist in the other kind would hide everything: keep only the sort.
      UI.armView = { ...armViewState(), els: [], slots: [] };
      hub('gear');
    }, t);
    on('#arm-pick', 'click', () => { UI.armPick = Array.isArray(UI.armPick) ? null : []; hub('gear'); }, t.parentElement);
    on('[data-pick-arm]', 'click', b => {
      const id = b.dataset.pickArm;
      UI.armPick = UI.armPick.includes(id) ? UI.armPick.filter(x => x !== id) : [...UI.armPick, id];
      hub('gear');
    }, t);
    on('#arm-pick-page', 'click', () => {
      const rows = [...t.querySelectorAll('[data-pick-arm]')].map(b => b.dataset.pickArm);
      const allOn = rows.every(id => UI.armPick.includes(id));
      UI.armPick = allOn ? UI.armPick.filter(id => !rows.includes(id)) : [...new Set([...UI.armPick, ...rows])];
      hub('gear');
    }, t.parentElement);
    on('#arm-pick-go', 'click', () => {
      const n = UI.armPick.length; if (!n) return;
      const essence = UI.armPick.reduce((sum, id) => { const a = ownedArm(id); return sum + (a ? (a.move ? E.armEssence(a.move) : E.gearArmEssence(a)) : 0); }, 0);
      if (!confirm(`Dismantle ${n} arm${n === 1 ? '' : 's'} for ${essence} Essence?`)) return;
      const got = dismantleArms(UI.armPick);
      UI.armPick = null;
      save();
      toast(`🔨 Dismantled ${n} arm${n === 1 ? '' : 's'} · ✨+${got} Essence`);
      hub('gear');
    }, t.parentElement);
    on('[data-dismantle-arm]', 'click', b => {
      const id = b.dataset.dismantleArm, a = ownedArm(id);
      if (!a) return;
      const essence = a.move ? E.armEssence(a.move) : E.gearArmEssence(a);
      if (!confirm(`Dismantle ${a.n} for ${essence} Essence?`)) return;
      S.essence += essence;
      S.moveArms = S.moveArms.filter(m => m.id !== id);
      S.gear.arms = S.gear.arms.filter(name => name !== id);
      clearGear('arm', id);
      hub('gear');
    }, t);
  }

  // ---------------- Moves ----------------
  function mountLevelChoice(section, fighter, onConfirm, confirmButton = null) {
    // The reward preview owns its own canvas. Retire the arena before creating it.
    if (BT?.ended && BT.scene === VIEW) BT.scene = null;
    setView(null);
    const slot = fighter.pendingChoices[0];
    const unlocked = PROFILE.enhMastery.unlocked;
    const choices = E.standardChoices(fighter, slot, unlocked);
    const compact = !!confirmButton;
    const keyOf = choice => choice.type || choice.element;
    section.dataset.choiceOptions = JSON.stringify(choices.map(keyOf));
    const infoOf = choice => choice.type ? ENHANCERS[choice.type] : ELEMENTS[choice.element];
    const wordOf = choice => choice.type ? D.enhancerTag(choice.type) : choice.element;
    const badgeOf = choice => choice.type ? `<span class="enh-tag" title="${esc(infoOf(choice).desc)}">${esc(wordOf(choice))}</span>` : esc(wordOf(choice));
    const colorOf = choice => choice.type ? (['enemy', 'any'].includes(infoOf(choice).target) ? '#ff779e' : '#69e3be') : infoOf(choice).color;
    // The emblem the choice earns: an enhancer tile, the subclass crest or the speciality crest.
    const emblemOf = choice => choice.type ? enhEm(choice.type)
      : slot === 'special' ? EM.subclass(fighter.cls, choice.element)
      : slot === 'ultimate' && fighter.subclass ? EM.speciality(fighter.cls, fighter.subclass, choice.element) : elEm(choice.element);
    const spriteOf = choice => {
      const current = spriteForChar(fighter);
      if (fighter.spriteMode === 'custom') return current;
      if (slot === 'special') return D.SUBCLASS_SPRITES[fighter.cls]?.[choice.element] || current;
      if (slot === 'ultimate') return window.AVLpc?.specialityKey(subclassSprite(fighter), choice.element) || current;
      return current;
    };
    const heading = {
      enhancer: ['Choose your enhancer', 'Pick your first technique from your class’s enhancers.'],
      special: ['Choose your subclass', 'Your subclass shapes your Special move and changes your sprite.'],
      ultimate: ['Choose your specialty', `Choose an Ultimate from your ${fighter.subclass?.name || fighter.cls} path.`],
    }[slot];
    let selected = choices.find(choice => choice.type && choice.type === fighter._preferredEnhancer) || choices[0];
    let preview = null, previewTimer = null, previewFailed = false, previewCanvas = null, onPreviewLost = null, confirmed = false;
    const onPreviewVis = () => { if (preview && !preview._dead) preview.pause?.(document.hidden, 'hidden'); };
    document.addEventListener('visibilitychange', onPreviewVis);
    const stopPreview = () => {
      clearInterval(previewTimer); previewTimer = null;
      document.removeEventListener('visibilitychange', onPreviewVis);
      if (previewCanvas && onPreviewLost) previewCanvas.removeEventListener('webglcontextlost', onPreviewLost);
      previewCanvas = null; onPreviewLost = null;
      if (preview) { preview.destroy(); preview = null; }
    };
    section.innerHTML = `<div class="level-choice-head"><span>LEVEL ${D.SLOT_UNLOCK[slot]} · ${esc(fighter.name)}</span><h3 tabindex="-1">${heading[0]}</h3><p>${esc(heading[1])}</p></div>
      <div class="level-choice-stage" style="--elc:${colorOf(selected)}"><canvas id="level-choice-arena" aria-label="Battle preview"></canvas><div class="level-choice-fallback">${pxIcon(spriteOf(selected), 96)}</div><span class="level-choice-caption"></span></div>
      ${compact ? `<div class="level-choice-picker">
        <button class="btn ghost" data-choice-offset="-1" aria-label="Previous reward option" ${choices.length < 2 ? 'disabled' : ''}>‹</button>
        <div class="level-choice-selected" aria-live="polite"></div>
        <button class="btn ghost" data-choice-offset="1" aria-label="Next reward option" ${choices.length < 2 ? 'disabled' : ''}>›</button>
      </div>` : `<div class="level-choice-options">${choices.map(choice => `<button class="btn level-choice-option" data-choice="${keyOf(choice)}" style="--elc:${colorOf(choice)}"><b>${emblemOf(choice)} ${esc(choice.name)}</b><small>${badgeOf(choice)}${choice.type && masteredEnh(fighter.cls, choice.type) ? ' ★' : ''}</small></button>`).join('')}</div>`}
      <p class="level-choice-desc"></p><p class="level-choice-title path-title"></p>${confirmButton ? '' : '<button class="btn primary level-choice-confirm" id="confirm-path"></button>'}`;
    const confirm = confirmButton || section.querySelector('#confirm-path');
    const showPreview = () => {
      clearInterval(previewTimer); previewTimer = null;
      section.querySelectorAll('[data-choice]').forEach(button => {
        const active = button.dataset.choice === keyOf(selected);
        button.classList.toggle('sel', active);
        button.setAttribute('aria-pressed', active);
      });
      if (compact) {
        const label = section.querySelector('.level-choice-selected');
        label.dataset.choice = keyOf(selected);
        label.innerHTML = `<b>${emblemOf(selected)} ${esc(selected.name)}</b><small>${badgeOf(selected)}${selected.type && masteredEnh(fighter.cls, selected.type) ? ' ★' : ''} · ${choices.indexOf(selected) + 1} / ${choices.length}</small>`;
      }
      section.querySelector('.level-choice-desc').innerHTML = selected.type ? esc(D.enhancerWords(selected.type, ENHANCERS[selected.type].ap(fighter.level))) : ELEMENTS[selected.element] ? elRule(selected.element) : esc(infoOf(selected).desc);
      const earns = slot === 'special' ? PT.titleFor(fighter.cls, selected.element) : slot === 'ultimate' && fighter.subclass ? PT.titleFor(fighter.cls, fighter.subclass.element, selected.element) : null;
      section.querySelector('.level-choice-title').innerHTML = pathTitleLine(earns);
      confirm.textContent = `Choose ${selected.name}`;
      section.querySelector('.level-choice-stage').style.setProperty('--elc', colorOf(selected));
      section.querySelector('.level-choice-caption').textContent = `${selected.name} · ${wordOf(selected)}`;
      const sprite = spriteOf(selected);
      section.querySelector('.level-choice-fallback').innerHTML = pxIcon(sprite, 96);
      const canvas = section.querySelector('#level-choice-arena');
      if (previewFailed || !R.Battle3D?.supported()) return;
      const fallback = () => {
        previewFailed = true;
        canvas.style.display = '';
        stopPreview();
      };
      try {
        const hero = { uid: 'level-hero', side: 'party', name: fighter.name, cls: fighter.cls, hp: 1000, maxHp: 1000, stamina: 100, spd: 55, dead: false, barrier: 0, shield: 0, parry: 0 };
        const foe = { uid: 'level-foe', side: 'enemy', name: 'Training Dummy', cls: 'FIGHTER', hp: 1000, maxHp: 1000, stamina: 100, spd: 40, dead: false, barrier: 0, shield: 0, parry: 0 };
        if (!preview) {
          canvas.style.display = 'block';
          previewCanvas = canvas; onPreviewLost = fallback;
          canvas.addEventListener('webglcontextlost', fallback, { once: true });
          preview = new R.Battle3D(canvas, { units: [hero, foe], events: [], anims: [], current: null, over: false }, { biome: 'outskirts', preview: true, spriteFor: u => u.side === 'party' ? sprite : 'en_Hill Bandit' });
          const V3 = window.THREE.Vector3;
          preview.shots.length = 0; preview.shot = null;
          const focus = preview.units.get(hero.uid).home.clone().lerp(preview.units.get(foe.uid).home, confirmButton ? 0.5 : 0.25);
          const radius = confirmButton ? 8.3 : 7.2;
          preview.play({ name: 'orbit', dur: Infinity, startAngle: Math.PI / 2, fn: (_, elapsed) => { const angle = Math.PI / 2 + elapsed * 0.00028; return { pos: focus.clone().add(new V3(Math.cos(angle) * radius, 3.7, Math.sin(angle) * radius)), look: focus.clone().add(new V3(0, 0.85, 0)), fov: 37, pullback: 1 }; } });
        } else {
          preview.clearFx?.();
          preview.motion.clear();
          preview.setUnitSprite(hero.uid, sprite);
        }
        const pulse = () => {
          if (!preview || preview._dead) return;
          const comboElements = selected.element === 'DRACONIC' ? [E.equippedMove(fighter, 'basic')?.element, E.equippedMove(fighter, 'special')?.element].filter(Boolean) : null;
          const now = performance.now();
          if (selected.type) {
            const target = ['enemy', 'any'].includes(ENHANCERS[selected.type].target) ? foe : hero;
            preview.motion.set(hero.uid, { kind: 'cast', t0: now + 250, dur: 700, to: target.uid });
            previewEnhancer(preview, selected.type, hero.uid, target.uid, now);
            if (target === foe) preview.motion.set(foe.uid, { kind: 'hit', t0: now + 550, dur: 390 });
            if (selected.type === 'HLT' || selected.type === 'CREATION') {
              preview.pops.push({ uid: hero.uid, text: '+HP', color: '#6cf0a5', big: false, n: 0, t0: now + 650, dur: 1100 });
            }
          } else {
            previewStrike(preview, selected.element, hero.uid, foe.uid, now,
              { name: selected.name, comboElements, special: slot === 'special', ultimate: slot === 'ultimate' });
          }
        };
        pulse(); previewTimer = setInterval(pulse, 2800);
      } catch (error) { console.warn('Level preview unavailable', error); fallback(); }
    };
    on('[data-choice]', 'click', button => {
      selected = choices.find(choice => keyOf(choice) === button.dataset.choice);
      showPreview();
    }, section);
    on('[data-choice-offset]', 'click', button => {
      selected = choices[(choices.indexOf(selected) + Number(button.dataset.choiceOffset) + choices.length) % choices.length];
      showPreview();
    }, section);
    confirm.addEventListener('click', () => {
      if (confirmed) return;
      const move = E.chooseStandardMove(fighter, slot, keyOf(selected), unlocked);
      if (!move) return;
      confirmed = true;
      confirm.disabled = true;
      const titles = grantPathTitles([fighter]);
      save();
      if (titles.length) toast(titles.map(title => `${EM.ability('title')} ${esc(D.MENU_PANELS.subclass.newTitle)}: <b>${esc(title.n)}</b><br><span class="small">${esc(PT.words(title))}</span>`).join('<br>'));
      stopPreview();
      onConfirm(move);
    });
    showPreview();
    return stopPreview;
  }

  function movesTab(t) {
    const c = char(S.editChar) || S.roster[0];
    S.editChar = c.id;
    const choice = c.pendingChoices?.length ? '<div class="panel level-choice" id="hub-level-choice" style="margin-bottom:10px"></div>' : '';
    const back = `<div class="subnav gear-back"><button class="btn chip" data-sub="partyView|detail">◀ ${esc(c.name)}</button></div>`;
    const slots = subnav('moves-slot', D.SLOT_ORDER.map(s => [s, `${EM.mark(s)} ${D.SLOT_LABEL[s]} · ${c.moves.filter(m => m.slot === s).length}`]), 'basic', 'mini');
    const slot = slots.cur;
    const pg = paged('moves-' + slot, c.moves.filter(m => m.slot === slot), fitRows(90, 110));
    const body = `<div class="panel">${slots.html}
      <p class="muted small">Equip learned moves for free. Move Arms are learned by using them. ReArm one to keep training it. At Lv 10 it fits any unlocked slot and keeps its stamina cost.</p>
      <div class="movelist">${pg.items.map(m => {
        const equipped = D.SLOT_ORDER.find(s => c.equipped[s] === m.id);
        const mastered = m.armLevel === E.MAX_ARM_LEVEL;
        const slots = D.SLOT_ORDER.filter(s => E.canEquipMove(c, m, s) && s !== equipped && (m.armLevel || c.level >= D.TRAIN_UNLOCK));
        return moveLine(m, c, `<span class="mv-actions">
          ${equipped ? `<span class="tag">${mastered ? D.SLOT_LABEL[equipped] + ' equipped' : 'Equipped'}</span>` : ''}
          ${slots.map(s => `<button class="btn small" data-equip="${esc(m.id)}" data-move-slot="${s}">${mastered ? D.SLOT_LABEL[s] : 'Equip'}</button>`).join('')}
          ${m.armLevel ? `<button class="btn small ghost" data-rearm="${esc(m.id)}" title="Return to Gear">ReArm</button>`
            : E.distillBlock(c, m.id) ? '' : `<button class="btn small ghost" data-distill-move="${esc(m.id)}" title="Forget this move and turn it into Essence" aria-label="Distill ${esc(m.name)} for ${E.distillValue(m)} Essence">✨+${E.distillValue(m)}</button>`}
        </span>`);
      }).join('') || '<div class="muted small">None learned yet.</div>'}</div>${pg.html}</div>`;
    t.innerHTML = `${rosterChips(c)}${back}${choice || body}`;
    on('[data-ch]', 'click', b => { S.editChar = b.dataset.ch; hub('moves'); }, t);
    const choicePanel = t.querySelector('#hub-level-choice');
    if (choicePanel) {
      const cleanup = mountLevelChoice(choicePanel, c, move => {
        toast(`${esc(c.name)} learned ${esc(move.name)}!`);
        hub('moves');
      });
      setView({ destroy: cleanup });
    }
    const unequipMove = m => {
      for (const slot of D.SLOT_ORDER) if (c.equipped[slot] === m.id) delete c.equipped[slot];
    };
    on('[data-equip]', 'click', b => {
      const m = c.moves.find(x => x.id === b.dataset.equip), slot = b.dataset.moveSlot;
      if (!E.canEquipMove(c, m, slot) || (!m.armLevel && c.level < D.TRAIN_UNLOCK)) return;
      const previousSlot = D.SLOT_ORDER.find(s => c.equipped[s] === m.id);
      const displaced = E.equippedMove(c, slot);
      unequipMove(m);
      c.equipped[slot] = m.id;
      if (previousSlot && E.canEquipMove(c, displaced, previousSlot)) c.equipped[previousSlot] = displaced.id;
      E.ensureUnlockedMoves(c);
      hub('moves');
    }, t);
    on('[data-rearm]', 'click', b => {
      const m = c.moves.find(x => x.id === b.dataset.rearm && x.armLevel);
      if (!m || !confirm(`ReArm ${m.name}? It returns to Gear at Lv ${m.armLevel} to keep training, and is learned again after ${E.armUsesToLearn(m)} uses.`)) return;
      m.learned = false; m.armUses = 0;
      c.moves = c.moves.filter(move => move !== m);
      unequipMove(m);
      E.ensureUnlockedMoves(c);
      S.moveArms.push(m);
      UI.gear = 'arms';
      hub('gear');
    }, t);
    on('[data-distill-move]', 'click', b => {
      const m = c.moves.find(x => x.id === b.dataset.distillMove);
      if (!m || E.distillBlock(c, m.id)) return;
      if (!confirm(`Forget ${m.name} and turn it into ✨ ${E.distillValue(m)} Essence?`)) return;
      const gain = E.distillMove(c, m.id); S.essence += gain; AU.sfx('coin'); save();
      toast(`${esc(c.name)} distilled <b>${esc(m.name)}</b> into <b>✨ ${fmt(gain)} Essence</b>.`);
      hub('moves');
    }, t);
  }

  // ---------------- Dojo ----------------
  /** Dojo listings: random real arms (and a couple of enhancers), priced by AP + slot. */
  function dojoStock(ri) {
    const key = `arms:${ri}:${S.shopSeed}`;
    if (!S.dojoStock || S.dojoStock.key !== key) {
      const r = D.REGIONS[ri] || D.REGIONS[0];
      const lvl = Math.max(r.minLevel, partyAvgLevel());
      const els = [...new Set([...(r.enemies || []).map(e => e.element), ...D.PLAYABLE_ELEMENTS])];
      const slots = ['basic', 'basic', 'special', 'special', 'ultimate', 'enhancer'];
      const stock = [];
      for (const slot of slots) {
        const known = stock;
        const m = E.generateShopMove(lvl, {
          slot,
          elements: slot === 'ultimate' ? [...els.slice(0, 8 + ri * 2), 'DRACONIC'] : els.slice(0, 8 + ri * 2),
          known,
        });
        stock.push({ ...m, price: E.moveShopPrice(m) });
      }
      S.dojoStock = { key, stock };
    }
    return S.dojoStock.stock;
  }
  function dojoBuyPrice(m, c) {
    let p = m.price != null ? m.price : E.moveShopPrice(m);
    if (m.slot !== 'enhancer' && m.element === c.element) p = Math.round(p * 0.75);
    return p;
  }
  /** Region for Dojo stock: shop open arg, else int:<ri>:dojo / town:<ri>, else last inn. */
  function dojoRegion() {
    if (S.dojoRi != null) return S.dojoRi;
    const map = S.world && S.world.map;
    if (typeof map === 'string') {
      const parts = map.split(':');
      if (parts[0] === 'int' && parts.length >= 3) return +parts[1] || 0;
      if (parts[0] === 'town') return +parts[1] || 0;
    }
    return S.lastInn || 0;
  }
  function dojoTab(t) {
    const c = char(S.editChar) || S.roster[0];
    S.editChar = c.id;
    const ri = dojoRegion();
    const stock = dojoStock(ri);
    const locked = c.level < D.TRAIN_UNLOCK;
    const dsub = subnav('dojo', [['train', '💪 Training'], ['arms', '🏯 Arms'], ['affinity', `🧬 Affinities${c.affinity && (c.affinity.weak.length || c.affinity.choose.length) ? ' ⚠️' : ''}`], ...(S.gear.pets.includes('Chick') ? [['chick', '🐥 Chick']] : [])], 'train');
    if (dsub.cur === 'train') {
      // Gems buy levels (General trainer) and class tiers (Specialist). Prices: D.ECONOMY via the engine.
      const lvCost = E.levelTrainCost(c), tier = E.classTier(c), next = E.tierTrainInfo(c);
      const tierBlock = !next ? '<span class="tag">Max tier</span>'
        : c.level < next.level ? `<span class="tag">🔒 Lv ${next.level}</span>`
        : `<button class="btn primary" id="train-tier" ${S.ws.gems >= next.gems ? '' : 'disabled'}>Train · 💎 ${fmt(next.gems)}</button>`;
      t.innerHTML = `${rosterChips(c)}${dsub.html}
        <div class="panel train-card"><div class="train-head"><span class="train-ico">🥋</span><div><h3>General trainer</h3><p class="muted small">Spend gems to gain a level. Same as levelling from battle: new moves and slots still unlock.</p></div></div>
          <div class="train-row"><div><small>LEVEL</small><b>${c.level}</b><span class="muted small">/ ${D.ECONOMY.maxLevel}</span></div>
          ${lvCost == null ? '<span class="tag">Max level</span>' : `<button class="btn primary" id="train-level" ${S.ws.gems >= lvCost ? '' : 'disabled'}>+1 level · 💎 ${fmt(lvCost)}</button>`}</div></div>
        <div class="panel train-card" style="margin-top:10px"><div class="train-head"><span class="train-ico">🎓</span><div><h3>Specialist</h3><p class="muted small">Raise ${esc(c.name)}'s class tier. Higher tiers strengthen class perks (Mage power, Tank shields, Healer heals), Focus gains and Resolve. Each tier costs more and needs a higher level.</p></div></div>
          <div class="train-row"><div><small>CLASS TIER</small><b>${tier}</b><span class="muted small">/ ${D.ECONOMY.maxTier}</span></div>${tierBlock}</div>
          <div class="tier-pips">${Array.from({ length: D.ECONOMY.maxTier }, (_, i) => `<i class="${i < tier ? 'on' : ''}"></i>`).join('')}</div></div>
        <div class="panel train-card" style="margin-top:10px"><div class="train-head"><span class="train-ico">🎯</span><div><h3>Battle Tutorial</h3><p class="muted small">Practice every battle mechanic on a Training Dummy with a borrowed fighter. Free, and your save is untouched.</p></div></div>
          <div class="train-row"><span class="spacer"></span><button class="btn" id="train-practice">Train with the dummy</button></div></div>
        <p class="hub-help small">You have 💎 ${fmt(S.ws.gems)} gems. Mine ore and crystals, beat rivals and bosses, climb the Abyss, or trade gold at a Guild Hall.</p>`;
      on('[data-ch]', 'click', b => { S.editChar = b.dataset.ch; hub('dojo'); }, t);
      on('#train-practice', 'click', () => { save(); startPractice('dojo'); });
      on('#train-level', 'click', () => {
        const cost = E.levelTrainCost(c);
        if (cost == null || S.ws.gems < cost) return;
        S.ws.gems -= cost;
        const learned = E.trainLevel(c) || [];
        c.hp = null; AU.sfx('coin'); save();
        toast(`🥋 ${esc(c.name)} reached <b>Lv ${c.level}</b>!${learned.length ? ` Learned ${learned.map(m => `<b>${esc(m.name)}</b>`).join(', ')}.` : ''}${c.pendingChoices?.length ? ' A new move choice waits in Moves.' : ''}`);
        hub('dojo');
      }, t);
      on('#train-tier', 'click', () => {
        const info = E.tierTrainInfo(c);
        if (!info || S.ws.gems < info.gems || !E.trainTier(c)) return;
        S.ws.gems -= info.gems; AU.sfx('coin'); save();
        toast(`🎓 ${esc(c.name)} is now <b>Tier ${c.classTier}</b>!`);
        hub('dojo');
      }, t);
      return;
    }
    if (dsub.cur === 'chick') {
      const ready = S.roster.some(fighter => fighter.level >= CHICK_RETRAIN_LEVEL) && S.gold >= CHICK_RETRAIN_PRICE;
      t.innerHTML = `${rosterChips(c)}${dsub.html}<section class="panel chick-training"><h3>Retrain Chick</h3>
        <p>Requires a level-${CHICK_RETRAIN_LEVEL} fighter and ${CHICK_RETRAIN_PRICE} gold.</p>
        <div class="row">${[['heal', '❤️ Healing Chirp'], ['attack', '👊 Peck']].map(([mode, label]) =>
          `<button class="btn" data-chick-mode="${mode}" ${S.chickMode === mode || !ready ? 'disabled' : ''}>${label}${S.chickMode === mode ? ' · Active' : ''}</button>`).join('')}</div></section>`;
      on('[data-ch]', 'click', b => { S.editChar = b.dataset.ch; hub('dojo'); }, t);
      on('[data-chick-mode]', 'click', b => {
        const mode = b.dataset.chickMode;
        if (!ready || S.gold < CHICK_RETRAIN_PRICE || S.chickMode === mode) return;
        S.gold -= CHICK_RETRAIN_PRICE;
        S.chickMode = mode;
        hub('dojo');
      }, t);
      return;
    }
    if (dsub.cur === 'affinity') {
      t.innerHTML = `${rosterChips(c)}${dsub.html}${affinityPanel(c)}`;
      on('[data-ch]', 'click', b => { S.editChar = b.dataset.ch; hub('dojo'); }, t);
      on('[data-aff]', 'click', b => {
        const [el, action] = b.dataset.aff.split('|');
        const cost = E.affinityCost(c, action);
        if (S.gold < cost) return toast(`You need 🪙 ${fmt(cost)}.`);
        if (!E.trainAffinity(c, el, action)) return;
        S.gold -= cost; save();
        toast(action === 'resist' ? `${esc(c.name)} trained ${elEm(el)} ${el} into a <b>resistance</b>.` : `${esc(c.name)} is no longer weak to ${elEm(el)} ${el}.`);
        hub('dojo');
      }, t);
      on('[data-final]', 'click', b => {
        const [el, kind] = b.dataset.final.split('|');
        if (!E.chooseAffinity(c, el, kind)) return;
        save(); toast(`${esc(c.name)} now <b>${kind === 'repel' ? 'repels' : 'absorbs'}</b> ${elEm(el)} ${el}!`); hub('dojo');
      }, t);
      return;
    }
    t.innerHTML = `
      ${rosterChips(c)}${dsub.html}
      <div class="panel">
        <h3>🏯 Arms</h3>
        ${locked ? `<p class="muted">Unlocks at Lv ${D.TRAIN_UNLOCK}.</p>` : ''}
        <div class="movelist">${stock.map((mv, i) => {
          const price = dojoBuyPrice(mv, c);
          const knows = c.moves.some(x => x.name === mv.name);
          const slotOk = E.slotUnlocked(c, mv.slot);
          const can = !locked && !mv.sold && !knows && slotOk && S.gold >= price;
          const why = mv.sold ? '<span class="tag">Sold</span>'
            : knows ? '<span class="tag">Owned</span>'
            : !slotOk ? `<span class="tag">🔒 Lv ${D.SLOT_UNLOCK[mv.slot]}</span>`
            : buyBtn(i, price, mv, !can);
          return moveLine(mv, c, ` <span class="spacer"></span>${why}`);
        }).join('')}</div>
      </div>`;
    on('[data-ch]', 'click', b => { S.editChar = b.dataset.ch; hub('dojo'); }, t);
    on('[data-buy]', 'click', b => {
      const mv = stock[+b.dataset.buy];
      if (!mv || mv.sold || c.level < D.TRAIN_UNLOCK || !E.slotUnlocked(c, mv.slot)) return;
      if (c.moves.some(x => x.name === mv.name)) return;
      const price = dojoBuyPrice(mv, c);
      if (S.gold < price) return;
      S.gold -= price;
      mv.sold = true;
      const { price: _p, sold: _s, ...clean } = mv;
      const m = moveArm(clean);
      S.moveArms.push(m);
      save();
      modal(`<h2>Bought!</h2>${moveLine(m, c)}
        <div class="row" style="margin-top:12px"><span class="spacer"></span><button class="btn" id="x">Close</button><button class="btn primary" id="eq">Equip</button></div>`, md => {
        on('#x', 'click', () => { closeModal(); hub('dojo'); }, md);
        on('#eq', 'click', () => { gearOf(c).arm = m.id; closeModal(); hub('dojo'); }, md);
      });
      save();
    }, t);
  }

  // ---------------- Bag ----------------
  function useItem(id) {
    const it = ITEMS[id];
    if (!S.items[id]) return toast('You have none left.');
    if (it.overworldOnly && !(S.world && S.world.map === 'world')) return toast('Tents can only be pitched in the wilds.');
    let did = false;
    for (const c of partyChars()) {
      const mx = maxHpOf(c), cur = hpOf(c);
      if (cur <= 0 && it.revive) { c.hp = Math.round(mx * it.revive); did = true; }
      else if (cur > 0 && it.heal && cur < mx) { c.hp = Math.min(mx, cur + Math.round(mx * it.heal)); if (c.hp >= mx) c.hp = null; did = true; }
    }
    if (!did) return toast('It would have no effect right now.');
    S.items[id]--; save();
    toast(`Used <b>${it.name}</b>.`);
    return true;
  }
  function bagTab(t) {
    const ids = Object.keys(ITEMS).filter(id => !ITEMS[id].noShop || S.items[id]);
    const sub = subnav('bag', [['items', '🎒 Items'], ['finds', '🦴 Finds'], ['tools', '🧰 Tools'], ['party', '❤️ Party']], 'items');
    let body;
    if (sub.cur === 'items') {
      const pg = paged('bag-items', ids, fitRows(66, 130));
      // Read-only wallet: the three currencies at a glance (spent in shops, the Dojo and Party).
      body = `<div class="wallet-strip" aria-label="Wallet">
          <span class="wcur gold">${pxIcon('ui_coin', 26)}<span><b><span data-wallet="gold">${fmt(S.gold)}</span></b><small>Gold</small></span></span>
          <span class="wcur gem">${pxIcon('i_gem', 26)}<span><b><span data-wallet="gems">${fmt(S.ws.gems)}</span></b><small>Gems</small></span></span>
          <span class="wcur ess"><i aria-hidden="true">✨</i><span><b><span data-wallet="essence">${fmt(S.essence)}</span></b><small>Essence</small></span></span>
        </div><div class="panel"><p class="muted small" style="margin-top:0">Items heal your party outside battle. Buy more at any town's Item Shop.</p>
        <div class="movelist">${pg.items.map(id => { const it = ITEMS[id]; const n = S.items[id] || 0; return `<div class="mv">${pxIcon(it.icon, 28)} <div><b>${it.name}</b> <span class="muted small">×${n}</span><div class="small muted">${esc(it.desc)}</div></div><span class="spacer"></span><button class="btn small" data-use="${id}" ${n ? '' : 'disabled'}>Use</button></div>`; }).join('')}</div>${pg.html}</div>`;
    } else if (sub.cur === 'tools') {
      // Tools come from AVData.TOOLS; traps are counted, the rest are owned or not.
      body = `<div class="panel"><div class="toolgrid">
        ${Object.entries(D.TOOLS).map(([k, t2]) => { const n = t2.consumable ? (S.ws.tools[k] || 0) : 0, own = t2.consumable ? n > 0 : !!S.ws.tools[k]; return `<div class="tooltile${own ? '' : ' off'}">${pxIcon(t2.icon, 28)}<div><b>${t2.name}${t2.consumable ? ` ×${n}` : ''}</b><small>${own ? esc(t2.desc.split('. ')[0]) : E.toolLockLevel(k, toolLevel()) ? `🔒 Unlocks at Lv ${t2.level}` : `Outfitters (🏯): ${E.toolPrice(k)}g`}</small></div></div>`; }).join('')}
      </div><div class="movelist" style="margin-top:6px">
        <div class="mv" style="${S.ws.tools.music ? '' : 'opacity:.45'}"><span class="jb-ico">${D.MUSIC.player.emoji}</span> <div><b>${D.MUSIC.player.name}</b><div class="small muted">${S.ws.tools.music ? esc(songOf(AU.jukeboxSong())?.title ? `Playing: ${songOf(AU.jukeboxSong()).title}` : 'Play any song in the game') : 'Not owned: sold by General Stores (🏪)'}</div></div><span class="spacer"></span>${S.ws.tools.music ? '<button class="btn small" id="bag-music">🎵 Play</button>' : ''}</div>
        ${S.ws.keys.vault ? `<div class="mv">${pxIcon('o_key', 28)} <div><b>Vault Key</b><div class="small muted">Opens the Desert Vault.</div></div></div>` : ''}
      </div></div>`;
    } else if (sub.cur === 'finds') {
      // Materials and archaeological finds (AVData.FIELD_ITEMS); sold at Outfitters, wood crafts traps.
      const have = Object.keys(D.FIELD_ITEMS).filter(id => S.field.mats[id]);
      const pg = paged('bag-finds', have, fitRows(52, 190));
      const wood = S.field.mats.wood || 0, need = D.FIELD.trapWood;
      body = `<div class="panel"><div class="row" style="gap:8px;align-items:center;margin-bottom:6px"><span class="small muted">Worth <b>${fmt(fieldSaleValue())}</b> gold at any Outfitter (🏯).</span><span class="spacer"></span>
          <button class="btn small${wood >= need ? ' primary' : ''}" id="craft-trap" ${wood >= need ? '' : 'disabled'}>${pxIcon('tool_trap', 18, 'vertical-align:-4px;')} Craft trap (${need} wood)</button></div>
        ${have.length ? `<div class="movelist">${pg.items.map(id => { const f = D.FIELD_ITEMS[id]; return `<div class="mv">${pxIcon(f.icon, 28)} <div><b>${f.name}</b> <span class="muted small">×${S.field.mats[id]}</span><div class="small muted">${esc(f.desc)} · ${f.value}g each</div></div></div>`; }).join('')}</div>${pg.html}`
          : `<p class="muted small">Nothing yet. Dig mounds and bones with a 🪏 shovel, chop trees with an 🪓 axe, and hunt animals for pelts and feathers.</p>`}</div>`;
    } else {
      body = `<div class="pcards">${partyChars().map(partyCard).join('')}</div>`;
    }
    t.innerHTML = `${sub.html}${body}`;
    on('#craft-trap', 'click', () => { if ((S.field.mats.wood || 0) < D.FIELD.trapWood) return; S.field.mats.wood -= D.FIELD.trapWood; if (!S.field.mats.wood) delete S.field.mats.wood; S.ws.tools.trap = (S.ws.tools.trap || 0) + 1; save(); AU.sfx('item'); toast(`Crafted a <b>Cage Trap</b> (×${S.ws.tools.trap}).`); hub('bag'); }, t);
    on('[data-use]', 'click', b => { if (useItem(b.dataset.use)) hub('bag'); }, t);
    on('#bag-music', 'click', () => jukeboxModal({ onClose: () => { if (t.isConnected) bagTab(t); } }), t);
  }

  /** Affinities a fighter takes into battle: earned (created fighters), the card's, or its element's defaults. */
  function battleAffinity(c) {
    if (c.affinity) return { ...c.affinity, earned: true };
    if (c.aff) return affinityOf(c);
    const el = ELEMENTS[c.element] || {};
    return { weak: el.weak || [], resist: el.resist || [], immune: [], repel: [], absorb: [] };
  }
  const AFF_DETAIL = [['weak', '⚠️', 'Weak', 'takes extra damage'], ['resist', '🛡️', 'Resists', 'takes less damage'], ['immune', '🚫', 'Immune', 'takes no damage'],
    ['repel', '↩️', 'Repels', 'bounces the hit back'], ['absorb', '🌀', 'Absorbs', 'heals from the hit']];
  /** Bag › Party: a battle-style card per active fighter with a sprite preview, stats and affinities in detail.
   *  Godot: a PanelContainer scene per fighter (same data as the battle party card). */
  function partyCard(c, pick = false) {
    const st = E.charStats(c), hp = hpOf(c), a = battleAffinity(c), A = D.AFFINITY, g = gearOf(c);
    const elName = e => `${elEm(e)} ${e[0]}${e.slice(1).toLowerCase()}`;
    const rows = AFF_DETAIL.filter(([k]) => (a[k] || []).some(e => ELEMENTS[e])).map(([k, ico, label, what]) => `<div class="pc-aff-row aff-${k}">
        <span class="pc-aff-k">${ico} ${label}</span><span class="pc-aff-els">${a[k].filter(e => ELEMENTS[e]).map(e => {
          const prog = a.earned && k === 'resist' ? [a.resisted?.[e] || 0, A.immunityDamage(c.level), 'to immunity']
            : a.earned && k === 'immune' && !a.choose?.includes(e) ? [a.blocked?.[e] || 0, A.finalDamage(c.level), 'to Repel/Absorb'] : null;
          return `<span class="pc-el" style="${elc(e)}" title="${esc(label)} ${e}: ${what}">${elName(e)}${prog ? `<i class="pc-prog" title="${fmt(prog[0])} / ${fmt(prog[1])} ${prog[2]}"><em style="width:${Math.min(100, 100 * prog[0] / prog[1])}%"></em></i>` : ''}</span>`;
        }).join('')}</span></div>`).join('');
    const arm = ownedArm(g.arm), pet = activePet(c);
    const active = S.party.includes(c.id);
    // pick: Party tab list, where the card is a button into the fighter's detail view and shows Active / Bench
    return `<article class="pcard${hp <= 0 ? ' ko' : ''}${pick ? ` pick${active ? '' : ' bench'}` : ''}" style="${elc(c.element)}"${pick ? ` data-open-char="${c.id}" role="button" tabindex="0" aria-label="Open ${esc(c.name)}"` : ''}>
      <div class="pc-art">${pxIcon(spriteForChar(c), 76)}<span class="pc-lv">Lv ${c.level}</span>${c.isHero ? '<span class="pc-you">⭐</span>' : ''}</div>
      <div class="pc-main">
        <div class="pc-name"><b>${esc(c.name)}</b><span class="pc-tier" title="Class tier">T${E.classTier(c)}</span>${pick ? `<span class="pc-state ${active ? 'on' : ''}">${active ? 'Active' : 'Bench'}</span>` : ''}</div>
        <div class="pc-tags">${clsTag(c.cls)}${elTag(c.element)}</div>
        <div class="pc-hp"><div class="xpbar hpbar"><i style="width:${Math.max(0, 100 * hp / st.maxHp)}%"></i></div><span>${fmt(hp)} / ${fmt(st.maxHp)}</span></div>
        <div class="pc-stats"><span class="atk"><i>${EM.mark('atk')}</i><small>ATK</small><b>${fmt(st.atk)}</b></span><span class="def"><i>${EM.mark('def')}</i><small>DEF</small><b>${fmt(st.def)}</b></span><span class="spd"><i>${EM.mark('spd')}</i><small>SPD</small><b>${fmt(st.spd)}</b></span></div>
      </div>
      <div class="pc-aff">${rows || '<p class="pc-none">No weaknesses or resistances.</p>'}</div>
      <div class="pc-gear"><span class="${g.title ? '' : 'off'}">${EM.mark('title')} ${esc(g.title || 'No title')}</span><span class="${arm ? '' : 'off'}">${arm ? armIcon(arm.k) : EM.mark('arm')} ${esc(arm?.n || 'No arm')}</span><span class="${pet ? '' : 'off'}">${EM.mark('summon')} ${esc(pet?.n || 'No summon')}</span>${g.talisman ? `<span>🔶 ${esc(talismanName(g.talisman))}</span>` : ''}</div>
      ${hp <= 0 ? '<p class="pc-ko">💀 Knocked out. Rest at an Inn or use a Spirit Orb.</p>' : ''}
    </article>`;
  }

  // ------------------------------------------------------------------
  //  Open world
  // ------------------------------------------------------------------
  const digitalClear = key => !!S.ws.gone[DW.fightUid(key)];
  const digitalRelays = () => DW.relayIds.filter(digitalClear).length;
  const digitalAccess = () => digitalRelays() === DW.relayIds.length;

  function gateOpen(g) {
    if (g.lock === DW.gateLock) return digitalAccess();
    if (g.type === 'door') return !!S.ws.keys[g.lock];
    return true;
  }

  function storyObjective() {
    const ri = D.REGIONS.findIndex(r => cleared(r.id) < r.stages.length);
    if (ri < 0) return null;
    const region = D.REGIONS[ri];
    return { ri, next: cleared(region.id), boss: region.stages.length - 1, region };
  }
  const journeyFight = (mapId, key) => {
    const scene = AJ.scenes.get(mapId);
    return scene?.fights?.find(entry => entry.key === key) || scene?.ambushes?.find(entry => entry.key === key);
  };
  const journeyCleared = (mapId, key) => AR.cleared(S, mapId, key); // one answer for walked fights and Mission Board scenarios
  /** A scenario scene whose every foe is now beaten, the first time: its Mission Board scenario. Else null. */
  function clearedScenario(mapId) {
    const scene = AJ.scenes.get(mapId), id = scene?.mission;
    const m = id && MS && MS.board(scene.campaign.universe)?.byId.get(id);
    if (!m || MS.isDone(S.ws.keys, id) || !scene.fights.every(f => journeyCleared(mapId, f.key))) return null;
    return m;
  }

  /** The quest step this townsperson is waiting to talk about: [quest id, quest, step index], or null. */
  function talkStep(npc) {
    if (!/^(t\d|wq:)/.test(npc.id || '')) return null;
    for (const [id, quest] of WQ.entries) {
      const i = S.quests[id] ? quest.objectives.findIndex((o, n) => o.npc === npc.id && WQ.open(quest, S.quests[id], n)) : -1;
      if (i >= 0) return [id, quest, i];
    }
    return null;
  }
  /** What to tell the player after a quest step: hand it in, or the next step. */
  function questNext(id) {
    const quest = WQ.quests[id], giver = WQ.givers[quest.giver], state = S.quests[id];
    if (state.done) return `Quest complete · ${esc(willowmereReward(WQS.reward(quest, state)))}`;
    if (WQ.ready(quest, state)) return `Report back to ${esc(giver.name)} in ${esc(WD.getMap(giver.map || 'town:0').name)}.`;
    const next = quest.objectives.filter((o, i) => !o.optional && WQ.open(quest, state, i));
    return next.length ? `Next: ${esc(next.map(o => o.label).join(' / '))}.` : '';
  }
  /** Put a question to the player. A wrong answer gets a hint and another try; the right one is passed to `finish`. */
  function askPlayer(exp, name, lines, choices, finish) {
    exp.choose(name, lines, [
      ...choices.map(choice => ({ label: choice.label, next: () => choice.right ? finish(choice) : askPlayer(exp, name, [choice.reply], choices.filter(c => c !== choice), finish) })),
      { label: 'Let me think about it' },
    ]);
  }
  /** A `talk` step: the townsperson may ask what the player worked out. */
  function talkAbout(npc, exp, [id, quest, index]) {
    const step = quest.objectives[index];
    const finish = choice => {
      if (!completeWillowmereObjective(id, index, choice?.pick)) return;
      save(); showQuestChange(exp);
      const next = () => toast([learnedLine(id, index), questNext(id)].filter(Boolean).join('<br>'));
      if (choice) exp.say(npc.name, [choice.reply], next); else next();
    };
    if (step.ask) askPlayer(exp, npc.name, step.lines, step.ask, finish); else exp.say(npc.name, step.lines, () => finish());
  }
  /** What a finished step taught about a foe, for the message after it. */
  function learnedLine(id, index) {
    return WQS.known(WQ.quests[id], { ...S.quests[id], visited: [index] }, WQ.quests[id].objectives.flatMap(o => [o, ...(o.variants || [])]).flatMap(o => (o.rounds || []).flat())).map(weakLine).map(esc).join('<br>');
  }
  const weakLine = ([name, elements]) => `💡 You worked it out: ${name} is weak to ${elements.map(el => `${ELEMENTS[el].emoji} ${el}`).join(' and ')}.`;
  /** A quest changed: bring its landmark up to date, then the HUD. Godot: the landmark swaps its child scene. */
  function showQuestChange(exp) {
    for (const o of WQS.refresh(S)) if (o && exp.map.objs.includes(o)) exp.redrawProp(o);
    exp.updateHud();
  }

  /** Fights still standing on a portal map, plus any quest site that is open there. */
  function questMarkers(map) {
    const local = WQS.universeOf(map.id) ? willowmereMarkers(map) : [];
    return [...regionMarkers(map), ...local];
  }
  function regionMarkers(map) {
    const journey = AJ.scenes.get(map.id);
    if (journey) return (journey.fights || []).filter(f => f.area ? !AR.isGone(S, AJ.uid(map.id,f.key)) : !journeyCleared(map.id, f.key)).map(f => ({
      x: f.x, y: f.y, kind: f.boss ? 'boss' : 'side', label: AJ.fightLabel(f), mapSize: 1,
    }));
    if (map.id === DW.caveId) {
      const { x, y, card } = DW.fights.cache;
      return digitalClear('cache') ? [] : [{ x, y, kind: 'side', label: card, mapSize: 1 }];
    }
    if (map.id === DW.id) return Object.entries(DW.fights)
      .filter(([key]) => key !== 'cache' && !digitalClear(key))
      .map(([, { x, y, card, boss }]) => ({ x, y, kind: boss ? 'boss' : 'side', label: card, mapSize: 1 }));
    if (map.id === WM.id) return WM.titans.filter(entry => !S.ws.gone[WM.titanUid(entry.id)])
      .map(({ x, y, name }) => ({ x, y, kind: 'boss', label: name, mapSize: 1.15 }));
    if (map.id === CF.id && !S.crystalfront.won) return [{ ...CF.boss, kind: 'boss', label: 'Enemy Nexus' }];
    if (WQS.universeOf(map.id)) return [];
    const local = willowmereMarkers(map);
    if (map.id === 'town:0' && P.portalOpen(S)) return [...local, ...BA.marker(S, map.id) ? [] : [{ ...BA.archSign, kind: BA.portals(S) ? 'main' : 'side' }]]; // the arch is the way to the main story while the five worlds are
    if (map.id === BA.id) { const next = BA.portals(S)?.targets[0]; return [...local, ...next?.map === map.id && !BA.marker(S, map.id) ? [{ x: next.x, y: next.y, lift: 2.7, kind: 'main', label: next.label }] : [], { ...BA.RIFT, lift: 2.7, kind: 'side', label: 'Universe Rift' }]; }
    if (map.universe) return [{ x: 7, y: 4, kind: 'boss', label: P.byName.get(map.universe).boss.name }];
    if (map.kind !== 'world') return local;
    const markers = [], story = storyObjective();
    const add = (x, y, kind, label) => markers.push({ x, y, kind, label });
    if (story) {
      const stages = map.pois[story.ri].stages;
      if (story.next !== story.boss) add(...stages[story.next], P.portalFormed(S) ? 'side' : 'main', story.region.stages[story.next].name); // with the rift open the regions are optional (js/journal.js)
      add(...stages[story.boss], 'boss', story.region.stages[story.boss].name);
    }
    map.sideQuests.forEach((quest, ri) => {
      const state = S.quests[ri];
      if (!state || state.done) return;
      if (state.visited.length === quest.points.length) add(...quest.returnAt, 'side', `Return to ${quest.location}`);
      else quest.points.forEach(({ x, y, label }, i) => {
        if (!state.visited.includes(i)) markers.push({ x, y, kind: 'questClue', label, action: 'Investigate' });
      });
    });
    return [...markers, ...local];
  }
  function questNpcMark(npc) {
    if (talkStep(npc)) return '…';
    if (npc.quest == null) return null;
    if (typeof npc.quest === 'string') {
      const choices = willowmereOffers(npc.quest);
      if (choices.some(([id, quest]) => WQ.ready(quest, S.quests[id]))) return '?';
      return choices.some(([id]) => !S.quests[id]) ? '!' : null;
    }
    const state = S.quests[npc.quest], quest = WD.overworld().sideQuests[npc.quest];
    if (!quest?.points.length || state?.done) return null;
    return !state ? '!' : state.visited.length === quest.points.length ? '?' : null;
  }
  /** Is an open quest site on this tile? Only looks: reachWillowmereSite and investigateScoutingSite act on it. */
  function questSiteAt(x, y, map) {
    return !!map.willowmereSites?.some(p => p.x === x && p.y === y && willowmereSiteVisible(p))
      || map.kind === 'world' && [...map.sideQuests.entries()].some(([ri, quest]) => { const state = S.quests[ri];
        return state && !state.done && quest.points.some((p, i) => p.x === x && p.y === y && !state.visited.includes(i)); });
  }
  function investigateScoutingSite(x, y, exp) {
    if (exp.map.kind !== 'world') return false;
    for (const [ri, quest] of exp.map.sideQuests.entries()) {
      const state = S.quests[ri];
      if (!state || state.done) continue;
      const index = quest.points.findIndex(point => point.x === x && point.y === y);
      if (index < 0 || state.visited.includes(index)) continue;
      if (playSite(exp, ri, index, ri)) return true;
      finishSite(ri, index);
      const { label, lore } = quest.points[index];
      exp.say(label, [lore], () => toast(siteNext(ri)));
      return true;
    }
    return false;
  }
  // ---- Scenes at quest markers: what happens is data in js/site_scenes.js, js/scene_player.js acts it out. `id` is the number of
  // a scouting quest or the key of a town quest.
  const siteScene = (id, index) => SITE.scenes[typeof id === 'number' ? `scout:${id}:${index}` : `${id}:${index}`];
  const sitePoint = (id, index) => typeof id === 'number' ? WD.overworld().sideQuests[id].points[index] : WQ.quests[id].objectives[index];
  /** `met`: stops whose fight was lost or put off. */
  const forgetMet = (state, index) => { const met = state.met?.filter(i => i !== index); if (met?.length) state.met = met; else delete state.met; };
  function siteNext(id) {
    if (typeof id === 'string') return questNext(id);
    const quest = WD.overworld().sideQuests[id], n = S.quests[id].visited.length;
    return n === quest.points.length ? `Report back to ${esc(quest.giver)} in ${esc(quest.location)}.` : `Site investigated · ${n} / ${quest.points.length}`;
  }
  /** Tick the stop off and pay what was found there. Returns the finds; null when it was done already. */
  function finishSite(id, index, gifts = []) {
    const state = S.quests[id], point = sitePoint(id, index);
    if (!state || state.done || state.visited.includes(index)) return null;
    if (typeof id === 'number') { state.visited.push(index); forgetMet(state, index); } else completeWillowmereObjective(id, index);
    const found = [...(point.kind === 'cache' ? [[point.item, point.count]] : []), ...gifts].map(([item, count]) => grantItem(item, count));
    save();
    return found;
  }
  const foundLine = found => found?.length ? `Found ${esc(found.join(' and '))}.` : '';
  const className = cls => cls[0] + cls.slice(1).toLowerCase();
  function earnDeed(cls, key) {
    const won = CD.earn(S, cls, key);
    if (!won) return;
    const item = grantItem(...won.gift); if (won.title) grantGear('titles', won.title);
    save();
    const next = CD.next(S, cls);
    toast(`${clsEm(cls)} <b>${className(cls)} deed ${won.count}</b> · ${esc(item)}${won.title ? `<br>${EM.ability('title')} New title: <b>${esc(won.title)}</b>` : next ? `<br>${next.need - won.count} more for a new title` : ''}`);
  }
  /** Act out the scene of a stop, if it has one. `ri` sets the battle's region. */
  function playSite(exp, id, index, ri, riftDone) {
    const scene = siteScene(id, index), state = S.quests[id], rift = typeof id === 'string' && WQ.quests[id].universe, point = rift ? WQS.resolve(WQ.quests[id].objectives[index], state) : sitePoint(id, index);
    if (!scene || exp.dialog || exp.paused || exp.sceneFocus) return !!scene;
    const key = typeof id === 'number' ? `scout:${id}:${index}` : `${id}:${index}`, deed = CD.deeds[key], doer = deed && CD.doer(deed, partyChars());
    window.AVScenePlayer.play(exp, scene, {
      deed: !deed ? null : doer ? { label: deed.label, detail: `${D.CLASSES[doer.cls].emoji} ${className(doer.cls)} · ${doer.name}`, steps: CD.steps(scene, deed) }
        : { label: `${deed.cls.map(c => `${D.CLASSES[c].emoji} ${className(c)}`).join(' or ')} only`, detail: 'Bring one along to see what they’d do', locked: true },
      onDeed: () => earnDeed(doer.cls, key),
      label: point.label, lore: point.lore || '', brief: state.met?.includes(index), told: !!point.ask, cast: rift && point.rounds ? Object.fromEntries(point.rounds[0].map((foe, i) => ['f' + i, [spriteForUnit(foe.card ? { ...E.findCard(foe.card), ...foe } : foe), foe.name || foe.card]])) : null, alive: () => VIEW === exp && !$modal.firstChild,
      done: gifts => { if (riftDone) return riftDone(gifts); const found = finishSite(id, index, gifts); showQuestChange(exp); toast([foundLine(found), siteNext(id)].filter(Boolean).join('<br>')); },
      fight: (foes, after, edge, told) => {
        if (!state.met?.includes(index)) { (state.met ??= []).push(index); save(); } // lost or walked away: next time it starts at the choice
        const biome = exp.map.biomeAt(exp.p.x, exp.p.y);
        if (point.kind === 'fight') preBattle({ type: 'willowmere', id, index, ri, biome, edge });
        else preBattle({ type: 'questSite', id, index, ri, biome, edge, foes, after, told, level: point.level ?? (typeof id === 'number' ? SITE.SCOUT_LEVEL[id] : siteLevel(id, ri)) });
      },
    });
    return true;
  }
  /** An ambush at the next story battle of a region: it starts once the party comes within reach, and again only after they have left. */
  let sprung = null; const metAmbush = new Set();
  function springAmbush(exp) {
    if (exp.map.kind !== 'world' || exp.dialog || exp.paused || exp.sceneFocus) return false;
    for (const [ri, region] of D.REGIONS.entries()) {
      const si = cleared(region.id), key = `stage:${ri}:${si}`, scene = SITE.scenes[key]; if (!scene || !regionUnlocked(ri)) continue;
      const [x, y] = exp.map.pois[ri].stages[si], far = Math.max(Math.abs(exp.p.x - x), Math.abs(exp.p.y - y));
      if (sprung === key) { if (far > scene.reach + 4) sprung = null; continue; }
      if (far > scene.reach || !conscious().length) continue;
      sprung = key;
      window.AVScenePlayer.play(exp, scene, {
        label: region.stages[si].name, told: true, from: [x, y - 1], brief: metAmbush.has(key), alive: () => VIEW === exp && !$modal.firstChild, done() {},
        fight: (foes, after, edge) => { metAmbush.add(key); preBattle({ type: 'stage', ri, si, edge }); },
      });
      return true;
    }
    return false;
  }
  /** A clue that turns into a fight is as hard as the fights of its quest's region: Willowmere's grow with the chain. */
  const siteLevel = (id, ri) => ri ? D.REGIONS[ri].minLevel : Math.max(1, Math.min(4, WQ.quests[id].requires.length));
  /** Back on the map after a won site fight: the rest of the scene, with the beaten foes still there. */
  function siteAftermath() {
    const memory = UI.memoryWon; UI.memoryWon = null;
    if (memory && VIEW?.p) return playMemory(VIEW, memory.universe, memory);
    const ended = UI.endingWon; UI.endingWon = null;
    if (ended && VIEW?.p) return endingPlay(VIEW, ended.after, ended.here);
    const five = UI.fiveWon; UI.fiveWon = null;
    if (five && VIEW?.p) { const at = VIEW; return window.AVScenePlayer.play(at, five.scene, { ...fiveCast(five.scene), label: five.title, lore: '', told: true, steps: five.after, here: five.here, alive: () => VIEW === at && !$modal.firstChild, fight() {}, done: gifts => fivePaid(at, five.result, gifts, five.scene.joins) }); }
    const won = UI.siteWon, exp = VIEW; UI.siteWon = null;
    if (!won || !exp?.p) return;
    const scene = siteScene(won.id, won.index), point = sitePoint(won.id, won.index);
    window.AVScenePlayer.play(exp, scene, {
      label: point.label, lore: point.lore, steps: won.after, here: won.here, told: won.told, alive: () => VIEW === exp && !$modal.firstChild,
      fight() {}, done: () => { showQuestChange(exp); toast([foundLine(won.found), siteNext(won.id)].filter(Boolean).join('<br>')); },
    });
  }
  const QUEST_SITE_KINDS = { clue: 'questClue', fight: 'questFight', cache: 'questCache', shop: 'questShop' };
  const QUEST_SITE_ACTIONS = { clue: 'Investigate', cache: 'Search', shop: 'Visit' };
  const QUEST_REWARD_LABELS = { arms: 'Arm', titles: 'Title', pets: 'Summon' };
  function willowmereSiteVisible(site) {
    const quest = WQ.quests[site.id], state = S.quests[site.id];
    if (site.index === -1) return !state && WQ.available(quest, S.quests, storyMet());
    if (!state) return false;
    if (quest.objectives[site.index].kind === 'shop' && state.visited.includes(site.index)) return true;
    return WQ.open(quest, state, site.index);
  }
  function willowmereMarkers(map) {
    const markers = [];
    for (const site of map.willowmereSites || []) {
      if (!willowmereSiteVisible(site)) continue;
      const quest = WQ.quests[site.id], objective = site.index < 0 ? quest.start : quest.objectives[site.index];
      markers.push({ x: site.x, y: site.y, kind: QUEST_SITE_KINDS[objective.kind], label: objective.label, action: QUEST_SITE_ACTIONS[objective.kind] });
    }
    if (map.kind === 'world') {
      const contacts = new Map();
      for (const [id, quest] of WQ.entries) {
        if (quest.universe) continue;
        const giver = WQ.givers[quest.giver], state = S.quests[id];
        const ready = WQ.ready(quest, state);
        const available = giver.map && !state && !quest.start && WQ.available(quest, S.quests, storyMet());
        // a step inside the giver's town: someone to talk to, or a place to look at
        const inside = giver.region && !ready && quest.objectives.find((o, i) => (o.kind === 'talk' || o.x != null) && WQ.open(quest, state, i));
        if (!ready && !available && !inside) continue;
        const destination = giver.map || 'town:0';
        if (contacts.has(destination) && !ready) continue;
        const place = WD.getMap(destination);
        const [x, y] = place.worldPosition ? [place.worldPosition.x, place.worldPosition.y] : map.pois[place.region].town;
        contacts.set(destination, { x, y, kind: 'side', label: ready ? `Report back in ${place.name}` : inside ? inside.label : `New quest from ${giver.name}` });
      }
      markers.push(...contacts.values());
    }
    return markers;
  }
  function willowmereOffers(giver) {
    return WQ.entries.filter(([id, quest]) => quest.giver === giver && !S.quests[id]?.done &&
      (S.quests[id] || (!quest.start && WQ.available(quest, S.quests, storyMet()))));
  }
  function willowmereStatus(id, quest) {
    const state = S.quests[id];
    const giver = WQ.givers[quest.giver], place = WD.getMap(giver.map || 'town:0').name;
    if (!state) return `Available from ${giver.name} in ${place}`;
    if (state.done) return 'Complete';
    if (WQ.ready(quest, state)) return `Return to ${giver.name} in ${place}`;
    return quest.objectives.filter((_, i) => WQ.open(quest, state, i)).map(point =>
      `${point.label} · ${questSiteLocation(point, giver)}${point.optional ? ' (if you like)' : ''}`).join(' / ');
  }
  function questSiteLocation(point, giver) {
    if (point.map) return WD.getMap(point.map).name;
    return point.distance != null || point.world || point.at ? 'Overworld' : WD.getMap(giver.map || 'town:0').name;
  }
  function willowmereReward(reward) {
    const lines = [];
    if (reward.gold) lines.push(`${fmt(reward.gold)} gold`);
    for (const [item, count] of Object.entries(reward.items || {})) lines.push(`${ITEMS[item].name}${count > 1 ? ` ×${count}` : ''}`);
    for (const [kind, label] of Object.entries(QUEST_REWARD_LABELS)) {
      if (reward[kind]) lines.push(`${label} · ${reward[kind]}`);
    }
    if (reward.recruit) lines.push(`${D.RECRUITS[reward.recruit].name} joins your roster`);
    return lines.join(' / ');
  }
  function questReady(id, quest) {
    const state = S.quests[id];
    if (typeof id === 'string') return WQ.ready(quest, state);
    return !!state && !state.done && state.visited.length === quest.points.length;
  }
  function questNpc(npc, exp) {
    const step = talkStep(npc);
    if (step) { talkAbout(npc, exp, step); return true; }
    const id = npc.quest;
    if (id == null) return townChat(npc, exp);
    const localQuest = typeof id === 'number' ? WD.overworld().sideQuests[id] : null;
    const topics = localQuest
      ? (localQuest.points.length && !S.quests[id]?.done ? [[id, localQuest]] : [])
      : willowmereOffers(id);
    if (!topics.length) return townChat(npc, exp);
    if (topics.length === 1) {
      const [[key, quest]] = topics;
      discussQuest(npc, exp, key, quest);
      return true;
    }
    const detail = (key, quest) => questReady(key, quest) ? 'Ready to report' : S.quests[key] ? 'In progress' : 'New request';
    const priority = (key, quest) => questReady(key, quest) ? 0 : S.quests[key] ? 2 : 1;
    topics.sort(([a, first], [b, second]) => priority(a, first) - priority(b, second));
    const replies = topics.map(([key, quest]) => ({
      label: quest.name, detail: detail(key, quest),
      next: () => discussQuest(npc, exp, key, quest, () => questNpc(npc, exp)),
    }));
    const chat = TL.linesFor(npc, S);
    exp.choose(npc.name, [chat[0], 'What did you want to talk about?'], [
      ...replies, ...chatReply(npc, exp), { label: 'Just passing through', next: () => exp.converse(npc, chat.slice(1)) },
    ]);
    return true;
  }
  const chatReply = (npc, exp) => exp.o.lessonOn?.() ? [] : TT.has(npc.id) ? [{ label: 'Let’s talk', next: () => townChat(npc, exp) }]
    // people with a job to give have no open talk, so what they heard is asked here, and leads back to the job
    : exp.rumorReply(npc, say => exp.choose(npc.name, say, [...chatReply(npc, exp), { label: D.WORLD_HUD.talk.back, next: () => questNpc(npc, exp) }, { label: D.WORLD_HUD.talk.bye }]));
  /** An open conversation (js/town_talk.js): each answer leads to what can be said next, until the player says goodbye. False for people without one. */
  let lastChat = { id: null, at: 0 }; // who spoke last and when, only for the greeting
  function townChat(npc, exp) {
    if (!TT.has(npc.id) || exp.o.lessonOn?.()) return false;
    const usual = TL.linesFor(npc, S), hint = Beats.hint(S, npc), atOnce = lastChat.id === npc.id && Date.now() - lastChat.at < 60000;
    const first = TT.open(npc.id, S, { usual: hint ? [...usual, hint] : usual, atOnce });
    let asked = 0;
    const turn = (lines, topic) => {
      lastChat = { id: npc.id, at: Date.now() }; save();
      const rumors = exp.rumorReply(npc, say => { asked++; turn(say, topic); });
      const topics = TT.choices(npc.id, S, topic).map(c => ({ label: c.ask, ...(c.heard && { detail: 'Asked before' }), next: () => { asked++; turn(TT.ask(npc.id, c.id, S, topic), c.id); } }));
      topics.splice(rumors[0]?.detail ? topics.length : 1, 0, ...rumors); // a new one is second: a phone shows about four replies before it scrolls
      exp.choose(npc.name, lines, [...topics, ...exp.whereReply(npc, say => turn(say, topic)),
        { label: D.WORLD_HUD.talk.bye, next: () => exp.say(npc.name, [TT.leave(npc.id, asked)]) }]);
    };
    turn(first.lines, first.topic);
    return true;
  }
  function discussQuest(npc, exp, id, quest, back) {
    const [offer, reminder, thanks] = quest.dialogue;
    const state = S.quests[id], reward = quest.universe ? WQS.reward(quest, state) : quest.reward || { gold: quest.gold };
    const said = quest.universe ? WQS.thanks(quest, state) : thanks;
    // A single job goes straight to the offer. Let the speaker acknowledge recent events first.
    const greeting = back ? [] : (quest.universe ? !questReady(id, quest) && WQS.greeting(WQS.byId.get(id), S, UI.declined?.[id]) : TL.reactionFor(npc, S)) || [];
    const otherTopic = back ? [{ label: 'Talk about something else', next: back }] : chatReply(npc, exp);
    if (questReady(id, quest)) {
      const next = () => {
        if (!questReady(id, quest)) return;
        state.done = true;
        if (reward.gold) grantGold(reward.gold);
        for (const [item, count] of Object.entries(reward.items || {})) grantItem(item, count);
        for (const kind of Object.keys(QUEST_REWARD_LABELS)) grantGear(kind, reward[kind]);
        if (S.follow === (typeof id === 'string' ? `quest:${id}` : `scout:${id}`)) S.follow = null;
        const recruit = reward.recruit && grantRecruit(reward.recruit);
        save();
        showQuestChange(exp);
        const contacts = [...new Set(WQ.entries.filter(([, followup]) =>
          followup.requires.includes(id) && WQ.available(followup, S.quests, storyMet())).map(([, followup]) => {
          const giver = WQ.givers[followup.giver];
          return giver.map ? `${giver.name} in ${WD.getMap(giver.map).name}` : giver.name;
        }))];
        toast(`Quest complete · ${esc(willowmereReward(reward))}${contacts.length ? `<br>New quests from ${esc(contacts.join(', '))}` : ''}`);
        const words = reward.note ? [said, reward.note] : [said];
        if (recruit) exp.say(npc.name, words, () => enterWorld(true)); else exp.converse(npc, words);
      };
      exp.choose(npc.name, [...greeting, quest.report || 'You’re back. Let’s hear your report.'], [
        { label: 'Report back', detail: willowmereReward(reward), next }, ...otherTopic, { label: 'I’ll come back later' },
      ]);
    } else if (state) {
      const lines = [...greeting, id === 0 && S.ws.discovered?.['woodlands-hatch']
        ? 'Look for fresh cuts among the old trail marks. Check the survey line near the supply hatch, too.'
        : reminder];
      if (otherTopic.length) exp.choose(npc.name, lines, [...otherTopic, { label: 'I’ll keep looking' }]);
      else exp.converse(npc, lines);
    } else {
      exp.choose(npc.name, [...greeting, offer], [{
        label: 'I’ll help', detail: willowmereReward(reward),
        next: () => {
          if (S.quests[id]) return;
          S.quests[id] = { visited: [], done: false };
          save();
          showQuestChange(exp);
          toast(`Quest accepted · ${esc(quest.name)}`);
          const lines = [quest.accept || 'I’ll mark the places we talked about on your map. Come find me when you’re done.'];
          if (id === 0 && !S.ws.discovered?.['woodlands-hatch']) {
            lines.push('The old surveyors hid a supply hatch near their farther mark. Look from eye level if you want to find the latch.');
          }
          exp.converse(npc, lines);
        },
      }, ...otherTopic, { label: 'Maybe later', ...(quest.universe && { next: () => { (UI.declined ??= {})[id] = (UI.declined[id] || 0) + 1; } }) }]);
    }
  }
  function completeWillowmereObjective(id, index, pick) {
    const state = S.quests[id];
    if (!state || state.done || state.visited.includes(index)) return false;
    WQS.choose(state, index, pick);
    state.visited.push(index);
    forgetMet(state, index);
    if (WQ.quests[id].universe) WQS.learn(WQ.quests[id], state, index, S.affinityLog);
    return true;
  }
  function reachWillowmereSite(x, y, exp, combatOnly = false) {
    // two quests can share a place, so look for the one that is open there
    const site = exp.map.willowmereSites?.find(p => p.x === x && p.y === y && willowmereSiteVisible(p));
    if (!site) return false;
    const { id, index } = site, quest = WQ.quests[id];
    const point = index === -1 ? quest.start : quest.universe ? WQS.resolve(quest.objectives[index], S.quests[id]) : quest.objectives[index];
    const ri = index >= 0 && WQ.givers[quest.giver].region || 0, scene = index >= 0 && siteScene(id, index);
    if (scene && !quest.universe) return playSite(exp, id, index, ri);
    // a universe quest's fight: later rounds follow without the scene, which has been seen
    if (scene && point.kind === 'fight' && !WQS.roundsWon(S.quests[id], index)) return playSite(exp, id, index, ri);
    if (point.kind === 'fight') {
      preBattle({ type: 'willowmere', id, index, ri: WQ.givers[quest.giver].region || 0, biome: exp.map.biomeAt(x, y) });
      return true;
    }
    if (combatOnly && !scene) return false;
    if (index === -1) {
      S.quests[id] = { visited: [], done: false };
      save(); showQuestChange(exp);
      exp.say(point.label, [point.lore], () => toast(`Quest discovered · ${esc(quest.name)}`));
      return true;
    }
    const finish = (choice, gifts) => { // gifts: set once a scene has already told the lore
      if (!completeWillowmereObjective(id, index, choice?.pick)) return;
      const lines = gifts ? [] : [choice?.reply || point.lore];
      const found = [...(point.kind === 'cache' ? [[point.item, point.count]] : []), ...(gifts || [])].map(([item, count]) => grantItem(item, count));
      if (found.length && !gifts) lines.push(`Found ${found.join(' and ')}.`);
      closeOwnQuest(id, quest, lines);
      save(); showQuestChange(exp);
      if (!lines.length) toast([foundLine(found), learnedLine(id, index), questNext(id)].filter(Boolean).join('<br>'));
      else exp.say(point.label, lines, () => toast([learnedLine(id, index), questNext(id)].filter(Boolean).join('<br>')));
    };
    if (quest.universe) {
      const wonder = () => askPlayer(exp, point.label, point.ask.lines, point.ask.choices, finish), state = S.quests[id];
      if (!scene) { if (point.ask) wonder(); else finish(); }
      else if (point.ask && state.met?.includes(index)) wonder(); // thought about it and came back: only the question is left
      else playSite(exp, id, index, ri, gifts => { if (!point.ask) return finish(null, gifts); (state.met ??= []).push(index); save(); wonder(); });
      return true;
    }
    if (!completeWillowmereObjective(id, index)) {
      if (point.kind === 'shop') openWillowmereShop(point);
      return true;
    }
    const lines = [point.lore];
    if (point.kind === 'cache') lines.push(`Found ${grantItem(point.item, point.count)}.`);
    save();
    exp.say(point.label, lines, () => {
      if (WQ.ready(quest, S.quests[id]) || quest.objectives.some(o => o.after?.includes(index))) toast(questNext(id));
      if (point.kind === 'shop') openWillowmereShop(point);
    });
    return true;
  }
  /** A quest nobody gave out ends at its last step, and pays there. */
  function closeOwnQuest(id, quest, lines) {
    const state = S.quests[id];
    if (!quest.closing || !WQ.ready(quest, state)) return;
    state.done = true;
    grantGold(quest.reward.gold);
    for (const [item, count] of Object.entries(quest.reward.items || {})) grantItem(item, count);
    if (S.follow === `quest:${id}`) S.follow = null;
    lines.push(quest.closing);
  }
  function openWillowmereShop(point) {
    modal(`<h2>${esc(point.label)}</h2><p class="gold">${fmt(S.gold)} gold</p>
      <div class="movelist">${point.stock.map(({ item, price }, i) => `<div class="mv">${pxIcon(ITEMS[item].icon, 26)}
        <div><b>${esc(ITEMS[item].name)}</b><div class="small muted">${esc(ITEMS[item].desc)}</div></div>
        <span class="spacer"></span><button class="btn" data-buy="${i}" ${S.gold < price ? 'disabled' : ''}>Buy ${price}</button></div>`).join('')}</div>
      <div class="row"><span class="spacer"></span><button class="btn" id="shop-close">Leave</button></div>`, panel => {
      on('#shop-close', 'click', closeModal, panel);
      on('[data-buy]', 'click', button => {
        const { item, price } = point.stock[+button.dataset.buy];
        if (S.gold < price) return;
        S.gold -= price;
        grantItem(item);
        save();
        VIEW?.updateHud?.();
        openWillowmereShop(point);
      }, panel);
    });
  }
  /** Field-note lines for a quest (lore found at visited sites). */
  function questNotes(points, state, start) {
    const notes = points.filter((point, i) => point.lore && state?.visited.includes(i));
    if (start && state) notes.unshift(start);
    return notes.length ? `<div class="qx-notes"><b>📓 Field notes</b><ul>${notes.map(({ label, lore }) => `<li><b>${esc(label)}</b> · ${esc(lore)}</li>`).join('')}</ul></div>` : '';
  }
  /** One quest as a tap-to-expand row. state: 'active' | 'ready' | 'done' | 'new'. Godot: a collapsible list item. */
  function questRow(key, { icon, name, where, status, state, progress, body }) {
    const open = UI.qopen?.[key] ?? (state === 'ready');
    const badge = { done: '✓ Done', ready: '★ Turn in', new: 'New', active: progress || 'Active' }[state];
    return `<details class="qx qx-${state}" data-q="${esc(key)}" ${open ? 'open' : ''}>
      <summary><span class="qx-ico" aria-hidden="true">${icon}</span><span class="qx-head"><b>${esc(name)}</b>${where ? `<small>${esc(where)}</small>` : ''}</span><span class="qx-badge">${badge}</span></summary>
      <div class="qx-body"><p class="qx-status">${status}</p>${body || ''}</div></details>`;
  }
  function questsTab(t) {
    const story = storyObjective(), stages = story?.region.stages;
    const willowmere = WQ.entries.filter(([id, quest]) => S.quests[id] || (!quest.start && WQ.available(quest, S.quests, storyMet())));
    const trail = UB.journal(S);
    const scenes = Beats.scenes(S);
    // With the rift open the five worlds are the main quest; the six regions and the search go under their own heading (D.GOAL_TIERS).
    const five = BA.portalsJournal(S), T = D.GOAL_TIERS, was = five ? T.optional : T.main;
    const older = [
      trail && questRow(UB.id, { icon: '🧵', name: UB.title, where: five ? `${T.optional} · your story` : 'Your story', state: trail.home ? 'done' : trail.read ? 'active' : 'ready', progress: trail.progress, status: esc(trail.status),
        body: `${trail.trail ? `<p class="cord-trail">🧵 She’s remembered in <b>${trail.trail.total}</b> worlds past the rift. You’ve found <b>${trail.trail.found}</b>.</p>` : ''}<ul class="cord-notes">${trail.notes.map(n => `<li><b>${esc(n.label)}</b> ${esc(n.line)}</li>`).join('')}</ul>
          <div class="cord-again">${scenes.map(b => `<button class="btn" data-memory="${b.id}">${esc(b.title)}</button>`).join('')}${trail.read ? '<button type="button" class="btn" data-cord="letter">Read the letter</button>' : ''}${UB.seen(S, 'origin') ? '<button type="button" class="btn" data-cord="film">Watch the last night</button>' : ''}${Object.values(RU.films).filter(f => UB.seen(S, f.key)).map(f => `<button type="button" class="btn" data-cord="${f.key}">Watch ${esc(f.title)}</button>`).join('')}</div>` }),
      story ? questRow('main', { icon: story.region.emoji || '⚔️', name: story.region.name, where: was, state: 'active',
        progress: `${story.next} / ${stages.length}`,
        status: `Next fight <b>${esc(stages[story.next].name)}</b>`,
        body: `<div class="xpbar"><i style="width:${100 * story.next / stages.length}%"></i></div><p class="small muted">Boss · <b>${esc(stages[story.boss].name)}</b></p>` })
        : questRow('main', { icon: '🏆', name: 'Every region cleared', where: was, state: 'done', status: 'You have beaten every region boss.' }),
      P.portalOpen(S) && questRow('portal', { icon: '🌀', name: T.rift.name, where: T.rift.where, state: 'active', progress: T.rift.progress, status: esc(T.rift.status) }),
    ].filter(Boolean);
    const main = five ? [questRow(BA.PORTALS.id, { icon: five.icon, name: five.name, where: T.main, state: five.done ? 'done' : 'active', progress: five.progress, status: esc(five.status),
      body: `<ul class="world-rows">${five.rows.map(r => `<li><b>${r.done ? '✓ ' : ''}${esc(r.name)}</b> ${esc(r.line)}</li>`).join('')}</ul>` })] : older;
    for (const a of Arcs.list(S).filter(a => a.started)) main.push(questRow('personal:' + a.id, {
      icon: '✦', name: a.title, where: a.name, state: a.done ? 'done' : 'active',
      status: esc(a.done ? a.postgame || (a.response === null && UB.seen(S, 'campaign:chair') ? 'Aurelion made an offer. Talk before you go.' : a.lines[0]) : a.objective),
      body: `<button class="btn" data-personal="${a.id}">Talk to ${esc(a.name)}</button>` }));
    const side = WD.overworld().sideQuests.map((quest, ri) => {
      const st = S.quests[ri];
      if (!st) return '';
      const ready = !st.done && st.visited.length === quest.points.length;
      return questRow('side' + ri, { icon: '🔭', name: quest.name, where: quest.location, state: st.done ? 'done' : ready ? 'ready' : 'active',
        progress: `${st.visited.length} / ${quest.points.length}`,
        status: st.done ? 'Complete' : ready ? `Return to <b>${esc(quest.giver)}</b> for your reward.` : `${st.visited.length} / ${quest.points.length} sites investigated.`,
        body: `${st.done ? '' : `<div class="xpbar"><i style="width:${100 * st.visited.length / quest.points.length}%"></i></div>`}${questNotes(quest.points, st)}` });
    }).filter(Boolean);
    const chainRow = ([id, quest]) => {
      const st = S.quests[id];
      const state = !st ? 'new' : st.done ? 'done' : WQ.ready(quest, st) ? 'ready' : 'active';
      return questRow('wq-' + id, { icon: quest.universe ? '🌀' : '📜', name: quest.name, where: quest.universe ? `${WQ.givers[quest.giver].hidden ? '' : `${WQ.givers[quest.giver].name} · `}${portalName(quest.universe)}` : WQ.givers[quest.giver]?.name, state,
        progress: st ? `${st.visited.length} / ${quest.objectives.length}` : '',
        status: esc(willowmereStatus(id, quest)).replaceAll(' / ', '<br>'), body: questNotes(quest.objectives.map(o => WQS.resolve(o, st)), st, quest.start) });
    };
    const chains = willowmere.filter(([, quest]) => !quest.universe).map(chainRow);
    // A universe's quest is listed once the player has been there. Until then the tab gives nothing away.
    const beyond = WQ.entries.filter(([id, quest]) => quest.universe && (S.quests[id] || !quest.start && WQS.visited(quest.universe, S)));
    // Unfinished quests first so the list reads as a to-do list.
    const rank = { ready: 0, active: 1, new: 2, done: 3 };
    const sorted = rows => rows.map(h => [rank[(h.match(/qx-(\w+)"/) || [])[1]] ?? 1, h]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    const section = (title, rows, empty, extra = '') => `<section class="qsec"><h3>${title}${extra}</h3>${rows.length ? `<div class="qx-list">${rows.join('')}</div>` : `<p class="qx-empty">${empty}</p>`}</section>`;
    t.innerHTML = section('⚔️ Main quest', main, '') + (five ? section(T.section, older, '') : '')
      + section('🔭 Side quests', sorted(side), 'Talk to someone marked with <b>!</b> in a town or village to accept a scouting quest.', side.length ? ` <span class="qsec-n">${side.length}</span>` : '')
      + section('🎖️ Class deeds', Object.keys(D.CLASSES).filter(cls => CD.count(S, cls) || partyChars().some(c => c.cls === cls)).map(cls => {
        const n = CD.count(S, cls), next = CD.next(S, cls);
        return questRow('deeds' + cls, { icon: D.CLASSES[cls].emoji, name: className(cls), where: '', state: next ? 'active' : 'done', progress: `${n} / ${next?.need}`,
          status: next ? `${next.need - n} more to earn the title <b>${esc(next.title)}</b>.` : 'Both titles earned.',
          body: CD.titles[cls].map((t, i) => n >= CD.NEEDS[i] ? `<p class="small">🎖️ <b>${esc(t.n)}</b> · ${esc(TR.titleDesc(t))}</p>` : '').join('') });
      }), 'Golden replies in quest scenes belong to certain classes. Each one earns a deed.')
      + section('📜 Quest chains', sorted(chains), 'No quest chains yet.', ` <span class="qsec-n">${WQ.entries.filter(([id, quest]) => !quest.universe && S.quests[id]?.done).length} / ${WQ.entries.filter(([, quest]) => !quest.universe).length}</span>`)
      + (!P.portalOpen(S) && !beyond.length ? '' : section('🌀 Beyond the rift', sorted(beyond.map(chainRow)), 'Every universe has somebody who could use a hand. Go through Willowmere’s Old Arch and take the Universe Rift to meet them.', ` <span class="qsec-n">${WQ.entries.filter(([id, quest]) => quest.universe && S.quests[id]?.done).length} / ${WQS.worlds.length}</span>`));
    on('details.qx', 'toggle', d => { (UI.qopen ??= {})[d.dataset.q] = d.open; }, t);
    on('[data-personal]', 'click', b => arcPanel(b.dataset.personal, b), t);
    on('[data-memory]', 'click', b => showMemory(scenes.find(m => m.id === b.dataset.memory), b, null, true), t);
    on('[data-cord="letter"]', 'click', b => readLetter(() => b.focus()), t);
    if (cutsceneMode() === 'off') t.querySelectorAll('[data-cord="table"],[data-cord="home"]').forEach(b => b.remove()); // nothing to watch
    for (const key of Object.keys(RU.films)) on(`[data-cord="${key}"]`, 'click', () => playReunion(key, ({ leave }) => { setView(null); leave(); hub('quests'); }), t);
    on('[data-cord="film"]', 'click', () => playPrologue(({ leave }) => { setView(null); leave(); hub('quests'); }), t);
  }
  // ---- goal chip and picker, story beats and waystones (rules in js/journal.js and js/town_life.js)
  const GOAL_ICONS = { main: '◆', boss: '♛', side: '⚑' };
  let openingDue = false; // a new game's first scene, waiting for the tutorial to finish
  let walking = null; // the walking lesson { phase: intro > walk > talk > heard > go, x, y }. Kept here so that a look in the menu doesn't end it.
  /** What the HUD chip shows, or null to hide it (portal worlds, or nothing left to follow). */
  function goalChip(here) {
    const goal = J.followed(S, here), way = J.route(goal, here, S);
    if (!way) return null;
    return { icon: goal.ready ? '?' : GOAL_ICONS[goal.kind], kind: goal.kind, ready: goal.ready, name: goal.name, step: way.via ? way.label : goal.ready ? goal.step : goal.targets.length > 1 || goal.kind === 'side' || goal.id === UB.id ? way.label : goal.where,
      distance: way.distance, arrow: way.arrow, compass: way.compass, x: way.x, y: way.y };
  }
  function goalPicker(exp) {
    const here = exp.state(), list = J.goals(S, here), current = J.followed(S, here), story = storyObjective();
    const beyond = WQS.byUniverse.get(WQS.universeOf(here.map));
    const rows = list.map(goal => {
      const on = goal.id === current?.id, way = J.route(goal, here, S);
      return `<button type="button" class="goal-row${on ? ' on' : ''}" data-goal="${esc(goal.id)}" aria-pressed="${on}">
        <i class="goal-ico goal-${goal.kind}${goal.ready ? ' goal-ready' : ''}" aria-hidden="true">${goal.ready ? '?' : GOAL_ICONS[goal.kind]}</i>
        <span><b>${esc(goal.name)}</b><small>${D.GOAL_TIERS[J.tier(goal)] ? D.GOAL_TIERS[J.tier(goal)] + ' · ' : ''}${esc(goal.where)}</small><em>${esc(goal.step)}</em></span>
        <span class="goal-way">${on ? '<strong>Following</strong>' : ''}${way && !way.via ? `${way.arrow} ${way.distance}` : ''}</span></button>`;
    }).join('');
    modal(`<div class="goal-picker"><header><h2>Where to?</h2><button type="button" class="goal-close" aria-label="Close">✕</button></header>
      <p class="goal-why">${esc(current?.id === UB.id ? UB.journal(S).status : current?.id === BA.PORTALS.id ? BA.PORTALS.why : beyond ? `The main story waits on the other side of the rift. Here is what there is to do in ${portalName(beyond.universe)}.` : UB.why(S) + TL.why[story ? story.region.id : 'finished'])}</p>
      <div class="goal-list" role="group" aria-label="Goals">${rows}</div>
      ${list.length < 2 ? '<p class="goal-empty">People marked <b>!</b> in towns have work for you. It shows up here once you take it.</p>' : ''}
      <footer><button type="button" class="goal-map">🗺 Show on map</button></footer></div>`, panel => {
      panel.classList.add('goal-modal');
      on('.goal-close', 'click', closeModal, panel);
      on('.goal-row', 'click', row => {
        J.follow(S, row.dataset.goal, here);
        save(); closeModal(); exp.updateHud();
      }, panel);
      on('.goal-map', 'click', () => { closeModal(); exp.showGoalOnMap(); }, panel);
      panel.querySelector('.goal-row.on')?.focus({ preventScroll: true });
    });
  }
  /** Play a story beat and remember it. Marked before it shows, so a reload in the middle never replays it. */
  function playBeat(exp, beat, done) {
    S.ws.keys[TL.beatKey(beat.id)] = 1;
    save();
    exp.say(beat.voice, TL.beatLines(beat, S), () => {
      const more = TL.nextBeat(exp.map.id, S);
      if (more) setTimeout(() => { if (VIEW === exp && !exp.dialog) playBeat(exp, more); }, 500);
      done?.();
    }, null, { skip: true });
  }
  /** First visits: remember the town for its waystone, then play its scene. Reloads and menu closes don't count as arriving. */
  function arriveInTown(m, exp, { initial, from }) {
    if (!/^town:\d$/.test(m.id)) return;
    if (!S.ws.visited.includes(m.id)) { S.ws.visited.push(m.id); save(); }
    const beat = TL.nextBeat(m.id, S);
    if (initial || !beat || beat.id === 'arrive:0' && from !== 'world') return;
    // Godot: an AnimationPlayer call after the fade
    setTimeout(() => { if (VIEW === exp && exp.map === m && !exp.dialog && !$modal.firstChild) playBeat(exp, beat); }, 900);
  }
  /** Act one's turning point (js/bastion.js): Gorran falls, Boggrin is let out of his cage and walks along. At the Old Arch his key is
   *  gone, and the hero's red cord opens the way instead. The film of it plays once; then Boggrin, shaken, takes the hero in to
   *  Domminus. On the way to the cage: Bobo, the note and Yohan (roadBeat, BA.road). Older saves that have been through already just have it open. */
  function watchDoor(exp) {
    if (!BA.walking(S)) boggrinLeaves(); // he only fights on the walk home
    { const ch = boggrinFights(); if (ch) { save(); toast(esc(S.party.includes(ch.id) ? BA.road.fights : BA.road.full)); } } // a save that was already walking him home gets him as a fighter too
    if (BA.grantSummon(S)) { save(); toast(esc(BA.road.summon)); } // a save that freed him before Bobo could be called
    if (P.portalFormed(S)) return BA.inside(S) && exp.map.id === 'town:0' && !BA.seen(S, 'asked') ? boggrinStops(exp) : undefined;
    const formed = () => { S.ws.keys[P.PORTAL_SCENE.key] = 1; save(); }; // marked before it plays: a reload in the middle never replays it
    const been = () => BA.seen(S, 'met') || [...WQS.byUniverse.keys()].some(u => S.ws.keys[WQS.seenKey(u)]);
    if (been()) { formed(); if (exp.map.id === 'town:0') exp.syncObj(P.PORTAL.uid); return; }
    if (BA.escort(S) || BA.held(S)) dressBastion();
    const wait = setInterval(() => {
      if (VIEW !== exp || P.portalFormed(S)) return clearInterval(wait);
      if (exp.dialog || exp.paused || exp.arriving || exp.sceneFocus || exp.switchingView || exp.wildWarningMs > 0 || exp.mapExpanded || $modal.firstChild) return;
      const owed = exp.map.id === 'world' && BA.due(S); if (owed && owed !== 'boboWaits') return roadBeat(exp, owed); // Bobo catches up, the note, Yohan: before the cage
      if (BA.freeable(S) && ['world', 'town:0'].includes(exp.map.id)) return freeBoggrin(exp);
      if (!BA.escort(S) || !BA.atDoor(exp.map.id, exp.p.x, exp.p.y)) return;
      clearInterval(wait); openDoor(exp, formed);
    }, 600);
  }
  /** Gorran is beaten: Boggrin comes out and joins the party as a fighter for the walk home (boggrinFights), and Bobo becomes a summon. */
  function freeBoggrin(exp) {
    const { rescue, CAGE, people } = BA, near = exp.map.id === 'world' && Math.hypot(exp.p.x - CAGE.x, exp.p.y - CAGE.y) < 12;
    BA.remember(S, 'freed'); J.follow(S, 'bastion', exp.state()); save(); // saved before he speaks
    const out = () => { // Godot: the cage's door AnimationPlayer
      if (exp.map.id === 'world') { exp.npcs = exp.npcs.filter(n => n.id !== people.boggrin.id); exp.syncObj(CAGE.uid); if (near) exp.sparkle(CAGE.x, CAGE.y, '#ffc27a'); }
      // the two who walked here have their say; then Boggrin is the first to fight beside the hero, and Bobo can be called
      const R = BA.road, talk = BA.spoken(S, R.freed).filter(([who]) => who === 'boggrin' || BA.seen(S, who)), next = () => {
        const line = talk.shift(); if (line) return exp.say(people[line[0]].name, line[1], next, null, { skip: true });
        const ch = boggrinFights(), pet = BA.grantSummon(S); save(); walkers(exp);
        exp.updateGoal(); toast([esc(rescue.note), esc(ch && S.party.includes(ch.id) ? R.fights : R.full), pet && esc(R.summon)].filter(Boolean).join('<br>'));
      };
      next();
    };
    if (near) { AU.sfx('item'); exp.p.dir = Math.abs(CAGE.x - exp.p.x) >= Math.abs(CAGE.y - exp.p.y) ? CAGE.x > exp.p.x ? 'right' : 'left' : CAGE.y > exp.p.y ? 'down' : 'up'; }
    exp.say(people.boggrin.name, [near ? rescue.here : rescue.away, ...rescue.freed], out, null, { skip: true });
  }
  /** Boggrin as a fighter for the walk home (`temp`: he is not a recruit, and is never kept). Joins the party while there is room. Does nothing unless he is walking and not yet made. */
  const tempBoggrin = () => S.roster.find(c => c.temp === 'boggrin');
  function boggrinFights() {
    if (!BA.walking(S) || tempBoggrin()) return null;
    const def = D.RECRUITS.boggrin, ch = E.createCharacter({ name: def.name, cls: def.cls, element: def.element, level: Math.max(1, partyAvgLevel()), recruitId: 'boggrin', gear: { title: null, arm: null, pet: null }, moves: def.moves });
    Object.assign(ch, { classTier: D.tierForLevel(ch.level), look: JSON.parse(JSON.stringify(def.look)), spriteMode: 'custom', temp: 'boggrin' });
    S.roster.push(ch); if (S.party.length < MAX_PARTY) S.party.push(ch.id);
    ensureCustomSprite(ch); return ch;
  }
  /** He is home (or the save is past it): out of the party and the roster. What he carried goes back to the shelf by itself: gear is owned by name. */
  function boggrinLeaves() {
    const ch = tempBoggrin(); if (!ch) return false;
    S.roster = S.roster.filter(c => c !== ch); S.party = S.party.filter(id => id !== ch.id); return true;
  }
  /** The walkers changed: the line behind the hero is laid out again. */
  function walkers(exp) { exp.placeFollowers?.(); exp.spreadFollowers?.(); exp.updateHud(); }
  /** The road to the cage (BA.road): Bobo catching up, the note after the third fight, Yohan after the fourth. Marked before it is said, so it is never said twice. */
  function roadBeat(exp, owed) {
    const R = BA.road, people = BA.people, skip = { skip: true }; exp.path = []; exp.keys.clear();
    const rows = (list, then) => { const talk = BA.spoken(S, list).slice(), next = () => { const l = talk.shift(); return l ? exp.say(people[l[0]].name, l[1], next, null, skip) : then(); }; next(); };
    if (owed === 'boboLate') { BA.remember(S, 'bobo'); save(); walkers(exp); return exp.say(people.bobo.name, R.bobo.late, () => { exp.updateGoal(); toast(esc(R.bobo.joined)); }, null, skip); }
    if (owed === 'note') { BA.remember(S, 'note'); save(); AU.sfx('item');
      return exp.say('', [R.note.found], () => exp.say(R.note.title, R.note.text, () => rows([['bobo', R.note.bobo]], () => exp.updateGoal()), null, skip), null, skip); }
    BA.remember(S, 'note'); BA.remember(S, 'yohan'); save(); // owed === 'yohan'
    const him = exp.npcs.find(n => n.id === people.yohan.id); if (him) exp.npcs = exp.npcs.filter(n => n !== him);
    walkers(exp); rows(R.yohan.meet, () => { exp.updateGoal(); toast(esc(R.yohan.joined)); });
  }
  /** Bobo at the boat hut: he walks along from here. */
  function boboJoins(exp, npc) {
    const R = BA.road.bobo;
    exp.say(npc.name, R.meet, () => { BA.remember(S, 'bobo'); save(); exp.npcs = exp.npcs.filter(n => n !== npc); walkers(exp); exp.updateGoal(); toast(esc(R.joined)); }, null, { skip: true });
  }
  /** Who leaves with the hero (BA.company): one decision, made once, when the hero has promised to go. */
  function askCompany(exp) {
    const C = BA.company, people = BA.people, opts = BA.companyOptions(S); if (!opts.length) return;
    const pick = choice => {
      const plan = BA.applyCompany(S, choice); if (!plan) return;
      const o = C.options[choice], got = plan.joins.map(id => grantRecruit(id)).filter(Boolean); save();
      for (const g of got) ensureCustomSprite(g.ch);
      exp.npcs = exp.npcs.filter(n => !['vex', 'yohan'].some(w => n.id === people[w].id && !BA.inHall(S, w))); // whoever joined is no longer standing in the hall
      walkers(exp);
      const joined = got.map(g => `${g.ch.name} joined your ${S.party.includes(g.ch.id) ? 'party' : 'reserve'}! ${D.CLASSES[g.ch.cls].emoji} ${className(g.ch.cls)}, level ${g.ch.level}.`);
      const talk = BA.spoken(S, o.lines).slice(), next = () => { const l = talk.shift(); if (l) return exp.say(people[l[0]].name, l[1], next, null, { skip: true });
        exp.say('', [...joined, !plan.summon && o.note].filter(Boolean), () => { exp.updateGoal(); exp.updateHud(); }); };
      next();
    };
    if (opts.length === 1) return exp.say('', [C.ask[0]], () => pick(opts[0]), null, { skip: true });
    exp.choose('', C.ask, opts.map(k => ({ label: C.options[k].label, next: () => pick(k) })));
  }
  /** The portal is open. Boggrin looks at the cord, can't say what troubles him, and takes the hero in. */
  function boggrinStops(exp) {
    const { rescue, people } = BA, name = people.boggrin.name, skip = { skip: true }; dressBastion(); exp.spreadFollowers();
    const wait = setInterval(() => {
      if (VIEW !== exp || exp.map.id !== 'town:0' || BA.seen(S, 'asked')) return clearInterval(wait);
      if (exp.dialog || exp.paused || exp.switchingView || $modal.firstChild || !BA.atDoor(exp.map.id, exp.p.x, exp.p.y)) return;
      clearInterval(wait); exp.path = []; exp.keys.clear(); J.follow(S, 'bastion', exp.state());
      exp.say(name, rescue.troubled, () => exp.say('', [rescue.stops], () => exp.say(name, rescue.come, () => {
        BA.remember(S, 'asked'); save(); exp.warpTo({ ...BA.ARRIVE });
      }, null, skip), null, skip), null, skip);
    }, 900);
  }
  /** Boggrin at the Old Arch without his key: the film, or words with cutscenes off. */
  function openDoor(exp, formed) {
    const { rescue, people } = BA, name = people.boggrin.name;
    exp.path = []; exp.keys.clear();
    if (cutsceneMode() !== 'off') return exp.say(name, rescue.door, () => { formed(); Promise.race([dressBastion(), new Promise(done => setTimeout(done, 3000))]).catch(() => {}).then(() => { if (VIEW === exp) portalCinematic(exp); }); }, null, { skip: true });
    exp.say(name, rescue.door, () => exp.say('', [rescue.told], () => {
      formed(); exp.syncObj(P.PORTAL.uid); AU.sfx('summon'); exp.updateGoal(); boggrinStops(exp);
    }, null, { skip: true }), null, { skip: true });
  }
  /** The film of the Old Arch opening. The hero stands at the arch in Willowmere, so it borrows the town that is already there:
   *  nothing is built or closed, and Boggrin is brought in as a guest. Anywhere else the world would make room for a town of the film's own. */
  function portalCinematic(exp) {
    const scene = P.PORTAL_SCENE, inTown = exp.map.id === scene.map, gate = WD.getMap(scene.map).objs.find(o => o.uid === P.PORTAL.uid), spot = { x: gate.x + (gate.dx || 0), y: gate.y };
    const back = () => {
      if (VIEW !== playing) return;
      if (inTown) { VIEW = exp; exp.syncObj(P.PORTAL.uid); exp.updateHud(); exp.updateGoal(); exp.playMusic(); watchDoor(exp); cordSoon(exp); } else enterWorld(true);
      VIEW.banner(scene.title, scene.sub);
    };
    if (!inTown) setView(null); // the world's view closes first and hands its 3D renderer on
    AU.music(scene.music);
    const { id, name, x, y } = { ...BA.people.boggrin, x: 16, y: 25 };
    const film = window.AVPortalCinematic.play({ scene, spot, uid: P.PORTAL.uid, graphics: () => S.settings.graphics, party: partyChars().map(spriteForChar), view: inTown ? exp : null,
      guests: [{ id, name, key: boggrinKey(), x, y, home: { x, y }, wander: 0, lines: [] }] }, back);
    const playing = { destroy() { film.close(); if (inTown) exp.destroy(); }, pause() {} };
    if (inTown) VIEW = playing; else setView(playing); // not setView in town: the town behind the film stays open
  }
  /** First steps in a universe: remember it for the Quests tab, and give one line about the place. */
  function arriveInUniverse(m, exp, { initial }) {
    const universe = WQS.universeOf(m.id);
    if (!universe || S.ws.keys[WQS.seenKey(universe)]) return;
    S.ws.keys[WQS.seenKey(universe)] = 1; save();
    const line = WQS.byUniverse.get(universe).arrive;
    if (initial || !line || m.sceneIntro) return;
    // Godot: an AnimationPlayer call after the fade
    setTimeout(() => { if (VIEW === exp && exp.map === m && !exp.dialog && !$modal.firstChild) exp.say('', [line]); }, 700);
  }
  /** Willowmere's first scene. After the prologue it is Guard Holt meeting the hero on the road; `done` runs once it is over. */
  function playOpening(exp, done) {
    if (!openingDue || exp.map.id !== 'town:0' || exp.dialog || exp.arriving || VIEW !== exp) return;
    openingDue = false;
    const beat = TL.nextBeat('town:0', S);
    if (!beat) return done?.();
    if (!UB.seen(S, 'origin')) return playBeat(exp, beat, done);
    S.ws.keys[TL.beatKey(beat.id)] = 1; J.follow(S, UB.id, exp.state()); save();
    exp.say(beat.voice, UB.meeting, () => { guardGoesHome(exp, beat.voice); exp.updateGoal(); done?.(); }, null, { skip: true });
  }
  /** Whoever met the hero on the road (AVPrologue.SCENE.arrival.meet) walks back to their post. Godot: a NavigationAgent2D target. */
  function guardGoesHome(exp, name) {
    const n = exp.npcs.find(n => n.name === name);
    if (n && (n.x !== n.home.x || n.y !== n.home.y)) n.path = exp.findPath(n.x, n.y, n.home.x, n.home.y, false) || [];
  }
  /** The mailbox in Willowmere: the letter first, the answer once every postmark is found, and otherwise just post. */
  function mailbox(exp, name, ordinary) {
    if (UB.isHome(S)) {
      const mail = Beats.relief(S);
      if (mail.answered) return exp.say(name, [...ordinary, ...mail.answered.reply]);
      return exp.choose(name, mail.lines, [...mail.choices.map(c => ({ label: c.label, next: () => {
        UB.remember(S, 'relief:' + c.key); save(); exp.say(name, c.reply);
      } })), { label: 'Leave it for now', next: () => exp.say(name, ordinary) }]);
    }
    if (!UB.seen(S, 'origin')) { // a save from before the prologue: the letter brings that night back
      if (cutsceneMode() !== 'off') return playPrologue(({ leave }) => { leave(); enterWorld(true); if (VIEW.map.id === 'town:0') mailbox(VIEW, name, ordinary); });
      UB.remember(S, 'origin'); save();
      return exp.say('', UB.told, () => mailbox(exp, name, ordinary));
    }
    if (!UB.seen(S, 'letter')) {
      UB.remember(S, 'letter'); if (S.follow === UB.id) J.follow(S, 'main', exp.state()); save();
      return readLetter(() => { exp.updateGoal(); exp.say('', P.portalFormed(S) ? UB.ready : UB.plan, () => cordPulls(exp)); });
    }
    if (UB.answer(S) || UB.missing(S).length) return exp.say(name, ordinary);
    exp.choose('Red cord', [UB.replyPrompt], Object.entries(UB.reply).map(([part, choice]) => ({ label: choice.label, next: () => {
      const before = Beats.scenes(S); UB.remember(S, part); queueBeats(before); waitForStory(exp); if (S.follow === UB.id) J.follow(S, 'main', exp.state()); save();
      exp.updateGoal(); exp.say('Red cord', [...choice.lines, UB.closing]);
    } })));
  }
  /** The letter itself, a paper card with four postmarks. Godot: a paused CanvasLayer with a paper NinePatchRect. */
  function readLetter(done) {
    const L = UB.letter;
    menuPanel(`<article class="letter"><i class="letter-cord" aria-hidden="true"></i><div class="letter-marks" aria-hidden="true">${'<i></i>'.repeat(L.postmarks)}</div>
      <h2>${esc(L.title)}</h2>${L.lines.map(line => `<p>${esc(line)}</p>`).join('')}<b>${esc(L.sign)}</b>
      <button type="button" class="btn primary letter-keep">${esc(L.button)}</button></article>`, null, '.letter-keep');
    const panel = $modal.querySelector('.modal'); panel.classList.add('letter-modal'); panel.parentElement.dataset.dismiss = 'no';
    let over = false; const close = () => { if (over) return; over = true; closeModal(); done?.(); };
    panel.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); } }, true);
    panel.querySelector('.letter-keep').onclick = close; AU.sfx('item');
  }
  const cordSoon = exp => { if (UB.pullDue(S)) setTimeout(() => cordPulls(exp), 1800); }; // after the place's own banner, and after the film of the rift
  /** With the letter read and the rift open, the cord pulls toward it once, wherever in the main world the hero is. */
  function cordPulls(exp) {
    if (!UB.pullDue(S) || BA.inside(S) || exp.map.id === BA.id || WQS.universeOf(exp.map.id) || VIEW !== exp || exp.dialog || $modal.firstChild) return;
    UB.remember(S, 'pull'); save(); exp.updateGoal(); // the search is optional now: the cord pulls, but the followed goal stays the five worlds
    exp.say('Red cord', UB.pull, null, null, { skip: true });
  }
  /** The hero's sister as a sprite, dressed once per session. `[sister, child]` are the prologue's own pair. */
  let kin = null;
  function dressFamily() {
    const people = PRO.family(char(S.heroId).look), kit = window.AVLpcCustom, look = JSON.stringify(people);
    if (kin?.look !== look) kin = { look, keys: null, wait: Promise.all([['prologue_sister', people.sister], ['prologue_child', people.child]].map(([id, look]) => kit.register(id, look))).catch(() => []) };
    const mine = kin; mine.wait.then(keys => { mine.keys = keys; }); return mine.wait;
  }
  const SISTER_LOOK = 'lpc:SWORDSMAN_katana'; // if she can't be dressed
  /** The way to her: the smallest ring of the Orrery. The film plays the first time, then the fight. */
  function orreryDoor(exp, name) {
    const again = UB.seen(S, 'table'), ask = again ? RU.ask.again : RU.ask.first;
    exp.choose(name, again ? ask.lines : [ask.lines[0], ...Beats.approach(S)], [
      { label: ask.go, next: () => {
        if (!conscious().length) return exp.say('', ['Your party is too exhausted to fight. Rest at an Inn or use an item.']);
        const fight = () => { const spec = { type: 'sister', ri: RU.fight.ri, biome: RU.fight.biome }; startBattle(spec, buildEncounter(spec)); };
        if (again) return dressFamily().then(() => { if (VIEW === exp) fight(); });
        beforeTable(exp, () => playReunion('table', ({ leave }) => { UB.remember(S, 'table'); save(); leave(); fight(); }));
      } },
      { label: RU.ask.stay, next: () => {} }]);
  }
  /** One of the two films of js/reunion.js, or its words when cutscenes are off. `next({ cover, leave })` opens what follows behind the black cover. */
  function playReunion(key, next) {
    const scene = RU.films[key];
    if (cutsceneMode() === 'off') {
      const told = RU.told(scene), exp = VIEW, stage = { cover: null, leave() {} };
      const say = i => { if (i >= told.length) return dressFamily().then(() => next(stage)); exp.say(told[i][0], [told[i][1]], () => say(i + 1), null, { skip: true }); };
      return exp?.say ? say(0) : next(stage);
    }
    setView(null); $app.replaceChildren(); muteChip(false);
    let film = null, closed = false; setView({ destroy() { closed = true; film?.close(); }, pause() {} });
    const kit = window.AVLpcCustom, wear = (id, look) => (scene.boy == null || kit.ready(id) ? kit.key(id) : kit.register(id, look).catch(() => null));
    Promise.all([dressFamily(), wear('reunion_boy', RU.boy), wear('reunion_mother', RU.mother)]).then(([[sister], boy, mother]) => {
      if (closed) return; const hero = char(S.heroId);
      film = window.AVReunionCinematic.play({ scene, hero: spriteForChar(hero), sister: sister || SISTER_LOOK, boy: boy || 'npc_kid', mother: mother || 'npc_villager', name: hero.name, graphics: () => S.settings.graphics }, next);
    });
  }
  /** She lost, and she is coming home: the second film, then the walk up the south road with her beside the hero. */
  function comeHome() {
    if (cutsceneMode() === 'off') { enterWorld(true); return playReunion('home', () => walkHome(null)); }
    playReunion('home', walkHome);
  }
  function walkHome(stage) {
    const A = RU.arrival, [x, y] = stage ? A.from : A.to; S.world = { map: 'town:0', x, y, dir: 'up' }; save();
    const meet = exp => {
      const sister = exp.npcs.find(n => n.id === RU.person.id), at = PRO.SCENE.arrival.meet;
      if (sister) sister.path = []; exp.say(at.name, A.lines, () => { guardGoesHome(exp, at.name); guardGoesHome(exp, RU.person.name); }, null, { skip: true });
    };
    enterWorld(true, false, stage && { ...stage, words: A.words, beside: A.sister, met: meet, shot: { camera: A.camera, look: A.look } });
    if (!stage) meet(VIEW);
  }
  /** Who is in a place only for this save: Boggrin in his cage, and the sister once she is home. */
  function guests(map) {
    if (map.id === 'world' && BA.held(S)) { dressBastion(); return [{ ...BA.captive(), key: boggrinKey() }, ...BA.waiting(S).map(n => ({ ...n, key: dressBastion.keys?.[n.id] || n.key }))]; } // and Bobo at the hut, Yohan by the fourth fight
    if (map.id !== 'town:0' || !UB.isHome(S)) return [];
    const { id, name, home: [x, y] } = RU.person;
    if (!kin?.keys) dressFamily().then(([key]) => { const n = key && VIEW?.npcs?.find(n => n.id === id); if (n) n.key = key; });
    return [{ id, name, key: kin?.keys?.[0] || SISTER_LOOK, x, y, home: { x, y }, wander: 1, lines: [] }];
  }
  /** She says the next thing each time, then starts over. */
  function sisterTalks() {
    const mail = Beats.relief(S);
    const L = [RU.person.lines[0], [mail.answered?.later || 'Check the mailbox with me? There’s a letter in there addressed to both of us.'], ...RU.person.lines.slice(1), ...Arcs.sister(S).map(line => [line]), ...UB.homeLines(S)];
    UI.sisterLine = ((UI.sisterLine ?? -1) + 1) % L.length;
    return L[UI.sisterLine].slice();
  }

  /** Something to look at. Two of them can belong to the search for the hero's sister. */
  function examine(o, exp) {
    const lines = WQS.examineFor(o.examine, S) || TL.examineFor(o.examine, S);
    if (o.examine === UB.mailbox) return mailbox(exp, o.name, lines);
    if (o.examine === UB.orrery && UB.reunionDue(S)) return orreryDoor(exp, o.name);
    const universe = UB.traceAt(S, o.examine);
    if (universe) return playMemory(exp, universe);
    exp.say(o.name, lines);
  }
  /** What a world remembers of the hero's sister (js/sister_scenes.js), acted out at its landmark. `won`: back from the scene's fight, for the rest of it. */
  function playMemory(exp, universe, won) {
    if (!won && (exp.dialog || exp.paused || exp.sceneFocus)) return;
    const scene = UB.worlds[universe], at = UB.landmark(universe), tried = `met:${universe}`;
    if (!won) exp.sparkle(at.x, at.y, '#ff4fa7');
    exp.paused = true;
    dressFamily().then(kin => {
      if (VIEW !== exp) return; exp.paused = false;
      window.AVScenePlayer.play(exp, scene, {
        label: at.name, lore: '', told: true, brief: !won && UB.seen(S, tried), cast: { sister: [kin[0] || SISTER_LOOK, scene.cast.sister[1]] }, ...(won && { steps: won.after, here: won.here }),
        alive: () => VIEW === exp && !$modal.firstChild,
        done: gifts => { if (won) memoryFound(exp, universe, won.fresh); else { const fresh = UB.missing(S).length; const found = keepMemory(universe, gifts); memoryFound(exp, universe, fresh, found); } },
        fight: (foes, after, edge) => { UB.remember(S, tried); save(); preBattle({ type: 'memory', universe, ri: 0, biome: exp.map.biomeAt(exp.p.x, exp.p.y), edge, foes, after }); },
      });
    });
  }
  function keepMemory(universe, gifts = []) { const before = Beats.scenes(S); UB.meet(S, universe);
    if (!UB.seen(S, 'relief:watch') && !UB.seen(S, 'relief:ask')) S.ws.keys['beat:relief:source'] = universe;
    if (universe === 'Naruto' && gifts.some(([item]) => item === 'potion')) UB.remember(S, 'held-pass');
    queueBeats(before); const found = gifts.map(([item, count]) => grantItem(item, count)); save(); return found; }
  /** The memory is safe. `left`: how many postmarks were missing before it; the last one leads back to the mailbox. */
  function memoryFound(exp, universe, left, found) {
    exp.updateGoal(); waitForStory(exp); const { trail } = UB.journal(S);
    toast([`🧵 ${esc(portalName(universe))} remembers her · ${trail.found} of ${trail.total} worlds`, foundLine(found)].filter(Boolean).join('<br>'));
    if (left && !UB.missing(S).length) exp.say('Red cord', [UB.returnLine]);
  }
  /** Whoever speaks first in the opening does so when talked to before it has played, instead of their usual words. */
  function openingFrom(npc, exp) {
    if (!openingDue || exp.map.id !== 'town:0' || TL.nextBeat('town:0', S)?.voice !== npc.name) return false;
    playOpening(exp);
    return true;
  }
  function waystone(exp) {
    const here = exp.map.id, open = S.ws.visited;
    modal(`<div class="goal-picker"><header><h2>Waystone</h2><button type="button" class="goal-close" aria-label="Close">✕</button></header>
      <p class="goal-why">${open.length > 1 ? 'The stone is warm. It remembers every town you have walked into.' : 'The stone is cold. Walk into another town and it will remember the way back.'}</p>
      <div class="goal-list" role="group" aria-label="Towns">${WD.TOWNS.map((t, ri) => {
        const id = `town:${ri}`, known = open.includes(id);
        return `<button type="button" class="goal-row${id === here ? ' on' : ''}" data-town="${ri}" ${id === here || !known ? 'disabled' : ''}>
          <i class="goal-ico" aria-hidden="true">${known ? D.REGIONS[ri].emoji : '?'}</i><span><b>${known ? esc(t.name) : 'Not visited yet'}</b><small>${esc(D.REGIONS[ri].name)}</small></span>
          <span class="goal-way">${id === here ? '<strong>You are here</strong>' : known ? 'Travel' : ''}</span></button>`;
      }).join('')}</div></div>`, panel => {
      panel.classList.add('goal-modal');
      on('.goal-close', 'click', closeModal, panel);
      on('[data-town]', 'click', row => {
        const id = `town:${row.dataset.town}`, { arrive } = WD.getMap(id).waystone;
        closeModal(); AU.sfx('item');
        exp.warpTo({ to: id, x: arrive.x, y: arrive.y, dir: 'down' });
      }, panel);
    });
  }

  /** What the player has seen of map m, for the map screens. Null: draw it whole. */
  function seenMap(m) {
    if (!MM.covers(m)) return null;
    const world = m.kind === 'world', been = world ? S.ws.visited.map(id => m.pois[+id.split(':')[1]]?.town).filter(Boolean) : [];
    if (!S.ws.mapSeen[m.id]) {
      const won = world ? m.pois.flatMap((p, ri) => p.stages.slice(0, cleared(D.REGIONS[ri].id))) : Object.values(m.fieldEncounters || {}).filter(f => journeyCleared(m.id, f.key)).map(f => [f.x, f.y]);
      MM.open(S, m, [...been, ...won]);
    }
    for (const [x, y] of been) MM.see(S, m, x, y);   // a waystone can bring you to a town without walking there
    return MM.reader(S, m);
  }
  /** The player stands on (x, y) of map m: note what is in sight, here and around the way in on the atlas this map belongs to. */
  function lookAround(m, x, y) {
    if (!MM.covers(m)) return;
    seenMap(m); MM.see(S, m, x, y);
    const up = m.atlasParent, atlas = up && WD.getMap(up.id); if (atlas && MM.covers(atlas)) { seenMap(atlas); MM.see(S, atlas, up.x, up.y); }
  }

  /** Build the world a slice at a time while the player is in the menus, so that entering it doesn't wait. */
  let warming = false;
  function warmWorld() {
    if (warming || WD.ready()) return;
    warming = true;
    const step = () => { if (!WD.prepare()) setTimeout(step, 30); };
    setTimeout(step, 1200); // the title draws itself first
  }
  /** Building the overworld holds the page for a moment when the menus were too quick for warmWorld, so a card goes on screen before it starts.
   *  Godot: a loading scene over a worker thread. */
  function withWorld(enter, paintFirst = false) {
    if (!paintFirst && WD.ready()) { enter(); return; }
    setView(null);
    $app.innerHTML = `<div class="world-loading" role="status"><div class="world-loading-card">
      <svg viewBox="0 0 120 64" aria-hidden="true"><path class="sheet" d="M14 10h92v44H14z"/><path class="river" d="M20 20c18 0 14 14 32 14s16-12 30-12 10 20 18 26"/><path class="road" d="M24 46l20-6 18 6 32-26"/><circle cx="94" cy="20" r="5"/><path class="roll" d="M8 6h10v52H8zM102 6h10v52h-10z"/></svg>
      <b>Unrolling the map…</b><span>Rivers first, then roads.</span></div></div>`;
    const card = $app.firstElementChild;
    requestAnimationFrame(() => setTimeout(() => { if (card.isConnected) { WD.overworld(); enter(); } }));   // the frame paints the card, then the work starts
  }

  /** The first steps of a new game: the prologue, which ends with the walk into Willowmere. `lesson`: the walking lesson follows. */
  function beginAdventure(lesson) {
    if (!PRO.due(S)) { withWorld(() => enterWorld(false, lesson)); return; }
    // Set the destination before releasing a fighter-select deck, so the menu
    // song never restarts. Use the existing single-track slot for The Last Stand.
    AU.music('grave');
    if (AU.jukeboxSong()) AU.jukebox(null);
    playPrologue(stage => {
      const A = PRO.SCENE.arrival; S.world = { map: A.map, x: A.from[0], y: A.from[1], dir: 'up' }; WD.overworld(); // built behind the black, so the first step out of town never waits for it
      enterWorld(true, lesson, stage);
    }, { opening: true });
  }
  /** The film alone, for a new game, an older save at the mailbox and the Quests tab. `next({ cover, leave })` opens what follows behind the black cover. */
  function playPrologue(next, { opening = false } = {}) {
    PRO.mark(S); save(); setView(null); $app.replaceChildren(); muteChip(false);
    // Premades have no look of their own to copy (and tiny sprites that turn to blocks up close), so they get the default pair.
    const hero = char(S.heroId), dressed = dressFamily();
    let film = null, closed = false; const playing = { destroy() { closed = true; film?.close(); }, pause() {} }; setView(playing);
    dressed.then(([sister, child]) => {
      if (closed) return;
      film = window.AVPrologueCinematic.play({ opening, sister: sister || SISTER_LOOK, child: child || spriteForChar(hero), graphics: () => S.settings.graphics }, next);
    });
  }

  /** `stage`: the prologue's black cover. The world waits behind it until the hero has walked in. */
  function enterWorld(quiet, tutorial = false, stage = null, afterBattle = false) {
    muteChip(false);
    window.AVInstallGuide?.nudge?.(); // in a phone browser tab whose bars take part of the screen: offer full screen (js/install-guide.js)
    if (!S.ws.tools.music && AU.jukeboxSong && AU.jukeboxSong()) AU.jukebox(null);  // the fighter-select jukebox stays behind
    BT = null;
    const suspended = VIEW?.world;
    if (suspended && !tutorial && !stage && VIEW.party === S.party.join(',') &&
        suspended.map.id === S.world.map && suspended.p.x === S.world.x && suspended.p.y === S.world.y) {
      VIEW = suspended;
      $app.replaceChildren(suspended.host);
      suspended.updateHud(); suspended.updateGoal();
      suspended.pause(false, 'hub');
      return;
    }
    setView(null);
    $app.innerHTML = '<div id="world-host"></div>';
    const host = document.getElementById('world-host');
    WQS.refresh(S);
    // Town layouts can change between versions: never load inside a wall.
    Object.assign(S.world, WD.safeSpot(WD.getMap(S.world.map), S.world.x, S.world.y));
    lookAround(WD.getMap(S.world.map), S.world.x, S.world.y);
    mountExplorer(host, { quiet, tutorial, stage, afterBattle });
  }

  function pauseMap(t) {
    t.classList.add('pause-map');
    const host = document.createElement('div');
    t.append(host);
    mountExplorer(host, { mapOnly: true, quiet: true });
  }

  function mountExplorer(host, { quiet, tutorial, stage, afterBattle, mapOnly }) {
    const lesson = tutorial ? (walking = { phase: 'intro', x: S.world.x, y: S.world.y }) : walking, W = D.TUTORIAL.world;
    const lessonPlace = S.world.map === 'town:0' ? 'Willowmere' : S.world.map === 'world' ? WD.overworld().areaAt(S.world.x, S.world.y) : 'this area';
    const lessonGuide = `${lessonPlace} Guide`, hand = matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys';
    const lessonWords = t => t.replace('{place}', lessonPlace).replace('{name}', partyChars()[0].name).replace('{inn}', innCost());
    const lessonOn = () => lesson && walking === lesson;
    const lessonStep = phase => {
      lesson.phase = phase; host.querySelector('.xtutorial')?.remove();
      const tip = { walk: W.walk, talk: W.talk, go: W.go, wild: W.wild }[phase]; // nothing while somebody is speaking (intro, heard)
      if (tip) host.querySelector('.xw').insertAdjacentHTML('beforeend', `<div class="xtutorial" data-phase="${phase}" role="status">${esc(tip[hand] || tip)}</div>`);
      else if (!phase) walking = null;
      if (VIEW) ex.updateGoal();
    };
    /** Somebody was spoken to (a shopkeeper's counter counts, a sheep doesn't): once they are done, the guide adds what to do next. */
    const lessonTalked = name => {
      if (!lessonOn() || lesson.phase !== 'talk' || !name || !ex.npcs.some(n => n.name === name)) return;
      lessonStep('heard');
      const wait = setInterval(() => {
        if (VIEW !== ex || !lessonOn()) { clearInterval(wait); if (lessonOn()) lesson.phase = 'talk'; return; } // a menu closed this view: the next one asks again
        if (ex.dialog || $modal.firstChild) return;
        clearInterval(wait);
        lesson.x = ex.p.x; lesson.y = ex.p.y;
        ex.say(lessonGuide, W.guide.map(lessonWords), () => lessonStep('go'));
      }, 250);
    };
    const ex = new window.AVExplore.Explorer(host, {
      state: S.world, quiet, afterBattle, mapOnly,
      onMapBack: () => hub(UI.mapReturn || 'party'),
      dialogueBeeps: () => S.settings.dialogueBeeps,
      dialogueCamera: () => S.settings.dialogueCamera,
      graphics: () => S.settings.graphics,
      autoBattle: () => !!S.settings.auto,
      setAutoBattle: enabled => { S.settings.auto = enabled; save(); },
      setGraphics: g => { S.settings.graphics = g; save(); },
      onDialogue: name => lessonTalked(name),
      viewMode: () => S.settings.viewMode ?? 'centered',
      setViewMode: mode => { S.settings.viewMode = mode; save(); },
      // fainted fighters don't walk the overworld; if everyone is down, still show the leader
      partyKeys: () => { const all = partyChars(), up = all.filter(c => hpOf(c) > 0); return [...(up.length ? up : all.slice(0, 1)).map(spriteForChar), ...BA.followers(S).map(w => dressBastion.keys?.[BA.people[w].id] || BA.people[w].key), ...(BA.walking(S) && !all.some(c => c.temp === 'boggrin') ? [boggrinKey()] : [])]; }, // Bobo and Yohan walk behind; Boggrin is at the back unless he is in the party
      cleared: ri => cleared(D.REGIONS[ri].id),
      regionOpen: ri => regionUnlocked(ri),
      questMarkers: map => {
        const r = RS.records.get(map.id), mark = [UB.marker(S, map.id), BA.marker(S, map.id)].filter(Boolean);
        const markers = questMarkers(map).concat(mark || []);
        if (!r || !map.serviceDoor) return markers;
        const sites = [{ x: map.serviceDoor.x, y: map.serviceDoor.y, kind: 'questShop', label: r.shop }];
        if (!r.target && !RS.goal(r, S).done) {
          const cache = map.objs.find(o => o.act === 'region_service_survey');
          if (cache) sites.push({ x: cache.x, y: cache.y, kind: 'questCache', label: 'Survey Cache' });
        }
        return markers.concat(sites);
      }, questNpcMark, onQuestNpc: (npc, exp) => openingFrom(npc, exp) || questNpc(npc, exp),
      guests,
      rumor: (npc, exp) => { const r = !lessonOn() && RM.next(npc.id, S); return r ? { kind: r.kind, heard: r.heard, tell: () => { const say = RM.tell(npc.id, S, exp.map.id); save(); return say; } } : null; },
      linesFor: npc => {
        if (npc.id === RU.person.id) return sisterTalks();
        if (npc.id === BA.people.xia.id) { const first = !BA.seen(S, 'met'), said = first ? BA.welcome(S) : BA.xiaLines(S); if (first) BA.remember(S, 'met'); save(); return said; }
        const lines = npc.id === 'survey:desk' ? AVGatewatch.desk(S) : (npc.areaTalk ? AR.wordsOf(S, npc) : null) || WQS.linesFor(npc, S) || TL.linesFor(npc, S);
        const key = VIEW?.map?.areaKey, op = npc.areaTalk && OPS.status(S,key);
        if (!op) {
          const hint = Beats.hint(S, npc);
          return hint ? [...lines, hint] : lines;
        }
        const reset = OPS.scout(S,key); save(); VIEW.updateGoal();
        if (reset) return ['The alarm is off. Cross the watch again and use this signal.',op.clue];
        const words = lines.includes(op.clue) ? lines : [...lines, 'Signal clue · ' + op.clue];
        return op.drop && !op.found ? [...words, 'Find a red sheet to the '+(op.drop.x<21?'west':'east')+' for a second, more rewarding signal.'] : words;
      },
      goal: here => {
        if (lessonOn() && !['go', 'wild'].includes(lesson.phase)) return null;
        const chip = goalChip(here), tip = chip && host.querySelector('.xtutorial[data-phase="go"]');
        if (tip) tip.textContent = (J.followed(S, here).id === UB.id ? W.letter : W.go)[hand].replace('{goal}', chip.name); // the step names the card it talks about, whichever goal is followed
        return chip;
      }, onGoal: exp => goalPicker(exp),
      lessonOn, canQuickMove: here => !lessonOn() && !WQS.universeOf(here.map) && !!J.followed(S, here),
      onQuickMove: exp => { // the party walks to the followed goal by itself (js/journal.js quickSpot says where it may go)
        const here = exp.state(), spot = J.quickSpot(J.followed(S, here), here, S, { closed: t => !exp.o.gateOpen(t), gone: o => !!o.uid && exp.o.isGone(o.uid) });
        if (!spot) return toast(here.map.startsWith('cave:') ? 'Climb out of the cave first. Quick move only works above ground.' : 'The road there is still shut. Follow the arrow to see what stands in the way.');
        const goal = J.followed(S, here);
        exp.toggleMap(false); exp.march(spot, () => J.route(goal, exp.state(), S));
      },
      goalOnWorld: here => J.worldTarget(J.followed(S, here), here, S),
      isCaught, caughtCount: () => Object.keys(S.pokemonCaught).length, pokemonBadge,
      expeditionStatus: riftStatus,
      onFieldEncounter: (f, exp) => {
        const mapId = exp.map.id;
        if (!conscious().length || journeyCleared(mapId, f.key)) return false;
        exp.say(AJ.fightLabel(f), [f.warning], () => preBattle({ type:'animeJourney', mapId, fight:f.key, ri:0, biome:exp.map.biomeAt(f.x,f.y) }));
        return true;
      },
      onQuestEnter: (x, y, exp) => areaStep(x, y, exp) || reachWillowmereSite(x, y, exp, true) || investigateScoutingSite(x, y, exp),
      hour: map => AR.hourOf(S, map.id), areaList: map => areaWorld(map.id), onAreaList: () => areaList(VIEW.map.id),
      questSiteAt: (x, y, exp) => questSiteAt(x, y, exp.map),
      onQuestSite: (x, y, exp) => reachWillowmereSite(x, y, exp) || investigateScoutingSite(x, y, exp),
      discovered: id => !!S.ws.discovered?.[id],
      discover: (id, l, exp) => {
        (S.ws.discovered ??= {})[id] = true; save();
        if (!l?.secret) return toast('Survey hatch discovered. Added to your map.');
        const Rooms = window.AVSecretRooms; AU.sfx('mine');
        exp.say('', Rooms.LOOKS[Rooms.SECRETS[l.secret].as].opens, () => toast(`🚪 Hidden room · <b>${esc(l.name)}</b> (${Rooms.found(S.ws.discovered)} of ${Rooms.count} found)`));
      },
      gateOpen,
      gateText: g => g.lock === DW.gateLock
        ? `Restore both network relays to open the Core Airlock. ${digitalRelays()} of ${DW.relayIds.length} restored.`
        : g.type === 'door' ? `The door to the ${g.name} is locked tight. Somewhere in the Ancient Ruin, a key must be hidden.` : 'The way is open.',
      // A scenario scene greets you once, in the voice of someone from that story (js/scenario_quests.js).
      onArrive: (m, exp, arrival) => {
        arriveInTown(m, exp, arrival);
        if (m.id === BA.id) arriveAtBastion(m, exp);
        arriveInFive(m, exp);
        watchDoor(exp);
        cordSoon(exp);
        arriveInUniverse(m, exp, arrival);
        AR.visit(S, m.id); WD.holdMap(m.id);
        const v = landed?.to === m.id ? landed : null; landed = null; // off the boat: the island's own welcome first, then what was fished out
        const catchOf = () => v?.got.length && exp.map === m && !exp.dialog && exp.say('Fished out on the way', v.got.flat());
        if (v && !v.got.length) toast(`⛵ ${esc(v.talk)}`);
        const intro = m.sceneIntro, seen = 'scene-intro:' + m.id;
        if (!intro || S.ws.keys[seen]) { if (v) setTimeout(catchOf, 500); return; }
        S.ws.keys[seen] = 1; save();
        setTimeout(() => {
          if (exp.map === m && !exp.dialog) m.areaKey ? exp.say(m.name, [intro], catchOf) : exp.say(intro.voice, [intro.line, `Defeat every foe in ${m.name} and the road ahead opens.`]);
        }, 700);
      },
      seen: seenMap,
      onMove: st => {
        S.world = st; lookAround(WD.getMap(st.map), st.x, st.y);
        const place = FW.step(S, st.map, st.x, st.y); if (place) { toast(`📍 ${esc(place.name)}`); VIEW?.updateGoal?.(); }
        fiveClock(st);
        save();
        if (VIEW?.p && !VIEW.arriving && !VIEW.waitingForStory && (S.roster.some(c => S.ws.keys[introKey(c.recruitId)]) ||
            Object.keys(S.ws.keys).some(k => k.startsWith('beat:interlude:')))) waitForStory(VIEW);
        if (!lesson || VIEW?.arriving) return;
        const far = Math.hypot(st.x - lesson.x, st.y - lesson.y);
        if (lessonOn() && lesson.phase === 'walk' && far >= 2) lessonStep('talk');
        else if (lessonOn() && lesson.phase === 'go' && st.map === 'world') { lesson.x = st.x; lesson.y = st.y; lessonStep('wild'); }
        else if (lessonOn() && lesson.phase === 'wild' && (far >= 10 || st.map !== 'world')) lessonStep(null);
        if (openingDue && (!lessonOn() || ['go', 'wild'].includes(lesson.phase))) setTimeout(() => playOpening(ex), 400);
      },
      onMenu: () => { S.inDojo = false; hub(S.tab || 'party'); },
      onBag: () => { S.inDojo = false; hub('bag'); },
      onSettings: () => settingsScreen(() => enterWorld(true)), onHelp: () => openGuide('start'),
      hasMusic: () => !!S.ws.tools.music,
      onMusic: () => musicPlayer(),
      onQuit: () => confirmQuit(),
      hud: (goldEl, partyEl) => {
        goldEl.innerHTML = `${pxIcon('ui_coin', 18, 'vertical-align:-4px;')} <span data-wallet="gold">${fmt(S.gold)}</span> <span style="color:#9fe8ff;margin-left:8px">${pxIcon('i_gem', 16, 'vertical-align:-3px;')} <span data-wallet="gems">${fmt(S.ws.gems)}</span></span> <span style="color:#ffd6fb;margin-left:8px">✨ <span data-wallet="essence">${fmt(S.essence)}</span></span>`;
        partyEl.innerHTML = partyChars().map(c => { const pct = 100 * hpOf(c) / maxHpOf(c); return `<div class="xpm">${pxIcon(spriteForChar(c), 26)}<div><b>${esc(c.name)}</b> <span class="muted">Lv ${c.level}</span><div class="xpbar hpbar"><i style="width:${pct}%"></i></div></div></div>`; }).join('');
        const held = VIEW?.map && AR.carrying(S, VIEW.map.id); // what is being carried for a secret, and how long it lasts
        const five = VIEW?.map && FW.parse(VIEW.map.id), days = five && FW.clock(S, five.world); // a brand that is counting down
        if (days) partyEl.insertAdjacentHTML('beforeend', `<div class="xpm xheld xdays">⏳ <div><b>Day ${days.day} of ${days.days}</b></div></div>`);
        if (held) partyEl.insertAdjacentHTML('beforeend', `<div class="xpm xheld">✋ <div><b>${esc(held.name)}</b>${held.left ? ` <span>${held.left} steps</span>` : ''}</div></div>`);
      },
      // HUD detail panels (tap party chips / wallet / location plate). Godot: PopupPanel scenes fed by the same data.
      hudSheet: kind => {
        if (kind === 'party') {
          const party = partyChars(), bench = S.roster.length - party.length;
          return {
            sub: `Party · ${party.length} active${bench ? ` · ${bench} in reserve` : ''}`, title: 'Your Party',
            html: party.map(c => {
              const st = E.charStats(c), hp = hpOf(c), need = E.xpToNext(c.level), xpPct = c.level >= D.ECONOMY.maxLevel ? 100 : Math.min(100, 100 * c.xp / need);
              return `<div class="xs-member${hp <= 0 ? ' ko' : ''}">${pxIcon(spriteForChar(c), 44)}<div class="xs-member-body">
                <div><b>${esc(c.name)}</b>${c.isHero ? ' <span class="xs-tag">⭐ You</span>' : ''} <span class="xs-tag">Lv ${c.level}</span></div>
                <div class="xs-tags">${clsTag(c.cls)}${elTag(c.element)}</div>
                <div class="xs-bar-row"><span>HP</span><div class="xpbar hpbar"><i style="width:${Math.max(0, 100 * hp / st.maxHp)}%"></i></div><em>${fmt(hp)} / ${fmt(st.maxHp)}</em></div>
                <div class="xs-bar-row"><span>XP</span><div class="xpbar"><i style="width:${xpPct}%"></i></div><em>${c.level >= D.ECONOMY.maxLevel ? 'MAX' : `${fmt(c.xp)} / ${fmt(need)}`}</em></div>
                <div class="xs-stats"><span>ATK <b>${st.atk}</b></span><span>DEF <b>${st.def}</b></span><span>SPD <b>${st.spd}</b></span></div>
                ${hp <= 0 ? '<small class="xs-warn">💀 Knocked out. Rest at an Inn or use a Spirit Orb.</small>' : ''}
              </div></div>`;
            }).join(''),
            actions: [{ id: 'party', label: '👥 Manage party', primary: true }, { id: 'bag', label: '🎒 Bag' }],
          };
        }
        if (kind === 'wallet') {
          const items = Object.keys(ITEMS).filter(id => S.items[id]);
          return {
            sub: 'Wallet', title: 'Currency',
            html: `<div class="xs-coin">${pxIcon('ui_coin', 36)}<div><b>${fmt(S.gold)} gold</b><small>Won from battles, quests and chests. Spent at inns, shops, the Arcana and the Dojo.</small></div></div>
              <div class="xs-coin gem">${pxIcon('i_gem', 36)}<div><b>${fmt(S.ws.gems)} gems</b><small>Mined from ore and crystals with a pickaxe, won from rivals, bosses and the Abyss Tower, or traded for gold at a Guild Hall. Spent on Dojo training (levels and class tier) and at the secret Wizard and Black Market.</small></div></div>
              <div class="xs-coin ess"><span class="xs-ess-ico">✨</span><div><b>${fmt(S.essence)} essence</b><small>Dropped by every battle you win, or made by dismantling arms (Gear) or distilling eligible learned moves. Spent to craft talismans in Arcana.</small></div></div>
              ${items.length ? `<h3>Supplies</h3><div class="xs-people">${items.map(id => `<span class="xs-person">${pxIcon(ITEMS[id].icon, 20)}${esc(ITEMS[id].name)} ×${S.items[id]}</span>`).join('')}</div>` : ''}
              <p class="xs-lead">Record: ${fmt(S.wins)} wins · ${fmt(S.losses)} losses</p>`,
            actions: [{ id: 'bag', label: '🎒 Open bag', primary: true }],
          };
        }
        return null;
      },
      placeExtra: (m, ri) => {
        const r = D.REGIONS[ri]; if (!r || m.kind === 'interior') return '';
        const done = cleared(r.id), next = r.stages[done];
        return `<div class="xs-progress"><b>${r.emoji} ${esc(r.name)}</b><span>${done} / ${r.stages.length} battles cleared</span><div class="xpbar"><i style="width:${100 * done / r.stages.length}%"></i></div>${next ? `<small>Next: ${esc(next.name)}</small>` : '<small>Region cleared ✓</small>'}</div>`;
      },
      onSheetAction: (kind, act) => { S.inDojo = false; hub(act === 'bag' ? 'bag' : 'party'); },
      onEncounter: (ri, biome, boost) => {
        if (!conscious().length) { ex.pause(false); ex.say('', ['Your party is too exhausted to fight. Rest at an Inn or use an item.']); return; }
        const spec = { type: 'explore', ri, biome, boost };
        startBattle(spec, buildEncounter(spec));
      },
      onApproach: exp => springAmbush(exp),
      onStage: (ri, si, exp) => {
        if (springAmbush(exp)) return;
        const r = D.REGIONS[ri];
        if (si > cleared(r.id)) return exp.say('', [`The way to ${r.stages[si].name} is guarded. Clear ${r.stages[si - 1].name} first.`]);
        if (!conscious().length) return exp.say('', ['Your party is too exhausted to fight. Rest at an Inn or use an item.']);
        preBattle({ type: 'stage', ri, si });
      },
      onShop: (type, ri, npc, exp) => { openShop(type, ri, npc, exp); lessonTalked(npc?.name); },
      onSceneryTree: (o, exp) => exp.say('', [`🌳 This tree is only for show. ${S.ws.tools.axe ? 'Look for trees out in the open world to chop.' : `Trees in the open world can be chopped. ${needTool('axe')}`}`]),
      isGone: uid => uid === P.PORTAL.uid ? !P.portalFormed(S) : uid === BA.CAGE.uid ? !BA.held(S) : AR.isGone(S, uid) ?? FW.gone(S, uid) ?? !!(S.ws.gone[uid] || S.ws.mined[uid]),
      isSearched: uid => !!S.ws.searched[uid],
      onObject: (o, exp, isNpc) => { interactObject(o, exp, isNpc); if (isNpc) lessonTalked(o.name); },
      onFish: exp => fish(exp),
      caveName: (o, m) => { const w = m.warps[WD.key(o.x, o.y)]; return o.name || (w ? WD.CAVES[w.to.slice(5)]?.name : null) || 'Cave'; },
    });
    setView(ex);
    if (mapOnly) return;
    if (!stage) waitForStory(ex);
    const begin = met => {
      if (stage && !met && openingDue) return playOpening(ex, () => begin(true)); // the walking lesson waits until the hero has been met
      if (!lesson) setTimeout(() => playOpening(ex), stage ? 500 : 1200);
      if (!lessonOn()) return;
      lesson.map = S.world.map;
      if (stage) { lesson.x = S.world.x; lesson.y = S.world.y; } // the walk in was not the player's
      if (lesson.phase === 'heard') lesson.phase = 'talk';
      lessonStep(lesson.phase === 'wild' ? null : lesson.phase); // back from a fight or the menu: that tip has been read
      if (lesson.phase === 'intro') ex.say(lessonGuide, [lessonWords(W.welcome[hand])], () => lessonStep('walk'));
    };
    if (stage) {
      const { name, at: [x, y] } = PRO.SCENE.arrival.meet, n = ex.npcs.find(n => n.name === name);
      if (n) Object.assign(n, { x, y, px: x, py: y, dir: 'down', next: Infinity });
      const kinBeside = stage.beside && ex.npcs.find(n => n.id === RU.person.id);
      if (kinBeside) { const [sx, sy] = stage.beside; Object.assign(kinBeside, { x: sx, y: sy, px: sx, py: sy, dir: 'up', next: Infinity, path: ex.findPath(sx, sy, sx, RU.arrival.to[1], false) || [] }); }
      window.AVPrologueCinematic.arrive(ex, stage, () => (stage.met ? stage.met(ex) : begin()), stage.words);
    } else begin();
  }

  // ---------------- Gathering, loot and wildlife (adventure-mode rules from rpg_class.py) ----------------
  const regionMult = ri => 1 + (ri || 0) * 0.6;
  function grantGold(n) { S.gold += n; return `+${fmt(n)} gold`; }
  function grantGems(n) { S.ws.gems += n; return `+${fmt(n)} gems`; }
  // Field materials and finds (AVData.FIELD_ITEMS) live in S.field.mats; food drops (meat, herb) go to the item bag.
  function grantMat(id, n = 1) {
    if (ITEMS[id]) return grantItem(id, n);
    S.field.mats[id] = (S.field.mats[id] || 0) + n;
    return `${D.FIELD_ITEMS[id].name}${n > 1 ? ` ×${n}` : ''}`;
  }
  function grantFind(id) {
    const first = !S.field.found[id];
    S.field.found[id] = (S.field.found[id] || 0) + 1;
    return `${grantMat(id)}${first ? ' (new Codex entry!)' : ''}`;
  }
  function fieldSaleValue() { return Object.entries(S.field.mats).reduce((a, [id, n]) => a + (D.FIELD_ITEMS[id]?.value || 0) * n, 0); }
  function wildSpecies(o) { const k = o.key.replace(/^w_/, ''); return o.species || (D.WILDLIFE[k] ? k : null); }
  function grantItem(id, n = 1) { S.items[id] = (S.items[id] || 0) + n; return `${ITEMS[id].name}${n > 1 ? ` ×${n}` : ''}`; }
  function grantMoveArm(level, slot) {
    const s2 = slot || E.pick(['basic', 'special', 'special', 'ultimate', 'enhancer']);
    const mv = E.generateShopMove(level, { slot: s2 });
    S.moveArms.push(moveArm(mv));
    return `a ${D.SLOT_LABEL[mv.slot]} Move Arm: ${mv.name}`;
  }
  function healParty(frac) { for (const c of partyChars()) { const mx = maxHpOf(c), cur = hpOf(c); if (cur > 0) { c.hp = Math.min(mx, cur + Math.round(mx * frac)); if (c.hp >= mx) c.hp = null; } } }
  function ambush(exp, ri, biome) { exp.say('', ['Something lunges out at you!'], () => { const spec = { type: 'explore', ri, biome, ambush: true, boost: exp.map.levelBoost || 0 }; startBattle(spec, buildEncounter(spec)); }); }
  // ---------------- Expansion areas (rules: js/world_areas.js) ----------------
  const areaWorld = mapId => { if (mapId === SH.id) return OPS.world; const scene = AJ.scenes.get(mapId); return AR.byMap.get(mapId)?.world || scene && AR.byUniverse.get(scene.campaign.universe) || null; };
  const oldPlaces = world => world === OPS.world ? [{ mapId:SH.id, key:'shinobi', name:SH.name, exits:[], fights:[] }] : [...AJ.scenes].filter(([, s]) => !s.areaMap && s.campaign.universe === world.universe).map(([id, s]) => ({ mapId: id, key: id.split(':').at(-1), name: s.name, exits: (s.links || []).map(l => l[3]), fights: (s.fights || []).filter(f => !f.repeat && !f.rematch).map(f => ({ ...f, name: f.title || AJ.fightLabel(f) })) }));
  const showArea = value => { J.follow(S, `area:${value}`, VIEW.state()); save(); closeModal(); VIEW.updateGoal(); toast(`📍 Following: ${esc(J.followed(S, VIEW.state()).name)}`); };
  /** The sea chart (js/sea_chart.js, drawn by js/sea_chart_view.js). `aboard` when the player is at a boat and can sail. */
  let landed = null; // the voyage just made, told once ashore
  function seaChart(mapId, aboard) {
    const world = SC.seaOf(mapId), here = VIEW.state();
    modal('', panel => window.AVSeaChartView.open(panel, {
      state: S, mapId, aboard, goal: J.followed(S, here)?.targets[0]?.map, rows: AR.list(S, world, mapId, oldPlaces(world)), sfx: name => AU.sfx(name), close: closeModal, saved: save,
      list: () => areaList(mapId, true), show: r => showArea(`${r.mapId}|${r.next}`),
      sail: key => { const v = SC.sail(S, mapId, key); if (v) { v.got = v.finds.map(f => [f.text, grantFinds(f)]); save(); } return v; },
      arrive: v => { landed = v; closeModal(); VIEW.warpTo({ to: v.to, ...v.landing }); },
    }));
  }
  /** Every place of a world on one sheet: how they join up, what is left in each, and the way there. Godot: a Control scene. */
  function areaList(mapId, cards = false) {
    const world = areaWorld(mapId); if (!world) return;
    if (world.sea && !cards && SC.seaOf(mapId)) return seaChart(mapId, false);
    const old = oldPlaces(world);
    const rows = AR.list(S, world, mapId, old), n = AR.count(world, old), won = rows.reduce((t, r) => t + r.won, 0), CELL = 68, at = r => [r.at[0] * CELL + 42, r.at[1] * 60 + 30];
    const w = Math.max(...rows.map(r => r.at[0])) * CELL + 84, h = Math.max(...rows.map(r => r.at[1])) * 60 + 60, seen = new Set(), dim = r => r.state === 'far';
    const lines = rows.flatMap(r => r.exits.map(k => rows.find(x => x.key === k)).filter(x => x && !seen.has([r.key, x.key].sort().join()) && seen.add([r.key, x.key].sort().join())).map(x => { const [a, b] = at(r), [c, d] = at(x); return `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}"${dim(r) || dim(x) ? ' class="far"' : ''}/>`; }));
    const mark = r => r.state === 'here' ? '★' : dim(r) ? '?' : r.won === r.fights ? '✓' : r.fights - r.won;
    const ROLE = { hub: 'Town', town: 'Town', wild: 'Wilds', dungeon: 'Dungeon', finale: 'Last place', first: 'First maps' };
    const here = AR.byMap.get(mapId)?.key, op = OPS.status(S,here);
    const next = AR.nextOnRoad(S,world);
    const orders = world !== OPS.world ? '' : `<article class="area-card here"><div><h3>Shinobi Operations · ${op?.rank || (next ? OPS.status(S,AR.byMap.get(next.mapId).key)?.rank || 'D' : 'S')}</h3>
      <p>${op ? esc(op.brief) : 'Ask a resident for the bell clue. Cross the five flags with the right count or slip around either end.'}</p>
      ${op ? `<p>Alert ${op.alert}/2 · ${op.route || 'Patrol on watch'} · ${op.runs} completed</p><p>${op.intel ? esc(op.clue) : 'Find a local informant south of the patrol.'}</p>` : ''}
      <p>Signals solved · ${OPS.decoded(S)} / 13. Earn Copy Ninja at 3 and Aoda at 5 distinct signals.</p>
      ${op?.drop ? '<p>Hidden orders · '+(op.bonus ? 'Arm claimed' : op.found ? 'Found' : 'Look for a red sheet to the '+(op.drop.x<21?'west':'east')+' before crossing. Solve its revised signal for an arm.')+'</p>' : ''}
      ${op?.alert ? '<p>Return to the informant to clear the alert.</p>' : ''}
      <p>${next ? 'Next · '+esc(next.area+' / '+next.fight.name) : 'Evacuation line secured.'}</p>
      ${op?.done && (!op.decoded || ['A','S'].includes(op.rank)) && !OPS.active(S,here) ? '<button class="btn primary" id="ops-repeat">Run again · retry patrol</button>' : ''}</div></article>`;
    const card = r => `<article class="area-card ${r.state}"><div><h3>${dim(r) ? 'Somewhere further on' : esc(r.name)}${r.state === 'here' ? ' <span class="tag">You are here</span>' : r.state === 'near' ? ' <span class="tag">Not visited yet</span>' : ''}</h3>
      <p>${dim(r) ? world.sea ? 'Sail on to find out.' : 'Walk on to find out.' : [ROLE[r.role] || r.role, r.fights ? `${r.won} of ${r.fights} fights won` : 'no fights', r.state !== 'near' && r.secret != null && (r.secret ? 'secret found ✓' : 'a secret is still here')].filter(Boolean).map(esc).join(' · ')}</p>
      ${!dim(r) && r.bosses.length ? `<p>♛ ${r.bosses.map(b => `${esc(b.name)}${b.won ? ' ✓' : ''}`).join(' · ')}</p>` : ''}
      ${!dim(r) && r.posts.length ? `<p class="area-post">⚔ Story fight${r.posts.length > 1 ? 's' : ''} from the board: ${r.posts.map(b => `<b>${esc(b.name)}</b>${b.won ? ' ✓' : ''}`).join(' · ')}</p>` : ''}</div>
      ${!dim(r) && r.next ? `<button type="button" class="btn primary" data-area-way="${esc(r.mapId)}|${esc(r.next)}" aria-label="Show the way to ${esc(r.name)}">Go</button>` : ''}</article>`;
    modal(`<section class="area-list" aria-labelledby="area-list-title"><h2 id="area-list-title" tabindex="-1">${esc(world.name)}</h2>
      ${orders}<p class="area-total"><b>${won} of ${n.fights}</b> fights won in ${n.areas} places. ${n.boardOnly} more scenarios are on the Mission Board only.</p>
      ${world.sea ? '' : `<div class="area-chart"><svg viewBox="0 0 ${w} ${h}" role="img" aria-label="How the places join up">${lines.join('')}${rows.map(r => { const [x, y] = at(r); return `<g class="${r.state}${r.won === r.fights ? ' done' : ''}"><circle cx="${x}" cy="${y}" r="15"/><text x="${x}" y="${y + 5}">${mark(r)}</text><text class="name" x="${x}" y="${y + 27}">${dim(r) ? '' : esc(r.name.replace(/^The (Old |Long )?/, '').split(' ')[0])}</text></g>`; }).join('')}</svg></div>`}
      <div class="area-cards">${rows.filter(r => !dim(r)).sort((a, b) => (b.state === 'here') - (a.state === 'here') || (a.role === 'first') - (b.role === 'first')).map(card).join('')}${rows.some(dim) ? `<p class="area-more">${rows.filter(dim).length} more places further on.</p>` : ''}</div>
      <div class="row"><span class="spacer"></span><button type="button" class="btn" id="area-close">Close</button></div></section>`, panel => {
      on('#ops-repeat','click',() => {
        if (!OPS.retry(S,here)) return;
        save(); closeModal(); VIEW.syncObj(AR.uid(here,op.target)); VIEW.updateHud();
        toast('Patrol reset · cross the flags again or flank them.');
      },panel);
      panel.classList.add('area-list-modal'); on('#area-close', 'click', closeModal, panel);
      on('[data-area-way]', 'click', button => {
        showArea(button.dataset.areaWay);
      }, panel);
      panel.querySelector('#area-list-title').focus({ preventScroll: true });
    });
  }
  /** Hand over what a secret or a chest holds. Returns one line for the message. */
  function grantFinds({ gold, items = {} }) {
    const got = Object.entries(items).map(([id, n]) => D.FIELD_ITEMS[id]?.kind === 'find' ? Array.from({ length: n }, () => grantFind(id)).at(-1) + (n > 1 ? ` ×${n}` : '') : grantMat(id, n));
    return `🎁 ${[gold && grantGold(gold), ...got].filter(Boolean).join(', ')}.`;
  }
  /** Take opened bars off the map that is on screen. Godot: the bar's `opened` signal frees it. */
  function dropBars(exp) { for (const o of exp.objs.filter(o => o.act === 'area_bar' && AR.isGone(S, o.uid))) { exp.removeObj(o); exp.sparkle(o.x, o.y); } }
  function areaSecret(o, exp, r) {
    if (r.reward) {
      const line = grantFinds(r.reward);
      dropBars(exp); exp.syncObj(AR.uid(o.secretOf, 'lifted')); save(); exp.updateHud(); AU.sfx('levelup'); exp.sparkle(o.x, o.y);
      return exp.say(o.name, [...r.lines, line]);
    }
    exp.syncObj(AR.uid(o.secretOf || exp.map.areaKey, 'lifted')); // what was lifted leaves the ground, and is back there when it is lost
    save(); AU.sfx(r.lost ? 'defeat' : r.tick || r.carrying ? 'item' : 'menu');
    if (r.tick) toast(`${esc(o.name)} · ${r.tick} of ${r.of}`);
    if (r.choices) return exp.choose(o.name, r.lines, [...r.choices.map(n => ({ label: String(n), next: () => areaSecret(o, exp, AR.touch(S, o.secretOf, o.part, n)) })), { label: 'Not yet' }]);
    exp.updateHud();
    if (r.lines.length) exp.say(o.name, r.lines);
  }
  /** A step on an area map: trodden rings and burning candles. True when it stops the walk to say something. */
  function areaStep(x, y, exp) {
    const key = exp.map.areaKey, crossing = OPS.cross(S,key,x,y);
    if (crossing === 'flank') { save(); exp.updateGoal(); toast('Quiet crossing · patrol bypassed'); }
    if (crossing === 'patrol') {
      const op = OPS.status(S,key);
      const choose = choice => {
        OPS.resolve(S,key,choice); save(); exp.updateGoal();
        const alert = OPS.status(S,key).alert;
        toast(alert === 2 ? 'Alert 2 · backup called! Return to the informant to reset.' : alert ? 'Alert 1 · cross outside the flags to shake pursuit.' : 'Patrol diverted · route clear');
      };
      exp.path = []; exp.keys.clear(); exp.stick = {x:0,y:0};
      exp.choose('Patrol · '+op.rank,[op.intel ? op.clue : 'Five flags mark the watch. Ask a resident for the bell signal, or cross outside the flags.'],
        [...(op.intel ? [1,2,3].map(n=>({label:n+' bell'+(n===1?'':'s'),next:()=>choose(n)})) : []), {label:'Engage',next:()=>choose('engage')},
          {label:'Withdraw',next:()=>choose('withdraw')}]);
      exp.$('.xreplies').classList.add('signal-choices');
      return true;
    }
    const r = AR.step(S, exp.map.id, exp.map.secretTiles, x, y); if (!r) return false;
    if (r.left != null) { exp.updateHud(); if (r.left % 10 === 0 || r.left < 6) toast(`${esc(AR.carrying(S, exp.map.id).name)}: ${r.left} steps left`); return false; }
    const o = exp.objs.find(o => o.act === 'area_secret' && o.x === x && o.y === y) || { name: exp.map.name, x, y };
    if (r.tick) { save(); AU.sfx('item'); exp.sparkle(x, y); toast(`${esc(o.name)} · ${r.tick} of ${r.of}`); return false; }
    areaSecret(o, exp, r); return true;
  }
  /** Words for a player without the tool this needs (AVEngine.toolNeed). */
  const needTool = id => E.toolNeed(id, toolLevel());
  /** Break one ore rock (D.MINING). It is back after a night at an inn. */
  function mineOre(o, exp, roll) {
    const ore = D.MINING[o.ore || (o.act === 'crystal' ? 'crystal' : 'iron')];
    const gold = ore.gold && E.chance(ore.chance) ? ` and ${grantGold(roll(...ore.gold))}` : '', lines = [`⛏️ You mined ${ore.name}. ${grantGems(roll(...ore.gems))}${gold}.`];
    if (ore.orb && E.chance(ore.orb)) lines.push(`Inside the rock: ${grantItem('orb')}!`);
    const skin = ore.skin && findSkin('crystal'); if (skin) lines.push(`The rock splits clean, revealing ${skin}!`);
    exp.removeObj(o); S.ws.mined[o.uid] = true; AU.sfx('mine'); exp.sparkle(o.x, o.y, ore.spark); save(); exp.updateHud(); return exp.say('Mining', lines);
  }
  function interactObject(o, exp, isNpc) {
    const ri = exp.map.kind === 'world' ? exp.map.regionAt(o.x, o.y) : (exp.map.region || 0);
    const mult = regionMult(ri), lvl = Math.max(1, partyAvgLevel());
    const done = (title, lines, remove = true, gone = true) => {
      if (remove) { exp.removeObj(o); if (gone && o.uid) S.ws.gone[o.uid] = true; }
      AU.sfx(['ore', 'gold_ore', 'crystal', 'diamond', 'brick', 'boulder'].includes(o.act) ? 'mine' : 'item');
      exp.sparkle(o.x, o.y); save(); exp.updateHud(); exp.say(title, lines);
    };
    const R2 = (a, b) => Math.round(E.randInt(a, b) * mult);
    switch (o.act) {
      case 'village': return exp.warpTo({ to: `village:${o.village}`, dir: 'up' });
      case 'savePoint':
        S.world = exp.state();
        if (!save()) return exp.say(o.name, ['Could not save. Browser storage is unavailable.']);
        AU.sfx('item');
        exp.sparkle(o.x, o.y, '#79efd8');
        return exp.say(o.name, ['Game saved.']);
      case 'universePortal': return universePortal(exp);
      case 'bastion': return bastionLook(o, exp);
      case 'five': return fiveLook(o, exp);
      case 'waystone': return waystone(exp);
      case 'examine': return examine(o, exp);
      case 'region_service_door': return exp.warpTo(o.target);
      case 'region_service_quest': return regionalCommission(exp, o);
      case 'scenario_missions': return missionBoard(o.universe, null, o.key);
      case 'region_service_survey': {
        const r = RS.records.get(exp.map.id);
        if (!r || r.target) return;
        const key = RS.stateKey(r, 'survey');
        if (S.ws.keys[key]) return exp.say(o.name, ['Survey already recorded. Return to the Regional Steward.']);
        S.ws.keys[key] = true;
        if (!save()) { delete S.ws.keys[key]; return exp.say(o.name, ['Could not save the survey. Try again when storage is available.']); }
        AU.sfx('item'); exp.updateHud();
        return exp.say(o.name, ['Survey recorded. Return to the Regional Steward to claim your reward.']);
      }
      case 'field_orders': {
        const key = exp.map.areaKey;
        OPS.findDrop(S,key); save();
        const op = OPS.status(S,key);
        return exp.say('Hidden orders',[op.intel ? op.clue : 'A correction to the bell count! Ask the local runner for the original.', 'The first win with this corrected signal earns an arm.']);
      }
      case 'operations': return areaList(exp.map.id);
      case 'field_arms': return openRegionalArms(exp,o);
      case 'sea_chart': return seaChart(exp.map.id, true);
      case 'survey_gate': {
        const reason = AVGatewatch.lock(S, o.from, o.to);
        return reason ? exp.say(o.name, [reason]) : exp.warpTo(o.target);
      }
      case 'survey_note': return exp.say(o.name, [AVGatewatch.maps[exp.map.areaKey].note]);
      case 'survey_beacon': {
        if (S.ws.gone[o.uid]) return;
        S.ws.gone[o.uid] = true;
        if (!save()) { delete S.ws.gone[o.uid]; return exp.say(o.name, ['Could not save this mark. Try again when storage is available.']); }
        const n = AVGatewatch.count(S);
        exp.removeObj(o); exp.sparkle(o.x, o.y, '#ffdb63'); exp.updateHud();
        toast(n === AVGatewatch.total ? 'All signals found! Return to the survey desk.' : o.name + ' · ' + n + '/' + AVGatewatch.total);
        return;
      }
      case 'area_bar': return exp.say(o.name, AR.barLine(S, exp.map.areaKey, o.bar));
      case 'area_item': return done('Something left behind', [grantFinds({ items: { [o.item]: 1 } })]);
      case 'area_secret': return areaSecret(o, exp, AR.touch(S, o.secretOf, o.part));
      case 'anime_journey': {
        const lock = AJ.routeStatus(o, journeyCleared);
        if (lock?.hint) return exp.say(o.name, [lock.hint]);
        if (lock) {
          const foe = journeyFight(lock.mapId, lock.key);
          const location = AJ.scenes.get(lock.mapId).name;
          return exp.say(o.name, [`Defeat ${AJ.fightLabel(foe)} in ${location} to open this route.`]);
        }
        return exp.warpTo(o.target);
      }
      case 'anime_journey_battle': {
        const mapId = exp.map.id;
        const f = journeyFight(mapId, o.fight);
        const op = OPS.status(S,exp.map.areaKey);
        if (op?.target === f.key && !op.route) return exp.say('Patrol on watch',['Cross the row of flags first. Walk outside the ends to stay unseen, or signal at a flag.']);
        if (f.mission) { // a bout post plays its Mission Board scenario, picking up at the round reached there
          const m = missionOf({ universe: AR.byMap.get(mapId).world.universe, id: f.mission });
          return preBattle({ ...missionSpec(m, MS.roundsWon(S.ws.keys, m)), area: mapId });
        }
        // `requires` is one fight key, or (scenario scenes) every other foe on the map.
        const waiting = [].concat(f.requires || []).filter(k => !journeyCleared(mapId, k));
        if (waiting.length === 1) return exp.say(o.name, [`Defeat ${AJ.fightLabel(journeyFight(mapId, waiting[0]))} before this challenge.`]);
        if (waiting.length) return exp.say(o.name, [`${AJ.fightLabel(f)} waits until every other foe here is beaten. ${waiting.length} still stand.`]);
        return preBattle({ type: 'animeJourney', mapId, fight: f.key, ri: 0, biome: exp.map.biome === 'hueco' ? 'ruins' : exp.map.biome });
      }
      case 'journey_armory': return exp.say(o.name, o.lines, () => openJourneyArmory(exp));
      case 'digital_partner': return chooseDigitalPartner(o, exp);
      case 'digital_battle': {
        const fight = DW.fights[o.fight];
        if (fight.boss && digitalClear(o.fight)) return exp.say(fight.name, ['Diaboromon is gone. The Core is stable.']);
        if (fight.boss && !digitalAccess()) return exp.say(fight.name, ['Restore both network relays to reach Diaboromon.']);
        return preBattle({ type: 'digital', fight: o.fight, ri: 0, biome: fight.biome });
      }
      case 'maria_ferry': return exp.warpTo(o.destination);
      case 'maria_titan': {
        const entry = WM.titans.find(titan => titan.id === o.titan);
        return preBattle({ type: 'wallMariaTitan', titan: entry.id, ri: 0, biome: entry.biome });
      }
      case 'field_rest':
      case 'shinobi_meal':
      case 'rift_rest':
        partyChars().forEach(c => { c.hp = null; });
        save(); exp.updateHud(); AU.sfx('item');
        return exp.say(o.name, [o.act === 'shinobi_meal' ? 'A hot bowl for everyone. Your party is fully rested.' : 'Your party is fully rested.']);
      case 'rift_challenge': {
        const siege = o.challenge === 'enemy';
        const camp = CF.camps.find(c => c.id === o.challenge);
        if (siege && S.crystalfront.won) return exp.say('Enemy Nexus', ['The Siege Regent has fallen. Crystalfront is secure.']);
        if (siege && riftSeals() < CF.sealsRequired) return exp.say('Enemy Nexus', [`Recover ${CF.sealsRequired} different seals from the jungle caves to break the Nexus ward. You have ${riftSeals()}.`]);
        return preBattle({ type: 'crystalfront', camp: camp?.id, ri: 0, biome: siege ? 'ruins' : 'cave' });
      }
      case 'pokemon_heal':
        partyChars().forEach(c => { c.hp = null; });
        save(); exp.updateHud(); AU.sfx('item');
        return exp.say(o.name, ['Your party is fully rested.']);
      case 'pokemon_wild':
        return preBattle({ type: 'pokemon', ri: 0, biome: exp.map.biomeAt(o.x, o.y), ...o.encounter });
      case 'pokemon_trainer':
        return preBattle({ type: 'pokemonTrainer', trainer: o.trainer, ri: 0, biome: exp.map.biome });
      case 'coins': return done('', [`🪙 You found some coins! ${grantGold(R2(5, 20))}.`]);
      case 'purse': return done('', [`👛 A dropped coin purse! ${grantGold(R2(15, 50))}.`]);
      case 'sack': { const r = Math.random(); const extra = r < 0.25 ? ` Something hidden at the bottom... ${grantGold(R2(5, 40))}.` : ''; return done('', [`💰 A sack o' gold! ${grantGold(R2(40, 140))}.${extra}`]); }
      case 'pack': { const it = Math.random() < 0.6 ? grantItem(Math.random() < 0.7 ? 'herb' : 'potion') : null; return done('Lost Inventory', [`🎒 You found someone's lost pack. ${grantGold(R2(30, 90))}${it ? ` and ${it}` : ''}.`]); }
      case 'chest': {
        const lines = [`🎁 Treasure chest! ${grantGold(R2(80, 220))}.`];
        if (Math.random() < 0.4) lines.push(`Inside a padded pouch: ${grantItem(E.pick(['potion', 'orb', 'elixir', 'herb']))}.`);
        if (Math.random() < 0.3) lines.push(`A hidden compartment holds ${grantMoveArm(lvl)}.`);
        if (Math.random() < 0.3) lines.push(`Glittering gems! ${grantGems(R2(10, 30))}.`);
        const skin = findSkin('chest'); if (skin) lines.push(`Wrapped in oilcloth at the bottom: ${skin}!`);
        return done('Treasure', lines);
      }
      case 'secret_prize': { // js/secret_rooms.js; one you already own is worth gems instead
        const [kind, name] = window.AVSecretRooms.SECRETS[o.secret].prize, got = grantGear(kind, name), move = kind === 'arms' && ATTACK_ARMS.includes(got?.rec.k);
        return done('Hidden prize', got?.isNew ? [`${kind === 'pets' ? '🧬' : move ? '📜' : ARM_EMOJI[got.rec.k]} You found ${name}!`, kind === 'pets' ? 'A new summon. Give it to a fighter from Party.' : move ? 'A rare Move Arm. Teach it to a fighter from your Bag.' : 'A rare arm. Give it to a fighter from Party.'] : [`You already have ${name}. The stand under it is set with gems: ${grantGems(R2(30, 60))}.`]);
      }
      case 'body': return done('', [`💀 You search a fallen adventurer. ${grantGold(R2(20, 80))}${Math.random() < 0.3 ? ` and ${grantItem('herb')}` : ''}.`]);
      case 'bones': { const r = Math.random(); const dug = S.ws.tools.shovel && E.chance(D.FIELD.boneFindChance) ? [`🪏 You dig around the bones and unearth ${grantFind(E.rollFind())}.`] : []; return done('', [r < 0.15 ? `🦴 Among the remains you find ${grantMoveArm(lvl)}.` : r < 0.5 ? `🦴 Old remains... a few gems wedged between the bones. ${grantGems(R2(4, 15))}.` : `🦴 Just old bones. ${grantGold(R2(2, 12))} scattered nearby.`, ...dug]); }
      case 'skeleton': return done('Skeleton', [`☠️ A skeleton clutches a weathered tome. Inside, you find ${grantMoveArm(lvl + 1)}.`, ...(S.ws.tools.shovel && E.chance(D.FIELD.boneFindChance) ? [`🪏 Digging beneath it you find ${grantFind(E.rollFind())}.`] : [])]);
      case 'dig': {
        if (!S.ws.tools.shovel) return exp.say('', ['🟫 A mound of loose dirt. Something might be buried here. ' + needTool('shovel')]);
        let line;
        if (E.chance(D.FIELD.digFindChance)) line = `🪏 You dig carefully and unearth: ${grantFind(E.rollFind())}!`;
        else if (E.chance(0.5)) line = `🪏 You dig up a rusty tin with ${grantGold(R2(10, 40))} inside.`;
        else line = '🪏 Just dirt and worms this time.';
        exp.removeObj(o); S.ws.mined[o.uid] = true; AU.sfx('mine'); exp.sparkle(o.x, o.y, '#d9a066'); save(); exp.updateHud();
        return exp.say('Digging', [line]);
      }
      case 'pumpkin': if (Math.random() < 0.35) { exp.removeObj(o); S.ws.gone[o.uid] = true; return ambush(exp, ri, exp.map.kind === 'cave' ? 'cave' : null); } return done('', [`🎃 You crack open the pumpkin. Treats! ${grantItem('herb', 2)} and ${grantGold(R2(10, 40))}.`]);
      case 'xp': { const xp = 40 * lvl; for (const c of partyChars()) E.gainXp(c, xp); S.roster.forEach(c => { if (S.party.includes(c.id)) c.hp = null; }); return done('XP Boost', [`🆙 A surge of power! The party gains ${xp} XP and is fully healed.`]); }
      case 'heart': healParty(1); return done('', ['💗 A warm light washes over the party. Fully healed!']);
      case 'key': S.ws.keys[o.keyName] = true; return done('Key', ['🗝️ You found the Vault Key! It should open a sealed door in the Scorched Lands.']);
      case 'ore': {
        if (!S.ws.tools.pickaxe && o.uid.startsWith('vein:')) return exp.say('', [`🪨 ${D.MINING[o.ore].name[0].toUpperCase() + D.MINING[o.ore].name.slice(1)} ore shows in this rock. ${needTool('pickaxe')}`]);
        if (!S.ws.tools.pickaxe) { S.ws.tools.pickaxe = true; save(); return exp.say('', ['🪨 Inspecting the stone you found a ⛏️ Pickaxe wedged in a crack! You can now mine ore and crystals.']); }
        return mineOre(o, exp, R2);
      }
      case 'crystal': {
        if (!S.ws.tools.pickaxe) return exp.say('', ['💎 Raw crystal, too hard to break by hand. ' + needTool('pickaxe')]);
        return mineOre(o, exp, R2);
      }
      case 'brick': {
        if (!S.ws.tools.hammer) return exp.say('', ['🧱 This brick wall sounds hollow... ' + needTool('hammer')]);
        const skin = findSkin('brick');
        return done('Secret Stash', ['🔨 The wall crumbles, revealing a hidden stash!', `${grantGold(R2(150, 300))}, ${grantGems(R2(30, 60))} and ${grantMoveArm(lvl + 2, 'ultimate')}.`, ...(skin ? [`Spray cans and a tagged-up case: ${skin}!`] : [])]);
      }
      case 'tree': case 'fruit': case 'cactus': {
        if (o.act !== 'cactus' && S.ws.tools.axe && o.uid && !o.__search) {
          const chop = () => {
            const n = E.rollWood(), nest = E.chance(0.2) ? ` A nest tumbles down: ${grantMat(E.pick(['acorn', 'honey', 'feather']))}.` : '';
            exp.removeObj(o); S.ws.mined[o.uid] = true; AU.sfx('mine'); exp.sparkle(o.x, o.y, '#c98a4b'); save(); exp.updateHud();
            exp.say('Woodcutting', [`🪓 Timber! ${grantMat('wood', n)} added to your bag.${nest} The tree grows back after you rest at an inn.`]);
          };
          return exp.choose('', [o.act === 'fruit' ? '🍎 A fruit tree.' : '🌳 A sturdy tree.'], [
            { label: 'Chop it down', icon: 'tool_axe', detail: `Wood ×${D.FIELD.woodPerChop.join('-')} · regrows at an inn`, next: chop },
            ...(S.ws.searched[o.uid] ? [] : [{ label: o.act === 'fruit' ? 'Shake & search' : 'Search it', icon: o.act === 'fruit' ? 'i_herb' : null, next: () => { o.__search = true; interactObject(o, exp, isNpc); } }]),
            { label: 'Leave it' },
          ]);
        }
        if (o.act !== 'cactus' && !S.ws.tools.axe && !S.ws.searched[o.uid] && !o.__search) {
          return exp.choose('', [`${o.act === 'fruit' ? '🍎 A fruit tree.' : '🌳 A sturdy tree.'} ${needTool('axe')}`], [
            { label: o.act === 'fruit' ? 'Shake & search' : 'Search it', icon: o.act === 'fruit' ? 'i_herb' : null, next: () => { o.__search = true; interactObject(o, exp, isNpc); } },
            { label: 'Leave it' },
          ]);
        }
        delete o.__search;
        if (S.ws.searched[o.uid]) return exp.say('', [o.act === 'cactus' ? 'This cactus has already been picked over.' : `You already searched this tree. ${needTool('axe')}`]);
        S.ws.searched[o.uid] = true; save();
        if (o.act === 'tree') { const skin = findSkin('tree'); if (skin) return done('Hollow Tree', [`🌳 The trunk is hollow! Tucked inside: ${skin}!`], false); }
        const r = Math.random();
        if (o.act === 'fruit' && r < 0.45) { healParty(0.15); return done('', [`🍎 You shake down some fruit and share it out. (+15% HP)${Math.random() < 0.3 ? ` Something else fell too: ${grantGold(R2(10, 50))}.` : ''}`], false); }
        if (o.act === 'cactus' && r < 0.3) { healParty(0.1); return done('', ['🌵 You carefully tap the cactus for water. (+10% HP)'], false); }
        if (r < 0.62) return done('', [`You search the ${o.act === 'cactus' ? 'cactus' : 'tree'}... nothing here.`], false);
        if (r < 0.84) return done('', [`You found ${Math.random() < 0.5 ? grantGold(R2(10, 60)) : grantItem('herb')} tucked away!`], false);
        if (exp.map.kind !== 'town') return ambush(exp, ri, exp.map.kind === 'cave' ? 'cave' : null);
        return done('', ['Nothing here.'], false);
      }
      case 'rival': {
        if (!conscious().length) return exp.say('', ['Your party is too exhausted to fight. Rest first.']);
        const rv = o.rival;
        modal(`<h2>⚔️ Rival: ${esc(rv.enemy)}</h2><p class="muted">An elite ${esc(rv.enemy)} and its pack guard this spot. Rivals hit hard but always drop gems, gold and a Move Arm. They don't return once defeated.</p>
          <div class="row" style="margin-top:12px"><span class="spacer"></span><button class="btn ghost" id="x">Not now</button><button class="btn primary" id="go">Fight!</button></div>`, m => {
          on('#x', 'click', closeModal, m);
          on('#go', 'click', () => { closeModal(); const spec = { type: 'rival', ri: rv.region, uid: o.uid, enemy: rv.enemy, boost: rv.boost, biome: exp.map.kind === 'cave' ? 'cave' : null }; startBattle(spec, buildEncounter(spec)); }, m);
        });
        return;
      }
      case 'hunt': {
        const species = wildSpecies(o), w = species && D.WILDLIFE[species];
        if (w) {
          S.field.seen[species] = true;
          const tool = E.catchTool(species), T2 = tool && D.TOOLS[tool];
          const has = tool === 'net' ? !!S.ws.tools.net : tool === 'trap' ? (S.ws.tools.trap || 0) > 0 : false;
          const size = { small: 'Small · catch with a net', medium: 'Medium · catch with a trap', large: 'Large · too big to catch, hunt only' }[w.size];
          const hunt = () => {
            const got = E.rollHunt(species);
            exp.removeObj(o);
            if (!got) { save(); return exp.say('', [`The ${w.name} darts away into the wild...`]); }
            const tally = {}; for (const d of got) tally[d] = (tally[d] || 0) + 1;
            const skin = findSkin('hunt');
            AU.sfx('item'); exp.sparkle(o.x, o.y); save(); exp.updateHud();
            return exp.say('Hunting', [`You hunt the ${w.name}: ${Object.entries(tally).map(([d, n]) => grantMat(d, n)).join(', ')}.`, ...(skin ? [`Snagged in the brush nearby: ${skin}!`] : [])]);
          };
          const tryCatch = () => {
            if (!has) return exp.say('', [needTool(tool)]);
            if (tool === 'trap') S.ws.tools.trap -= 1;
            exp.removeObj(o);
            if (!E.rollCatch(tool)) { save(); exp.updateHud(); return exp.say('', [tool === 'net' ? `You swing the net... the ${w.name} slips away!` : `The trap snaps shut, but the ${w.name} wriggles free and the trap breaks.`]); }
            const first = !S.field.caught[species];
            S.field.caught[species] = (S.field.caught[species] || 0) + 1;
            const ess = D.FIELD.catchEssence[w.size] || 0; S.essence += ess;
            const bonus = first ? ` New Codex entry! ${grantGold(D.FIELD.firstCatchGold[w.size] || 0)}.` : '';
            AU.sfx('item'); exp.sparkle(o.x, o.y, '#ffc4f2'); save(); exp.updateHud();
            return exp.say(tool === 'net' ? 'Netted!' : 'Trapped!', [`${tool === 'net' ? '🥅' : '🪤'} You caught a ${w.name}! +${ess} essence.${bonus}`, `You note it in your Codex and let it go free. (Caught ×${S.field.caught[species]})`]);
          };
          return exp.choose(w.name, [`${w.desc} ${tool && !has ? `You can hunt it now. ${needTool(tool)}` : `${size}.`}`], [
            { label: 'Hunt it', icon: 'i_meat', detail: `Drops: ${[...new Set(w.drops)].map(d => (D.FIELD_ITEMS[d] || ITEMS[d]).name).join(', ')}`, next: hunt },
            ...(tool ? [{ label: tool === 'net' ? 'Catch with net' : `Set a trap${has ? ` (${S.ws.tools.trap} left)` : ''}`, icon: T2.icon, detail: has ? 'Fills the Codex and gives Essence' : `Needs a ${T2.name}`, next: tryCatch }] : []),
            { label: 'Leave it' },
          ]);
        }
        const name = o.key.replace(/^w_|^npc_/, '');
        const r = Math.random();
        if (r < 0.33) { exp.removeObj(o); return exp.say('', [`The ${name} darts away into the wild...`]); }
        if (r < 0.75) { exp.removeObj(o); const skin = findSkin('hunt'); return done('Hunting', [`You successfully hunt the ${name}. ${grantItem(name === 'deer' ? 'meat' : Math.random() < 0.5 ? 'meat' : 'herb', name === 'deer' ? 2 : 1)} added to your bag.`, ...(skin ? [`Snagged in the brush nearby: ${skin}!`] : [])], false); }
        exp.removeObj(o); return done('', [`The ${name} sniffs at you curiously... and leaves a gift! ${Math.random() < 0.5 ? grantGold(R2(10, 50)) : grantItem('herb')}.`], false);
      }
    }
  }
  function fish(exp) {
    if (S.ws.tools.rod) AU.sfx('splash');
    if (!S.ws.tools.rod) return exp.say('', ['🎣 The water looks full of life. ' + needTool('rod')]);
    const ri = exp.map.kind === 'world' ? exp.map.regionAt(exp.p.x, exp.p.y) : (exp.map.region || 0);
    const r = Math.random(), mult = regionMult(ri);
    exp.pause(true);
    exp.say('', ['🎣 You cast your line...'], () => {
      let line;
      if (r < 0.3) line = 'Nothing is biting.';
      else if (r < 0.7) line = `A catch! ${grantItem('fish')} added to your bag.`;
      else if (r < 0.9) line = `You reel in a waterlogged pouch: ${grantGold(Math.round(E.randInt(20, 80) * mult))}!`;
      else { const skin = findSkin('fish'); line = `Something heavy! A sunken chest with ${grantGems(Math.round(E.randInt(10, 40) * mult))} and ${grantMoveArm(partyAvgLevel())}${skin ? `, plus ${skin}` : ''}!`; }
      save(); exp.updateHud(); exp.pause(false); exp.say('Fishing', [line]);
    });
  }

  // ---------------- Shops ----------------
  /** Level that unlocks Outfitter tools: your highest party fighter. */
  function toolLevel() { return Math.max(1, ...partyChars().map(c => c.level)); }
  // Highest-level fighter in the party: what Tales, Dungeons and portal zones scale to.
  function partyTop() { return Math.max(1, ...partyChars().map(c => c.level)); }
  function partyAvgLevel() { const p = partyChars(); return Math.max(1, Math.round(p.reduce((a, c) => a + c.level, 0) / p.length)); }
  function innCost() { return 10 + partyAvgLevel() * 5; }
  function arcanaStock(ri) {
    const key = `arms:${ri}:${S.shopSeed}`;
    if (!S.arcana || S.arcana.key !== key) {
      const r = D.REGIONS[ri] || D.REGIONS[0];
      const lvl = Math.max(r.minLevel, partyAvgLevel());
      const els = [...new Set([...(r.enemies || []).map(e => e.element), ...D.PLAYABLE_ELEMENTS])];
      const stock = [];
      const slots = ['basic', 'special', 'special', 'ultimate', 'enhancer', 'basic'];
      for (const slot of slots) {
        const m = E.generateShopMove(lvl, {
          slot,
          elements: slot === 'ultimate' ? [...els.slice(0, 8 + ri * 2), 'DRACONIC'] : els.slice(0, 8 + ri * 2),
          known: stock,
        });
        stock.push({ ...m, price: E.moveShopPrice(m) });
      }
      S.arcana = { key, stock };
    }
    return S.arcana.stock;
  }
  /** A campaign armory (AVAnimeJourneys area `armory`): Move Arms limited to the elements it lists, at its price
   *  multiplier. Stock changes after each victory, like Arcana. */
  function journeyArmoryStock(mapId) {
    const a = AJ.scenes.get(mapId).armory, key = `${mapId}:${S.shopSeed}`;
    if (!S.journeyArmory || S.journeyArmory.key !== key) {
      const lvl = partyAvgLevel(), stock = [];
      for (const slot of a.slots) {
        let m;
        for (let tries = 0; tries < 6 && (!m || !a.elements.includes(m.element)); tries++) {
          m = E.generateShopMove(lvl, { slot, elements: a.elements, universe: a.universe, known: stock });
        }
        if (!a.elements.includes(m.element)) continue;
        stock.push({ ...m, price: Math.max(1, Math.round(E.moveShopPrice(m) * (a.priceMult || 1))) });
      }
      S.journeyArmory = { key, stock };
    }
    return S.journeyArmory.stock;
  }
  function openJourneyArmory(exp) {
    const mapId = exp.map.id, a = AJ.scenes.get(mapId)?.armory;
    if (!a) return;
    const close = () => { closeModal(); exp.updateHud(); };
    const render = () => { const stock = journeyArmoryStock(mapId); modal(`<div class="shop-head">${pxIcon(a.sprite, 48)}<div><h2>${esc(a.title)}</h2><p class="muted">"${esc(a.line)}"</p></div><span class="spacer"></span><span class="gold">${pxIcon('ui_coin', 18, 'vertical-align:-4px;')} ${fmt(S.gold)}</span></div>
      <div class="movelist">${stock.map((mv, i) => moveLine(mv, null, ` <span class="spacer"></span>${mv.sold ? '<span class="tag">Sold</span>' : buyBtn(i, mv.price, mv, S.gold < mv.price)}`)).join('')}</div>
      <div class="row" style="margin-top:12px"><span class="muted small">You hold ${S.moveArms.length} Move Arm${S.moveArms.length === 1 ? '' : 's'}. Equip them in Gear → Arms.</span><span class="spacer"></span><button class="btn" id="x">Leave</button></div>`, m => {
      on('#x', 'click', close, m);
      on('[data-buy]', 'click', b => { const mv = stock[+b.dataset.buy]; if (S.gold < mv.price || mv.sold) return; S.gold -= mv.price; mv.sold = true; const { price, sold, ...clean } = mv; S.moveArms.push(moveArm(clean, a.universe)); AU.sfx('coin'); save(); toast(`Bought <b>${esc(mv.name)}</b> Move Arm.`); render(); }, m);
    }); };
    render();
  }

  function regionalCommission(exp, npc) {
    const r = RS.records.get(exp.map.service);
    if (!r) return;
    const key = RS.stateKey(r, 'claimed'), goal = RS.goal(r, S), claimed = !!S.ws.keys[key];
    const title = E.findTitle(r.title), pet = RS.rewardSummon(r, E);
    if (!title || !pet || title.u !== r.universe || pet.u !== r.universe) return;
    const close = () => { closeModal(); exp.updateHud(); };
    modal(`<div class="shop-head">${pxIcon(npc.key, 48)}<div><h2>${esc(r.quest)}</h2><p class="muted">${esc(exp.map.name)} · Commission</p></div></div>
      <p>${esc(claimed ? 'Commission complete.' : goal.done ? 'Objective complete. Your rewards are ready.' : goal.text)}</p>
      <div class="movelist"><div class="mv">🎖️ <b>${esc(title.n)}</b>${S.gear.titles.includes(title.n) ? ' <span class="tag">Owned</span>' : ''}</div>
      <div class="mv">${EM.mark('summon')} <b>${esc(pet.n)}</b>${S.gear.pets.includes(pet.n) ? ' <span class="tag">Owned</span>' : ''}</div></div>
      <p class="muted small">Rewards go to Gear. A reward you already own is not duplicated.</p>
      <div class="row"><span class="spacer"></span><button class="btn" id="regional-close">Close</button>
      ${!claimed && goal.done ? '<button class="btn primary" id="regional-claim">Claim rewards</button>' : ''}</div>`, panel => {
      on('#regional-close', 'click', close, panel);
      on('#regional-claim', 'click', () => {
        if (S.ws.keys[key] || !RS.goal(r, S).done) return;
        // Persist both rewards and the claim together so a failed save cannot eat the reward.
        const before = { titles: [...S.gear.titles], pets: [...S.gear.pets], cardSummons: [...S.cardSummons] };
        grantGear('titles', title.n);
        if (pet.fromCard && !S.cardSummons.some(existing => existing.n === pet.n)) S.cardSummons.push({ ...pet });
        if (!S.gear.pets.includes(pet.n)) S.gear.pets.push(pet.n);
        S.ws.keys[key] = true;
        if (!save()) {
          S.gear.titles = before.titles; S.gear.pets = before.pets; S.cardSummons = before.cardSummons; delete S.ws.keys[key];
          return toast('Could not save rewards. Please try again.');
        }
        if (pet.fromCard) E.registerPets([pet]);
        AU.sfx('item'); exp.updateHud(); regionalCommission(exp, npc);
      }, panel);
    });
  }
  function openRegionalArms(exp, npc) {
    const r = RS.records.get(exp.map.areaKey === 'fivegate' ? exp.map.id : exp.map.service);
    if (!r) return;
    const lvl = Math.max(1, partyAvgLevel());
    const goods = RS.stock(r, VS, D).map(a => {
      const move = ATTACK_ARMS.includes(a.k) ? E.moveFromArm(a, lvl) : null;
      const price = move ? E.moveShopPrice(move) : E.moveShopPrice({ slot: 'special', ap: a.v });
      return { a, move, price };
    });
    armsCounter(exp, npc, { title: r.shop, note: `Arms from ${portalName(r.universe)}. Equip them in Gear → Arms.`, goods, universe: r.universe });
  }
  /** A counter that sells arms: `goods` is [{ a (arm record), move (Move Arm or null), price }]. */
  function armsCounter(exp, npc, { title, note, goods, universe }) {
    const owned = g => !g.move && S.gear.arms.includes(g.a.n);
    const render = () => modal(`<div class="shop-head">${pxIcon(npc.key, 48)}<div><h2>${esc(title)}</h2>
      <p class="muted">${esc(note)}</p></div><span class="spacer"></span><span class="gold">🪙 ${fmt(S.gold)}</span></div>
      <div class="movelist">${goods.map((g, i) => g.move
        ? moveLine(g.move, null, ' <span class="spacer"></span>' + buyBtn(i, g.price, g.move, S.gold < g.price))
        : `<div class="mv">${armIcon(g.a.k) || '🛡️'} <div><b>${esc(g.a.n)}</b><div class="small muted">${esc(armDesc(g.a))}</div></div>
          <span class="spacer"></span>${owned(g) ? '<span class="tag">Owned</span>' : buyBtn(i, g.price, null, S.gold < g.price)}</div>`).join('')}</div>
      <div class="row"><span class="spacer"></span><button class="btn" id="regional-leave">Leave</button></div>`, panel => {
      on('#regional-leave', 'click', () => { closeModal(); exp.updateHud(); }, panel);
      on('[data-buy]', 'click', b => {
        const g = goods[+b.dataset.buy];
        if (!g || owned(g) || S.gold < g.price) return;
        const inventory = g.move ? S.moveArms : S.gear.arms;
        S.gold -= g.price;
        inventory.push(g.move ? moveArm(g.move, universe) : g.a.n);
        if (!save()) { inventory.pop(); S.gold += g.price; return toast('Could not save purchase. Please try again.'); }
        AU.sfx('coin'); exp.updateHud(); render();
      }, panel);
    });
    render();
  }

  // ---------------- The Bastion (people, words, goods and rules: js/bastion.js) ----------------
  /** Its people are dressed once per session; until then, or if that fails, each has a stand-in sprite. */
  let bastionDressed = null;
  const boggrinKey = () => dressBastion.keys?.[BA.people.boggrin.id] || BA.people.boggrin.key;
  function dressBastion() {
    const kit = window.AVLpcCustom;
    bastionDressed ||= Promise.all(Object.entries(BA.people).map(([k, p]) => kit.register('bastion_' + k, p.look).then(key => [p.id, key]).catch(() => null)));
    return bastionDressed.then(keys => { dressBastion.keys = Object.fromEntries(keys.filter(Boolean)); if ([BA.id, 'world'].includes(VIEW?.map?.id)) for (const [id, key] of keys.filter(Boolean)) for (const n of [...VIEW.npcs, ...VIEW.map.npcs]) if (n.id === id) n.key = key; });
  }
  function arriveAtBastion(m, exp) {
    const wait = ms => new Promise(done => setTimeout(done, ms)), dressed = dressBastion().catch(() => {});
    const yohan = exp.npcs.find(n => n.id === BA.people.yohan.id);
    exp.npcs = exp.npcs.filter(n => !['vex', 'yohan'].some(w => n.id === BA.people[w].id && !BA.inHall(S, w))); // in the party, on the road with the hero, or the hero
    for (const w of ['vex', 'yohan']) { const n = exp.npcs.find(n => n.id === BA.people[w].id); if (n) n.lines = BA.people[w].lines.slice(); }
    if (BA.seen(S, 'met')) return;
    const here = () => VIEW === exp && exp.map === m && !BA.seen(S, 'met'), busy = () => exp.dialog || $modal.firstChild;
    const xiaSpeaks = () => {
      BA.remember(S, 'met'); if (!S.follow) J.follow(S, 'bastion', exp.state()); save();
      exp.say(BA.people.xia.name, BA.welcome(S), () => exp.updateGoal(), null, { skip: true });
    };
    const xiaWaits = () => { // she is beside the empty chair now; nobody saw her walk there
      const at = BA.byChair, her = exp.npcs.find(n => n.id === BA.people.xia.id); if (her) Object.assign(her, { x: at.x, y: at.y, px: at.x, py: at.y, dir: at.dir, mv: null, path: [] });
      const wait = setInterval(() => { if (!here()) return clearInterval(wait); if (!busy() && Math.hypot(exp.p.x - at.x, exp.p.y - at.y) <= at.near) { clearInterval(wait); xiaSpeaks(); } }, 300);
    };
    const boggrin = BA.inside(S) && exp.npcs.find(n => n.id === BA.people.boggrin.id);
    if (boggrin) exp.npcs = exp.npcs.filter(n => n !== boggrin); // he is walking with the party, not at his forge
    // Godot: an AnimationPlayer call after the fade. The first words wait until the portrait is the right one.
    Promise.all([wait(900), Promise.race([dressed, wait(5000)])]).then(() => {
      if (!here()) return;
      if (!boggrin) return !busy() && (BA.seen(S, 'in') ? xiaWaits() : xiaSpeaks());
      exp.updateGoal(); exp.spreadFollowers(); exp.walkTo(BA.meetAt.x, BA.meetAt.y); // he leads the way; a player who wanders off first can walk over later
      let still = 0, tries = 5; // an animal in the way can stop the walk
      const near = setInterval(() => {
        if (!here() || !BA.inside(S)) return clearInterval(near);
        still = busy() || exp.p.mv || exp.path.length || exp.keys.size ? 0 : still + 1;
        if (still > 5 && tries-- > 0) { still = 0; exp.walkTo(BA.meetAt.x, BA.meetAt.y); }
        if (busy() || exp.p.mv || Math.hypot(exp.p.x - BA.people.domminus.x, exp.p.y - BA.people.domminus.y) > 2) return;
        clearInterval(near); exp.path = []; const host = exp.npcs.find(n => n.id === BA.people.domminus.id); if (host) host.dir = host.x > exp.p.x ? 'left' : 'right'; exp.p.dir = BA.people.domminus.x > exp.p.x ? 'right' : 'left';
        const talk = BA.rescue.meeting.slice(), next = () => {
          const line = talk.shift(); if (line) return exp.say(BA.people[line[0]].name, line[1], next, null, { skip: true });
          const f = exp.party.at(-1), x = Math.round(f?.px ?? exp.p.x), y = Math.round(f?.py ?? exp.p.y);
          const walked = BA.followers(S).includes('yohan'), left = boggrinLeaves();
          BA.remember(S, 'in'); save(); exp.npcs.push(Object.assign(boggrin, { x, y, px: x, py: y, mv: null })); guardGoesHome(exp, boggrin.name); // from the party to his forge
          if (walked && yohan && BA.inHall(S, 'yohan')) { exp.npcs.push(Object.assign(yohan, { x, y, px: x, py: y, mv: null, passUntil: exp.t + 1600 })); guardGoesHome(exp, yohan.name); } // and Yohan to his corner
          walkers(exp); if (left) toast(esc(BA.road.home));
          exp.updateGoal(); xiaWaits();
        };
        next();
      }, 250);
    });
  }
  /** Anything in the five worlds that isn't an ordinary chest or shop (js/five_worlds.js): the way home, the metro, lifts, beds, and things to look at. */
  function fiveLook(o, exp) {
    const id = exp.map.id, [part, key] = o.part.split(':');
    if (part === 'folk') { // somebody who can come out with you (`folk` in js/five_worlds_data.js): they ask once their step of the trail is done
      const at = FW.parse(id), f = at.world.level.folk[key];
      if (S.recruited.includes(f.id) || !FW.did(S, at.world, f.after)) return exp.say(o.name, o.lines);
      return exp.choose(o.name, [FW.kindLine(at.world, o.name, D.RECRUITS[f.id].kind), f.ask].filter(Boolean), [{ label: 'Come with me', next: () => exp.say(o.name, [f.yes], () => { exp.removeObj(o); rangerJoins(exp, f.id); }) }, { label: 'Not yet', next: () => {} }]);
    }
    if (part === 'home') return exp.warpTo({ ...FW.BASTION });
    if (part === 'rest') return exp.say(o.name, o.lines, () => { partyChars().forEach(c => { c.hp = null; }); const t = FW.rest(S, id), C = FW.parse(id).world.level.clock; save(); exp.updateHud(); AU.sfx('item'); toast(['Your party is fully rested.', t && esc(C.rest)].filter(Boolean).join('<br>')); if (t?.judgment) fiveJudgment(exp, t); });
    if (o.part === 'look:clock') { const at = FW.parse(id), days = FW.clock(S, at.world), C = at.world.level.clock; return exp.say(o.name, [...FW.look(id, o.part), ...(days ? [C.look.replace('{day}', days.day).replace('{days}', days.days)] : [])]); }
    if (part === 'step' || part === 'lever' || part === 'gate') return fiveStep(o, exp);
    if (part === 'foe') return fiveFoe(o, exp);
    if (part === 'board') return fiveBoard(o, exp);
    if (part === 'run') return fiveRun(o, exp);
    if (part !== 'metro' && part !== 'lift') return exp.say(o.name, FW.look(id, o.part));
    const stops = FW[part](id, key, S), ask = more => { // four at a time: a phone shows no more than that
      const page = stops.slice(more, more + 4), next = more + 4 < stops.length ? more + 4 : 0;
      if (!stops.length) return exp.say(o.name, FW.parse(id).world.level[part === 'metro' ? 'noStops' : 'noFloors']);
      exp.choose(o.name, [part === 'metro' ? 'Where to?' : 'Which floor?'], [...page.map(s => ({ label: s.label, next: () => exp.warpTo(s.to) })), ...(stops.length > 4 ? [{ label: 'More stops', next: () => ask(next) }] : []), { label: 'Stay here', next: () => {} }]);
    };
    ask(0);
  }
  /** A tile walked in one of the five worlds: where a clock runs (FW.clock), the day may turn, and after the last day judgment comes. */
  let fiveAt = '';
  function fiveClock(st) {
    const here = `${st.map}:${st.x}:${st.y}`; if (here === fiveAt) return; fiveAt = here;
    const t = FW.tick(S, st.map); if (!t) return; const C = FW.parse(st.map).world.level.clock; VIEW?.updateHud?.();
    if (t.judgment) return fiveJudgment(VIEW, t);
    AU.sfx('door'); toast(esc((t.left ? C.turn : C.last).replace('{day}', t.day).replace('{days}', t.days)));
  }
  /** Judgment: a scene and a fight (js/five_scenes.js, `<world>:judgment`), as soon as nothing else is going on. It is stronger every time it has to come. */
  function fiveJudgment(exp, t, tries = 0) {
    const id = exp?.map?.id, at = id && FW.parse(id); if (!at || VIEW !== exp || tries > 60) return;
    if (exp.dialog || exp.paused || exp.sceneFocus || exp.arriving || $modal.firstChild) return setTimeout(() => fiveJudgment(exp, t, tries + 1), 500);
    const C = at.world.level.clock, scene = FS.of(at.world.key, 'judgment');
    window.AVScenePlayer.play(exp, scene, { ...fiveCast(scene), label: C.name, lore: '', told: true, brief: t.late > 1, alive: () => VIEW === exp && !$modal.firstChild, done() {},
      fight: (foes, after, edge) => preBattle({ type: 'five', map: id, part: 'clock:judgment', forced: true, title: C.name, ri: 0, biome: exp.map.biomeAt(exp.p.x, exp.p.y), edge, foes, after, rise: t.late - 1 }) });
  }
  /** People of the five worlds who wear their own clothes (`dressed` in js/five_worlds_data.js). */
  const fiveDressed = new Map();
  /** One person's clothes, dressed once per session: { key, done }. `key` is their sprite once `done` settles, null if it failed. Undefined if they wear none. */
  function fiveClothes(w, name) {
    const look = w.dressed?.[name]; let d = fiveDressed.get(name);
    if (!d && look) { d = { key: null }; fiveDressed.set(name, d); d.done = Promise.resolve(window.AVLpcCustom?.register(`five_${w.key}_${name.toLowerCase()}`, look, { label: name })).then(key => { d.key = key || null; }).catch(() => {}); }
    return d;
  }
  function fiveDress(w) {
    const wear = () => { for (const n of [...(VIEW?.npcs || []), ...(VIEW?.map?.npcs || [])]) { const d = fiveDressed.get(n.name); if (d?.key && FW.parse(VIEW.map.id)) n.key = d.key; } };
    for (const name of Object.keys(w.dressed || {})) { const fresh = !fiveDressed.get(name)?.key; const d = fiveClothes(w, name); if (fresh) d.done.then(wear); } // the premade picker may have dressed somebody first
    wear();
  }
  /** A step of a world's trail, a lever or a shut gate. A step with a scene (js/five_scenes.js) is acted out, and counts once the scene, or its fight, is over. */
  function fiveStep(o, exp) {
    const id = exp.map.id, world = FW.parse(id).world, scene = FW.status(S, id, o.part) === 'next' && FS.of(world.key, o.part.split(':')[1]);
    if (!scene) { const r = FW.use(S, id, o.part); return exp.say(o.name, r.lines, () => fivePaid(exp, r)); }
    if (exp.dialog || exp.paused || exp.sceneFocus) return;
    const tried = `five:met:${world.key}:${o.part}`;
    window.AVScenePlayer.play(exp, scene, { ...fiveCast(scene), label: o.name, lore: '', told: true, brief: !!S.ws.keys[tried], alive: () => VIEW === exp && !$modal.firstChild,
      done: gifts => fivePaid(exp, FW.use(S, id, o.part), gifts, scene.joins),
      fight: (foes, after, edge) => { S.ws.keys[tried] = 1; save(); preBattle({ type: 'five', map: id, part: o.part, title: FW.where(id, o.part), ri: 0, biome: exp.map.biomeAt(exp.p.x, exp.p.y), edge, foes, after }); },
    });
  }
  /** Somebody to fight off the trail (`foes` in js/five_worlds_data.js): a scene and a fight when their time has come, what they always say before it, and a last word after. */
  function fiveFoe(o, exp) {
    const id = exp.map.id, world = FW.parse(id).world, f = FW.foe(S, world, o.foe, partyChars().map(c => c.recruitId).filter(Boolean)), scene = f && FS.of(world.key, o.foe);
    if (!scene || f.status !== 'ready') return exp.say(o.name, f?.status === 'done' && f.again || o.lines);
    if (exp.dialog || exp.paused || exp.sceneFocus) return;
    const tried = `five:met:${world.key}:${o.part}`;
    window.AVScenePlayer.play(exp, scene, { ...fiveCast(scene), label: o.name, lore: '', told: true, brief: !!S.ws.keys[tried], alive: () => VIEW === exp && !$modal.firstChild, done() {},
      fight: (foes, after, edge) => { S.ws.keys[tried] = 1; save(); preBattle({ type: 'five', map: id, part: o.part, title: o.name, ri: 0, biome: exp.map.biomeAt(exp.p.x, exp.p.y), edge, foes, after }); } });
  }
  /** The scene behind a fight of the five worlds: one made for a Badlands outing (FW.outingScene), else the written one of that step or foe (js/five_scenes.js). */
  const fiveScene = (map, part) => FW.outingScene(map, part) || FS.of(FW.parse(map).world.key, part.split(':')[1]);
  /** The board where Badlands outings are given out (`level.badlands` in js/five_worlds_data.js): a carried lode is weighed first; then the outing that is out, or a new one. Optional, all of it. */
  function fiveBoard(o, exp) {
    const w = FW.parse(exp.map.id).world, B = w.level.badlands.board, paid = FW.outingPay(S, w);
    if (paid) return exp.say(o.name, paid.lines, () => fivePaid(exp, paid, paid.gifts));
    const q = FW.outings(S, w), fill = s => s.replace('{name}', q.name.replace(/^.* · /, '')).replace('{fights}', q.fights).replace('{left}', q.left).replace('{gold}', q.gold).replace('{done}', q.done);
    const go = () => { const to = FW.outingStart(S, w); save(); exp.warpTo(to); };
    if (q.open) return exp.choose(o.name, B.out.map(fill), [{ label: B.back, next: go }, { label: B.drop, next: () => { FW.outingDrop(S, w); save(); exp.updateGoal(); exp.say(o.name, B.dropped); } }, { label: B.stay, next: () => {} }]);
    exp.choose(o.name, [...B.offer, ...(q.done ? [B.tally] : [])].map(fill), [{ label: B.go, next: go }, { label: B.stay, next: () => {} }]);
  }
  /** In a Badlands outing: whoever stands between the party and the lode (a made scene and a fight), and the lode itself. */
  function fiveRun(o, exp) {
    const id = exp.map.id;
    if (o.part === 'run:lode') { const r = FW.use(S, id, o.part); return exp.say(o.name, r.lines, () => fivePaid(exp, r)); }
    const scene = !FW.outingBeaten(S, id, o.run) && FW.outingScene(id, o.part); if (!scene || exp.dialog || exp.paused || exp.sceneFocus) return;
    window.AVScenePlayer.play(exp, scene, { ...fiveCast(scene), label: exp.map.name, lore: '', told: true, alive: () => VIEW === exp && !$modal.firstChild, done() {},
      fight: (foes, after, edge) => preBattle({ type: 'five', map: id, part: o.part, title: exp.map.name, ri: 0, biome: exp.map.biomeAt(exp.p.x, exp.p.y), edge, foes, after }) });
  }
  /** The ending at the Bastion table (js/ending.js): `steps` is where to take it up, `here` who is already standing there after a fight. */
  function endingPlay(exp, steps, here) {
    const scene = EN.scene;
    window.AVScenePlayer.play(exp, scene, { ...fiveCast(scene), label: BA.name, lore: '', told: true, steps, here, alive: () => VIEW === exp && !$modal.firstChild,
      done: gifts => { if (!EN.finish(S)) return; revealUnbound(S); const got = gifts.map(([item, count]) => grantItem(item, count)).filter(Boolean); AU.sfx('levelup'); save(); exp.updateHud(); toast(['<b>It has stopped.</b>', got.join(' · ')].filter(Boolean).join('<br>')); },
      fight: (foes, after, edge) => { if (!EN.dark(S)) { const t = EN.tally(S, D.RECRUITS); if (t.all) toast(`${t.out} of ${t.all} people came out with you. ${t.all - t.out} were still inside.`); } EN.close(S); save(); preBattle({ type: 'ending', forced: true, title: EN.STAGES[EN.stage(S)].title, ri: 0, biome: 'rift', edge, foes, after }); } });
  }
  /** Rangers wear their own clothes in a scene, and one who already walks with the party can speak up in it. */
  const rangerWait = new Map();
  function dressRanger(id) {
    const look = D.RECRUITS[id].look; if (!rangerWait.has(id)) { const w = { key: null }; w.done = Promise.resolve(window.AVLpcCustom?.register('ranger_' + id, look, { cls: D.RECRUITS[id].cls, label: D.RECRUITS[id].name })).then(key => { w.key = key || null; }).catch(() => {}); rangerWait.set(id, w); }
    return rangerWait.get(id);
  }
  function fiveCast(scene) {
    const ids = Object.keys(scene.cast).filter(id => D.RECRUITS[id]?.ranger), cast = {};
    for (const [id, [, name]] of Object.entries(scene.cast)) if (fiveDressed.get(name)?.key) cast[id] = [fiveDressed.get(name).key, name];
    for (const id of ids) { const w = dressRanger(id), [spare, name] = scene.cast[id]; cast[id] = [w.key || spare, name]; w.done.then(() => { if (!w.key) return; cast[id][0] = w.key; for (const n of VIEW?.npcs || []) if (n.id === 'scene:' + id) n.key = w.key; }); }
    return { cast, with: id => partyChars().some(c => c.recruitId === id) };
  }
  /** A recruit's kind, where their world has kinds (Super City's ten kinds of hero or villain): { key, name, text } or null. */
  const recruitKind = def => def?.world && def.kind ? FW.kind(FW.worlds.find(w => w.key === def.world), def.kind) : null;
  /** Somebody who was freed joins: straight in while there is room, else the player picks who rests. Nobody is ever turned away: the bench is always open. */
  function rangerJoins(exp, id) {
    const got = grantRecruit(id); if (!got) { const me = char(S.heroId); if (me?.recruitId === id) exp.say('', [D.PREMADES.unbound.self.replace('{name}', me.name)]); return; } // the hero is this Ranger: the scene played as written, and nobody joins twice
    const { ch } = got, name = ch.name; save(); exp.updateHud();
    const there = () => { exp.placeFollowers?.(); exp.spreadFollowers?.(); exp.updateHud(); save(); }; // fanned out, so the newcomer is seen beside you
    ensureCustomSprite(ch); there();
    const kind = recruitKind(D.RECRUITS[id]);
    const line = `${name} joined your party! ${D.CLASSES[ch.cls].emoji} ${className(ch.cls)}${kind ? ` · ${kind.name}` : ''}, level ${ch.level}.`;
    if (S.party.includes(ch.id)) return exp.say('', [line]);
    exp.choose('', [line, `Only ${MAX_PARTY} can walk together. Who rests on the bench?`], [...partyChars().map(c => ({ label: c.name, icon: spriteForChar(c), next: () => { S.party[S.party.indexOf(c.id)] = ch.id; there(); toast(`${esc(name)} walks with you. ${esc(c.name)} is on the bench.`); } })), { label: `${name} rests for now`, next: () => { toast(`${esc(name)} is on the bench. Swap in from Party.`); } }]);
  }
  /** What a step, a lever or a won fight brought: opened ways go, the pay is counted out, the goal moves on. */
  function fivePaid(exp, r, gifts = [], joins = null) {
    if (joins) rangerJoins(exp, joins);
    if (!r.opened) return;
    const at = FW.parse(exp.map.id); for (const n of exp.npcs.filter(n => n.foe && !n.scene && at && FW.foe(S, at.world, n.foe)?.status === 'done' && FW.foe(S, at.world, n.foe).leaves)) exp.removeObj(n); // a beaten villain who does not stay
    for (const n of exp.npcs.filter(n => n.run != null && !n.scene && FW.outingBeaten(S, exp.map.id, n.run))) exp.removeObj(n); // whoever was beaten on a Badlands outing
    for (const q of exp.objs.filter(q => q.uid && FW.gone(S, q.uid))) { exp.removeObj(q); if (!q.veil && /_\d$/.test(q.key || '')) exp.sparkle(q.x, q.y, '#ff8a9a'); }
    const got = [r.gold && grantGold(r.gold), r.gems && grantGems(r.gems), ...gifts.map(([item, count]) => grantItem(item, count))].filter(Boolean);
    AU.sfx(got.length ? 'levelup' : 'door'); save(); exp.updateHud(); showQuestChange(exp);
    if (got.length) toast([r.last ? `<b>The trail of ${r.trail} ends here, for now.</b>` : '', got.join(' · ')].filter(Boolean).join('<br>'));
  }
  /** The first time in one of the five worlds or its caves, a line about it. */
  function arriveInFive(m, exp) {
    const at = FW.parse(m.id); if (at) fiveDress(at.world); if (at) for (const n of exp.npcs.filter(n => (n.folk || n.partnerOf) && S.recruited.includes(n.folk || n.partnerOf) || n.late && !FW.did(S, at.world, n.late))) exp.removeObj(n); // whoever came with you is not still standing at home, and whoever is only met on the trail is not there before it
    if (at) for (const n of exp.npcs.filter(n => n.foe && FW.foe(S, at.world, n.foe)?.status === 'done' && FW.foe(S, at.world, n.foe).leaves)) exp.removeObj(n); // nor a villain who was beaten and left
    if (at) for (const n of exp.npcs.filter(n => n.run != null && FW.outingBeaten(S, m.id, n.run))) exp.removeObj(n); // nor whoever was beaten on this Badlands outing
    if (!at || at.kind === 'in') return;
    // The game was closed between winning somebody's freedom and the end of the scene: they still come along, one a visit.
    const late = !UI.fiveWon && at.world.level.steps.filter(q => FW.did(S, at.world, q.k)).map(q => FS.of(at.world.key, q.k)?.joins).find(id => id && !S.recruited.includes(id));
    if (late) { setTimeout(() => { if (exp.map === m && VIEW === exp && !exp.dialog && !exp.sceneFocus) rangerJoins(exp, late); }, 900); return; }
    const cave = at.kind && FW.cave(at.world, at.key), seen = cave?.run ? `five:${at.world.key}:run:seen` : 'five:intro:' + m.id, line = at.kind ? cave.note : at.world.note; // an outing is introduced once, and leaves one key in the save however many there are
    if ((cave?.run ? S.ws.keys[seen] === cave.run : S.ws.keys[seen]) || !line) return;
    S.ws.keys[seen] = cave?.run || 1; save(); setTimeout(() => { if (exp.map === m && !exp.dialog) exp.say(m.name, [line]); }, 900);
  }
  function bastionLook(o, exp) {
    const [part, key] = o.part.split(':');
    if (part === 'arch') {
      if (!BA.open(S)) return exp.say(o.name, BA.archLines);
      return exp.warpTo({ ...BA.ARRIVE });
    }
    if (part === 'cage') return exp.say(BA.people.boggrin.name, BA.rescue.captive);
    if (part === 'bobo') return boboJoins(exp, o);
    if (part === 'yohan') return exp.say(o.name, exp.map.id === BA.id ? (BA.chosen(S) === 'bobo' ? BA.company.stays : BA.people.yohan.lines) : BA.road.yohan.before);
    if (part === 'vex') return BA.seen(S, 'promised') && BA.companyOptions(S).length ? askCompany(exp) : exp.say(o.name, BA.people.vex.lines);
    if (part === 'home') return exp.warpTo({ ...BA.ARCH.back });
    if (part === 'rift' && EN.dark(S)) return exp.say(o.name, EN.cold); // the doors went out at the table
    if (part === 'chair' && EN.won(S)) return exp.say(o.name, EN.after);
    if (part === 'chair' && EN.due(S)) return EN.dark(S) ? exp.say(o.name, EN.again, () => endingPlay(exp, EN.stepsFrom(EN.stage(S)))) : exp.choose(o.name, EN.offer.lines, [{ label: EN.offer.go, next: () => endingPlay(exp, EN.stepsFrom(0)) }, { label: EN.offer.stay, next: () => {} }]);
    if (part === 'rift') {
      const lines = BA.riftLines(BA.worlds.find(w => w.key === key)), T = BA.throughRift;
      if (!BA.seen(S, 'promised')) return exp.say(o.name, [...lines, T.wait]);
      return exp.choose(o.name, [...lines, T.ask], [{ label: T.go, next: () => exp.warpTo(FW.arrival(key)) }, { label: T.stay, next: () => {} }]);
    }
    if (part === 'chair' && BA.seen(S, 'promised') && BA.companyOptions(S).length) return askCompany(exp); // a save that promised before there was anybody to take
    if (part !== 'chair' || !BA.ready(S) || BA.seen(S, 'promised')) return exp.say(o.name, BA.examines[part]);
    exp.choose(o.name, [...BA.examines.chair, ...BA.offer.lines], [{ label: BA.offer.go, next: () => {
      BA.remember(S, 'promised'); if (S.follow === 'bastion') J.follow(S, 'main', exp.state());
      const got = grantItem(...BA.offer.gift); save();
      exp.say(BA.people.boggrin.name, BA.offer.boggrin, () => exp.say(BA.people.domminus.name, BA.offer.domminus, () => { exp.updateGoal(); toast(`Boggrin gave you ${esc(got)}.`); askCompany(exp); }, null, { skip: true }), null, { skip: true });
    } }, { label: BA.offer.stay, next: () => {} }]);
  }
  /** Boggrin or Domminus: a few words, then what they sell. */
  function bastionKeeper(exp, npc) {
    const who = BA.keeperOf(npc), lvl = Math.max(1, partyAvgLevel());
    const words = BA.visit(S, who); save();
    exp.say(npc.name, words, () => {
      exp.updateGoal();
      const goods = BA.stock(S, who).map(a => { const move = ATTACK_ARMS.includes(a.k) ? E.moveFromArm(a, lvl) : null; return { a, move, price: move ? E.moveShopPrice(move) : a.price }; });
      armsCounter(exp, npc, { title: BA.keepers[who].title, note: BA.keepers[who].note, goods, universe: 'Unbound' });
    });
  }

  function openShop(type, ri, npc, exp) {
    if (type === 'regionalArms') return openRegionalArms(exp, npc);
    if (type === 'bastion') return bastionKeeper(exp, npc);
    const town = WD.TOWNS[ri];
    const close = () => { closeModal(); exp.updateHud(); };
    if (type === 'universeBoss') {
      const entry = P.byName.get(exp.map.universe);
      if (!entry || (char(S.heroId)?.level || 0) < P.PORTAL_LEVEL) return;
      if (S.universeProgress.unlocked[entry.name]) return exp.say(entry.boss.name, [`You already earned the ${D.universeName(entry.name)} trait. Return to the rift to travel to another universe.`]);
      return preBattle({ type: 'traitBoss', universe: entry.name, ri: 5, biome: entry.biome });
    }
    if (type === 'inn') {
      const cost = innCost();
      modal(`<div class="shop-head">${pxIcon('npc_innkeeper', 48)}<div><h2>${town.name} Inn</h2><p class="muted">"Welcome, traveler! A warm bed restores your whole party — even the knocked out."</p></div></div>
        <div class="movelist">${partyChars().map(c => `<div class="mv">${pxIcon(spriteForChar(c), 28)} <b>${esc(c.name)}</b><span class="spacer"></span><span class="small">${fmt(hpOf(c))}/${fmt(maxHpOf(c))}</span></div>`).join('')}</div>
        <div class="row" style="margin-top:12px"><span class="gold">Rest: ${pxIcon('ui_coin', 16, 'vertical-align:-3px;')} ${cost}</span><span class="spacer"></span><button class="btn ghost" id="x">Leave</button><button class="btn primary" id="rest" ${S.gold >= cost ? '' : 'disabled'}>Rest & Save</button></div>`, m => {
        on('#x', 'click', close, m);
        on('#rest', 'click', () => {
          S.gold -= cost; S.roster.forEach(c => { c.hp = null; }); S.lastInn = ri; S.ws.mined = {}; save();
          closeModal(); exp.updateHud();
          exp.fade(() => {});
          setTimeout(() => exp.say(npc.name, ['Good morning! Your party is fully rested. (Game saved.)']), 350);
        }, m);
      });
      return;
    }
    if (type === 'item') {
      const render = () => modal(`<div class="shop-head">${pxIcon('npc_shopkeeper', 48)}<div><h2>${town.name} Item Shop</h2><p class="muted">"Herbs, potions, orbs — everything a fighter needs between scraps."</p></div><span class="spacer"></span><span class="gold">${pxIcon('ui_coin', 18, 'vertical-align:-4px;')} ${fmt(S.gold)}</span></div>
        <div class="movelist">${Object.entries(ITEMS).filter(([, it]) => !it.noShop).map(([id, it]) => `<div class="mv">${pxIcon(it.icon, 32)} <div><b>${it.name}</b> <span class="muted small">owned ×${S.items[id] || 0}</span><div class="small muted">${esc(it.desc)}</div></div><span class="spacer"></span><button class="btn small" data-buy="${id}" ${S.gold >= it.price ? '' : 'disabled'}>Buy ${it.price}</button></div>`).join('')}</div>
        <div class="row" style="margin-top:12px"><span class="spacer"></span><button class="btn" id="x">Leave</button></div>`, m => {
        on('#x', 'click', close, m);
        on('[data-buy]', 'click', b => { const it = ITEMS[b.dataset.buy]; if (S.gold < it.price) return; S.gold -= it.price; AU.sfx('coin'); S.items[b.dataset.buy] = (S.items[b.dataset.buy] || 0) + 1; save(); render(); }, m);
      });
      render(); return;
    }
    if (type === 'arcana') {
      let talismanElement = D.PLAYABLE_ELEMENTS[0];
      const render = () => { const stock = arcanaStock(ri); modal(`<div class="shop-head">${pxIcon('npc_librarian', 48)}<div><h2>${town.name} Arcana</h2><p class="muted">"Move Arms for sale. Equip them in Gear → Arms and use them to learn them, or dismantle them. New stock after your next victory."</p></div><span class="spacer"></span><span class="gold">${pxIcon('ui_coin', 18, 'vertical-align:-4px;')} ${fmt(S.gold)}</span></div>
        <section class="arcana-talismans"><h3>🔶 Elemental Talismans</h3><p class="muted">${esc(talismanDesc(talismanElement))}</p>
          <div class="row"><label for="talisman-element">Element</label><select class="name-input" id="talisman-element">${D.PLAYABLE_ELEMENTS.map(element => `<option value="${element}" ${element === talismanElement ? 'selected' : ''}>${ELEMENTS[element].emoji} ${element}</option>`).join('')}</select>
          <button class="btn primary" id="buy-talisman" ${S.gear.talismans.includes(talismanElement) || S.essence < D.ECONOMY.talismanEssence ? 'disabled' : ''}>${S.gear.talismans.includes(talismanElement) ? 'Owned' : `Craft ✨${D.ECONOMY.talismanEssence}`}</button></div></section>
        <div class="movelist">${stock.map((mv, i) => moveLine(mv, null, ` <span class="spacer"></span>${mv.sold ? '<span class="tag">Sold</span>' : buyBtn(i, mv.price, mv, S.gold < mv.price)}`)).join('')}</div>
        <div class="row" style="margin-top:12px"><span class="muted small">You hold ${S.moveArms.length} Move Arm${S.moveArms.length === 1 ? '' : 's'}.</span><span class="spacer"></span><button class="btn" id="x">Leave</button></div>`, m => {
        on('#x', 'click', close, m);
        on('#talisman-element', 'change', input => {
          talismanElement = input.value;
          render();
          document.getElementById('talisman-element')?.focus();
        }, m);
        on('#buy-talisman', 'click', () => {
          if (!D.PLAYABLE_ELEMENTS.includes(talismanElement) || S.essence < D.ECONOMY.talismanEssence || S.gear.talismans.includes(talismanElement)) return;
          S.essence -= D.ECONOMY.talismanEssence;
          S.gear.talismans.push(talismanElement);
          AU.sfx('coin');
          save();
          render();
        }, m);
        on('[data-buy]', 'click', b => { const mv = stock[+b.dataset.buy]; if (S.gold < mv.price || mv.sold) return; S.gold -= mv.price; mv.sold = true; const { price, sold, ...clean } = mv; S.moveArms.push(moveArm(clean)); save(); toast(`Bought <b>${esc(mv.name)}</b> Move Arm.`); render(); }, m);
      }); };
      render(); return;
    }
    if (['general', 'outfitter', 'healer', 'wizard', 'black'].includes(type)) return openMerchant(type, ri, npc, exp);
    if (type === 'dojo') {
      S.dojoRi = ri;
      S.inDojo = true; hub('dojo');
      return;
    }
    if (type === 'guild') return openGuild(town, exp);
  }

  const GUILD_KEY = 'guild';
  const guildMember = () => !!S.ws.keys[GUILD_KEY];
  const guildWallet = () => `<span class="gold">${pxIcon('ui_coin', 18, 'vertical-align:-4px;')} ${fmt(S.gold)}</span> <span class="guild-gems">${pxIcon('i_gem', 16, 'vertical-align:-3px;')} ${fmt(S.ws.gems)}</span>`;

  function openGuild(town, exp) {
    const close = () => { closeModal(); exp.updateHud(); };
    if (!guildMember()) return guildJoin(town, exp, close);
    guildHall(town, exp, close);
  }

  function guildJoin(town, exp, close) {
    const fee = D.ECONOMY.guildFee;
    modal(`<div class="shop-head">${pxIcon('npc_barmaid', 48)}<div><h2>${town.name} Guild Hall</h2><p class="muted">"Join for ${fmt(fee)} gold. Members manage the party, climb the Abyss Tower, open the Crown Rifts and trade gold for gems."</p></div></div>
      <div class="row guild-wallet">${guildWallet()}</div>
      <p class="muted small">You have ${fmt(S.gold)} gold.${S.gold >= fee ? '' : ` You need ${fmt(fee - S.gold)} more.`}</p>
      <div class="row guild-actions"><span class="spacer"></span><button class="btn" id="x">Leave</button><button class="btn primary" id="g-join" ${S.gold >= fee ? '' : 'disabled'}>Join · ${fmt(fee)}</button></div>`, m => {
      m.classList.add('guild-card');
      on('#x', 'click', close, m);
      on('#g-join', 'click', () => {
        if (guildMember() || S.gold < fee) return;
        S.gold -= fee;
        S.ws.keys[GUILD_KEY] = 1;
        if (!save()) { S.gold += fee; delete S.ws.keys[GUILD_KEY]; return toast('Could not save. Please try again.'); }
        AU.sfx('coin');
        exp.updateHud();
        guildHall(town, exp, close);
      }, m);
    });
  }

  function guildHall(town, exp, close) {
    const bench = S.roster.filter(c => !S.party.includes(c.id));
    modal(`<div class="shop-head">${pxIcon('npc_barmaid', 48)}<div><h2>${town.name} Guild Hall</h2><p class="muted">"${S.roster.length} fighter${S.roster.length > 1 ? 's' : ''} on the roster${bench.length ? `, ${bench.length} waiting` : ''}. Party, Abyss Tower, Crown Rifts and the gem trade are open."</p></div></div>
      <div class="row guild-wallet">${guildWallet()}</div>
      <div class="movelist">
        <button class="btn mv" id="g-party" style="width:100%">👥 <div><b>Manage party</b><div class="small muted">Swap fighters, moves and gear.</div></div></button>
        <button class="btn mv" id="g-abyss" style="width:100%">🗼 <div><b>Abyss Tower</b> <span class="tag">Floor ${S.abyss} cleared</span><div class="small muted">100 floors. A new floor pays a title, an arm and a summon.</div></div></button>
        <button class="btn mv" id="g-rift" style="width:100%">🌀 <div><b>Crown Rifts</b> <span class="tag">${activeRiftBosses.filter(({ boss }) => S.rifts[boss.n]).length}/${activeRiftBosses.length}</span><div class="small muted">Universe bosses. Opens after Abyss floor ${RIFT_FLOOR}.</div></div></button>
        <button class="btn mv" id="g-trade" style="width:100%">${pxIcon('i_gem', 22)} <div><b>Gem trade</b><div class="small muted">${fmt(D.ECONOMY.gemTradeGold)} gold buys 1 gem.</div></div></button>
      </div>
      <div class="row guild-actions"><span class="spacer"></span><button class="btn" id="x">Leave</button></div>`, m => {
      m.classList.add('guild-card');
      on('#x', 'click', close, m);
      on('#g-party', 'click', () => { closeModal(); hub('party'); }, m);
      on('#g-abyss', 'click', () => { if (guildMember()) abyssMenu(close); }, m);
      on('#g-rift', 'click', () => { if (guildMember()) riftMenu(close); }, m);
      on('#g-trade', 'click', () => guildTrade(town, exp, close), m);
    });
  }

  function guildTrade(town, exp, close) {
    if (!guildMember()) return guildJoin(town, exp, close);
    const rate = D.ECONOMY.gemTradeGold;
    const render = () => modal(`<div class="shop-head">${pxIcon('npc_barmaid', 48)}<div><h2>Gem trade</h2><p class="muted">"${fmt(rate)} gold for one gem. Pick a bundle."</p></div></div>
      <div class="row guild-wallet">${guildWallet()}</div>
      <div class="movelist">${D.ECONOMY.gemTradePacks.map(gems => {
        const cost = gems * rate;
        return `<div class="mv">${pxIcon('i_gem', 32)} <div><b>${fmt(gems)} gems</b><div class="small muted">${fmt(cost)} gold</div></div><span class="spacer"></span><button class="btn small" data-trade="${gems}" ${S.gold >= cost ? '' : 'disabled'}>Trade ${fmt(cost)}</button></div>`;
      }).join('')}</div>
      <div class="row guild-actions"><span class="spacer"></span><button class="btn" id="g-back">Back</button></div>`, m => {
      m.classList.add('guild-card');
      on('#g-back', 'click', () => guildHall(town, exp, close), m);
      on('[data-trade]', 'click', b => {
        const gems = +b.dataset.trade, cost = gems * rate;
        if (!guildMember() || !D.ECONOMY.gemTradePacks.includes(gems) || S.gold < cost) return;
        S.gold -= cost;
        S.ws.gems += gems;
        if (!save()) { S.gold += cost; S.ws.gems -= gems; return toast('Could not save. Please try again.'); }
        AU.sfx('coin');
        exp.updateHud();
        render();
      }, m);
    });
    render();
  }

  function chooseDigitalPartner(guide, exp) {
    const current = S.ws.keys[DW.partnerKey];
    if (current) return exp.say(guide.name, [`${current} is your registered partner.`]);
    const replies = DW.partners.map(card => ({
      label: `Choose ${card}`, icon: 'cd_' + card,
      next: () => {
        if (S.ws.keys[DW.partnerKey]) return;
        let ally = S.roster.find(fighter => fighter.card === card);
        if (!ally) {
          ally = E.charFromCard(E.findCard(card), { level: 2 }); ally.classTier = D.tierForLevel(ally.level);
          S.roster.push(ally);
          if (S.party.length < MAX_PARTY) S.party.push(ally.id);
        }
        S.ws.keys[DW.partnerKey] = card;
        save();
        AU.sfx('item');
        exp.updateHud();
        exp.say(guide.name, [`${card} is now your partner. Find them in your ${S.party.includes(ally.id) ? 'active party' : 'reserves'}.`]);
      },
    }));
    exp.choose(guide.name, guide.lines, [...replies, { label: 'I’ll decide later' }]);
  }

  const portalWorlds = new Map([
    ['Pokemon', { name: PK.name, icon: 'pk_Pikachu', detail: 'Forest routes, caves and the Copperleaf Gym', warp: PK.arrival }],
    ['League Of Legends', { name: CF.name, icon: 'o_crystal', detail: 'Raid camp caves and break the siege', warp: { to: CF.id, ...CF.home } }],
    ['Naruto', { name: SH.name, icon: 'lm_castle', detail: 'Konoha, Hidden Rain and Hidden Sand', warp: SH.arrival }],
    ['Attack On Titan', { name: WM.name, icon: 'lm_keep', detail: 'Wall Maria, Titan territory and Marley', warp: { to: WM.id, ...WM.home } }],
    ['Digimon', { name: DW.name, icon: 'cd_Agumon', detail: 'Choose a partner and restore the network', warp: { to: DW.id, ...DW.home } }],
    ...AJ.campaigns.map(c => [c.universe, { name: c.universe === 'Bleach' ? c.name : AJ.scenes.get(AJ.id(c.start)).name, icon: c.icon, detail: c.detail.replace(/^Bleach · /, ''), warp: AJ.warp(c.start) }]),
  ]);
  const portalName = D.universeName;
  const portalTrials = P.entries.filter(entry => !portalWorlds.has(entry.name)).map(entry => entry.name);
  let lastPortalUniverse = null;

  function universePortal(exp) {
    const returning = [PK.id, CF.id, SH.id, WM.id, DW.id].includes(exp.map.id) || AJ.scenes.has(exp.map.id);
    if (!returning && !P.portalOpen(S)) return; // the way home always works
    const hero = char(S.heroId), progress = S.universeProgress;
    const known = name => portalWorlds.has(name) || P.byName.has(name);
    let selected = [progress.run?.universe, lastPortalUniverse, hero?.universe].find(known) || 'Pokemon';
    const level = hero?.level || 0;

    function teleport(warp) {
      closeModal();
      exp.warpTo(warp);
    }

    function enterTower() {
      const floor = P.floorFor(progress.run);
      if (!floor || !conscious().length) return;
      const duelist = progress.run.format === 'duel' ? char(progress.run.fighter) : null;
      if (duelist && hpOf(duelist) <= 0) return toast(`${esc(duelist.name)} is knocked out. Rest at an Inn to resume this duel run.`);
      closeModal();
      const spec = towerSpec(progress.run);
      startBattle(spec, buildEncounter(spec));
    }

    const option = name => `<option value="${esc(name)}" ${name === selected ? 'selected' : ''}>${esc(portalName(name))}${UB.waiting(S, name) ? ' 🧵' : ''}</option>`;
    const action = (title, detail, button, attrs, icon = '', primary = false) => `
      <article class="portal-action">
        ${icon}<div><h3>${esc(title)}</h3><p>${esc(detail)}</p></div>
        <button type="button" class="btn ${primary ? 'primary' : 'ghost'}" ${attrs}>${esc(button)}</button>
      </article>`;
    const teleportAction = destination => destination
      ? action(destination.name, destination.detail, 'Teleport', `id="portal-teleport" aria-label="Teleport to ${esc(destination.name)}"`, pxIcon(destination.icon, 34), true)
      : action('Explore the world', 'A travel destination is unavailable for this universe.', 'Teleport', 'disabled');
    const returnDestination = { name: WD.TOWNS[0].name, icon: 'lm_castle', detail: 'Return to the main world',
      warp: { to: 'town:0', x: P.PORTAL.returnX, y: P.PORTAL.returnY, dir: 'up' } };

    function renderActions(panel) {
      if (returning) {
        panel.innerHTML = teleportAction(returnDestination);
        on('#portal-teleport', 'click', () => teleport(returnDestination.warp), panel);
        return;
      }
      const entry = P.byName.get(selected), destination = portalWorlds.get(selected);
      const active = P.floorFor(progress.run);
      const living = conscious().length > 0;
      const unlocked = !!progress.unlocked[selected];
      const trialStatus = (eligible, fallback) => eligible && !living ? 'Restore your party to enter.' : fallback;
      const rows = [teleportAction(destination)];
      const scaledRange = kind => {
        const run = P.startRun(progress, selected, kind, partyTop()), total = entry.towers[kind].length;
        const first = P.floorFor(run), last = P.floorFor({ ...run, floor: total });
        return first && last ? `${first.level}–${last.level}` : '?';
      };
      for (const [kind, mode] of Object.entries(P.MODES)) {
        const count = entry?.towers[kind].length || 0;
        const eligible = P.canEnter(progress, selected, kind, level);
        const title = kind === 'tale' ? 'Tales' : 'Dungeon';
        const cleared = progress.cleared?.[selected]?.[kind];
        const gate = mode.opensAfter && !eligible ? `Clear the ${P.MODES[mode.opensAfter].name} or reach Lv ${mode.level}`
          : `Foes Lv ${scaledRange(kind)}`;
        const detail = count ? `${gate} · ${count} floors${cleared ? ' · ✓ Cleared' : ''}${active ? ' · Run in progress' : ''}` : 'Unavailable for this universe.';
        rows.push(action(title, trialStatus(eligible && !active, detail), 'Enter ' + title,
          `data-start-tower="${kind}" ${!eligible || !living || active ? 'disabled' : ''}`));
      }
      const boss = entry?.boss, canFight = boss && level >= P.PORTAL_LEVEL && !unlocked;
      const bossDetail = boss ? `${boss.name} · ${boss.domain} · ${unlocked ? 'Trait earned' : `Boss Lv ${zoneLv(P.BOSS_LEVEL, true)}, opens at Lv ${P.PORTAL_LEVEL}`}` : 'Unavailable for this universe.';
      rows.push(action('Boss Fight', trialStatus(canFight, bossDetail), 'Enter Domain', `id="enter-domain" ${!canFight || !living ? 'disabled' : ''}`));
      const missions = MS && MS.summary(S.ws.keys, selected);
      if (missions) {
        const canMission = level >= P.PORTAL_LEVEL;
        const missionDetail = canMission ? `${missions.done} / ${missions.total} cleared · ${esc(MS.theme(selected).chapter)} ${missions.chapter} of ${missions.chapters}${missions.raids ? ` · ${missions.raids} raid${missions.raids > 1 ? 's' : ''}` : ''}`
          : `${MS.theme(selected).tagline} Opens at Lv ${P.PORTAL_LEVEL}`;
        rows.push(action(`${MS.theme(selected).emblem} ${MS.theme(selected).board}`, missionDetail, 'Open Board', `id="portal-missions" ${canMission ? '' : 'disabled'}`));
      }
      panel.innerHTML = `
        ${active ? `<div class="portal-run"><div><b>${esc(portalName(active.universe.name))} ${esc(active.mode.name)}</b>
          <small>Floor ${active.number} of ${active.total}${runFormat(progress.run)}${living ? '' : ' · Restore your party to resume'}</small></div>
          <button type="button" class="btn primary" id="resume-tower" ${living ? '' : 'disabled'}>Resume</button>
          <button type="button" class="btn ghost" id="end-tower">End Run</button></div>` : ''}
        ${rows.join('')}
        ${entry ? `<footer class="portal-footer"><span><b>${fmt(progress.essence[selected] || 0)}</b> ${esc(portalName(selected))} Essence</span>
          <button type="button" class="btn ghost" id="manage-traits">Manage Traits</button></footer>` : ''}`;
      if (destination) on('#portal-teleport', 'click', () => teleport(destination.warp), panel);
      on('#enter-domain', 'click', () => {
        if (canFight && conscious().length) teleport({ to: `domain:${entry.id}`, dir: 'up' });
      }, panel);
      on('[data-start-tower]', 'click', button => {
        const kind = button.dataset.startTower, mode = P.MODES[kind];
        if (progress.run || !mode || !P.canEnter(progress, selected, kind, level) || !conscious().length) return;
        // The run starts once a format is picked in preBattle (see the [data-format] handler).
        closeModal();
        preBattle(towerSpec(P.startRun(progress, selected, kind, partyTop())));
      }, panel);
      on('#resume-tower', 'click', enterTower, panel);
      on('#end-tower', 'click', () => {
        if (!confirm('End this tower run? You keep rewards from cleared floors.')) return;
        progress.run = null;
        save();
        renderActions(panel);
        panel.closest('.universe-portal-modal').querySelector('#portal-title').focus({ preventScroll: true });
      }, panel);
      on('#manage-traits', 'click', () => { closeModal(); UI.gear = 'universe'; hub('gear'); }, panel);
      on('#portal-missions', 'click', () => missionBoard(selected), panel);
    }

    modal(`<section class="universe-portal">
      <header class="portal-header"><h2 id="portal-title" tabindex="-1">Universe Rift</h2>
        <button type="button" class="btn ghost" id="close-portal">Close</button></header>
      ${returning ? '' : `<div class="portal-universe"><label for="portal-universe">Universe</label>
        <select id="portal-universe">
          <optgroup label="Explorable worlds">${[...portalWorlds.keys()].map(option).join('')}</optgroup>
          <optgroup label="Universe trials">${portalTrials.map(option).join('')}</optgroup>
        </select></div>`}
      <div class="portal-details"></div>
    </section>`, m => {
      m.classList.add('universe-portal-modal');
      m.setAttribute('role', 'dialog');
      m.setAttribute('aria-modal', 'true');
      m.setAttribute('aria-labelledby', 'portal-title');
      const details = m.querySelector('.portal-details');
      renderActions(details);
      on('#close-portal', 'click', closeModal, m);
      on('#portal-universe', 'change', select => {
        selected = lastPortalUniverse = select.value;
        renderActions(details);
      }, m);
      m.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); closeModal(); } });
      // Focus the title, not the <select>: focusing a select opens the native picker on iOS before the player taps it.
      // Godot: grab_focus() on the dialog's title Label (focus_mode = FOCUS_ALL), not the OptionButton.
      m.querySelector(returning ? '#portal-teleport' : '#portal-title')?.focus({ preventScroll: true });
    });
  }
  // ---------------- Universe Mission Boards (rules: js/missions.js, data: js/scenario_data.js) ----------------
  // Progress lives in S.ws.keys (MS.progressKey / MS.doneKey), so no save migration was needed.
  const missionOf = spec => MS && MS.board(spec.universe)?.byId.get(spec.id);
  const missionSpec = (m, round) => ({ type: 'mission', universe: m.universe, id: m.id, round, ri: 5, biome: P.byName.get(m.universe)?.biome });
  const missionLabel = m => `${m.raid ? MS.theme(m.universe).raid : MS.theme(m.universe).mission} · ${m.rounds.length} round${m.rounds.length > 1 ? 's' : ''}`;
  /** Foes in a mission that shrug off physical hits (Alex's rule: bring Move Arms or moves of other elements). */
  const missionWalls = m => [...new Set(m.rounds.flatMap(r => r.foes))].filter(n => MS.blocksPhysical(MS.card(m.universe, n)));
  /** The scene a scenario is played in (js/scenario_quests.js, js/souls_journey.js), for the quest log. */
  const questArea = m => (AJ && AJ.scenes.get(AJ.id(m.place.scene || m.place.area))?.name) || m.place.area;
  /** The region map a scene is entered from (Lands Between, Realm of Shadow), if it has one. */
  const questRegion = m => { const a = AJ && AJ.scenes.get(AJ.id(m.place.scene || m.place.area)); return a?.atlasParent && AJ.scenes.get(AJ.id(a.atlasParent.key))?.name; };
  /** A scenario played as a scene lists the foes standing on that map, not board rounds. */
  const questScene = m => m.place && AJ && AJ.scenes.get(AJ.id(m.place.scene || m.place.area));
  const missionInfo = (m, won) => {
    const scene = questScene(m);
    const shown = n => { const c = MS.card(m.universe, n); return c ? cardName(c) : n; }; // mission data names foes by card id
    const foes = scene ? [...new Set(scene.fights.map(AJ.fightLabel))] : [...new Set(m.rounds.flatMap(r => r.foes))].map(shown), walls = missionWalls(m).map(shown);
    const label = scene ? `Scene · ${scene.fights.length} foe${scene.fights.length > 1 ? 's' : ''} on the map` : missionLabel(m);
    return `<p>${esc(label)} · Foes Lv ${zoneLv(m.level, m.raid)}${won && !scene ? ` · Round ${won + 1} next` : ''}</p>
          <p class="mission-foes">${foes.map(esc).join(', ')}</p>
          ${m.tactics?.length ? `<p class="mission-tactics">Tactics: ${m.tactics.map(k => esc(D.MECHANICS[k].name)).join(', ')}</p>` : ''}
          ${walls.length ? `<p class="mission-tip">🛡️ ${walls.map(esc).join(', ')} shrug${walls.length > 1 ? '' : 's'} off physical hits. Bring Move Arms or other elements.</p>` : ''}`;
  };
  function missionBoard(universe, chapterNo, icon = 'npc_captain') {
    const b = MS && MS.board(universe);
    if (!b) return toast('No missions for this universe yet.');
    const keys = S.ws.keys, sum = MS.summary(keys, universe), th = MS.theme(universe);
    const ch = Math.max(1, Math.min(b.chapters.length, chapterNo || sum.chapter));
    const chapter = b.chapters[ch - 1], open = MS.chapterOpen(keys, b, ch);
    const row = m => {
      const st = MS.status(keys, m), won = MS.roundsWon(keys, m), done = st.state === 'done', locked = st.state === 'locked';
      return `<article class="mission-row ${st.state}${m.raid ? ' raid' : ''}" data-mission-row="${esc(m.id)}">
        <span class="mission-icon" aria-hidden="true">${done ? '✅' : locked ? '🔒' : m.raid ? '👑' : esc(th.emblem)}</span>
        <div><h3>${esc(m.title)}${m.raid ? ` <span class="tag mission-raid">${esc(th.raid)}</span>` : ''}${m.destiny ? ' <span class="tag">Destiny</span>' : ''}</h3>
          ${missionInfo(m, won)}
          ${m.place ? `<p class="mission-place">📍 ${esc(questArea(m))}${questRegion(m) ? ` · ${esc(questRegion(m))}` : ''}</p>` : ''}
          ${AR.placeOf(m.id) ? `<p class="mission-place">📍 Also in the world: ${esc(AR.placeOf(m.id).area)}${done ? '' : ` <button type="button" class="btn ghost mission-route" data-mission-route="${esc(m.id)}">Show the way</button>`}</p>` : ''}
          ${locked ? `<p class="mission-lock">${esc(st.why)}</p>` : ''}</div>
        ${m.place ? `<span class="tag mission-where">${done ? 'Cleared' : locked ? 'Later' : 'In the world'}</span>`
          : `<button type="button" class="btn ${done ? 'ghost' : 'primary'}" data-mission="${esc(m.id)}" ${locked ? 'disabled' : ''}>${done ? 'Replay' : won ? 'Resume' : 'Start'}</button>`}
      </article>`;
    };
    const [from, to, accent] = th.colors;
    modal(`<section class="mission-board" style="--mb-from:${from};--mb-to:${to};--mb-accent:${accent}">
      <header class="mission-head">${pxIcon(icon, 48)}<div><p class="mission-world">${esc(th.emblem)} ${esc(portalName(universe))}</p>
        <h2 id="mission-title" tabindex="-1">${esc(th.board)}</h2>
        <p class="mission-tagline">${esc(th.tagline)}</p><p class="mission-count">${sum.done} / ${sum.total} cleared · ${esc(th.captain)}</p></div></header>
      <nav class="mission-pager" aria-label="Chapters">
        <button type="button" class="btn ghost" id="mission-prev" ${ch > 1 ? '' : 'disabled'} aria-label="Previous chapter">‹</button>
        <b>${chapter.name ? `${esc(chapter.name)} <small>${ch} / ${b.chapters.length}</small>` : `${esc(th.chapter)} ${ch} of ${b.chapters.length}`}</b>${open ? '' : ' <span class="tag">Locked</span>'}
        <button type="button" class="btn ghost" id="mission-next" ${ch < b.chapters.length ? '' : 'disabled'} aria-label="Next chapter">›</button>
      </nav>
      ${chapter.intro ? `<p class="mission-arc">${chapter.game ? `<b>${esc(chapter.game)}.</b> ` : ''}${esc(chapter.intro)}</p>` : ''}
      <div class="mission-list">${chapter.missions.map(row).join('')}</div>
      <p class="muted small">${b.quests ? `Every ${esc(th.mission.toLowerCase())} is a place in ${esc(portalName(universe))}. Travel to where the 📍 says, defeat every foe there, and the road to the next opens. First clears pay gold and ${esc(portalName(universe))} Essence.` : `Clear every ${esc(th.mission.toLowerCase())} in a ${esc(th.chapter.toLowerCase())} to open the next. A ${esc(th.raid)} closes each ${esc(th.chapter.toLowerCase())}. First clears pay gold and ${esc(portalName(universe))} Essence.`}</p>
      <div class="row"><span class="spacer"></span><button type="button" class="btn" id="missions-close">Close</button></div></section>`, panel => {
      panel.classList.add('mission-board-modal');
      on('#missions-close', 'click', closeModal, panel);
      on('#mission-prev', 'click', () => missionBoard(universe, ch - 1, icon), panel);
      on('#mission-next', 'click', () => missionBoard(universe, ch + 1, icon), panel);
      on('[data-mission]', 'click', button => {
        const m = b.byId.get(button.dataset.mission);
        if (!m || MS.status(S.ws.keys, m).state === 'locked') return;
        if (!conscious().length) return toast('Your party is knocked out. Rest at an Inn first.');
        closeModal();
        preBattle(missionSpec(m, MS.roundsWon(S.ws.keys, m)));
      }, panel);
      on('[data-mission-route]', 'click', button => {
        const at = AR.placeOf(button.dataset.missionRoute);
        J.follow(S, `area:${at.mapId}|${at.key}`, VIEW ? VIEW.state() : S.world); save(); closeModal(); VIEW?.updateGoal();
        toast(`📍 Following: Bout Post in ${esc(at.area)}`);
      }, panel);
      panel.querySelector('#mission-title')?.focus({ preventScroll: true });
    });
  }
  // The run's format and duelist (chosen once when the run starts) ride on every floor's spec.
  const towerSpec = run => ({ type: 'universeTower', universe: run.universe, kind: run.kind, floor: run.floor, level: run.level, ri: 5, biome: P.byName.get(run.universe).biome,
    format: run.format || null, fighter: run.fighter || null });

  // ---------------- Abyss Tower & Crown Rifts ----------------
  const RIFT_FLOOR = 10;
  const abyssLevel = f => Math.max(1, Math.round(2 + f * 0.46));
  const gearLine = (t, a, p) => `🎖️ ${esc(t || '—')} · 🦾 ${esc(a || '—')} · 🧬 ${esc(p || '—')}`;
  function abyssMenu(close) {
    const f = Math.min(S.abyss, VS.abyss.length - 1), fl = VS.abyss[f];
    const top = S.abyss >= VS.abyss.length;
    modal(`<h2>🗼 Abyss Tower</h2>
      <p class="muted">Floors are guarded by fighters from the ANIME VS+ database, wearing the floor's gear. Clear a floor to climb and claim its gear. Defeat only sends you back down to the Guild.</p>
      ${top ? '<p><b>You have conquered the Abyss!</b></p>' : `
      <div class="panel" style="margin:10px 0"><h3>Floor ${fl.f} <span class="tag">Lv ${abyssLevel(fl.f)}</span>${fl.buff ? ` <span class="tag">Abyss buff ${fl.buff}</span>` : ''}</h3>
        <div class="small"><b>Guardians:</b> ${fl.en.slice(0, 3).map(esc).join(', ')}${fl.en.length > 3 ? ` <span class="muted">(3 of ${fl.en.length}, drawn at random)</span>` : ''}</div>
        <div class="small"><b>Their gear / your reward:</b> ${gearLine(fl.title, fl.arm, fl.pet)}</div></div>`}
      <div class="row" style="margin-top:12px"><span class="spacer"></span><button class="btn ghost" id="x">Back</button>${top ? '' : `<button class="btn primary" id="go">Climb floor ${fl.f}</button>`}</div>`, m => {
      on('#x', 'click', close, m);
      on('#go', 'click', () => { closeModal(); preBattle({ type: 'abyss', f: fl.f, ri: 4 }); }, m);
    });
  }
  function riftMenu(close) {
    const open = S.abyss >= RIFT_FLOOR;
    const lvl = partyAvgLevel();
    modal(`<h2>🌀 Crown Rifts</h2>
      <p class="muted">${open ? 'Each rift holds a universe boss with its own tactics, title, arm and summon. Beat one to claim its gear and its universe\'s legendary gear.' : `The rifts are sealed. Clear Abyss floor ${RIFT_FLOOR} first.`}</p>
      <div class="movelist" style="margin:0">${activeRiftBosses.map(({ boss: b, index: i }) => `<div class="mv" style="${open ? '' : 'opacity:.5'}"><div><b>${esc(riftBossName(b))}</b> ${uniTag(b.u)} ${S.rifts[b.n] ? '<span class="tag">✔ Cleared</span>' : ''}<div class="small muted">${b.tac.filter(k => D.MECHANICS[k]).map(k => D.MECHANICS[k].name).join(' · ')} · Lv ${riftLevel(b, lvl)}</div></div><span class="spacer"></span><button class="btn small" data-rift="${i}" ${open ? '' : 'disabled'}>Enter</button></div>`).join('')}</div>
      <div class="row" style="margin-top:12px"><span class="spacer"></span><button class="btn ghost" id="x">Back</button></div>`, m => {
      on('#x', 'click', close, m);
      on('[data-rift]', 'click', b => { closeModal(); preBattle({ type: 'rift', bi: +b.dataset.rift, ri: 5 }); }, m);
    });
  }
  function riftLevel(b, lvl) {
    const u = VS.universes.find(x => x.n === b.u);
    return Math.max(18, lvl || partyAvgLevel()) + (u && u.tier >= 9 ? 5 : 0);
  }

  // Overworld merchants from the adventure maps: 🏪 general, 🏯 outfitter, 🏥 healer, and the secret 🧙 wizard / 🕴️ black market.
  const HIRE_NAMES = ['Ryo Kagami', 'Mina Starling', 'Dax Ironvein', 'Suki Ember', 'Holt Graves', 'Nyx Vantablack', 'Tobi Reed', 'Kira Voss', 'Bram Thistle', 'Yuna Frost'];
  function openMerchant(type, ri, npc, exp) {
    const mult = regionMult(ri), lvl = partyAvgLevel();
    const close = () => { closeModal(); exp.updateHud(); };
    const wallet = () => `<span class="gold">${pxIcon('ui_coin', 16, 'vertical-align:-3px;')} <span data-wallet="gold">${fmt(S.gold)}</span></span> <span style="color:#9fe8ff;font-weight:800">${pxIcon('i_gem', 16, 'vertical-align:-3px;')} <span data-wallet="gems">${fmt(S.ws.gems)}</span></span>`;
    const intro = {
      general: '"Seeds that make you stronger, herbs for the road. Best prices this side of the Geostorm!"',
      outfitter: '"Every adventurer needs the right tools. Pickaxes for ore, rods for fishing, hammers for... walls that need hammering."',
      healer: '"Let me patch you up. Nobody walks out of my clinic hurting."',
      wizard: '"Ah, a seeker. I trade knowledge for gems — mined from the earth, as is proper."',
      black: '"You didn\'t see me. I didn\'t see you. Now — interested in something... rare?"',
    }[type];
    let goods = [];
    if (type === 'general') {
      goods = [
        { id: 'seed_atk', name: 'Power Seed', icon: 'i_seed_atk', desc: 'Permanently +12 ATK for one fighter.', gold: Math.round(220 * mult), pick: c => { c.bonus = c.bonus || {}; c.bonus.atk = (c.bonus.atk || 0) + 12; } },
        { id: 'seed_def', name: 'Guard Seed', icon: 'i_seed_def', desc: 'Permanently +12 DEF for one fighter.', gold: Math.round(220 * mult), pick: c => { c.bonus = c.bonus || {}; c.bonus.def = (c.bonus.def || 0) + 12; } },
        { id: 'seed_hp', name: 'Life Seed', icon: 'i_seed_hp', desc: 'Permanently +150 max HP for one fighter.', gold: Math.round(220 * mult), pick: c => { c.bonus = c.bonus || {}; c.bonus.hp = (c.bonus.hp || 0) + 150; } },
        { id: 'herb', name: ITEMS.herb.name, icon: ITEMS.herb.icon, desc: ITEMS.herb.desc, gold: ITEMS.herb.price, buy: () => grantItem('herb') },
        { id: 'tent', name: ITEMS.tent.name, icon: ITEMS.tent.icon, desc: ITEMS.tent.desc, gold: ITEMS.tent.price, buy: () => grantItem('tent') },
        { id: 'music', name: D.MUSIC.player.name, emoji: D.MUSIC.player.emoji, desc: D.MUSIC.player.desc, gold: D.MUSIC.player.price, owned: !!S.ws.tools.music, buy: () => { S.ws.tools.music = true; return `${D.MUSIC.player.name}. Open it from the Bag or ⚙ Options.`; } },
      ];
    } else if (type === 'outfitter') {
      goods = [
        // Tools come from AVData.TOOLS in unlock order: each unlocks at a higher party level and costs more.
        ...Object.entries(D.TOOLS).map(([id, t2]) => { const lockLv = E.toolLockLevel(id, toolLevel()); return { id, name: t2.name, icon: t2.icon, desc: t2.consumable ? `${t2.desc} You have ${S.ws.tools[id] || 0}.` : t2.desc, gold: E.toolPrice(id, mult), lockLv, repeat: !!t2.consumable, owned: !t2.consumable && !!S.ws.tools[id], buy: () => { if (t2.consumable) S.ws.tools[id] = (S.ws.tools[id] || 0) + 1; else S.ws.tools[id] = true; return t2.name; } }; }),
      ];
      const fieldWorth = fieldSaleValue();
      if (fieldWorth > 0) goods.push({ id: 'sellfield', name: 'Sell finds & materials', icon: 'i_fossil_ammonite', desc: `The outfitter buys every fossil, relic, pelt and material in your bag for ${fmt(fieldWorth)} gold.`, gold: 0, repeat: true, buy: () => { const g3 = fieldSaleValue(); S.field.mats = {}; S.gold += g3; goods.splice(goods.findIndex(x => x.id === 'sellfield'), 1); return `Sold everything for +${fmt(g3)} gold`; } });
    } else if (type === 'healer') {
      goods = [
        { id: 'heal', name: 'Full treatment', icon: 'o_heart', desc: 'Fully heal and revive the whole party.', gold: Math.round(40 * mult + lvl * 6), buy: () => { S.roster.forEach(c => { if (S.party.includes(c.id)) c.hp = null; }); return 'Full treatment'; } },
        { id: 'potion', name: ITEMS.potion.name, icon: ITEMS.potion.icon, desc: ITEMS.potion.desc, gold: ITEMS.potion.price, buy: () => grantItem('potion') },
        { id: 'orb', name: ITEMS.orb.name, icon: ITEMS.orb.icon, desc: ITEMS.orb.desc, gold: ITEMS.orb.price, buy: () => grantItem('orb') },
      ];
    } else if (type === 'wizard') {
      goods = [
        { id: 'tome', name: 'Tome of Experience', icon: 'o_xp', desc: `Every party member gains ${60 * lvl} XP.`, gems: 90, buy: () => { for (const c of partyChars()) { const r = E.gainXp(c, 60 * lvl); if (r.levels) c.hp = null; } return 'Tome of Experience'; } },
        { id: 'ult', name: 'Arcane Ultimate Move Arm', icon: 'i_tome', desc: 'A named Ultimate Move Arm (+3 levels). Stronger arms cost the same gems here.', gems: 160, buy: () => grantMoveArm(lvl + 3, 'ultimate') },
        { id: 'elixir', name: ITEMS.elixir.name, icon: ITEMS.elixir.icon, desc: ITEMS.elixir.desc, gems: 70, buy: () => grantItem('elixir') },
      ];
    } else if (type === 'black') {
      const free = HIRE_NAMES.filter(n => !S.roster.some(c => c.name === n));
      goods = [
        { id: 'hire', name: 'Mercenary Contract', icon: 'i_contract', desc: 'Hire a wandering fighter from another universe to join your roster.', gold: Math.round(600 * mult), buy: () => {
          const pool = VS.cards.filter(c => cardPlayable(c) && c.d !== 'BOSS' && c.d !== 'SKIN' && !DISABLED_UNIVERSES.has(c.u) && c.t <= 3 + ri && !S.roster.some(x => x.card === c.n));
          const card = E.pick(pool);
          const ch = E.charFromCard(card, { level: Math.max(1, lvl - 1), gear: { title: null, arm: null, pet: null } });
          ch.classTier = D.tierForLevel(ch.level); S.roster.push(ch); if (S.party.length < MAX_PARTY) S.party.push(ch.id);
          return `${ch.name} (${ch.cls}, ${ch.element}, ${D.universeName(ch.universe)})`;
        } },
        { id: 'rare_enh', name: 'Forbidden Enhancer Move Arm', icon: 'i_map', desc: 'A rare SOULCHAIN or GAMBLE enhancer you cannot find anywhere else.', gems: 200, buy: () => { const mv = E.generateEnhancer(E.pick(['SOULCHAIN', 'GAMBLE']), lvl, []); S.moveArms.push(moveArm(mv)); return `${mv.name} (${mv.type})`; } },
        { id: 'slots', name: '🎰 Slot Machine', icon: 'o_coins', desc: 'One pull. Anything can happen.', gold: Math.round(100 * mult), repeat: true, buy: () => {
          const r = Math.random();
          if (r < 0.02) return `JACKPOT! ${grantGold(Math.round(2000 * mult))} and ${grantGems(150)}`;
          if (r < 0.15) return `Winner! ${grantMoveArm(lvl + 1)}`;
          if (r < 0.35) return `Not bad: ${grantGems(Math.round(30 * mult))}`;
          if (r < 0.6) return `Small win: ${grantGold(Math.round(70 * mult))}`;
          return 'Nothing. The machine whirs smugly.';
        } },
      ];
    }
    // boombox skins this merchant sells (D.MUSIC.skins[].shop.at)
    for (const k of SKINS.filter(x => x.shop && x.shop.at === type)) {
      goods.push({ id: `skin_${k.id}`, name: `${k.name} boombox skin`, iconHtml: skinSwatch(k), desc: k.desc, gold: k.shop.gold, gems: k.shop.gems, owned: ownsSkin(k.id), buy: () => { grantSkin(k.id); return `${k.name} boombox skin. Pick it with 🎨 on the boombox.`; } });
    }
    const render = msg => modal(`<div class="shop-head">${pxIcon(npc.key, 48)}<div><h2>${esc(npc.name)}</h2><p class="muted">${intro}</p></div><span class="spacer"></span><div>${wallet()}</div></div>
      ${msg ? `<div class="panel" style="padding:8px 12px;margin-bottom:8px;border-color:var(--gold);background:#fff3b8;color:var(--ink)">${msg}</div>` : ''}
      <div class="movelist">${goods.map((g2, i) => { const price = g2.gems ? `${pxIcon('i_gem', 14, 'vertical-align:-2px;')} ${g2.gems}` : `${g2.gold}`; const can = g2.gems ? S.ws.gems >= g2.gems : S.gold >= g2.gold; return `<div class="mv">${g2.iconHtml || (g2.emoji ? `<span class="jb-ico">${g2.emoji}</span>` : pxIcon(g2.icon, 32))} <div><b>${esc(g2.name)}</b><div class="small muted">${esc(g2.desc)}</div></div><span class="spacer"></span>${g2.owned ? '<span class="tag">Owned</span>' : g2.lockLv ? `<span class="tag locked" title="Unlocks when a fighter reaches level ${g2.lockLv}">🔒 Lv ${g2.lockLv}<small>${g2.gold}g</small></span>` : g2.sold ? '<span class="tag">Sold out</span>' : `<button class="btn small" data-buy="${i}" ${can ? '' : 'disabled'}>${g2.id === 'sellfield' ? 'Sell all' : `${g2.pick ? 'Buy for…' : 'Buy'} ${price}`}</button>`}</div>`; }).join('')}</div>
      <div class="row" style="margin-top:12px"><span class="spacer"></span><button class="btn" id="x">Leave</button></div>`, m => {
      on('#x', 'click', close, m);
      on('[data-buy]', 'click', b => {
        const g2 = goods[+b.dataset.buy];
        if (!b.isConnected || !g2 || g2.owned || g2.lockLv || g2.sold || (g2.gems ? S.ws.gems < g2.gems : S.gold < g2.gold)) return;
        const pay = () => { if (g2.gems) S.ws.gems -= g2.gems; else S.gold -= g2.gold; AU.sfx('coin'); };
        if (g2.pick) {
          modal(`<h2>${esc(g2.name)}</h2><p class="muted">Who eats it?</p><div class="movelist">${S.roster.map(c => `<button class="btn mv" data-who="${c.id}" style="width:100%">${pxIcon(spriteForChar(c), 28)} <b>${esc(c.name)}</b> <span class="muted small">Lv ${c.level}</span></button>`).join('')}</div><div class="row" style="margin-top:10px"><span class="spacer"></span><button class="btn ghost" id="cancel">Cancel</button></div>`, m2 => {
            on('#cancel', 'click', () => render(), m2);
            on('[data-who]', 'click', bb => { const c = char(bb.dataset.who); pay(); g2.pick(c); save(); render(`${esc(c.name)} ate the ${esc(g2.name)}!`); }, m2);
          });
          return;
        }
        pay(); const got = g2.buy(); if (!g2.repeat && (['pickaxe', 'rod', 'hammer', 'music', 'shovel', 'axe', 'net'].includes(g2.id) || g2.id.startsWith('skin_'))) g2.owned = true;
        save(); render(`${g2.repeat ? '' : 'Purchased: '}${got}`);
      }, m);
    });
    render();
  }

  // ---------------- Codex ----------------
  function classProgression(cls) {
    return `<div class="class-progression">
      <section class="profile-stage"><div class="profile-stage-title"><span>LV ${D.SLOT_UNLOCK.basic}</span><h3>Starting elements</h3></div>
        <div class="profile-elements">${D.STARTER_ELEMENTS[cls].map(element => elTag(element)).join('')}</div></section>
      <section class="profile-stage"><div class="profile-stage-title"><span>LV ${D.SLOT_UNLOCK.enhancer}</span><h3>Choose an enhancer</h3></div>
        <div class="profile-elements">${allowedEnh(cls).map(type => `<span class="tag">${enhEm(type)} ${esc(D.ENHANCER_NAMES[type]?.[0] || type)}${masteredEnh(cls, type) ? ' ★' : ''}</span>`).join('')}</div></section>
      <section class="profile-stage"><div class="profile-stage-title"><span>LV ${D.SLOT_UNLOCK.special}</span><h3>Subclass paths</h3></div>
        <div class="profile-branches">${Object.entries(D.MOVE_TREES[cls]).map(([element, [name, paths]]) => `
          <article class="profile-branch" style="${elc(element)}" data-subclass="${element}" role="button" tabindex="0" aria-label="${esc(D.MENU_PANELS.subclass.view)}: ${esc(name)}">
            <div class="profile-branch-title">${pxIcon(D.SUBCLASS_SPRITES[cls][element], 42)}<div><h4>${EM.subclass(cls, element)} ${esc(name)}</h4>${elTag(element)}</div></div>
            <p class="profile-ultimate-label">LV ${D.SLOT_UNLOCK.ultimate} · ULTIMATE PATHS</p>
            <ul>${paths.map(([ultimate, speciality]) => `<li style="${elc(ultimate)}"><span title="${ultimate}">${EM.speciality(cls, element, ultimate, 30, ultimate)}</span> ${esc(speciality)}</li>`).join('')}</ul>
            <span class="profile-branch-more" aria-hidden="true">${esc(D.MENU_PANELS.subclass.view)} ▸</span>
          </article>`).join('')}</div></section>
      <section class="profile-stage"><div class="profile-stage-title"><span>LV ${D.RESOLVE_UNLOCK}</span><h3>Resolve and summon</h3></div>
        <p>Gain ${D.RESOLVE_STAMINA} ST with Resolve. Chick joins when your first active fighter reaches this level.</p></section>
      <section class="profile-stage"><div class="profile-stage-title"><span>LV ${P.PORTAL_LEVEL}</span><h3>Universe bosses</h3></div>
        <p>Go through Willowmere’s Old Arch, once it is open, and travel to a boss domain. Win to earn the universe trait.</p></section>
    </div>`;
  }


  /** Open a subclass page in a panel of its own (Party path badges, Codex). `after` reopens what the panel replaced. */
  function openSubclass(cls, element, opener, after) {
    const show = el => {
      menuPanel(`${subclassPage(cls, el)}<div class="studio-modal-footer"><button class="btn primary" id="close-subclass">${esc(D.MENU_PANELS.details.close)}</button></div>`, opener, '#close-subclass');
      $modal.querySelector('.modal').classList.add('studio-guide-modal');
      on('#close-subclass', 'click', () => { closeModal(); if (after) after(); }, $modal);
      $modal.querySelectorAll('[data-subclass]').forEach(tab => tab.addEventListener('click', () => show(tab.dataset.subclass)));
    };
    show(element);
  }
  /** A premade hero who is one of the recruits, on their full sheet: who they are, stats, class, trait, kind and moves. */
  function recruitPage(id, ch, sprite) {
    const T = D.MENU_PANELS.premade, W = D.MENU_PANELS.premadeRecruits, def = D.RECRUITS[id], world = premadeWorld(def.ranger ? D.PREMADES.unbound.key : def.world), trait = traitOf(ch.testTrait), kind = recruitKind(def), stats = E.charStats(ch);
    const stage = (title, body) => `<section class="profile-stage"><div class="profile-stage-title"><h3>${esc(title)}</h3></div>${body}</section>`;
    const when = slot => `<small>${esc(T.slots[slot])} · ${esc(T.level.replace('{n}', D.SLOT_UNLOCK[slot]))} · ${esc(T.cost.replace('{n}', COST[slot]))}</small>`;
    const moves = ['basic', 'special', 'ultimate', 'enhancer'].map(slot => [slot, ch.moves.find(m => m.id === ch.equipped[slot])]).filter(([, m]) => m).map(([slot, m]) => {
      if (slot === 'enhancer') { const en = ENHANCERS[m.type]; return en ? `<article class="spec-card enh">${enhEm(m.type, 44)}<div>${when(slot)}<h4>${esc(m.name)}</h4><span class="tag">${esc(en.tag)}</span><p>${esc(D.enhancerWords(m.type, en.ap(1)))}</p></div></article>` : ''; }
      const el = ELEMENTS[m.element] ? m.element : 'PHYSICAL';
      return `<article class="spec-card" style="${elc(el)}">${elEm(el, 44)}<div>${when(slot)}<h4>${esc(m.name)}</h4>${elTag(el)}${elRule(el)}</div></article>`; });
    return `<div class="subclass-page premade-page" style="${elc(ch.element)}">
      <header class="subclass-head">${clsEm(ch.cls, 88)}<div><small>${esc(W.kicker.replace('{world}', world.name).replace('{level}', ch.level))}</small><h2>${esc(ch.name)}</h2><span class="premade-page-tags">${clsTag(ch.cls)}${elTag(ch.element)}</span></div>${pxIcon(sprite, 72)}</header>
      <div class="premade-stats">${Object.entries(T.stats).map(([key, label]) => `<span><small>${esc(label)}</small><b>${fmt(stats[key])}</b></span>`).join('')}</div>
      ${stage(W.about, `<p>${esc(def.blurb)}</p>`)}
      ${stage(T.cls, `<p class="subclass-move">${clsEm(ch.cls)} <b>${esc(className(ch.cls))}</b></p><p>${esc(CLASSES[ch.cls].desc)}</p>`)}
      ${stage(W.trait, `<p class="subclass-move">${EM.ability('trait')} <b>${esc(trait?.name || world.name)}</b></p><p>${esc(trait?.desc || T.noTrait)}</p>`)}
      ${kind ? stage(W.kind, `<p class="subclass-move"><b>${esc(kind.name)}</b></p><p>${esc(kind.text)}</p>`) : ''}
      ${stage(T.moves, `<div class="spec-cards">${moves.join('')}</div>`)}
    </div>`;
  }
  /** A premade fighter's full sheet: class crest and sprite, stats, class perk, universe trait, moves and affinities. */
  function premadePage(c, sprite, stats, trait) {
    const T = D.MENU_PANELS.premade, element = E.cardElement(c);
    const stage = (title, body) => `<section class="profile-stage"><div class="profile-stage-title"><h3>${esc(title)}</h3></div>${body}</section>`;
    const when = slot => `<small>${esc(T.slots[slot])} · ${esc(T.level.replace('{n}', D.SLOT_UNLOCK[slot]))} · ${esc(T.cost.replace('{n}', COST[slot]))}</small>`;
    const moves = c.m.map((m, i) => { const slot = ['basic', 'special', 'ultimate'][i] || 'basic', el = ELEMENTS[m[2]] ? m[2] : 'PHYSICAL';
      return `<article class="spec-card" style="${elc(el)}">${elEm(el, 44)}<div>${when(slot)}<h4>${esc(m[0])}</h4>${elTag(el)}${elRule(el)}</div></article>`; });
    const en = ENHANCERS[c.e[1]];
    if (en) moves.push(`<article class="spec-card enh">${enhEm(c.e[1], 44)}<div>${when('enhancer')}<h4>${esc(c.e[0])}</h4><span class="tag">${esc(en.tag)}</span><p>${esc(D.enhancerWords(c.e[1], en.ap(1)))}</p></div></article>`);
    const affinities = T.aff.map(([key, label]) => [label, (c[key] || []).filter(e => ELEMENTS[e])]).filter(([, list]) => list.length)
      .map(([label, list]) => `<div class="premade-aff"><b>${esc(label)}</b><span>${list.map(elTag).join('')}</span></div>`).join('');
    return `<div class="subclass-page premade-page" style="${elc(element)}">
      <header class="subclass-head">${clsEm(c.c, 88)}<div><small>${esc(T.kicker.replace('{tier}', c.t).replace('{universe}', D.universeName(c.u)))}</small><h2>${esc(cardName(c))}</h2><span class="premade-page-tags">${clsTag(c.c)}${elTag(element)}</span></div>${pxIcon(sprite, 72)}</header>
      <div class="premade-stats">${Object.entries(T.stats).map(([key, label]) => `<span><small>${esc(label)}</small><b>${fmt(stats[key])}</b></span>`).join('')}</div>
      ${stage(T.cls, `<p class="subclass-move">${clsEm(c.c)} <b>${esc(className(c.c))}</b></p><p>${esc(CLASSES[c.c].desc)}</p>`)}
      ${stage(T.trait, `<p class="subclass-move">${EM.ability('trait')} <b>${esc(trait?.name || D.universeName(c.u))}</b></p><p>${esc(trait?.desc || T.noTrait)}</p>`)}
      ${stage(T.moves, `<div class="spec-cards">${moves.join('')}</div>`)}
      ${affinities ? stage(T.affinities, affinities) : ''}
    </div>`;
  }

  /** One subclass on its own page: its crest, sprite and Special move, then the three specialities it leads to. */
  function subclassPage(cls, element) {
    const T = D.MENU_PANELS.subclass, tree = D.MOVE_TREES[cls], [name, paths] = tree[element], sprite = D.SUBCLASS_SPRITES[cls]?.[element];
    const moveName = (slot, el) => D.CLASS_MOVE_NAMES[cls]?.[slot]?.[el];
    const stage = (level, title, body) => `<section class="profile-stage"><div class="profile-stage-title"><span>LV ${level}</span><h3>${esc(title)}</h3></div>${body}</section>`;
    return `<div class="subclass-page" style="${elc(element)}">
      <nav class="subclass-tabs" aria-label="${esc(T.tabs)}">${Object.entries(tree).map(([el, [n]]) => `<button type="button" class="subclass-tab${el === element ? ' sel' : ''}" data-subclass="${el}" aria-pressed="${el === element}">${EM.subclass(cls, el, 30)}<span>${esc(n)}</span></button>`).join('')}</nav>
      <header class="subclass-head">${EM.subclass(cls, element, 88, name)}
        <div><small>${esc(T.kicker.replace('{cls}', className(cls)))}</small><h2>${esc(name)}</h2>${elTag(element)}</div>${sprite ? pxIcon(sprite, 72) : ''}</header>
      <p class="path-title boxed">${pathTitleLine(PT.titleFor(cls, element))}</p>
      ${stage(D.SLOT_UNLOCK.special, T.special, `<p class="subclass-move">${elEm(element)} <b>${esc(moveName('special', element) || name)}</b></p>${elRule(element)}`)}
      ${stage(D.SLOT_UNLOCK.ultimate, T.specialities, `<div class="spec-cards">${paths.map(([ultimate, speciality]) => {
        const look = sprite && window.AVLpc?.specialityKey(sprite, ultimate);
        return `<article class="spec-card" style="${elc(ultimate)}">${EM.speciality(cls, element, ultimate, 72, speciality)}
          <div><h4>${esc(speciality)}${ultimate === element ? ` <span class="spec-pure">${esc(T.pure)}</span>` : ''}</h4>${elTag(ultimate)}
            ${moveName('ultimate', ultimate) ? `<p class="subclass-move"><small>${esc(T.ultimate)}</small> <b>${esc(moveName('ultimate', ultimate))}</b></p>` : ''}${elRule(ultimate)}<p class="path-title">${pathTitleLine(PT.titleFor(cls, element, ultimate))}</p></div>${look ? pxIcon(look, 48) : ''}</article>`;
      }).join('')}</div>`)}
    </div>`;
  }

  // ---------------- Guides ----------------
  // Visual cheat sheets built from data (D.COST, D.FOCUS_*, D.BLITZ_MAX, D.RESOLVE_*, D.ENGAGEMENT, CLASSES, ELEMENTS,
  // ENHANCERS, traits). Godot: one Control scene per tab, filled from the same tables.
  const gPill = (t, tone = '') => `<span class="bg-pill ${tone}">${EM.marks(t)}</span>`;
  // GUIDE_FOLD: list tabs (Vs Guide, Codex) render cards as tap-to-expand rows; diagrams (Battle, Engage) stay open.
  let GUIDE_FOLD = false;
  const gCard = (icon, name, when, pills, desc = '') => {
    const pillHtml = pills.filter(Boolean).join('');
    if (!GUIDE_FOLD) return `<div class="bg-card"><div class="bg-ico">${icon}</div><div class="bg-body"><div class="bg-name">${name} ${when ? `<small>${when}</small>` : ''}</div>${desc ? `<div class="bg-desc">${desc}</div>` : ''}<div class="bg-pills">${pillHtml}</div></div></div>`;
    const plainName = String(name).replace(/<button type="button" class="scan-key"[^>]*>(.*?)<\/button>/g, '$1');  // the row toggles; links live in the body
    return `<div class="bg-card fold"><div class="fold-head" role="button" tabindex="0" aria-expanded="false"><span class="bg-ico">${icon}</span><span class="bg-name">${plainName} ${when ? `<small>${when}</small>` : ''}</span><i class="fold-arrow" aria-hidden="true">▸</i></div><div class="fold-body" hidden>${desc ? `<div class="bg-desc">${desc}</div>` : ''}${pillHtml ? `<div class="bg-pills">${pillHtml}</div>` : ''}</div></div>`;
  };
  const gKeep = html => `<div class="gd-keep">${html}</div>`;  // a group the pager never splits
  const gSec = (title, body) => `<div class="bg-sec"><h3>${title}</h3>${body}</div>`;

  function battleGuideBody() {
    const chip = ([i, n, c]) => `<span><em>${i}</em>${n}<b>${c}</b></span>`;
    const attacks = [[EM.mark('basic'), 'Basic', COST.basic], [EM.mark('special'), 'Special', COST.special], [EM.mark('ultimate'), 'Ultimate', COST.ultimate]];
    const support = [[EM.mark('enhancer'), 'Enhancer', COST.enhancer], [EM.mark('block'), 'Block', COST.block]];
    const roll = Array.from({ length: 20 }, (_, i) => { const n = i + 1; const k = n === 1 ? 'miss' : n <= 6 ? 'low' : n <= 15 ? 'mid' : n <= 19 ? 'high' : 'crit'; return `<i class="d-${k}">${[1, 6, 15, 20].includes(n) ? n : ''}</i>`; }).join('');
    return `<div class="bguide">
      ${gSec('👋 In short', gKeep(`<ul class="bg-short">${D.GUIDE_BATTLE_SHORT.map(t => `<li>${esc(t)}</li>`).join('')}</ul>`))}
      ${gSec(`⚡ Stamina · ${D.MAX_STAMINA} each`, gKeep(`
        <div class="bg-st"><span class="z-focus" style="width:${D.FOCUS_THRESHOLD}%">🌀</span><span class="z-blitz" style="width:${D.BLITZ_MAX - D.FOCUS_THRESHOLD}%">💢 blitz zone</span><span class="z-ok"></span></div>
        <div class="bg-st-ticks"><b style="left:${D.FOCUS_THRESHOLD}%">${D.FOCUS_THRESHOLD}</b><b style="left:${D.BLITZ_MAX}%">${D.BLITZ_MAX}</b><b style="left:100%">${D.MAX_STAMINA}</b></div>
        <div class="bg-costcols"><div><h4>Attacks</h4><div class="bg-costs">${attacks.map(chip).join('')}</div></div><div><h4>Support</h4><div class="bg-costs">${support.map(chip).join('')}</div></div></div>`))}
      ${gSec('🔁 When stamina runs out', `
        ${gCard(EM.ability('focus', 34), tipName('focus', 'Focus'), `auto when no move is usable`, [gPill(`ST → ${D.FOCUS_RECOVERY}`, 'up'), gPill('+❤️ heal', 'up'), gPill('+⚔️ +🛡️', 'up'), gPill('✴️ some traits fire', 'info'), gPill('✖ lose turn', 'down')])}
        ${gCard(EM.ability('blitz', 34), tipName('blitz', 'Blitz'), `ST ≤ ${D.BLITZ_MAX} · Lv ${D.RESOLVE_UNLOCK} · after 1st Focus`, [gPill('ST → 0, Focus now'), gPill('++⚔️ ++🛡️', 'up'), gPill('ends turn · next turn kept', 'up'), gPill('✖ no heal', 'down'), gPill('✖ trait Focus effects', 'down'), gPill('🥷 Assassin: any ST, from turn 1', 'info')])}
        ${gCard(EM.ability('resolve', 34), tipName('resolve', 'Resolve'), `once · Lv ${D.RESOLVE_UNLOCK} · after a Focus`, [gPill(`+${D.RESOLVE_STAMINA} ST (past ${D.MAX_STAMINA})`, 'up'), gPill('+❤️', 'up'), gPill('+⚔️', 'up'), gPill('−🛡️', 'down'), gPill('✴️ some traits fire', 'info'), gPill('🧬 summon unlocks', 'info')])}
        ${gCard(EM.mark('block', 34), tipName('block', 'Block'), `${COST.block} ST`, [gPill('🛡️ ×2 till your next turn', 'up'), gPill('Tank ×3', 'info')])}`)}
      ${gSec('🎲 Every hit rolls a d20', gKeep(`
        <div class="bg-d20">${roll}</div>
        <div class="bg-legend"><span class="d-miss">miss</span><span class="d-low">×0.7</span><span class="d-mid">×1</span><span class="d-high">×1.2</span><span class="d-crit">CRIT ×2.5</span></div>
        <div class="bg-pills"><button class="bg-pill link" data-guide="engage">⚖️ Engagement (ATK ÷ DEF) scales every hit ▸</button>${gPill('💨 faster = more hits, more dodges', 'info')}</div>`))}
      ${gSec('🧪 Matchups &amp; protections', gKeep(`
        <div class="bg-pills">${gPill('Weak ×1.6', 'up')}${gPill('Resist ×0.45', 'down')}${gPill('Some bosses absorb', 'info')}</div>
        <div class="bg-pills">${gPill('💠 Barrier: hit → 0')}${gPill('🔄 Parry: 25% bounces back')}${gPill('🌐 Shield: soaks damage')}</div>
        <p class="bg-foot">Each element has its own effect, and some pierce protections ▸ <b>Vs Guide › Element</b></p>`))}
    </div>`;
  }

  function engagementBody() {
    const EG = D.ENGAGEMENT, bands = EG.bands, curve = EG.curve;
    const xMax = curve[curve.length - 1][0], yMax = Math.ceil(curve[curve.length - 1][1] * 2) / 2;
    const W = 320, H = 170, L = 30, R = 8, T = 10, Bm = 26;
    const X = r => L + (W - L - R) * Math.min(r, xMax) / xMax, Y = m => T + (H - T - Bm) * (1 - m / yMax);
    const mul = r => E.engagementMult(r * 100, 100);
    const f2 = v => `×${v.toFixed(2).replace(/0$/, '')}`;
    const zone = (b, i) => { const x0 = X(b.from), x1 = X(bands[i + 1] ? bands[i + 1].from : xMax); return `<rect class="eg-z eg-z-${b.key.toLowerCase()}" x="${x0}" y="${T}" width="${Math.max(0, x1 - x0)}" height="${H - T - Bm}"/>`; };
    const pts = [[0, curve[0][1]], ...curve, [xMax, curve[curve.length - 1][1]]].map(([r, m]) => `${X(r).toFixed(1)},${Y(m).toFixed(1)}`).join(' ');
    const xt = [[0.5, '½'], [1, '1'], [2, '2'], [3, '3']].filter(([r]) => r <= xMax).map(([r, l]) => `<line class="eg-grid" x1="${X(r)}" x2="${X(r)}" y1="${T}" y2="${H - Bm}"/><text class="eg-tick" x="${X(r)}" y="${H - Bm + 13}" text-anchor="middle">${l}×</text>`).join('');
    const yt = [0.5, 1, 1.5, 2].filter(m => m <= yMax).map(m => `<line class="eg-grid" x1="${L}" x2="${W - R}" y1="${Y(m)}" y2="${Y(m)}"/><text class="eg-tick" x="${L - 4}" y="${Y(m) + 4}" text-anchor="end">×${m}</text>`).join('');
    const dot = (r, lbl) => `<circle class="eg-dot" cx="${X(r)}" cy="${Y(mul(r))}" r="4.5"/><text class="eg-dotlbl" x="${X(r) + 6}" y="${Y(mul(r)) - 7}">${lbl} ${f2(mul(r))}</text>`;
    const svg = `<svg class="eg-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Engagement curve: damage multiplier rises with your ATK divided by their DEF">
      ${bands.map(zone).join('')}${xt}${yt}<polyline class="eg-line" points="${pts}"/>${dot(0.5, '½')}${dot(1, 'even')}${dot(2, '2×')}
      <text class="eg-axis" x="${(L + W - R) / 2}" y="${H - 2}" text-anchor="middle">your ATK ÷ their DEF</text></svg>`;
    const rows = [...bands].reverse().map((b, ri) => {
      const i = bands.indexOf(b), lo = b.from, hi = bands[i + 1] ? bands[i + 1].from : null;
      const sample = hi === null ? Math.max(lo * 1.15, lo + 0.3) : (lo + hi) / 2 || hi / 2, atkW = Math.round(100 * sample / (sample + 1));
      const cond = hi === null ? `ATK ≥ ${lo}× DEF` : lo === 0 ? `ATK < ${hi === 0.5 ? '½' : hi}× DEF` : `${lo === 0.5 ? '½' : lo}–${hi}× DEF`;
      const range = hi === null ? `${f2(mul(lo))} → ${f2(mul(xMax))} max` : `${f2(mul(lo))} → ${f2(mul(hi))}`;
      return `<div class="eg-row eg-${b.key.toLowerCase()}"><div class="eg-head"><span class="eg-name">${EM.engagement(b.key) || b.emoji} ${b.name}</span><small>${cond}</small></div>
        <div class="eg-tug"><i class="eg-atk" style="width:${atkW}%">${EM.mark('atk')}</i><i class="eg-def">${EM.mark('def')}</i></div><div class="eg-mult">${range}</div></div>`;
    }).join('');
    const ex = (a, d) => f2(E.engagementMult(a, d));
    return `<div class="bguide">
      ${gSec('🧮 Damage = move AP × engagement', gKeep(`
        <div class="eg-formula"><span class="up">💥 move AP</span><b>×</b><span class="info">⚖️ engagement</span><b>×</b><span>🎲 d20</span><b>=</b><span class="down">💢 damage</span></div>
        <div class="bg-pills">${gPill('Engagement = your ⚔️ ATK ÷ their 🛡️ DEF', 'info')}${gPill(`then affinity, protections · min ${D.MIN_DAMAGE}`)}</div>`))}
      ${gSec('📈 The engagement curve', gKeep(`${svg}<p class="bg-foot" style="margin-top:4px">Every point of ATK or DEF moves you along the line. It flattens past ${xMax}×.</p>`))}
      ${gSec('⚖️ Bands on the curve', rows)}
      ${gSec('🎯 Every point counts', `
        <div class="eg-ex"><span>${EM.marks('⚔️ 200 vs 🛡️ 200')}</span><b>${ex(200, 200)}</b></div>
        <div class="eg-ex"><span>🌀 Focus +40 ATK → 240 vs 200</span><b class="up">${ex(240, 200)}</b></div>
        <div class="eg-ex"><span>${EM.mark('block')} Foe Blocks → 200 vs 400</span><b class="down">${ex(200, 400)}</b></div>
        <div class="bg-pills">${gPill('Raise ⚔️: Focus · Blitz · Resolve · ATK enhancers', 'up')}${gPill('Cut their 🛡️: debuff enhancers', 'up')}${gPill('Your 🛡️ shrinks their engagement', 'info')}</div>
        <p class="bg-foot">Attack buttons show your engagement against the targeted foe.</p>`)}
    </div>`;
  }

  const VS_TABS = [['start', 'Overview'], ['cls', 'Class'], ['el', 'Element'], ['enh', 'Enhancer'], ['focus', 'Focus'], ['uni', 'Trait'], ['summon', 'Summons'], ['style', 'Style']];
  // Trait hooks shown as "fires on" pills (hook names from js/traits.js).
  const TRAIT_HOOK_PILLS = [['battleStart', '🏁 battle start'], ['turnStart', '⏱️ every turn'], ['focus', '🌀 Focus'], ['oppFocus', '👀 foe Focus'], ['blitz', '💢 Blitz'], ['block', '🛡️ Block'], ['resolve', '⚡ Resolve'], ['summon', '🧬 Summon'], ['afterHit', '🎯 on hit'], ['dmgIn', '🛡️ when hit'], ['substitute', '🪵 when hit'], ['death', '💀 on KO']];
  function vsGuideBody(sub = 'start', summonQuery = '') {
    const mult = (icon, v) => gPill(`${icon} ×${v}`, v > 1 ? 'up' : v < 1 ? 'down' : '');
    const starters = k => Object.keys(CLASSES).filter(c => allowedEnh(c).includes(k));
    let intro = '', cards = '';
    if (sub === 'start') {
      intro = 'Two ways to start. Every choice below has its own tab.';
      const step = (n, icon, name, tab, pills, desc) => gCard(icon, name, `step ${n}`, [...pills, tab ? `<button class="bg-pill link" data-vs="${tab}">Open ▸</button>` : ''], desc);
      const slot = k => `${EM.mark(k)} ${D.SLOT_LABEL[k] || k} Lv ${D.SLOT_UNLOCK[k]}`;
      cards = gSec('🛠️ Create your Vs Fighter', [
        step(1, '🎨', 'Look', '', [gPill('class sprite'), gPill('custom sprite builder', 'info')], 'Use your class sprite, or build your own in the sprite builder. You can change it later in Party.'),
        step(2, '🥊', 'Class', 'cls', [gPill('stats'), gPill('perk'), gPill('6 starting elements', 'info'), gPill(`enhancer pick Lv ${D.SLOT_UNLOCK.enhancer}`, 'info')], 'Sets your HP, ATK, DEF and speed, plus a battle perk.'),
        step(3, '🔥', 'Element', 'el', [gPill('six options per class')], 'Sets the element of your starting Basic attack.'),
        step(4, '✴️', 'Unbound', 'uni', [gPill(`free Basic above ${D.UNBOUND.staminaThreshold} ST`, 'up')], `Learn your first boss trait by defeating a universe's Lv ${P.BOSS_LEVEL} boss from level ${P.PORTAL_LEVEL}. Free Boggrin from Gorran and take him to the Old Arch to open the way there.`),
        gCard('⚖️', 'Combat style', 'later, in Party', [gPill('looks only', 'info'), '<button class="bg-pill link" data-vs="style">Open ▸</button>'], 'Starts from your class and weapon. Change how elements leave your weapon, plus your finisher and aura, any time from Party → Style.'),
      ].join('')) + gSec('🃏 Or pick a premade', premadeFromRecruits() ? gCard('📚', 'Premade heroes', '', [gPill('fixed class, element & moves'), gPill('their world’s trait', 'info')], D.GUIDE_START.premadeRecruits) : gCard('📚', 'Premade roster', '', [gPill('fixed class, element & moves'), gPill('universe trait', 'info')], 'Browse a universe and choose a fighter. Their class, element, moves and trait are already set.'))
        + gSec('🔓 Unlocks by level', `<div class="bg-pills">${gPill(slot('basic'), 'info')}${gPill(`${slot('enhancer')} · pick 1 of 2`, 'info')}${gPill(`${slot('special')} · subclass`, 'info')}${gPill(`💢 Blitz · ⚡ Resolve · 🧬 summons Lv ${D.RESOLVE_UNLOCK}`, 'info')}${gPill(`${slot('ultimate')} · speciality`, 'info')}${gPill(`🌀 universe bosses Lv ${P.PORTAL_LEVEL}`, 'info')}${gPill(`✴️ attune traits Lv ${P.EQUIP_LEVEL}`, 'info')}</div>`);
    } else if (sub === 'cls') {
      intro = 'Your class sets your stats, battle perk, starting elements, and level 2 enhancer choices.';
      cards = Object.entries(CLASSES).map(([k, c]) => gCard(clsEm(k, 34), tipName(`class:${k}`, k[0] + k.slice(1).toLowerCase()), esc(CLASS_PREVIEW[k] || ''), [mult('❤️', c.hp), mult('⚔️', c.atk), mult('🛡️', c.def), gPill(`💨 ${c.spd}`, c.spd > 50 ? 'up' : c.spd < 50 ? 'down' : ''), gPill(`🔮 ${allowedEnh(k).map(e => `${enhEm(e)} ${tipName(`enh:${e}`, e)}`).join(' · ')}`, 'info')], scanRich(c.desc))).join('');
    } else if (sub === 'el') {
      intro = 'Your class offers six starting elements; the one you pick sets your Basic attack. Every hit carries its effect. Hitting a weakness deals ×1.6 damage. A resistance takes only ×0.45.';
      const elStarters = k => Object.keys(CLASSES).filter(c => (D.STARTER_ELEMENTS[c] || []).includes(k));
      cards = [...D.PLAYABLE_ELEMENTS, 'DRACONIC'].map(k => { const e = ELEMENTS[k]; return gCard(elEm(k, 34), tipName(`element:${k}`, k[0] + k.slice(1).toLowerCase()), '', [e.weak.length ? gPill(`weak to ${e.weak.map(w => tipName(`element:${w}`, ELEMENTS[w].emoji)).join('')}`, 'down') : '', e.resist.length ? gPill(`resists ${e.resist.map(w => tipName(`element:${w}`, ELEMENTS[w].emoji)).join('')}`, 'up') : '', k === 'DRACONIC' ? gPill('🐲 Ultimate only · signature cards & Dojo', 'info') : elStarters(k).length ? gPill(`start: ${elStarters(k).map(c => tipName(`class:${c}`, CLASSES[c].emoji)).join('')}`, 'info') : gPill('learn later', 'info')].filter(Boolean), scanRich(e.desc)); }).join('');
    } else if (sub === 'focus') {
      // Worked numbers come from D.FOCUS_RULES / D.RESOLVE_RULES, the same values the engine uses.
      const FR = D.FOCUS_RULES, RR = D.RESOLVE_RULES, pct = v => `${Math.round(v * 100)}%`;
      const ex = (hp, tier) => { const f = Math.max(FR.fortitudeMin, Math.round(hp * FR.fortitudeShare)); return { f, st: Math.round(f * tier / FR.tierDiv) }; };
      const lo = ex(1200, 3), hi = ex(4000, 3);
      intro = `Focus, Blitz and Resolve all grow with your max HP. Your <b>fortitude</b> is ${pct(FR.fortitudeShare)} of your max HP (at least ${FR.fortitudeMin}), so anything that raises max HP (Nature, Life, Creation, gear) makes every recovery stronger, however hurt you are.`;
      cards = gSec('❤️ Max HP powers your recovery', [
        gCard(EM.ability('focus', 34), tipName('focus', 'Focus'), `auto when no move is usable`, [gPill(`ST → ${D.FOCUS_RECOVERY}`, 'up'), gPill('❤️ heal = fortitude', 'up'), gPill(`⚔️🛡️ + fortitude × tier ÷ ${FR.tierDiv}`, 'up'), gPill(`+ ${pct(FR.statShare)} of ATK / DEF`, 'up'), gPill('✖ lose the turn', 'down')],
          `Focus heals your fortitude and raises ATK and DEF by fortitude × tier ÷ ${FR.tierDiv} plus ${pct(FR.statShare)} of each stat. Example at tier 3: with ${fmt(1200)} max HP you heal ${lo.f} and gain about +${lo.st} ATK/DEF; with ${fmt(4000)} max HP you heal ${hi.f} and gain about +${hi.st}. Your trait's Focus effect fires too.`),
        gCard(EM.ability('blitz', 34), tipName('blitz', 'Blitz'), `ST ≤ ${D.BLITZ_MAX} · after your first Focus`, [gPill('ST → 0, Focus now'), gPill('⚔️🛡️ same max-HP gain', 'up'), gPill('+ (Speed + ST spent + tier) ÷ 2', 'up'), gPill('ends turn · next turn kept', 'up'), gPill('✖ no heal', 'down')],
          'A Blitz pours your stamina into an instant Focus. You keep the same max-HP-based ATK/DEF gain and add a speed bonus from Speed, the stamina you spent and your tier, but there is no heal. Most traits skip their Focus effect on a Blitz; traits marked 💢 Blitz compatible keep it. Assassins add their Speed again and gain a Sneak Attack.'),
        gCard(EM.ability('resolve', 34), tipName('resolve', 'Resolve'), `once · Lv ${D.RESOLVE_UNLOCK} · after a Focus`, [gPill(`❤️ heal ${pct(RR.healMin)}–${pct(RR.healMax)} of max HP`, 'up'), gPill(`+ ½ × ${D.RESOLVE_STAMINA} × tier`, 'up'), gPill(`⚔️ +${pct(RR.atkBase)} … +${pct(RR.atkBase + RR.atkMissing)} (more when hurt)`, 'up'), gPill(`🛡️ −${pct(RR.defLoss)}`, 'down'), gPill(`+${D.RESOLVE_STAMINA} ST`, 'up')],
          `Resolve heals ${pct(RR.healMin)}–${pct(RR.healMax)} of your max HP plus ½ × ${D.RESOLVE_STAMINA} × tier, so it is a big comeback even at low health. ATK rises ${pct(RR.atkBase)} plus up to ${pct(RR.atkMissing)} more the more HP you are missing (about +${pct(RR.atkBase + RR.atkMissing / 2)} at half health), DEF drops ${pct(RR.defLoss)}, and your summon unlocks.`),
      ].join(''));
    } else if (sub === 'enh') {
      intro = `Enhancers cost ${COST.enhancer} ST and buff you or an ally, or weaken a foe. At Lv ${D.SLOT_UNLOCK.enhancer} you pick one of your class's two. Use one ${D.ENHANCER_MASTERY} times with a class to master it, and every future fighter of that class can pick it (★).`;
      cards = Object.entries(ENHANCERS).map(([k, e]) => { const who = starters(k); return gCard(enhEm(k, 34), tipName(`enh:${k}`, e.tag), '', [gPill(e.target === 'all' ? '🎯 any fighter' : e.target === 'any' ? '🎯 foe / ally' : e.target === 'enemy' ? '🎯 foe' : e.target === 'ally' ? '🤝 you / ally' : '🙋 self', ['enemy', 'any'].includes(e.target) ? 'down' : 'up'), who.length ? gPill(`Lv ${D.SLOT_UNLOCK.enhancer} pick: ${who.map(c => tipName(`class:${c}`, CLASSES[c].emoji)).join('')}`, 'info') : gPill('learn on the road', 'info')], scanRich(e.desc)); }).join('');
    } else if (sub === 'uni') {
      intro = `Created fighters start Unbound. Free Boggrin from Bandit King Gorran and take him to Willowmere’s Old Arch to open the way to the universes. From level ${P.PORTAL_LEVEL} their bosses can teach you traits.`;
      cards = gSec('🌀 Earning traits', [
        gCard('✴️', 'Unbound', 'every created fighter', [gPill(`free Basic above ${D.UNBOUND.staminaThreshold} ST`, 'up')], 'Equip Unbound in Gear whenever you want to use its effect.'),
        gCard('🌀', 'Universe Rift', 'The Bastion · after Gorran', [gPill(`${P.MODES.tale.name}s from Lv ${P.MODES.tale.level}`, 'info'), gPill(`${P.MODES.dungeon.name}s after a Tale`, 'info'), gPill('floors scale with your level', 'up'), gPill('rewards grow each floor', 'up')], 'Each universe has a boss and floors of its own fighters. Floors pay Essence for that universe.'),
        gCard('👑', 'Defeat the boss', `Lv ${P.BOSS_LEVEL}`, [gPill('unlocks its trait', 'up'), gPill('first trait equips at once', 'up')], 'Created fighters learn and equip their first boss trait immediately.'),
        gCard('💎', 'Attune', `Lv ${P.EQUIP_LEVEL}`, [gPill(`${P.ESSENCE_COST} Essence`, 'info'), gPill('any unlocked trait', 'up')], 'Spend matching Essence to equip another unlocked trait. Created fighters can switch freely between Unbound and any traits they’ve learned in Gear.'),
      ].join('')) + (window.AVSiegelings ? (K => gSec('🔗 Siegelings', [
        gCard('🔗', 'Notch Link', 'each living ally · max ' + K.maxLinks, [gPill(`+${Math.round(K.linkDmg * 100)}% damage per Link`, 'up'), gPill(`−${Math.round(K.linkGuard * 100)}% damage taken per Link`, 'up')], 'Siegelings fight best together, like linked cards on the TCG board.'),
        gCard('⛓️', 'Reaction Chain', 'switch elements', [gPill(`+${Math.round(K.reaction * 100)}% on a Reaction`, 'up'), gPill(`Shield every ${K.shieldEvery}rd Reaction`, 'up'), gPill('Resolve: Links → AP', 'info')], 'A hit is a Reaction when its element differs from your side’s last Siegeling hit, so mix elements across the party.'),
        gCard('🧿', 'From the TCG', `${window.AVSiegelings.ids.length} fighters`, [gPill('Shadow → Dark', 'info'), gPill('Undead → Death', 'info'), gPill('Metal → Sword', 'info')], `Every Siegeling has 3 moves. Other elements keep their names.${premadeFromRecruits() ? '' : ' Pick them in Select A Premade.'}`),
      ].join('')))(D.SIEGELING) : '') + gSec('✴️ All traits', Object.entries(TR.TRAITS).filter(([u]) => !DISABLED_UNIVERSES.has(u)).sort(([a], [b]) => a.localeCompare(b)).map(([u, T]) => gCard('✴️', tipName(`trait:${u}`, D.universeName(u)), esc(T.name), [...TRAIT_HOOK_PILLS.filter(([h]) => typeof T[h] === 'function').map(([, l]) => gPill(l, 'info')), ...(T.blitzKeepsFocus ? [gPill('💢 Blitz compatible', 'up')] : typeof T.focus === 'function' ? [gPill('💢 Blitz skips its Focus effect', 'down')] : [])], scanRich(T.desc))).join(''));
    } else if (sub === 'summon') {
      intro = `Summons unlock at level ${D.RESOLVE_UNLOCK}. Resolve activates your summon, and Focus restores its charges.`;
      const search = summonQuery.toLowerCase();
      const matches = search ? VS.pets.filter(pet => !DISABLED_UNIVERSES.has(pet.u) && `${pet.n} ${pet.u} ${pet.an} ${pet.ty}`.toLowerCase().includes(search)) : [];
      cards = `<form class="row guide-summon-search"><input name="summon" class="name-input" type="search" maxlength="80" aria-label="Summon name, universe or ability" placeholder="Name, universe or ability" value="${esc(summonQuery)}"><button class="btn" type="submit">Search</button></form>`;
      if (search) cards += matches.map(pet => gCard(EM.mark('summon', 34), esc(pet.n), esc(D.universeName(pet.u)), [], esc(petDesc(pet.n === 'Chick' ? E.findPet('Chick') : pet)))).join('') || '<p>No summons match your search.</p>';
      else cards += gCard('🐥', 'Chick', `Joins at level ${D.RESOLVE_UNLOCK}`, [], `Healing Chirp restores an ally’s HP. At level ${CHICK_RETRAIN_LEVEL}, the Dojo can train Chick to use Peck for ${CHICK_RETRAIN_PRICE} gold.`)
        + gCard(EM.mark('summon', 34), 'Summoner class', '', [], 'Start with two summon charges after unlocking summons. Your summons are stronger, and Focus restores both charges.');
    } else {
      intro = 'Style changes how your attacks look. It does not change damage.';
      cards = Object.entries(FIGHT_STYLES).map(([k, [icon, name, desc]]) => gCard(icon, name, '', [], scanRich(desc(null)))).join('')
        + gCard(EM.mark('ultimate', 34), 'Ultimate finisher', '', STYLE_FINISHERS.map(([, l]) => gPill(esc(l))))
        + gCard('🌈', 'Aura colour', '', STYLE_AURAS.map(([c, l]) => `<span class="bg-pill"><i class="bg-swatch" style="background:${c || 'conic-gradient(#ff5a36,#3d9bff,#38d47a,#ffcf4a,#ff5a36)'}"></i>${esc(l)}</span>`));
    }
    return `<div class="bguide"><div class="gd-subtabs">${VS_TABS.map(([k, l]) => `<button class="gd-sub ${k === sub ? 'on' : ''}" data-vs="${k}">${l}</button>`).join('')}</div><p class="bg-intro">${intro}</p>${cards}</div>`;
  }

  // Codex (world side): hand-written cards from D.GUIDE_CODEX plus cards built from the game's own tables.
  const CODEX_TABS = [['world', '🗺️ World'], ['towns', '🏘️ Towns'], ['quests', '📜 Quests'], ['items', '🎒 Items'], ['bosses', '👑 Bosses'], ['grow', '📈 Progress']];
  function codexGuideBody(sub = 'world') {
    const fromData = list => (list || []).map(c => gCard(c.icon, esc(c.name), esc(c.tag || ''), (c.pills || []).map(([t, tone]) => gPill(esc(t), tone || '')), scanRich(c.desc || ''))).join('');
    const intro = {
      world: 'Getting around, and the six story regions.', towns: 'Every town has the same core buildings.', quests: 'Ways to earn gold, gear and allies.',
      items: 'Healing, tools and where loot comes from.', gear: 'Each fighter wears a title, an arm and a summon.', bosses: 'Boss tactics, and where to find the hardest fights.', grow: 'How fighters and your party get stronger.',
    }[sub];
    let extra = '';
    if (sub === 'world') {
      extra = gSec('🧭 Regions', D.REGIONS.map((r, i) => {
        const boss = r.stages[r.stages.length - 1].boss, town = WD.TOWNS[i];
        return gCard(r.emoji, tipName(`region:${r.id}`, r.name), `Lv ${r.minLevel}+`, [town ? gPill(`🏘️ ${esc(town.name)}`, 'info') : '', boss ? gPill(`👑 ${esc(boss.name)}`, 'down') : '', ...(boss?.mechanics || []).map(k => D.MECHANICS[k] ? gPill(tipName(`mech:${k}`, D.MECHANICS[k].name), 'down') : '')].filter(Boolean), scanRich(r.desc));
      }).join(''));
    } else if (sub === 'towns') {
      const places = [['inn', 'Inn'], ['item', 'Item Shop'], ['arcana', 'Arcana'], ['dojo', 'Dojo'], ['guild', 'Guild Hall'], ['General Store', 'General Store'], ['Outfitter', 'Outfitter'], ['Clinic', 'Clinic']];
      extra = gSec('🏛️ Buildings', places.filter(([k]) => WD.PLACE_INFO[k]).map(([k, name]) => gCard(pxIcon(WD.PLACE_INFO[k].icon, 30), name, ['General Store', 'Outfitter', 'Clinic'].includes(k) ? 'on the map' : 'in town', [], scanRich(WD.PLACE_INFO[k].blurb))).join(''));
    } else if (sub === 'items') {
      extra = gSec('🧪 Consumables', Object.values(ITEMS).map(it => gCard(pxIcon(it.icon, 30), tipName(`item:${Object.keys(ITEMS).find(k => ITEMS[k] === it)}`, it.name), '', [it.noShop ? gPill(it.icon === 'i_fish' ? '🎣 fishing' : '🏹 hunting', 'info') : gPill(`🪙 ${it.price}`), it.revive ? gPill('revives', 'up') : '', it.overworldOnly ? gPill('overworld only', 'down') : ''].filter(Boolean), scanRich(it.desc))).join(''));
    } else if (sub === 'bosses') {
      extra = gSec('⚠️ Boss tactics', Object.entries(D.MECHANICS).map(([k, m]) => gCard('👹', tipName(`mech:${k}`, m.name), '', [], scanRich(m.desc))).join(''));
    } else if (sub === 'grow') {
      extra = gSec('🔓 Unlocks', `<div class="bg-pills">${[...D.SLOT_ORDER].sort((a, b) => D.SLOT_UNLOCK[a] - D.SLOT_UNLOCK[b]).map(k => gPill(`${EM.mark(k)} ${D.SLOT_LABEL[k]} Lv ${D.SLOT_UNLOCK[k]}${k === 'special' ? ' · subclass' : k === 'ultimate' ? ' · speciality' : ''}`, 'info')).join('')}${gPill(`💢 Blitz · ⚡ Resolve · 🧬 summons Lv ${D.RESOLVE_UNLOCK}`, 'info')}${gPill(`🌀 universe bosses Lv ${P.PORTAL_LEVEL}`, 'info')}${gPill(`✴️ attune traits Lv ${P.EQUIP_LEVEL}`, 'info')}${gPill(`🔁 swap moves Lv ${D.TRAIN_UNLOCK}`, 'info')}</div>`)
        + gSec('🤝 Recruits', Object.values(D.RECRUITS).filter(r => !r.ranger && !r.temp).map(r => gCard(clsEm(r.cls, 34), esc(r.name), '', [gPill(`${clsEm(r.cls)} ${tipName(`class:${r.cls}`, r.cls[0] + r.cls.slice(1).toLowerCase())}`), gPill(`${elEm(r.element)} ${tipName(`element:${r.element}`, r.element[0] + r.element.slice(1).toLowerCase())}`), r.universe ? gPill(`✴️ ${tipName(`trait:${r.universe}`, r.universe)}`, 'info') : '', recruitKind(r) ? gPill(`Kind: ${esc(recruitKind(r).name)}`) : ''].filter(Boolean), scanRich(r.blurb))).join(''));
    }
    return `<div class="bguide"><div class="gd-subtabs">${CODEX_TABS.map(([k, l]) => `<button class="gd-sub ${k === sub ? 'on' : ''}" data-cx="${k}">${l}</button>`).join('')}</div><p class="bg-intro">${intro}</p>${sub === 'towns' ? extra + fromData(D.GUIDE_CODEX[sub]) : fromData(D.GUIDE_CODEX[sub]) + extra}</div>`;
  }

  /** Guide modal with tabs: Battle · Engage · Vs Guide · Codex. `sub` picks the Vs Guide or Codex sub-tab.
   *  Nothing scrolls: content is split into pages that fit the screen (◀ ▶, dots, swipe, arrow keys),
   *  and Vs Guide / Codex lists are tap-to-expand rows. */
  /** How to Play → Start: a one-page pitch of what's fun (text in D.GUIDE_START; counts from the card data). */
  function startGuideBody() {
    const G = D.GUIDE_START;
    const playable = premadeCards(); // the same fighters the start cards count
    const floor100 = n => n >= 100 ? (Math.floor(n / 100) * 100).toLocaleString('en-US') : String(n);
    const counts = { fighters: floor100(playable.length), universes: String(new Set(playable.map(c => c.u)).size), summons: floor100(VS.pets.length), heroes: String(E.premadeHeroCount()), worlds: String(D.PREMADES.worlds.length) };
    const fill = t => t.replace(/\{(fighters|universes|summons|heroes|worlds)\}/g, (_, k) => counts[k]);
    const steps = G.steps.map(([icon, name], i) => `${i ? '<span class="start-arrow" aria-hidden="true">➜</span>' : ''}<span class="start-step"><i aria-hidden="true">${icon}</i>${esc(name)}</span>`).join('');
    const tiles = G.tiles.map((t, i) => (premadeFromRecruits() && G.recruitTiles[i]) || t).map(t => `<div class="start-tile"><span class="start-ico" aria-hidden="true">${t.icon}</span><b>${esc(fill(t.name))}</b><p>${esc(fill(t.desc))}</p></div>`).join('');
    return `<div class="bguide gd-start"><h3 class="start-headline">${esc(G.headline)}</h3><div class="start-steps">${steps}</div><div class="start-grid">${tiles}</div>
      <div class="start-outro"><div class="start-buttons">${$app.querySelector('.battle') ? '' : `<button class="start-try" id="start-try">${esc(G.tryIt)}</button>`}<button class="start-go" id="start-go">${esc(G.cta)}</button></div><span>${esc(G.more)} <button class="start-link" data-gtab="battle">⚔️ Battle</button> <button class="start-link" data-gtab="vs">📘 Vs Guide</button></span></div></div>`;
  }

  function openGuide(tab = 'battle', sub, page = 0, summonQuery = '') {
    hideScanTooltip();
    useTips(guideGlossary());
    const tabs = [['start', '⭐', 'Start'], ['battle', '⚔️', 'Battle'], ['engage', '⚖️', 'Engage'], ['vs', '📘', 'Vs Guide'], ['codex', '📚', 'Codex']];
    const title = { start: D.GUIDE_START.title, battle: 'Battle guide', engage: 'Engagement', vs: 'Vs Guide', codex: 'Codex' }[tab];
    GUIDE_FOLD = tab === 'vs' || tab === 'codex';
    const body = tab === 'start' ? startGuideBody() : tab === 'battle' ? battleGuideBody() : tab === 'engage' ? engagementBody() : tab === 'vs' ? vsGuideBody(sub || 'start', summonQuery) : codexGuideBody(sub || 'world');
    GUIDE_FOLD = false;
    modal(`<div class="gd-shell"><div class="gd-head"><h2>${title}</h2><div class="gd-tabs">${tabs.map(([k, ico, l]) => `<button class="gd-tab ${k === tab ? 'on' : ''}" data-gtab="${k}"><span class="gd-tab-ico" aria-hidden="true">${ico} </span>${l}</button>`).join('')}</div></div>
      <div class="gd-pages">${body}</div>
      <div class="gd-foot"><button class="gd-nav" data-page="-1" aria-label="Previous page">◀</button><div class="gd-dots" role="tablist"></div><button class="gd-nav" data-page="1" aria-label="Next page">▶</button><span class="spacer"></span><button class="btn primary" id="x">Close</button></div></div>`, m => {
      m.classList.add('guide-modal');
      TIP.panel = m;
      const flow = m.querySelector('.gd-pages > .bguide');
      // Sub-tabs and the intro line belong in the fixed header, not on a page.
      for (const el of [...flow.querySelectorAll(':scope > .gd-subtabs, :scope > .bg-intro, :scope > .guide-summon-search')]) m.querySelector('.gd-head').appendChild(el);
      m.querySelector('.gd-sub.on')?.scrollIntoView({ block: 'nearest', inline: 'center' });
      // Start is a single page by design: the tiles share the space instead of being paged
      const pager = tab === 'start' ? singlePage(m, flow) : guidePager(m, flow, page);
      on('#x', 'click', () => { hideScanTooltip(); closeModal(); }, m);
      on('#start-go', 'click', () => { hideScanTooltip(); closeModal(); }, m);
      on('#start-try', 'click', () => {
        hideScanTooltip(); closeModal();
        const playing = S && !$app.querySelector('.landing, .setup-shell'); // from the world or its menu: come back there
        if (playing) save();
        startPractice(playing ? 'back' : 'title');
      }, m);
      on('[data-gtab]', 'click', b => openGuide(b.dataset.gtab), m);
      on('[data-guide]', 'click', b => openGuide(b.dataset.guide), m);
      on('[data-vs]', 'click', b => openGuide('vs', b.dataset.vs), m);
      m.querySelector('.guide-summon-search')?.addEventListener('submit', event => {
        event.preventDefault();
        openGuide('vs', 'summon', 0, new FormData(event.currentTarget).get('summon').trim());
      });
      on('[data-cx]', 'click', b => openGuide('codex', b.dataset.cx), m);
      m.addEventListener('click', e => { const h = e.target.closest('.fold-head'); if (h && m.contains(h)) pager.toggle(h); });
      m.addEventListener('keydown', e => {
        if (e.target instanceof HTMLInputElement) return;
        const h = e.target.closest?.('.fold-head');
        if (h && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pager.toggle(h); }
        else if (e.key === 'ArrowRight') pager.go(1); else if (e.key === 'ArrowLeft') pager.go(-1);
      });
    });
  }

  /** One fixed page (How to Play → Start): the flow fills .gd-pages and the page controls are hidden. */
  function singlePage(m, flow) {
    const box = m.querySelector('.gd-pages'), pg = document.createElement('div');
    pg.className = 'gd-page bguide on gd-single';
    while (flow.firstChild) pg.appendChild(flow.firstChild);
    flow.remove(); box.appendChild(pg);
    m.querySelectorAll('.gd-foot .gd-nav, .gd-foot .gd-dots').forEach(el => { el.hidden = true; });
    return { go() {}, show() {}, toggle() {} };
  }

  /** Splits a guide flow into pages that fit `.gd-pages` without scrolling. Units are the top-level blocks;
   *  a section (.bg-sec) is split between its children when needed, repeating its title on the next page.
   *  `.gd-keep` groups never split. Returns { go(delta), show(i), toggle(foldHead) }.
   *  Godot: a paged container (one Control per page) filled by measuring each block's minimum size. */
  function guidePager(m, flow, startPage = 0) {
    const box = m.querySelector('.gd-pages'), dots = m.querySelector('.gd-dots');
    const units = [];
    for (const el of [...flow.children]) {
      if (el.classList.contains('bg-sec')) {
        const h3 = el.querySelector(':scope > h3'), kids = [...el.children].filter(k => k !== h3);
        kids.forEach((k, i) => units.push({ el: k, sec: h3.innerHTML, first: i === 0 }));
      } else units.push({ el, sec: null });
    }
    let pages = [], cur = 0;
    let GAP = 12, SEC_CHROME = 52;
    function layout() {
      // Measure every unit in a single hidden column the width of a page.
      const meas = document.createElement('div');
      meas.className = 'bguide gd-measure'; box.appendChild(meas);
      const probe = document.createElement('div'); probe.className = 'bg-sec'; meas.appendChild(probe);
      probe.innerHTML = '<h3>Ag</h3>'; SEC_CHROME = probe.getBoundingClientRect().height + 2; probe.innerHTML = '';
      const outer = el => { const cs = getComputedStyle(el); return el.getBoundingClientRect().height + parseFloat(cs.marginTop) + parseFloat(cs.marginBottom); };
      const heights = units.map(u => { (u.sec ? probe : meas).appendChild(u.el); return outer(u.el); });
      GAP = parseFloat(getComputedStyle(meas).rowGap) || 12;
      const H = box.clientHeight - 2;
      pages = []; let page = [], used = 0, openSec = null;
      units.forEach((u, i) => {
        const startsSec = u.sec && u.sec !== openSec;
        const cost = heights[i] + (u.sec ? (startsSec ? SEC_CHROME + (used ? GAP : 0) : 0) : (used ? GAP : 0));
        if (page.length && used + cost > H) { pages.push(page); page = []; used = 0; openSec = null; }
        const c2 = heights[i] + (u.sec ? (u.sec !== openSec ? SEC_CHROME + (used ? GAP : 0) : 0) : (used ? GAP : 0));
        page.push(i); used += c2; openSec = u.sec;
      });
      if (page.length) pages.push(page);
      // Build the page elements.
      meas.remove();
      box.querySelectorAll('.gd-page').forEach(p => p.remove());
      pages.forEach(list => {
        const pg = document.createElement('div'); pg.className = 'gd-page bguide';
        let sec = null, secKey = null;
        for (const i of list) {
          const u = units[i];
          if (!u.sec) { pg.appendChild(u.el); sec = null; secKey = null; continue; }
          if (u.sec !== secKey) {
            sec = document.createElement('div'); sec.className = 'bg-sec';
            sec.innerHTML = `<h3>${u.sec}${u.first ? '' : ' <small class="gd-cont">cont.</small>'}</h3>`;
            pg.appendChild(sec); secKey = u.sec;
          }
          sec.appendChild(u.el);
        }
        box.appendChild(pg);
      });
      flow.remove();
      dots.innerHTML = pages.length > 1 ? pages.map((_, i) => `<button class="gd-dot" data-dot="${i}" aria-label="Page ${i + 1}"></button>`).join('') : '';
      m.querySelector('.gd-foot').classList.toggle('single', pages.length < 2);
    }
    function show(i) {
      cur = Math.max(0, Math.min(pages.length - 1, i));
      box.querySelectorAll('.gd-page').forEach((p, j) => p.classList.toggle('on', j === cur));
      dots.querySelectorAll('.gd-dot').forEach((d, j) => d.classList.toggle('on', j === cur));
      m.querySelector('[data-page="-1"]').disabled = cur === 0;
      m.querySelector('[data-page="1"]').disabled = cur >= pages.length - 1;
      hideScanTooltip();
    }
    const pageOf = el => [...box.querySelectorAll('.gd-page')].findIndex(p => p.contains(el));
    layout(); show(startPage);
    m.querySelectorAll('[data-page]').forEach(b => b.addEventListener('click', () => show(cur + +b.dataset.page)));
    dots.addEventListener('click', e => { const d = e.target.closest('[data-dot]'); if (d) show(+d.dataset.dot); });
    // Swipe between pages (ignores taps on terms and rows).
    let sx = null, sy = 0;
    box.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; });
    box.addEventListener('pointerup', e => { if (sx === null) return; const dx = e.clientX - sx, dy = e.clientY - sy; sx = null; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) show(cur + (dx < 0 ? 1 : -1)); });
    let rz = 0;
    const onResize = () => { if (!m.isConnected) { removeEventListener('resize', onResize); return; } clearTimeout(rz); rz = setTimeout(() => { const anchor = box.querySelector('.gd-page.on')?.firstElementChild; layout(); show(anchor ? pageOf(anchor) : 0); }, 150); };
    addEventListener('resize', onResize);
    disposePager = () => { clearTimeout(rz); removeEventListener('resize', onResize); };
    return {
      go: d => show(cur + d), show,
      toggle(head) {
        const card = head.closest('.fold'), body = card.querySelector('.fold-body'), open = body.hidden;
        // One open row at a time keeps pages short.
        box.querySelectorAll('.fold-body:not([hidden])').forEach(b => { if (b !== body) { b.hidden = true; b.previousElementSibling.setAttribute('aria-expanded', 'false'); b.parentElement.classList.remove('open'); } });
        body.hidden = !open; head.setAttribute('aria-expanded', String(open)); card.classList.toggle('open', open);
        layout(); show(pageOf(card));
      },
    };
  }

  function codexTab(t) {
    hideScanTooltip();
    useTips(guideGlossary(), t);
    const row = (title, note, detail) => `<details class="cx"><summary><span>${title}</span>${note ? `<small>${note}</small>` : ''}</summary><div>${detail}</div></details>`;
    const lists = {
      rules: [['battle', '⚔️ Battle guide', 'Stamina, Focus, Blitz, Resolve, Block, the d20 roll and matchups.'], ['engage', '⚖️ Engagement', 'How ATK vs DEF turns move AP into damage.'], ['vs', '📘 Vs Guide', 'Every class, element, enhancer, trait and style.'], ['codex', '📚 Codex', 'World, towns, quests, items, gear, bosses and progress.']].map(([k, t2, d]) => `<button class="cx cx-link" data-guide="${k}"><b>${t2}</b><small>${d}</small><i>▸</i></button>`),
      classes: Object.entries(CLASSES).map(([k, c]) => row(`${clsEm(k)} ${k}`, allowedEnh(k).map(e => `${enhEm(e)} ${ENHANCERS[e].tag}${masteredEnh(k, e) ? '★' : ''}`).join(' '), `${scanRich(c.desc)}<p class="cx-subs">${Object.entries(D.MOVE_TREES[k] || {}).map(([el, [name]]) => `<button type="button" class="tag el" style="${elc(el)}" data-cx-sub="${k}|${el}">${EM.subclass(k, el)} ${esc(name)}</button>`).join('')}</p><p class="muted small">Starting enhancers: ${allowedEnh(k).map(e => `${enhEm(e)} ${ENHANCERS[e].tag}${masteredEnh(k, e) ? ' ★ mastered' : ''}`).join(', ')}.</p>`)),
      elements: Object.entries(ELEMENTS).map(([k, e]) => row(`${elEm(k)} ${k}`, e.weak.length ? `weak: ${e.weak.map(w => elEm(w)).join('')}` : '', `${scanRich(e.desc)}<p class="muted small">Weak to: ${e.weak.map(w => `${elEm(w)} ${w}`).join(', ') || 'nothing'} · Resists: ${e.resist.map(w => `${elEm(w)} ${w}`).join(', ') || 'nothing'}</p>`)),
      enhancers: Object.entries(ENHANCERS).map(([k, e]) => row(`${enhEm(k)} ${e.tag}`, e.target === 'all' ? 'any fighter' : e.target === 'any' ? 'foe / ally' : e.target === 'enemy' ? 'foe' : e.target === 'ally' ? 'ally' : 'self', `${scanRich(e.desc)}<p class="muted small">Costs 20 ST. A 1 in 20 chance to critically double its AP.</p>`)),
      traits: Object.entries(TR.TRAITS).filter(([u]) => !DISABLED_UNIVERSES.has(u)).map(([u, T]) => row(`✴️ ${esc(u)}`, esc(T.name), scanRich(T.desc))),
      gear: [
        row('🎖️ Titles', '', scanRich('Tick every turn (raise ATK, heal, steal stamina…) or add a rule (Elemental Buff, Pierce, Sharpshooter…).')),
        row('🦾 Arms', '', scanRich('Shield, Barrier, Parry, Siphon, Ultimax and Mana arms work at battle start. Basic/Special/Ultimate arms are moves: teach them from the Gear tab.')),
        row('🧬 Summons', '', scanRich('Unlock on Resolve and regain one charge each time you Focus while resolved. Summoners start with two charges, regain both on Focus, and summon with 50% more power. Summoning does not spend your turn.')),
      ],
      bosses: Object.entries(D.MECHANICS).map(([k, m]) => row(esc(m.name), '', scanRich(m.desc))),
    };
    // World section: built from the data tables (REGIONS, RECRUITS, AVWorld.TOWNS / VILLAGES, WILDLIFE, BIOMES, FIELD_ITEMS).
    const F = S.field, ic = (k, n = 24) => (k && R.has(k) ? pxIcon(k, n, 'vertical-align:-6px;margin-right:4px;') : '');
    const regionName = ri => (D.REGIONS[ri] ? `${D.REGIONS[ri].emoji} ${D.REGIONS[ri].name}` : '');
    const people = [
      ...Object.entries(D.RECRUITS).filter(([, r]) => !r.ranger && !r.temp).map(([id, r]) => row(`${ic('rec_' + id)}${esc(r.name)}`, `${clsEm(r.cls)} ${r.cls} · recruit`, `${esc(r.blurb)}<p class="muted small">${elEm(r.element)} ${r.element}${r.universe ? ` · ${esc(r.universe)}` : ''}${recruitKind(r) ? ` · Kind: ${esc(recruitKind(r).name)}` : ''}${S.roster.some(c => c.recruitId === id) ? ' · <b>in your roster</b>' : ''}</p>`)),
      ...WD.TOWNS.flatMap((tw, ri) => tw.lines.map(([nm, key, line]) => row(`${ic(key)}${esc(nm)}`, esc(tw.name), `${esc(line)}<p class="muted small">Lives in ${esc(tw.name)}, ${regionName(ri)}.</p>`))),
      ...(WD.VILLAGES || []).map(v => row(`🏡 ${esc(v.giver)}`, `${esc(v.name)} · quest`, `Gives the quest <b>${esc(v.quest)}</b> (${v.gold} gold).<p class="muted small">Neighbours: ${v.residents.map(esc).join(', ')}.</p>`)),
    ];
    const enemies = D.REGIONS.flatMap(r => [
      ...r.enemies.map(e => row(`${ic(spriteForUnit(e))}${esc(e.name)}`, `${r.emoji} ${clsEm(e.cls)}${elEm(e.element)}`, `${clsEm(e.cls)} ${e.cls} · ${elEm(e.element)} ${e.element}<p class="muted small">Roams ${r.name} (from level ${r.minLevel}). ${esc(r.desc)}</p>${ELEMENTS[e.element]?.weak?.length ? `<p class="small">Weak to ${ELEMENTS[e.element].weak.map(w => `${elEm(w)} ${w}`).join(', ')}.</p>` : ''}`)),
      ...r.stages.filter(st => st.boss).map(st => row(`${ic(spriteForUnit(st.boss))}👑 ${esc(st.boss.name)}`, `${r.emoji} boss · Lv ${st.level}`, `${clsEm(st.boss.cls)} ${st.boss.cls} · ${elEm(st.boss.element)} ${st.boss.element}<p class="muted small">Boss of ${r.name}, stage “${esc(st.name)}”.${st.boss.hpMult ? ` ×${st.boss.hpMult} HP.` : ''}</p>`)),
    ]);
    const sizeNote = { small: `${ic('tool_net', 16)}net`, medium: `${ic('tool_trap', 16)}trap`, large: '🏹 hunt only' };
    const animals = Object.entries(D.WILDLIFE).map(([id, w]) => { const known = F.caught[id] || F.seen[id]; return row(`${known ? ic(w.key) : '❔ '}${known ? w.name : '???'}`, `${sizeNote[w.size]}${F.caught[id] ? ` · caught ×${F.caught[id]}` : F.seen[id] ? ' · seen' : ''}`, `${known ? esc(w.desc) : 'Not seen yet. Explore its habitat to find it.'}<p class="muted small">Habitat: ${w.biomes.map(b => D.BIOMES[b]?.name || b).join(', ')} · Drops: ${[...new Set(w.drops)].map(d => (D.FIELD_ITEMS[d] || ITEMS[d]).name).join(', ')}</p>`); });
    const towns = [
      ...WD.TOWNS.map((tw, ri) => row(`🏘️ ${esc(tw.name)}`, regionName(ri), `The town of ${regionName(ri)}. Inn, item shop, Arcana, Dojo and more.<p class="muted small">Townsfolk: ${tw.lines.map(l => esc(l[0])).join(', ')}.</p>`)),
      ...(WD.VILLAGES || []).map(v => row(`🏡 ${esc(v.name)}`, `village · ${regionName(v.region)}`, `Quest: <b>${esc(v.quest)}</b> from ${esc(v.giver)}.<p class="muted small">Residents: ${v.residents.map(esc).join(', ')}.</p>`)),
    ];
    const biomes = Object.entries(D.BIOMES).map(([b, bi]) => { const lv = WD.BIOME_DIFFICULTY[b]?.minLevel; const wild = Object.values(D.WILDLIFE).filter(w => w.biomes.includes(b)); return row(`${bi.icon} ${bi.name}`, lv ? `Lv ${lv}+` : '', `${esc(bi.desc)}${wild.length ? `<p class="small">Wildlife: ${wild.map(w => w.name).join(', ')}.</p>` : ''}`); });
    const finds = Object.entries(D.FIELD_ITEMS).sort((a, b) => (a[1].kind === 'find' ? 0 : 1) - (b[1].kind === 'find' ? 0 : 1)).map(([id, f]) => { const known = f.kind === 'mat' || F.found[id]; return row(`${known ? ic(f.icon) : '❔ '}${known ? f.name : '???'}`, f.kind === 'find' ? (F.found[id] ? `found ×${F.found[id]}` : 'undiscovered') : 'material', `${known ? esc(f.desc) : 'Dig it up with a 🪏 shovel in dirt mounds and old bones.'}<p class="muted small">Sells for ${f.value} gold at Outfitters.</p>`); });
    Object.assign(lists, { enemies, people, animals, towns, biomes, finds });
    const grp = subnav('codexgrp', [['guide', '📖 Guide'], ['world', '🌍 World']], 'guide', 'mini');
    const caughtN = Object.keys(F.caught).length, foundN = Object.keys(F.found).length, findTotal = Object.values(D.FIELD_ITEMS).filter(f => f.kind === 'find').length;
    const sub = grp.cur === 'guide'
      ? subnav('codex', [['rules', 'Rules'], ['classes', 'Classes'], ['elements', 'Elements'], ['enhancers', 'Enhancers'], ['traits', 'Traits'], ['gear', 'Gear'], ['bosses', 'Bosses']], 'rules')
      : subnav('codexw', [['enemies', '👹 Enemies'], ['people', '🧑 People'], ['animals', '🐾 Animals'], ['towns', '🏘️ Towns'], ['biomes', '🗺️ Biomes'], ['finds', '🦴 Finds']], 'enemies', 'three');
    sub.html = grp.html + sub.html;
    const pg = paged('codex-' + sub.cur, lists[sub.cur], fitRows(50, 120));
    const help = {
      classes: `Each class starts with two enhancers. Learn others on the road, then use one ${D.ENHANCER_MASTERY} times with a class to master it for that class forever (★).`,
      traits: 'Every fighter belongs to a universe. Traits are always active in battle.',
      elements: 'Weaknesses take ×1.6 damage, resistances ×0.45.',
      enemies: 'Foes of each region and the bosses at the end of its road.',
      people: 'Recruits, townsfolk and the village quest givers you meet.',
      animals: `Animals caught ${caughtN} / ${Object.keys(D.WILDLIFE).length}. Small: net. Medium: trap. Large: hunt only.`,
      finds: `Finds dug up ${foundN} / ${findTotal}. Dig mounds and bones with a shovel.`,
    }[sub.cur];
    t.innerHTML = `${sub.html}<div class="panel codex-panel"><div class="row" style="margin-bottom:6px">${help ? `<p class="muted small" style="margin:0">${help}</p>` : ''}<span class="spacer"></span>${grp.cur === 'guide' ? '<button class="btn small" data-guide="codex">📚 Full guide</button>' : ''}</div><div class="cx-list">${pg.items.join('')}</div>${pg.html}
      ${sub.cur === 'rules' ? '<div class="row" style="margin-top:10px"><span class="spacer"></span><button class="btn ghost small" id="wipe">Delete save</button></div>' : ''}</div>`;
    on('[data-guide]', 'click', b => openGuide(b.dataset.guide), t);
    // A subclass chip in a class row opens that subclass's page.
    on('[data-cx-sub]', 'click', b => { const [cls, el] = b.dataset.cxSub.split('|'); openSubclass(cls, el, b); }, t);
    on('#wipe', 'click', () => { if (confirm('Delete your save permanently?')) { wipe(); S = null; titleScreen(); } }, t);
  }


  // ------------------------------------------------------------------
  //  Battle setup
  // ------------------------------------------------------------------
  // Universes whose fighters roam each region, and the card tiers that appear there: D.REGION_FOES in js/data.js.
  const cardPool = {};
  function regionCard(ri) {
    const pool = cardPool[ri] || (cardPool[ri] = VS.cards.filter(c => !DISABLED_UNIVERSES.has(c.u) && c.d !== 'BOSS' && c.d !== 'SKIN' && D.cardRoamsRegion(c, ri)));
    return pool.length ? E.pick(pool) : null;
  }
  /** Random gear from a universe (titles, arms or summons that drop in the open world). */
  function universeGear(u) {
    const kind = E.pick(['titles', 'arms', 'arms', 'pets']);
    const src = kind === 'titles' ? VS.titles : kind === 'arms' ? VS.arms : VS.pets;
    const pool = src.filter(x => x.u === u && x.av);
    return pool.length ? grantGear(kind, E.pick(pool).n) : null;
  }
  function cardFoe(card, lvl, opts = {}) {
    const g = opts.gear || (Math.random() < 0.5 ? null : { title: null, arm: null, pet: null });
    return E.makeEnemy({ card }, lvl, { ...opts, gear: g });
  }
  /** Portal-zone foes and domain bosses scale with the party's top fighter (D.ZONE_SCALE via AVEngine.zoneLevel). */
  const zoneLv = (base, boss) => E.zoneLevel(base, partyTop(), !!boss);
  const EDGE_TIP = `You caught them off guard: they start with ${Math.round((1 - SITE.EDGE) * 100)}% less HP.`;
  const siteFoe = (foe, level, edge) => E.makeEnemy(foe, level, { hpMult: (foe.hpMult || 0.5) * (edge ? SITE.EDGE : 1) });
  function buildEncounter(spec) {
    if (spec.type === 'animeJourney') {
      const f = journeyFight(spec.mapId, spec.fight), level = f.area ? E.bandLevel(f.level, partyTop(), f.boss) : zoneLv(f.level, f.boss);
      if (f.area) {
        const e = AR.encounter(S, spec.mapId, spec.fight), enemies = WQS.units(e.step, e.foes, level, conscious().length, E, D.BATTLE_FORMATS);
        if (e.boss && e.last) enemies[0].isBoss = true;
        return { title: e.title, enemies, level, boss: e.boss, mechanics: e.mechanics, later: e.later, flee: true, intro: e.intro, only: e.step.format,
          tip: e.step.format !== 'duel' && conscious().length < MAX_PARTY ? window.AVWorldQuestData.shortParty : null };
      }
      // a campaign fight may set its own hpMult (e.g. Gilgamesh, a lower-tier card than the other final bosses)
      const enemy = E.makeEnemy(f, level, {
        isBoss: !!f.boss, hpMult: f.hpMult || (f.boss ? 0.8 : 0.55),
        gear: { title: null, arm: null, pet: null },
      });
      return { title: AJ.fightLabel(f), enemies: [enemy], level, boss: !!f.boss, flee: true };
    }
    if (spec.type === 'digital') {
      const f = DW.fights[spec.fight], level = zoneLv(f.level, f.boss);
      const enemy = E.makeEnemy({ card: f.card }, level, {
        isBoss: !!f.boss, hpMult: f.boss ? 0.8 : 0.55, gear: { title: null, arm: null, pet: null },
      });
      return { title: `${f.name} · ${cardName(f.card)}`, enemies: [enemy], level, boss: !!f.boss, flee: true };
    }
    if (spec.type === 'wallMariaTitan') {
      const entry = WM.titans.find(titan => titan.id === spec.titan);
      const level = zoneLv(entry.level, entry.boss);
      const enemy = E.makeEnemy(entry, level);
      return { title: entry.name, enemies: [enemy], level, flee: true };
    }
    if (spec.type === 'crystalfront') {
      const camp = CF.camps.find(c => c.id === spec.camp);
      const { name, level: baseLevel, cls, element, hpMult } = camp ? { ...camp, name: camp.foe } : CF.boss;
      const level = zoneLv(baseLevel, !camp);
      const mechanics = camp ? [] : ['STAGGER'];
      const enemy = E.makeEnemy({ name, cls, element }, level, { hpMult, isBoss: !camp, mechanics });
      return { title: camp ? `${camp.town} · ${name}` : `Enemy Nexus · ${name}`, enemies: [enemy], level, boss: !camp, mechanics, flee: true };
    }
    if (spec.type === 'pokemon') {
      const level = zoneLv(spec.level, false);
      const foe = E.makeEnemy({ card: spec.card }, level, { gear: { title: null, arm: null, pet: null } });
      return { title: `Wild ${foe.name}`, enemies: [foe], level, flee: true };
    }
    if (spec.type === 'pokemonTrainer') {
      const { name, cards, level: baseLevel } = PK.trainers[spec.trainer];
      const gym = spec.trainer === PK.gym.id, level = zoneLv(baseLevel, gym);
      const title = gym ? `${PK.gym.name} · ${name}` : `Trainer Battle · ${name}`;
      const enemies = cards.map(card => E.makeEnemy({ card }, level, { gear: { title: null, arm: null, pet: null } }));
      return { title, enemies, level, boss: gym };
    }
    if (spec.type === 'mission') {
      const m = missionOf(spec), round = m.rounds[spec.round], tier = n => (MS.card(m.universe, n) || { t: 0 }).t;
      const boost = MS.raidBoost(m, round), level = zoneLv(m.level, round.boss) + (boost ? boost.levels : 0);
      // A boss round's strongest foe leads and carries the scenario's tactics.
      let lead = -1;
      if (round.boss) round.foes.forEach((n, i) => { if (lead < 0 || tier(n) >= tier(round.foes[lead])) lead = i; });
      const mechanics = lead >= 0 ? (m.tactics || []).filter(key => D.MECHANICS[key]) : [];
      const hpMult = MS.hpMult(m, round);
      const enemies = round.foes.map((n, i) => E.makeEnemy({ card: MS.card(m.universe, n) || n }, level, {
        isBoss: i === lead, hpMult, mechanics: i === lead ? mechanics : [], gear: { title: null, arm: null, pet: null },
      }));
      if (boost) E.applyFormat(enemies[lead], { atk: boost.atk, def: boost.def });
      const walls = missionWalls({ ...m, rounds: [round] });
      return {
        title: `${m.title} · ${m.rounds.length > 1 ? `Round ${spec.round + 1} of ${m.rounds.length}` : m.raid ? MS.theme(m.universe).raid : MS.theme(m.universe).mission}`,
        enemies, level, boss: lead >= 0, mechanics, flee: true,
        desc: m.raid ? `${portalName(m.universe)} raid · ${m.title}` : null,
        tip: walls.length ? `🛡️ ${walls.join(', ')} ${walls.length > 1 ? 'shrug' : 'shrugs'} off physical hits. Bring Move Arms or moves of other elements.` : null,
      };
    }
    if (spec.type === 'sister') { // js/reunion.js
      const F = RU.fight, level = zoneLv(F.level, true), enemy = E.makeEnemy({ ...F, sprite: kin?.keys?.[0] || SISTER_LOOK }, level, { isBoss: true, hpMult: F.hpMult, mechanics: F.mechanics });
      return { title: F.title, enemies: [enemy], level, boss: true, mechanics: F.mechanics, flee: true };
    }
    if (spec.type === 'traitBoss') {
      const entry = P.byName.get(spec.universe);
      const b = entry.boss, mechanics = b.tactics.filter(key => D.MECHANICS[key]);
      const level = zoneLv(P.BOSS_LEVEL, true);
      const enemy = formatFoe(spec, 'boss', E.makeEnemy({ card: b.card, name: b.name }, level, { isBoss: true, hpMult: 1.15, mechanics, gear: b.gear }));
      return { title: b.domain, enemies: [enemy], level, boss: true, mechanics, desc: b.intro };
    }
    if (spec.type === 'universeTower') {
      const floor = P.floorFor(spec);
      const enemy = formatFoe(spec, 'tower', E.makeEnemy({ card: floor.card }, floor.level, { hpMult: floor.hpMult }));
      return { title: `${floor.universe.name} ${floor.mode.name} · Floor ${floor.number} / ${floor.total}`, enemies: [enemy], level: floor.level, abyss: true };
    }
    if (spec.type === 'willowmere') {
      const quest = WQ.quests[spec.id], point = quest.objectives[spec.index];
      if (quest.universe) {
        const state = S.quests[spec.id], round = WQS.round(quest, state, spec.index, E), { step } = round;
        const level = zoneLv(step.level, false), enemies = WQS.units(step, round.foes, level, conscious().length, E, D.BATTLE_FORMATS);
        if (spec.edge) enemies.forEach(foe => E.applyFormat(foe, { hp: SITE.EDGE }));
        const mechanics = round.last ? step.mechanics || [] : [];
        return {
          title: `${step.label}${round.total > 1 ? ` · Round ${round.number + 1} of ${round.total}` : ''}`, enemies, level, mechanics, flee: true, intro: round.text, only: step.format,
          tip: [spec.edge && EDGE_TIP, ...WQS.known(quest, state, round.foes).map(weakLine), step.format !== 'duel' && conscious().length < MAX_PARTY && window.AVWorldQuestData.shortParty].filter(Boolean).join(' ') || null,
        };
      }
      const scene = siteScene(spec.id, spec.index); // the foe of the scene in front of the fight is the one in the battle
      return { title: point.label, level: point.level, tip: spec.edge ? EDGE_TIP : null,
        enemies: point.enemies.map(enemy => siteFoe({ ...enemy, sprite: SITE.spriteOf(scene, enemy.name) }, point.level, spec.edge)) };
    }
    if (spec.type === 'memory') { // js/sister_scenes.js: they rise with the party, since the worlds come in any order
      const level = E.zoneLevel(P.PORTAL_LEVEL, partyTop()), foes = SITE.foes(UB.worlds[spec.universe], spec.foes, conscious().length);
      return { title: UB.landmark(spec.universe).name, level, tip: spec.edge ? EDGE_TIP : null, enemies: foes.map(foe => siteFoe(foe, level, spec.edge)) };
    }
    if (spec.type === 'ending') { // one of the three fights at the Bastion table (js/ending.js): it rises with the party and with the stage
      const st = EN.STAGES[EN.stage(S)], level = E.zoneLevel(P.PORTAL_LEVEL, partyTop()) + st.rise, foes = SITE.foes(EN.scene, spec.foes, conscious().length);
      return { title: spec.title, level, boss: !!st.boss, tip: spec.edge ? EDGE_TIP : null, enemies: foes.map((foe, i) => E.makeEnemy(foe, level, { isBoss: !!st.boss && i === 0, hpMult: (foe.hpMult || 0.5) * (spec.edge ? SITE.EDGE : 1) * (st.boss && i === 0 ? 1.6 : 1) })) };
    }
    if (spec.type === 'five') { // a step of a world's trail (js/five_scenes.js): it rises with the party and with the trail
      const scene = fiveScene(spec.map, spec.part), level = E.zoneLevel(P.PORTAL_LEVEL, partyTop()) + (scene.rise || 0) + (spec.rise || 0), foes = SITE.foes(scene, spec.foes, conscious().length).map(f => ({ ...f, sprite: fiveDressed.get(f.name)?.key || f.sprite })); // whoever wears their own clothes in the world wears them in the fight
      return { title: spec.title, level, boss: !!scene.boss, tip: spec.edge ? EDGE_TIP : null, enemies: foes.map((foe, i) => E.makeEnemy(foe, level, { isBoss: !!scene.boss && i === 0, hpMult: (foe.hpMult || 0.5) * (spec.edge ? SITE.EDGE : 1) * (scene.boss && i === 0 ? 1.6 : 1) })) };
    }
    if (spec.type === 'questSite') {
      const level = E.bandLevel(spec.level, partyTop()), foes = SITE.foes(siteScene(spec.id, spec.index), spec.foes, conscious().length);
      return { title: sitePoint(spec.id, spec.index).label, level, tip: spec.edge ? EDGE_TIP : null, enemies: foes.map(foe => siteFoe(foe, level, spec.edge)) };
    }
    if (spec.type === 'abyssRoom') {
      const run = window.AVAbyssView.current();
      const enc = window.AVAbyss.encounter(run, spec.crossingFight);
      const enemies = enc.foes.map(f => E.makeEnemy({ card: f.card, name: f.name }, f.level, {
        isBoss: !!f.boss,
        hpMult: f.hpMult || enc.hpMult,
        mechanics: f.mechanics || enc.mechanics || [],
        gear: f.gear || { title: null, arm: null, pet: null },
      }));
      return {
        title: enc.title, enemies, level: enc.level,
        boss: enc.kind === 'boss', abyss: true,
        mechanics: enc.mechanics || [], desc: enc.desc || '',
      };
    }
    if (spec.type === 'abyss') {
      const fl = VS.abyss[spec.f], lvl = abyssLevel(spec.f);
      const names = fl.en.filter(n => E.findCard(n));
      const pickN = names.length > 3 ? names.slice().sort(() => Math.random() - 0.5).slice(0, 3) : names;
      const hpMult = 0.5 + Math.min(1, fl.buff / 1000) * 0.7;
      const gear = { title: fl.title, arm: fl.arm, pet: fl.pet };
      return { title: `🗼 Abyss Tower · Floor ${fl.f}`, enemies: pickN.map(n => E.makeEnemy({ card: n }, lvl, { hpMult, gear })), level: lvl, abyss: true };
    }
    if (spec.type === 'rift') {
      const b = VS.bosses[spec.bi], lvl = riftLevel(b);
      const mech = b.tac.filter(k => D.MECHANICS[k]);
      const boss = E.makeEnemy({ card: b.card, name: riftBossName(b) }, lvl, { isBoss: true, hpMult: 1.4, mechanics: mech, gear: { title: b.title, arm: b.arm, pet: b.pet } });
      const same = VS.cards.filter(c => c.u === b.u && c.n !== b.card && c.d !== 'BOSS' && c.d !== 'SKIN');
      const mins = same.length ? [cardFoe(E.pick(same), lvl - 3)] : [];
      return { title: `🌀 Crown Rift · ${riftBossName(b)}`, enemies: [boss, ...mins], level: lvl, boss: true, mechanics: mech, desc: b.desc[2] || b.desc[1] || '' };
    }
    const r = D.REGIONS[spec.ri];
    if (spec.type === 'explore') {
      const top = r.stages[Math.max(0, Math.min(cleared(r.id), r.stages.length - 1))].level;
      const biomeLevel = WD.BIOME_DIFFICULTY[spec.biome]?.minLevel;
      const floor = biomeLevel || r.minLevel;
      const lvl = E.randInt(floor, Math.max(floor + (biomeLevel && biomeLevel > 1 ? 2 : 0), top)) + (spec.boost || 0);
      const n = E.randInt(1, Math.min(3, 1 + Math.floor(cleared(r.id) / 2) + (partyChars().length > 1 ? 1 : 0)));
      const foes = [];
      // biome foes; `sprite` dresses the ones without their own art as an animated monster (js/custom_sprites.js)
      const frontierFoes = {
        coast: [
          { name: 'Tide Crab', cls: 'MONSTROSITY', element: 'WATER', sprite: 'mon_beetle_teal' },
          { name: 'Sea Raider', cls: 'FIGHTER', element: 'SWORD' },
          { name: 'Shore Wisp', cls: 'HEALER', element: 'WATER', sprite: 'mon_wisp_blue' },
        ],
        highlands: [
          { name: 'Cliff Harpy', cls: 'RANGER', element: 'WIND' },
          { name: 'Granite Golem', cls: 'MONSTROSITY', element: 'EARTH', sprite: 'mon_golem_grey' },
          { name: 'Frost Wolf', cls: 'MONSTROSITY', element: 'ICE' },
        ],
        grove: [
          { name: 'Briar Stag', cls: 'MONSTROSITY', element: 'NATURE' },
          { name: 'Moss Sprite', cls: 'HEALER', element: 'NATURE' },
          { name: 'Thorn Scout', cls: 'RANGER', element: 'WIND' },
        ],
        marsh: [
          { name: 'Bog Serpent', cls: 'MONSTROSITY', element: 'WATER' },
          { name: 'Mire Witch', cls: 'MAGE', element: 'POISON' },
          { name: 'Reed Stalker', cls: 'RANGER', element: 'NATURE' },
        ],
        volcanic: [
          { name: 'Cinder Golem', cls: 'MONSTROSITY', element: 'FIRE', sprite: 'mon_golem_brown' },
          { name: 'Ash Drake', cls: 'MONSTROSITY', element: 'DRACONIC' },
          { name: 'Lava Cultist', cls: 'MAGE', element: 'FIRE' },
        ],
        crypt: [
          { name: 'Crypt Wraith', cls: 'MAGE', element: 'DEATH', sprite: 'mon_ghost_white' },
          { name: 'Bone Sentinel', cls: 'FIGHTER', element: 'SWORD' },
          { name: 'Grave Hound', cls: 'MONSTROSITY', element: 'DEATH' },
        ],
        ruins: [
          { name: 'Relic Guardian', cls: 'FIGHTER', element: 'EARTH' },
          { name: 'Archive Shade', cls: 'MAGE', element: 'DARK', sprite: 'mon_ghost_purple' },
          { name: 'Stone Mimic', cls: 'MONSTROSITY', element: 'EARTH', sprite: 'mon_golem_grey' },
        ],
      }[spec.biome];
      for (let i = 0; i < n; i++) {
        const card = !frontierFoes && Math.random() < 0.5 ? regionCard(spec.ri) : null;
        foes.push(card ? cardFoe(card, lvl) : E.makeEnemy(E.pick(frontierFoes || r.enemies), lvl));
      }
      const where = spec.biome === 'cave' ? '🕳️ Cave encounter' : spec.ambush ? `💥 Ambush!` : `${r.emoji} Wild encounter`;
      return { title: `${where} · ${WD.BIOME_DIFFICULTY[spec.biome]?.name || r.name}`, enemies: foes, level: lvl, flee: true };
    }
    if (spec.type === 'rival') {
      const lvl = Math.max(r.minLevel, r.stages[Math.min(cleared(r.id), r.stages.length - 1)].level) + (spec.boost || 2);
      const lead = r.enemies.find(e => e.name === spec.enemy) || r.enemies[0];
      const foes = [E.makeEnemy(lead, lvl, { hpMult: 1.1 }), E.makeEnemy(E.pick(r.enemies), lvl - 1)];
      if (cleared(r.id) >= 2) foes.push(E.makeEnemy(E.pick(r.enemies), lvl - 1));
      return { title: `⚔️ Rival · ${lead.name}`, enemies: foes, level: lvl, flee: true, rival: true };
    }
    const st = r.stages[spec.si];
    if (st.boss) {
      const b = st.boss;
      const boss = E.makeEnemy(b, st.level, { isBoss: true, hpMult: b.hpMult, mechanics: b.mechanics });
      const mins = (b.minions || []).map(i => E.makeEnemy(r.enemies[i], Math.max(1, st.level - 2)));
      return { title: `👑 ${st.name}`, enemies: [boss, ...mins], level: st.level, boss: true };
    }
    const foes = st.foes.map(i => E.makeEnemy(r.enemies[i], st.level)); if (spec.edge) foes.forEach(foe => E.applyFormat(foe, { hp: SITE.EDGE }));
    return { title: st.name, enemies: foes, level: st.level, tip: spec.edge ? EDGE_TIP : null, ambush: !!st.ambush && cleared(r.id) <= spec.si };
  }

  /** Universe trials (Tale/Dungeon floors, the universe Boss Fight) let the player pick a 1v1 Duel or a 3v1 vs an empowered foe. */
  const FORMAT_FIGHTS = ['universeTower', 'traitBoss'];
  const runFormat = run => { const f = D.BATTLE_FORMATS[run?.format]; return f ? ` · ${f.icon} ${run.format === 'duel' && char(run.fighter) ? `Duel: ${esc(char(run.fighter).name)}` : f.name}` : ''; };
  const formatFoe = (spec, kind, u) => E.applyFormat(u, D.BATTLE_FORMATS[spec.format]?.foe[kind]);
  /** Fighters who go into battle: the chosen duelist, or the whole active party. */
  const battlers = spec => spec.format === 'duel' && char(spec.fighter) ? [char(spec.fighter)] : partyChars();
  function formatChoice(spec, only) {
    const fighters = conscious(), F = D.BATTLE_FORMATS, kind = spec.type === 'universeTower' ? 'tower' : 'boss';
    if (!fighters.some(c => c.id === UI.duelFighter)) UI.duelFighter = fighters[0]?.id;
    const foeLine = f => { const m = F[f].foe[kind]; return `Foe HP ${Math.round(m.hp * 100)}% · ATK ${Math.round(m.atk * 100)}% · DEF ${Math.round(m.def * 100)}%`; };
    return `${kind === 'tower' ? '<p class="small format-note">Your choice lasts the whole run.</p>' : ''}<div class="format-pick" role="group" aria-label="Battle format" ${only ? 'data-only' : ''}>
      <article class="format-card" data-format-card="duel"><h3>${F.duel.icon} ${F.duel.name}</h3><p class="small format-blurb">${esc(F.duel.blurb)}</p><p class="small muted">${foeLine('duel')}</p>
        <div class="format-fighters" role="radiogroup" aria-label="Duelist">${fighters.map(c => `<button type="button" class="chip ${c.id === UI.duelFighter ? 'on' : ''}" role="radio" aria-checked="${c.id === UI.duelFighter}" data-duelist="${c.id}">${pxIcon(spriteForChar(c), 22)} ${esc(c.name)} <small>Lv ${c.level}</small></button>`).join('')}</div></article>${only ? '' : `
      <article class="format-card" data-format-card="team"><h3>${F.team.icon} ${F.team.name}</h3><p class="small format-blurb">${esc(F.team.blurb)}</p><p class="small muted">${foeLine('team')}</p>
        <div class="format-fighters">${fighters.map(c => `<span class="chip">${pxIcon(spriteForChar(c), 22)} ${esc(c.name)}</span>`).join('')}</div></article>`}
    </div>`;
  }
  /** The Duel button names the chosen fighter, because the picker can be scrolled out of sight. */
  const duelLabel = () => { const c = char(UI.duelFighter); return c ? `Duel · <span class="duel-name">${esc(c.name)}</span>` : 'Duel'; };
  const formatButtons = only => `<button type="button" class="btn primary" data-format="duel">${duelLabel()}</button>${only ? '' : `
    <button type="button" class="btn primary" data-format="team" ${conscious().length > 1 ? '' : 'disabled title="Needs more than one fighter standing"'}>Fight 3v1</button>`}`;
  /** The panel before a fight. What there is to read scrolls; the buttons stay in a footer that is always on the screen. */
  const runPct = (party, foes, tries) => Math.round(100 * E.runChance(party, foes, tries));
  function preBattle(spec) {
    if (!conscious().length) return toast('Your party is knocked out. Rest at an Inn first.');
    // Tale/Dungeon runs choose once, on floor 1 before the run exists; later floors and resumes use the run's choice.
    const enc = buildEncounter(spec);
    // A quest can ask for one format (`enc.only`): a duel still lets the player choose who fights it.
    const pickFormat = enc.only === 'duel' || FORMAT_FIGHTS.includes(spec.type) && !(spec.type === 'universeTower' && S.universeProgress.run);
    const st = spec.type === 'stage' ? D.REGIONS[spec.ri].stages[spec.si] : null;
    const mech = st && st.boss ? st.boss.mechanics : enc.mechanics;
    const bossInfo = mech && mech.length ? `<div class="panel boss-tactics">${enc.desc ? `<p class="small muted">${esc(enc.desc)}</p>` : ''}<b>Boss tactics</b>${mech.map(k => `<div class="small"><b>${D.MECHANICS[k].name}</b> — <span class="muted">${esc(D.MECHANICS[k].desc)}</span></div>`).join('')}</div>` : '';
    const laterInfo = enc.later?.length ? `<div class="panel boss-tactics is-later"><b>Later in this fight</b>${enc.later.map(k => `<div class="small"><b>${D.MECHANICS[k].name}</b> — <span class="muted">${esc(D.MECHANICS[k].desc)}</span></div>`).join('')}</div>` : '';
    // Before a boss, a party that is hurt is told so: nobody rests between the rounds of one fight.
    const health = Math.round(100 * partyChars().reduce((t, c) => t + hpOf(c) / maxHpOf(c), 0) / Math.max(1, partyChars().length));
    const hurt = (enc.boss || mech?.length) && health < 70 ? `<p class="small mission-tip hurt-tip">Your party is at ${health}% health. Rest first for a better chance.</p>` : '';
    const runners = conscious().map(c => E.charStats(c));
    const abyssPreview = spec.type === 'abyssRoom';
    const abyssFoe = e => `<article class="abyss-event-spotlight is-foe" style="${elc(e.element)}">
      <div class="abyss-event-art">${pxIcon(spriteForUnit(e), 64)}</div>
      <div class="abyss-event-copy"><strong>${esc(e.name)}</strong>
        <span>Lv ${e.level} · ${esc(e.cls)} · ${elTag(e.element)}</span>
        <div class="abyss-event-stats"><span>HP <b>${fmt(e.maxHp)}</b></span><span>ATK <b>${fmt(e.atk)}</b></span>
          <span>DEF <b>${fmt(e.def)}</b></span><span>SPD <b>${fmt(e.spd)}</b></span></div>
      </div></article>`;
    const abyssLead = abyssPreview ? partyChars()[0] : null;
    const abyssActions = abyssPreview ? `<nav class="abyss-dock" aria-label="Fight preview">
      <button type="button" class="abyss-flank l" id="x"><span class="abyss-flank-ico">←</span><b>Back</b></button>
      <button type="button" class="abyss-fab" id="abyss-fight-info" aria-expanded="true" aria-controls="abyss-fight-details" aria-label="Encounter details">
        <span class="abyss-fab-face">${abyssLead ? pxIcon(spriteForChar(abyssLead), 44) : '⚔️'}</span>
        <span class="abyss-fab-tag">FIGHT</span>
      </button>
      <button type="button" class="abyss-flank r go is-fight" id="go"><b>Battle ▸</b></button>
    </nav>` : '';
    modal(`<div class="prebattle-body"${abyssPreview ? ' id="abyss-fight-details"' : ''}><div><h2>${esc(enc.title)}</h2>
      ${spec.type === 'pokemon' ? `<p>${isCaught(spec.card) ? 'Already caught. Win again for XP or a summon spin.' : 'Win to spin the reel: it may join as a fighter or a summon.'}</p>` : ''}
      ${spec.type === 'pokemonTrainer' && spec.trainer === PK.gym.id ? `<p>${S.pokemonTrainers[PK.gym.id] ? `You already earned the ${PK.gym.badge}. Challenge Sable to a rematch.` : `Defeat Sable to earn the ${PK.gym.badge}.`}</p>` : ''}
      ${spec.type === 'crystalfront' && spec.camp ? `<p>${S.crystalfront.seals[spec.camp] ? 'Seal recovered. Win the rematch for XP and gold.' : 'Defeat the guardian to recover this camp’s seal.'}</p>` : ''}
      ${enc.intro ? `<p class="quest-intro">${esc(enc.intro)}</p>` : ''}
      <p class="muted">Enemy level ${enc.level}${pickFormat ? '' : ` · Your party: ${partyChars().map(c => `${esc(c.name)} (Lv ${c.level})`).join(', ')}`}</p></div>
      <div>${hurt}<div class="movelist">${enc.enemies.map(e => abyssPreview ? abyssFoe(e) : `<div class="mv" style="${elc(e.element)}">${clsEm(e.cls)} <b>${esc(e.name)}</b> <span class="muted small">Lv ${e.level} · ${e.cls}${e.title ? ` · 🎖️ ${esc(e.title.n)}` : ''}${e.summon ? ` · 🧬 ${esc(e.summon.name)}` : ''}</span> <span class="spacer"></span>${e.universe !== 'Unbound' ? uniTag(e.universe) : ''}${elTag(e.element)}</div>`).join('')}</div>
      ${bossInfo}${laterInfo}
      ${enc.tip ? `<p class="small mission-tip">${esc(enc.tip)}</p>` : ''}
      ${enc.ambush ? '<p class="small mission-tip run-tip">No way around this one: fight, or try to run. The faster your party, the better the chance. If they catch you, you must fight.</p>' : ''}
      ${pickFormat ? formatChoice(spec, enc.only) : ''}</div></div>
      ${abyssActions || `<footer class="prebattle-actions">${spec.forced ? '' : enc.ambush ? `<button class="btn ghost" id="run">Run · ${runPct(runners, enc.enemies)}%</button>` : '<button class="btn ghost" id="x">Cancel</button>'}${pickFormat ? formatButtons(enc.only) : '<button class="btn primary" id="go">Battle!</button>'}</footer>`}`, m => {
      m.classList.add('prebattle');
      if (abyssPreview) {
        m.classList.add('abyss-fight-preview', 'abyss-fight-tray');
        m.parentElement.classList.add('abyss-fight-tray-bg');
        on('#abyss-fight-info', 'click', button => {
          const open = button.getAttribute('aria-expanded') === 'true';
          m.querySelector('#abyss-fight-details').hidden = open;
          button.setAttribute('aria-expanded', String(!open));
        }, m);
      }
      $toast.innerHTML = ''; // old news must not cover the buttons
      if (pickFormat) m.classList.add('format-modal');
      on('#x', 'click', closeModal, m);
      if (enc.ambush) m.parentElement.dataset.dismiss = 'no'; // a tap beside the panel is not a way out either
      on('#run', 'click', () => {
        const away = E.rollRun(runners, enc.enemies, 0); closeModal();
        if (away) { AU.sfx('zip'); return toast('🏃 You got away! They are still waiting on the road.'); }
        startBattle(spec, enc); BT.B.runs = 1; checkpointFight(false); toast('🏃 They caught you! You have to fight.');
      }, m);
      on('#go', 'click', () => { closeModal(); startBattle(spec, enc); }, m);
      on('[data-duelist]', 'click', b => {
        UI.duelFighter = b.dataset.duelist;
        m.querySelectorAll('[data-duelist]').forEach(x => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-checked', on); });
        m.querySelector('[data-format="duel"]').innerHTML = duelLabel();
      }, m);
      on('[data-format]', 'click', b => {
        let chosen = { ...spec, format: b.dataset.format, fighter: b.dataset.format === 'duel' ? UI.duelFighter : null };
        if (spec.type === 'universeTower') {
          // Start the run with this format; every floor of the run sticks with it.
          const progress = S.universeProgress;
          progress.run = P.startRun(progress, spec.universe, spec.kind, partyTop(), chosen.format, chosen.fighter);
          save();
          chosen = towerSpec(progress.run);
        }
        closeModal(); startBattle(chosen, buildEncounter(chosen));
      }, m);
    });
  }

  // ------------------------------------------------------------------
  //  Battle screen
  // ------------------------------------------------------------------
  let BT = null; // { B, spec, enc, pending, waiting, timer }
  // ---- Battle cutscenes: specs from js/cutscene_data.js, played by js/cutscene.js ----
  const CUT = window.AVCutscenes, CUTP = window.AVCutscenePlayer;
  const cutsceneMode = () => (S && S.settings.cutscenes) || 'all';
  function playCutscene(spec, label, then) {
    if (cutsceneMode() === 'off' || !CUT || !CUTP) return then();
    const scene = BT?.scene;
    scene?.pause?.(true, 'film');
    let finished = false;
    const done = () => {
      if (finished || (scene && BT?.scene !== scene)) return;
      finished = true;
      scene?.pause?.(false, 'film');
      then();
    };
    try { CUTP.play(spec, { speed: S.settings.speed, label, onDone: done }); }
    catch (error) {
      if (finished) throw error;
      console.warn('Skipping unavailable cinematic', error);
      done();
    }
  }
  // Runs `then` (the real action) after an Ultimate or Summon cut-in, or straight away otherwise.
  function actionCutscene(u, action, then) {
    if (!BT || !u || cutsceneMode() === 'off' || !CUT) return then();
    const entry = E.actionList(BT.B, u).find(a => a.action === action);
    if (!entry || !entry.enabled) return then();
    if (entry.move?.element && (entry.move.slot || action) === 'ultimate') {
      BT.cutSeen = BT.cutSeen || {};
      if (cutsceneMode() === 'first' && BT.cutSeen[u.uid]) return then();
      BT.cutSeen[u.uid] = true;
      const m = entry.move;
      return playCutscene(CUT.ultimate({ name: m.name, color: (ELEMENTS[m.element] || {}).color, sprite: spriteForUnit(u), side: u.side, fighter: u.name }), `${u.name}: ${m.name}`, then);
    }
    if (action === 'summon' && u.summon) {
      return playCutscene(CUT.summon({ name: u.summon.name, color: (ELEMENTS[u.summon.type] || {}).color || '#6c4cff', sprite: spriteForUnit({ name: u.summon.name, cls: 'SUMMONER' }) }), `Summon: ${u.summon.name}`, then);
    }
    then();
  }

  /** Atlas key for a fighter's summon on the battlefield (table: D.SUMMON_LOOKS). */
  function summonSpriteFor(u) {
    const s = u && u.summon, L = D.SUMMON_LOOKS;
    if (!s) return null;
    const names = [s.name, s.name.replace(new RegExp(L.strip, 'i'), '')];
    for (const pre of L.prefixes) for (const n of names) if (R.has(pre + n)) return pre + n;
    const sg = window.AVSiegelings?.spriteId(s.name); if (sg && R.has('sg_' + sg)) return 'sg_' + sg; // a squire's partner Siegeling: its sheet is keyed by id, not by name
    const kw = L.keywords.find(([re]) => new RegExp(re, 'i').test(s.name));
    const key = (kw && kw[1]) || L.byType[s.type] || L.fallback;
    return R.has(key) ? key : L.fallback;
  }
  /** Battle Tutorial with a borrowed fighter. `after` is where the player goes when it ends: 'world' (new game's
   *  Play Tutorial, then the walking lesson), 'dojo' (the Dojo's Training tab), 'back' (the world, from How to Play)
   *  or 'title'. */
  function startPractice(after = 'title') {
    const enc = window.AVCombatTutorial.encounter(E, D);
    const previous = S;
    S = newState(enc.hero);
    S.settings.cutscenes = 'off'; S.settings.auto = false;
    practiceActive = true;
    closeModal();
    startBattle({ type: 'practice', biome: 'outskirts' }, enc, { ...window.AVCombatTutorial.start(), previous, after });
  }

  function leavePractice(again = false) {
    const practice = BT?.practice;
    if (!practice) return;
    clearTimeout(BT.timer);
    BT.ended = true;
    BT = null;
    S = practice.previous;
    practiceActive = false;
    closeModal();
    if (again) startPractice(practice.after);
    else if (practice.after === 'world') beginAdventure(true);
    else if (practice.after === 'dojo') { S.inDojo = true; hub('dojo'); }
    else if (practice.after === 'back') withWorld(() => enterWorld(true));
    else titleScreen();
  }

  function finishPractice(won) {
    if (!BT?.practice || BT.ended) return;
    BT.ended = true;
    clearTimeout(BT.timer);
    setView(null);
    const T = D.TUTORIAL.result, after = BT.practice.after;
    // What the player's own hero can do, level by level: the borrowed fighter had everything at once.
    const ladder = after === 'dojo' ? '' : `<h2>${esc(T.ladder)}</h2><ul class="tutorial-ladder">${window.AVCombatTutorial.ladder().map(([n, names]) => `<li class="${n === 1 ? 'now' : ''}"><small>${esc(T.level.replace('{n}', n))}</small><b>${esc(names)}</b></li>`).join('')}</ul>`;
    $app.innerHTML = `<main class="tutorial-result"><section class="panel"><small>ANIME VS+ · TRAINING</small>
      <h1>${esc(won ? T.won : T.lost)}</h1>
      <p>${esc(won ? T.wonText : T.lostText)}${after === 'world' ? '' : ' ' + esc(T.saved)}</p>${ladder}
      <div class="row"><button type="button" class="btn" id="practice-retry">${esc(T.again)}</button><button type="button" class="btn primary" id="practice-finish">${esc(T.finish[after] || T.finish.title)}</button></div>
      </section></main>`;
    on('#practice-finish', 'click', () => leavePractice());
    on('#practice-retry', 'click', () => leavePractice(true));
    document.getElementById('practice-finish').focus();
  }

  // Godot: persist only stable turn boundaries, never renderer state or timers.
  function checkpointFight(waiting) {
    if (!BT || BT.practice || abyssActive || BT.B.over || BT.ended) return;
    const {B,spec,enc} = BT;
    const snapshot = {B:{...B,log:B.log.slice(-60),events:[],anims:[]},spec,enc:{...enc,enemies:undefined},waiting};
    S.battleCheckpoint = JSON.parse(JSON.stringify(snapshot));
    save();
  }

  function startBattle(spec, enc, practice = null, checkpoint = null) {
    muteChip(false);
    let B = checkpoint?.B;
    if (B) {
      enc.enemies = B.units.filter(u=>u.side==='enemy');
      // Reconnect trainable Arms to the owned inventory after JSON restore.
      for (const u of B.units) if (u.side==='party' && u.arm?.move && u.charId) {
        const owner = char(u.charId);
        if (owner) u.arm = ownedArm(gearOf(owner).arm) || u.arm;
      }
    } else {
      const units = practice ? enc.units : battlers(spec).map(c => { const u = E.makeUnit(c, 'party', { tier: E.classTier(c), abyssArms: spec.type === 'abyssRoom', gear: { ...gearOf(c), arm: ownedArm(gearOf(c).arm), chickMode: S.chickMode } }); u.sprite = spriteForChar(c); return u; });
      if (practice) units[0].sprite = spriteForChar(enc.hero);
      for (const e of enc.enemies) e.sprite = spriteForUnit(e);
      const found = practice ? [] : discoverFighters(enc.enemies);
      if (found.length) toast(`🔎 Found ${found.map(c => `<b>${esc(cardName(c))}</b> (${esc(D.universeName(c.u))})`).join(', ')}. ${found.length > 1 ? 'They are' : 'It is'} now selectable in the premade roster.`);
      if (spec.type === 'abyssRoom' && !spec.crossingFight) window.AVAbyss.preparePacts(window.AVAbyssView.current(), units);
      B = E.newBattle(units, enc.enemies, { title: enc.title, known: S.affinityLog, rules: practice ? null : { turnOrder: S.settings.turnOrder || 'rounds', ultMeter: !!S.settings.ultMeter } });
    }
    AU.music(enc.boss ? 'boss' : enc.abyss ? 'abyss' : 'battle');
    // Only after Play Tutorial, until the first win: a line or two, gone after the first move (or the first Ultimate, for a fighter who has one). A lost or fled fight brings it back.
    const firstTip = !practice && S.tutorial === true && !S.settings.auto && !S.wins;
    if (practice) window.AVCombatTutorial.begin(practice, B);
    BT = { B, spec, enc, practice, firstTip, pending: null, waiting: false, timer: null, ended: false, entering: true };
    if (!checkpoint) checkpointFight(false);
    buildBattleLayout();
    renderBattle();
    AU.sfx('encounter');
    const battle = BT, entry = document.querySelector('.battle-entry');
    const ready = () => {
      if (BT !== battle || !battle.entering || battle.held) return;
      clearTimeout(battle.timer);
      battle.entering = false;
      entry.remove();
      document.querySelector('.battle .hud').inert = false;
      renderBattle();
      if (checkpoint?.waiting) {
        battle.waiting = true;
        renderBattle();
        if (S.settings.auto) { battle.waiting=false; aiAgain(E.byUid(B,B.current)); }
      } else battle.timer = setTimeout(loop, actionDelay(350));
    };
    entry.addEventListener('animationend', e => { if (!e.pseudoElement && e.target === entry) ready(); });
    battle.timer = setTimeout(ready, 1500);
    if (!checkpoint && enc.boss && cutsceneMode() !== 'off') {
      const boss = B.units.find(x => x.side === 'enemy' && x.isBoss) || B.units.find(x => x.side === 'enemy');
      const el = boss && boss.moves && (boss.moves.ultimate || boss.moves.basic);
      battle.held = true;
      playCutscene(CUT.bossIntro({ name: boss ? boss.name : enc.title, title: enc.title !== (boss && boss.name) ? enc.title : '', color: (ELEMENTS[(el && el.element) || boss?.element] || {}).color || '#7832b4', sprite: boss ? spriteForUnit(boss) : 'cls_FIGHTER' }), 'Boss battle', () => { battle.held = false; ready(); });
    }
  }

  const delay = ms => ms / (S.settings.speed || 1);
  const actionDelay = ms => Math.max(delay(ms), (BT?.scene?.remainingActionMs?.() || 0) + 100);
  function loop() {
    if (!BT || BT.ended) return;
    const B = BT.B;
    if (BT.practice?.meet) return renderBattle(); // the first card waits for its button
    if (B.over) return endBattle();
    BT.syncView();
    const learner = BT.practice && B.units[0], focused = learner?.focusCount;
    if (B.turn) checkpointFight(false);
    BT.waveSpent = null;
    const r = E.nextTurn(B);
    if (learner && r.unit === learner && learner.focusCount > focused) {
      const practice = BT.practice;
      // Hold on the real, spent Focus turn so the player can examine what changed.
      if (window.AVCombatTutorial.complete(practice, 'focus')) {
        window.AVCombatTutorial.begin(practice, B);
        practice.pause = true;
        renderBattle();
        return;
      }
    }
    renderBattle();
    if (B.over) return setTimeout(endBattle, actionDelay(1200));
    if (r.skipped) return (BT.timer = setTimeout(loop, actionDelay(900)));
    const u = r.unit;
    if (u.side === 'enemy' || S.settings.auto) {
      BT.waiting = false;
      BT.timer = setTimeout(() => {
        if (!BT || BT.ended) return;
        const c = BT.practice ? { action: window.AVCombatTutorial.foeAction(BT.practice), target: B.units[0].uid } : E.aiChoose(B, u), battle = BT;
        actionCutscene(u, c.action, () => {
          if (BT !== battle || BT.ended) return;
          const hpBefore = B.units[0].hp;
          const res = E.act(B, u, c.action, c.target);
          if (!res.ok) E.act(B, u, 'block');
          if (BT.practice && c.action === 'special') window.AVCombatTutorial.noteBlock(BT.practice, E, B, hpBefore);
          if (res.armTrained) save();
          renderBattle();
          // Summons are free actions: the same fighter acts again.
          if (res.ok && res.keepTurn) { BT.timer = setTimeout(() => { if (BT && !BT.ended) aiAgain(u); }, actionDelay(800)); return; }
          BT.timer = setTimeout(loop, actionDelay(1000));
        });
      }, delay(u.side === 'enemy' ? 650 : 400));
    } else {
      BT.waiting = true; BT.pending = null;
      checkpointFight(true);
      renderBattle();
    }
  }

  function aiAgain(u) {
    const B = BT.B;
    if (B.over) return setTimeout(endBattle, actionDelay(1000));
    if (u.side === 'party' && !S.settings.auto) { BT.syncView(); BT.waiting = true; BT.pending = null; return renderBattle(); }
    let c = E.aiChoose(B, u);
    if (c.action === 'summon') c = { action: 'basic', target: (E.foesOf(B, u)[0] || {}).uid };
    const battle = BT;
    actionCutscene(u, c.action, () => {
      if (BT !== battle || BT.ended) return;
      const res = E.act(B, u, c.action, c.target);
      if (!res.ok) E.act(B, u, 'block');
      if (res.armTrained) save();
      renderBattle();
      if (c.action === 'resolve' && res.keepTurn) { BT.timer = setTimeout(() => { if (BT && !BT.ended) aiAgain(u); }, actionDelay(800)); return; }
      BT.timer = setTimeout(loop, actionDelay(1000));
    });
  }
  function chooseAction(action) {
    if (BT.practice) {
      const step = window.AVCombatTutorial.current(BT.practice);
      if (BT.practice.pause || !BT.waiting) return;
      if (step?.action !== action) return toast(`Press ${step.name}, the button with the green outline.`);
    }
    const B = BT.B; const u = E.byUid(B, B.current);
    const list = E.actionList(B, u), entry = list.find(a => a.action === action);
    if (!entry || entry.locked) return;
    if (BT.firstTip && window.AVCombatTutorial.firstFightDone(list, action)) { BT.firstTip = false; renderFirstTip(); }
    if (entry.sealed) return toast('Strategy sealed this Summon for this battle.');
    if (entry.requiresLevel) return toast(`${action === 'blitz' ? 'Blitz' : 'Resolve'} unlocks at Lv ${D.RESOLVE_UNLOCK}.`);
    if (entry.needsCharge) return toast(`Ultimate ${entry.ult.now}% charged. Focus and fight to fill it.`);
    if (!entry.enabled) return toast(action === 'focus' ? `Focus requires ${D.UNBOUND.staminaThreshold} ST or less.` : action === 'blitz' ? (entry.requiresFocus ? 'Blitz unlocks after your first Focus this battle. Assassins can Blitz from the start.' : `You can only Blitz at ${D.BLITZ_MAX} ST or lower.`) : action === 'resolve' ? 'Resolve unlocks after you focus once (and only once per battle).' : action === 'summon' ? (entry.requiresResolve ? 'Use Resolve to unlock your summon.' : 'Your summon returns after your next Focus.') : 'Not enough stamina!');
    if (entry.target === 'enemy' || entry.target === 'ally' || entry.target === 'any' || entry.target === 'all') {
      if (BT.practice && entry.target === 'all') return doAct(action, u.uid);
      const cands = entry.target === 'enemy' ? E.foesOf(B, u) : entry.target === 'ally' ? E.alliesOf(B, u) : entry.target === 'all' ? E.alive(B) : E.alive(B).filter(x => x !== u);
      if (cands.length === 1) return doAct(action, cands[0].uid);
      BT.pending = BT.pending === action ? null : action;
      return renderBattle();
    }
    doAct(action, null);
  }
  function doAct(action, target) {
    const B = BT.B; const u = E.byUid(B, B.current), battle = BT;
    if (BT.cutting) return;
    BT.cutting = true;
    actionCutscene(u, action, () => { if (BT === battle) { BT.cutting = false; resolveAct(action, target); } });
  }
  function resolveAct(action, target) {
    const B = BT.B; const u = E.byUid(B, B.current);
    const res = E.act(B, u, action, target);
    if (!res.ok) return toast(res.msg);
    if (res.armTrained) save();
    if (BT.practice) {
      window.AVCombatTutorial.complete(BT.practice, action);
      window.AVCombatTutorial.begin(BT.practice, B);
      if (!window.AVCombatTutorial.current(BT.practice)) {
        BT.waiting = false;
        renderBattle();
        BT.timer = setTimeout(() => finishPractice(B.winner === 'party'), actionDelay(1800)); // long enough to see the dummy fall
        return;
      }
    }
    BT.pending = null;
    BT.waveSpent = res.waveSpent || null;
    if (res.keepTurn) {
      BT.waiting = false; renderBattle();
      BT.timer = setTimeout(() => { if (BT && !BT.ended) { BT.waiting = true; checkpointFight(true); renderBattle(); } }, actionDelay(800));
      return;
    }
    if (B.over) { BT.waiting = false; renderBattle(); BT.timer = setTimeout(endBattle, actionDelay(1200)); return; }
    BT.waiting = false;
    renderBattle();
    BT.timer = setTimeout(loop, actionDelay(1000));
  }

  // Arcade battle HUD. Plates, deck and dock only read battle state; every rule lives in the engine.
  // Godot: each plate is a PanelContainer scene; the deck a GridContainer of Buttons; the dock an HBoxContainer.
  const shortNum = n => { n = Math.max(0, Math.round(n)); return n >= 1e5 ? `${Math.round(n / 1e3)}k` : n >= 1e4 ? `${(n / 1e3).toFixed(1).replace(/\.0$/, '')}k` : fmt(n); };
  const clsName = c => c ? c[0] + c.slice(1).toLowerCase() : '';
  /** Statuses with an emblem of their own (js/status.js id to emblem key); the rest show their emoji. */
  const STATUS_MARK = { shield: 'shield', barrier: 'barrier', parry: 'parry', blocking: 'block', focus: 'focus' };
  /** Status icons for a plate: the shared status list plus the per-fighter counters it does not carry. */
  function plateEffects(u) {
    const list = window.AVStatus.list(u).map(s => ({ icon: EM.mark(STATUS_MARK[s.id]) || s.icon, n: typeof s.value === 'number' && s.value > 1 ? shortNum(s.value) : '', tone: s.tone, label: s.label, term: `status:${s.id}` }));
    if (u.ult != null && u.moves.ultimate) list.unshift({ icon: EM.mark('ultimate'), n: E.ultReady(u) ? 'MAX' : `${Math.floor(u.ult)}%`, tone: E.ultReady(u) ? 'buff' : '', label: E.ultReady(u) ? 'Ultimate charged' : `Ultimate ${Math.floor(u.ult)}% charged` });
    if (u.sneak > 0) list.unshift({ icon: '🥷', n: u.sneak > 1 ? u.sneak : '', tone: 'buff', label: `Sneak Attack ${u.sneak}` });
    if (u.dmgCheck && u.dmgCheck.turns > 0) list.unshift({ icon: '⏱️', n: u.dmgCheck.turns, tone: 'debuff', label: `Damage check: ${fmt(Math.max(0, u.dmgCheck.need - (u.dmgCheck.start - u.hp)))} in ${u.dmgCheck.turns}` });
    return list;
  }
  /** Live battle stats for a fighter: ATK, DEF (Block already folded in), SPD and how many times it has focused. */
  function unitStatChips(u, cls) {
    const rows = [['atk', 'ATK', shortNum(u.atk)], ['def', 'DEF', shortNum(u.def)], ['spd', 'SPD', fmt(u.spd)], ['focus', 'Focus', fmt(u.focusCount || 0)]].slice(0, u.side === 'enemy' ? 3 : 4);
    return `<div class="${cls}" aria-hidden="true">${rows.map(([k, label, v]) => `<span class="${k}${k === 'def' && u.blocking ? ' boost' : ''}" data-term="${k}" title="${label} ${v}${k === 'def' && u.blocking ? ' (blocking)' : ''}"><i>${EM.mark(k)}</i><small>${label}</small><b>${v}</b></span>`).join('')}</div>`;
  }
  /** Phone held sideways or a widescreen: party cards sit in the right-hand column, always shown (matches the CSS media query). */
  const SIDEWAYS = window.matchMedia('(orientation: landscape) and (max-height: 560px), (min-width: 1000px) and (min-height: 561px) and (min-aspect-ratio: 5/4)');
  const sidewaysBattle = () => SIDEWAYS.matches;
  SIDEWAYS.addEventListener?.('change', () => { if (BT && BT.B && !BT.ended && document.getElementById('side-party')) { renderTurns(); renderBattleReadouts(); } });
  /** Turn timeline, left to right: who acts now, then every coming turn from the engine's forecast at current Speed.
   *  A tag marks where a round starts. In a Speed race the bar under a face is how far that fighter is along the track.
   *  Godot: an HBoxContainer of TextureButtons over the same turnTimeline rows, clipped by its parent. */
  function turnsHtml(B) {
    const cur = B.over || !B.current ? null : E.byUid(B, B.current), targets = targetUids();
    const foes = B.units.filter(u => u.side === 'enemy');
    // Foes with the same name get a number, so two of a kind can be told apart in the row.
    const twin = u => { const same = u.side === 'enemy' ? foes.filter(x => x.name === u.name) : []; return same.length > 1 ? same.indexOf(u) + 1 : 0; };
    const tok = (u, { now = false, round, first, skip, charge } = {}) => {
      const why = skip && D.TURN_SKIPS[skip], n = twin(u);
      const label = `${now ? 'Acting now' : 'Coming up'}: ${u.name}${n ? ` ${n}` : ''}, SPD ${fmt(u.spd)}${first && charge != null ? `, ${Math.floor(charge * 100)}% of the way to its turn` : ''}${why ? `, ${why.label}` : ''}`;
      const cls = [u.side, now ? 'now' : '', !now && round > B.round && charge == null ? 'soon' : '', why ? 'skip' : '', BT.inspectUid === u.uid ? 'scanned' : '', targets.includes(u.uid) ? 'targetable' : ''].filter(Boolean).join(' ');
      // The plates and the dock already give the keyboard every fighter, so the row stays out of the tab order.
      return `<span class="ah-turn-slot" role="listitem"><button type="button" tabindex="-1" class="ah-turn ${cls}" data-turn-uid="${u.uid}" title="${esc(label)}" aria-label="${esc(label)}">${pxIcon(spriteForUnit(u), 26, u.side === 'enemy' ? 'transform:scaleX(-1);' : '')}</button>${n ? `<i class="ah-turn-n">${n}</i>` : ''}${why ? `<i class="ah-turn-skip">${why.icon}</i>` : ''}${first && charge != null && !now ? `<i class="ah-turn-charge" style="--c:${Math.round(charge * 100)}%"></i>` : ''}</span>`;
    };
    let round = Math.max(1, B.round), html = `<span class="ah-turns-label" role="listitem" aria-label="Round ${round}">R${round}</span>`;
    if (cur) html += tok(cur, { now: true });
    if (B.over) return html;
    for (const row of E.turnTimeline(B, D.TURN_TIMELINE.turns)) {
      // The tag and the first face of a round stay together, so a tag never ends the row alone.
      const face = tok(E.byUid(B, row.uid), row);
      if (row.round > round) { round = row.round; html += `<span class="ah-turns-round" role="presentation"><span class="ah-turns-label next" role="listitem" aria-label="Round ${round}">R${round}</span>${face}</span>`; }
      else html += face;
    }
    return html;
  }
  /** Draw the timeline if it changed. When a turn has passed, the row slides up one place. */
  function renderTurns() {
    const el = document.getElementById('ah-turns'); if (!el || !BT?.B) return;
    // Beside the arena it heads the HUD column; everywhere else it runs along the top. Godot: reparent, or one scene per layout.
    const home = $app.querySelector(sidewaysBattle() ? '.battle .ah-bottom' : '.battle .ah-top');
    if (el.parentElement !== home) { if (sidewaysBattle()) home.prepend(el); else home.querySelector('.ah-title').after(el); BT.turnsDrawn = null; }
    const html = turnsHtml(BT.B); if (BT.turnsDrawn === html && el.firstChild) return;
    const step = BT.turnsTurn != null && BT.turnsTurn !== BT.B.turn;
    BT.turnsDrawn = html; BT.turnsTurn = BT.B.turn;
    el.innerHTML = html;
    if (step) for (const slot of el.children) slot.classList.add('step');
  }
  function unitHtml(B, u) {
    const hpPct = Math.max(0, 100 * u.hp / u.maxHp);
    const stPct = Math.max(0, Math.min(100, u.stamina));
    const active = B.current === u.uid && !B.over;
    let targetable = false, aff = '';
    if (BT.pending && !u.dead) {
      const cu = E.byUid(B, B.current);
      const entry = E.actionList(B, cu).find(a => a.action === BT.pending);
      targetable = entry && (entry.target === 'enemy' ? u.side !== cu.side : entry.target === 'ally' ? u.side === cu.side : entry.target === 'all' ? true : entry.target === 'any' ? u !== cu : false);
      const strikeMove = entry?.move?.element ? entry.move : (entry?.summon && ELEMENTS[entry.summon.type] && (entry.summon.attack || !ENHANCERS[entry.summon.type])) ? { element: entry.summon.type } : null;
      if (targetable && entry.target === 'enemy' && strikeMove) {
        const matchup = E.moveMatchup(cu, u, strikeMove).affinity;
        if (matchup) aff = `<span class="bp-aff ${matchup.tone}">${esc(matchup.text)}</span>`;
      }
    }
    const fx = plateEffects(u), shown = fx.slice(0, 4);
    const cls = CLASSES[u.cls];
    const label = `${targetable ? 'Target' : 'Inspect'} ${u.name}, level ${u.level}${cls ? ` ${clsName(u.cls)}` : ''}, ${fmt(Math.max(0, u.hp))} of ${fmt(u.maxHp)} HP, ${fmt(u.stamina)} stamina, ATK ${fmt(u.atk)}, DEF ${fmt(u.def)}, SPD ${fmt(u.spd)}, focused ${fmt(u.focusCount || 0)} times${fx.length ? `, ${fx.map(f => f.label).join(', ')}` : ''}`;
    // Party cards stay tucked behind the stage with only the name tab showing; they rise on their turn,
    // as ally targets, while scanned, or for 2 s after a tap on the tab (BT.peek).
    const peek = BT.peek && BT.peek.uid === u.uid && performance.now() < BT.peek.until;
    const up = u.side === 'party' && !u.dead && (active || targetable || peek || BT.inspectUid === u.uid || sidewaysBattle());
    return `<div class="bp ${u.side} ${active ? 'active' : ''} ${u.dead ? 'dead' : ''} ${targetable ? 'targetable' : ''} ${u.isBoss ? 'boss' : ''} ${BT.inspectUid === u.uid ? 'scanned' : ''} ${up ? 'up' : ''}" data-uid="${u.uid}" data-cls="${esc(u.cls || '')}" role="button" tabindex="0" aria-label="${esc(label)}" style="${elc(u.element)}">
      ${aff}${active ? `<span class="bp-turn">${u.side === 'party' ? 'Turn' : 'Acting'}</span>` : ''}${u.isBoss ? '<span class="bp-crown" aria-hidden="true">👑</span>' : ''}
      <div class="bp-face">${pxIcon(spriteForUnit(u), 32, u.side === 'enemy' ? 'transform:scaleX(-1);' : '')}${cls ? `<span class="bp-cls" title="${esc(clsName(u.cls))}: ${esc(cls.desc)}">${clsEm(u.cls)}</span>` : ''}</div>
      <div class="bp-body">
        ${u.side === 'party' ? `<i class="bp-tabhp ${hpPct < 30 ? 'low' : ''}" style="width:${hpPct}%" aria-hidden="true"></i>` : ''}<div class="bp-name"><b>${esc(u.name)}</b><span class="bp-lv">${u.level}</span><span class="bp-el" title="${esc(u.element)}">${elEm(u.element)}</span></div>
        <div class="bp-hp ${hpPct < 30 ? 'low' : ''}" aria-hidden="true"><i style="width:${hpPct}%"></i><span>${shortNum(u.hp)}<small>/${shortNum(u.maxHp)}</small></span></div>
        <div class="bp-st" aria-hidden="true"><i style="width:${stPct}%"></i><span>${fmt(u.stamina)}</span></div>
        ${unitStatChips(u, 'bp-stats')}
        ${shown.length ? `<div class="bp-fx" aria-hidden="true">${shown.map(f => `<span class="${f.tone || ''}"${f.term ? ` data-term="${f.term}"` : ''} title="${esc(f.label)}">${f.icon}${f.n !== '' ? `<b>${f.n}</b>` : ''}</span>`).join('')}${fx.length > 4 ? `<span class="more">+${fx.length - 4}</span>` : ''}</div>` : ''}
      </div>
    </div>`;
  }

  // Attack power reads as a big number beside a burst glyph; the word "AP" stays in the tooltip and aria label.
  const apNum = (n, label, badge = '') => `<span class="ah-ap"><svg class="ah-ap-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5l2.6 6.3 6.9-1.6-4.9 5.1 4.9 5.1-6.9-1.6L12 22.5l-2.6-7.7-6.9 1.6 4.9-5.1-4.9-5.1 6.9 1.6z"/></svg><b>${fmt(n)}</b>${badge}${label ? `<em class="ah-el">${esc(label)}</em>` : ''}</span>`;
  /** One move on the Fighter Scan, drawn like the battle deck: power right now, cost, and what the move does.
   *  Tapping it opens the full rule. Godot: the deck's move card scene with a description line. */
  function scanMoveCard(B, u, a) {
    const slot = D.SLOT_LABEL[a.action], m = a.move;
    if (a.locked || !m) return `<div class="scan-move locked"><span class="ah-tag" aria-hidden="true"></span><span class="ah-slot">${EM.mark(a.action)}${slot}</span><span class="ah-name">${a.locked ? '🔒 Locked' : 'Empty'}</span>${a.locked ? `<span class="scan-does">Unlocks at Lv ${D.SLOT_UNLOCK[a.action]}</span>` : ''}</div>`;
    const { ap, wind, atCap } = E.movePower(B, u, m), en = m.type && ENHANCERS[m.type];
    const does = en ? D.enhancerDoes(m.type, ap) : ELEMENTS[m.element]?.short || '';
    const cost = a.needsCharge ? `${EM.mark('ultimate')}${a.ult.now}%` : a.cost === 0 ? 'Free' : `${a.cost} ST`;
    const side = en ? (atCap ? 'MAX' : '') : wind ? `WIND +${fmt(wind)} DMG` : m.element;
    return `<button type="button" class="scan-move slot-${a.action} ${en ? 'enh' : ''}" data-scan-key="move:${a.action}" style="${en ? '' : `${elc(m.element)};`}${elementArt(en ? m.type : m.element, en ? m : undefined)}" aria-label="${esc(`${m.name}, ${slot}, ${en ? `${en.tag} enhancer` : m.element}, power ${fmt(ap)}, ${a.needsCharge ? `${a.ult.now}% charged` : a.cost === 0 ? 'free' : `${a.cost} stamina`}. ${does}`)}"><span class="ah-tag" aria-hidden="true"></span><span class="ah-cost ${a.needsCharge ? 'charge' : a.cost === 0 ? 'free' : ''}">${cost}</span><span class="ah-slot">${EM.mark(a.action)}${slot}${u.arm?.move?.id === m.id && m.armLevel ? ` · Arm Lv ${m.armLevel}` : m.abyssArm ? ' · Arm' : ''}</span><span class="ah-name">${en ? enhEm(m.type) : elEm(m.element)} ${esc(m.name)}</span>${apNum(ap, side, en ? `<span class="enh-tag">${esc(en.tag)}</span>` : '')}<span class="scan-does">${esc(does)}</span></button>`;
  }

  /** The move deck: four move cards plus the tactic pills. Block lives on the dock's right flank. */
  function actionsHtml(B) {
    const u = E.byUid(B, B.current);
    const acting = (who, line) => `<div class="ah-acting ${who ? who.side : ''}">${who ? `<div class="ah-acting-face">${pxIcon(spriteForUnit(who), 48, who.side === 'enemy' ? 'transform:scaleX(-1);' : '')}</div>` : ''}<div class="ah-acting-copy"><small>${who ? (who.side === 'enemy' ? 'Enemy turn' : S.settings.auto ? 'Auto battle' : 'Ally turn') : 'Battle'}</small><b>${line}</b></div></div>`;
    if (B.over) return acting(null, B.winner === 'party' ? 'Victory!' : 'Battle over');
    if (!u) return acting(null, 'Get ready…');
    if (u.side === 'enemy' || !BT.waiting) {
      // Show the spend immediately, even if low stamina triggers an automatic Focus next.
      const wave = BT.waveSpent;
      return acting(u, wave ? `Wave charge: ${fmt(wave.from)} → ${fmt(wave.to)} AP` : `${esc(u.name)} is acting…`);
    }
    const list = E.actionList(B, u);
    const foes = E.foesOf(B, u);
    const preview = foes.find(f => f.uid === BT.hoverUid) || foes.find(f => f.uid === BT.inspectUid) || foes[0];
    const card = a => {
      const slot = D.SLOT_LABEL[a.action];
      if (a.locked) return `<button class="ah-move locked" disabled><span class="ah-tag" aria-hidden="true"></span><span class="ah-slot">${EM.mark(a.action)}${slot}</span><span class="ah-name">🔒 Locked</span><span class="ah-sub">Unlocks Lv ${D.SLOT_UNLOCK[a.action]}</span></button>`;
      const m = a.move;
      const { ap, wind, atCap } = E.movePower(B, u, m);
      const armed = u.arm?.move?.id === m.id && m.armLevel;
      const armLabel = armed ? ` · Arm Lv ${m.armLevel}` : m.abyssArm ? ' · Arm' : '';
      if (m.type) {
        const en = ENHANCERS[m.type];
        // On the battle card, keep Destruction on one line and leave its signature name in the tooltip.
        const compact = m.type === 'DESTRUCTION';
        const name = compact ? 'Destruction' : m.name;
        const does = D.enhancerDoes(m.type, ap);
        const tip = m.type === 'WAVE' ? `${en.desc} Power ${fmt(ap)} of ${fmt(m.ap)}${atCap ? ' (maximum)' : ''}.` : compact ? `${m.name} · ${en.desc} Power ${fmt(ap)}.` : `${en.tag}: ${D.enhancerWords(m.type, Math.round(ap))}`;
        return `<button style="${elementArt(m.type, m)}" class="ah-move enh ${atCap ? 'wave-max' : ''} ${BT.pending === a.action ? 'pending' : ''}" data-act="${a.action}" ${a.enabled ? '' : 'disabled'} title="${esc(tip)}" aria-label="${esc(name)}, ${esc(en.tag)} enhancer, ${esc(does)}, ${a.cost} stamina, power ${fmt(ap)}${atCap ? ', maximum' : ''}"><span class="ah-tag" aria-hidden="true"></span><span class="ah-cost">${a.cost}</span><span class="ah-slot">${EM.mark(a.action)}${slot}${armLabel}</span><span class="ah-name${name.length > 14 ? ' long-enh' : ''}">${name.length > 14 ? '' : enhEm(m.type) + ' '}${esc(name)}</span>${apNum(ap, atCap ? 'MAX' : '', `<span class="enh-tag">${esc(en.tag)}</span>`)}</button>`;
      }
      // No multiplier chips on the buttons: weakness shows on the foe card while targeting, the rest in the tooltip.
      const matchup = E.moveMatchup(u, preview, m);
      const notes = [matchup.affinity, ...matchup.defenses].filter(Boolean);
      const details = `${ELEMENTS[m.element].desc} ${m.element === 'DRACONIC' ? 'Fixed' : ''} AP ${fmt(ap)}.${wind ? ` +${fmt(wind)} Wind damage before affinities.` : ''}${preview ? ` Against ${preview.name}: ${notes.length ? notes.map(n => n.long || n.text).join('; ') : 'normal affinity; no active protection interaction'}.` : ''}`;
      // A free Sneak Attack turns the whole card black and its element stripe reads SNEAK.
      const sneak = a.cost === 0 && u.sneak > 0 && !a.needsCharge;
      return `<button class="ah-move slot-${a.action} ${sneak ? 'sneak' : ''} ${BT.pending === a.action ? 'pending' : ''}" data-act="${a.action}" ${a.enabled ? '' : 'disabled'} style="${elc(m.element)};${elementArt(m.element)}" title="${esc(armed ? m.element : details)}" aria-label="${esc(m.name)}, ${slot}, ${sneak ? 'free Sneak Attack, ignores protections' : a.needsCharge ? `${a.ult.now}% charged` : a.cost === 0 ? 'free' : `${a.cost} stamina`}, AP ${fmt(ap)}${wind ? `, plus ${fmt(wind)} Wind damage` : ''}${preview ? ` versus ${esc(preview.name)}` : ''}${notes.length ? `: ${esc(notes.map(n => n.text).join(', '))}` : ''}"><span class="ah-tag" aria-hidden="true">${sneak ? 'Sneak' : ''}</span>${sneak ? '' : a.needsCharge ? `<span class="ah-cost charge">${EM.mark('ultimate')}${a.ult.now}%</span>` : `<span class="ah-cost ${a.cost === 0 ? 'free' : ''}">${a.cost === 0 ? 'Free' : a.cost}</span>`}<span class="ah-slot">${EM.mark(a.action)}${slot}${armLabel}</span><span class="ah-name">${elEm(m.element)} ${esc(m.name)}</span>${apNum(ap, wind ? `WIND +${fmt(wind)} DMG` : m.element)}</button>`;
    };
    // Resolve and Summon share a third row under Ultimate/Enhancer; Blitz and Block are the dock flanks.
    const tac = a => {
      if (a.action === 'resolve') return `<button class="ah-tac resolve" data-act="resolve" ${a.enabled ? '' : 'disabled'} title="After Focus: +${D.RESOLVE_STAMINA} ST, heal, more ATK, less DEF; wakes class and trait bonuses."><b>${EM.ability('resolve')} Resolve</b><small>${a.requiresLevel ? `Lv ${D.RESOLVE_UNLOCK}` : a.enabled ? `+${D.RESOLVE_STAMINA} ST` : u.tr?.digivolvedForm && !u.tr.digiResolved ? 'Focus again' : u.resolved ? 'Used' : 'Focus first' }</small></button>`;
      const sm = a.summon;
      const smEl = (sm.attack || !ENHANCERS[sm.type]) && ELEMENTS[sm.type] ? sm.type : null;
      const sub = a.sealed ? 'Disabled by Strategy' : a.locked ? `Lv ${a.unlockLevel}` : a.requiresResolve ? 'Resolve first' : u.summonUses ? `${smEl ? `${elEm(smEl)} ${smEl} · ` : ''}${u.summonUses} left · free` : 'Focus to recharge';
      return `<button class="ah-tac summon ${BT.pending === 'summon' ? 'pending' : ''}" data-act="summon" ${a.enabled ? '' : 'disabled'} title="${esc(petDesc({ an: sm.ability, ty: sm.type, p: sm.power, attack: sm.attack }))}"><b>${EM.ability('summon')} ${esc(sm.name)}</b><small>${sub}</small></button>`;
    };
    const moves = list.filter(a => D.SLOT_ORDER.includes(a.action));
    const tactics = list.filter(a => ['resolve', 'summon'].includes(a.action));
    return `<div class="ah-moves">${moves.map(card).join('')}${tactics.map(tac).join('')}</div>`;
  }
  /** Targeting prompt, floated over the arena so the deck keeps its size. */
  function promptHtml(B) {
    if (!BT.pending || !BT.waiting || B.over) return '';
    const cu = E.byUid(B, B.current), entry = cu && E.actionList(B, cu).find(a => a.action === BT.pending);
    return `<span>🎯 Tap a glowing ${entry?.target === 'ally' ? 'ally' : (entry?.target === 'any' || entry?.target === 'all') ? 'fighter' : 'foe'}</span><button type="button" class="ah-cancel" data-cancel>Cancel</button>`;
  }

  function targetUids() {
    if (!BT || !BT.pending) return [];
    const B = BT.B, cu = E.byUid(B, B.current);
    const entry = E.actionList(B, cu).find(a => a.action === BT.pending);
    if (!entry) return [];
    return (entry.target === 'enemy' ? E.foesOf(B, cu) : entry.target === 'ally' ? E.alliesOf(B, cu) : entry.target === 'all' ? E.alive(B) : E.alive(B).filter(x => x !== cu)).map(u => u.uid);
  }
  function pickUnit(uid) {
    if (!BT) return;
    if (BT.pending) { if (targetUids().includes(uid)) doAct(BT.pending, uid); return; }
    inspectBattleUnit(BT.inspectUid === uid ? null : uid);
  }

  function inspectBattleUnit(uid) {
    if (BT.inspectUid !== uid) { hideScanTooltip(); BT.scanFull = false; BT.orbitMoves = false; }
    BT.inspectUid = uid;
    renderBattleInspection();
    renderTurns();
    // Plates re-render only on battle updates, so flip the scan/raise classes here.
    for (const el of document.querySelectorAll('.ahud .bp[data-uid]')) {
      const scanned = el.dataset.uid === uid;
      el.classList.toggle('scanned', scanned);
      if (el.classList.contains('party') && !el.classList.contains('dead')) el.classList.toggle('up', scanned || el.classList.contains('active') || el.classList.contains('targetable') || (BT.peek?.uid === el.dataset.uid && performance.now() < BT.peek.until));
    }
    if (BT.waiting) document.getElementById('actions').innerHTML = actionsHtml(BT.B);
    battleInsets();
    BT.scene.inspectUnit?.(uid);
  }

  const scanWord = { fear: 'enh:FEAR', focus: 'focus', focuses: 'focus', resolve: 'resolve', blitz: 'blitz', enhancer: 'enhancer-rule', enhancers: 'enhancer-rule', trait: 'trait-rule', arm: 'arm-rule', title: 'title-rule', summon: 'summon-rule', ap: 'ap', st: 'st', stamina: 'st', hp: 'hp', atk: 'atk', def: 'def', spd: 'spd', speed: 'spd', barrier: 'barrier', barriers: 'barrier', shield: 'shield', shields: 'shield', parry: 'parry', parries: 'parry', block: 'block', blocking: 'block', engagement: 'engagement', critical: 'crit', crit: 'crit', weakness: 'affinity', resistance: 'affinity' };
  const scanWordPattern = /\b(Fear|Focus|Focuses|Resolve|Blitz|Enhancers?|Trait|Arm|Title|Summon|AP|ST|Stamina|HP|ATK|DEF|SPD|Speed|Barriers?|Shields?|Parry|Parries|Block|Blocking|Engagement|Critical|Crit|Weakness|Resistance)\b/gi;
  const scanKey = (key, label) => `<button type="button" class="scan-key" data-scan-key="${esc(key)}">${esc(label)}</button>`;
  // Links known rule words in a text to their tooltip entry (only words the current glossary has).
  const scanRich = text => String(text).split(scanWordPattern).map(part => { const k = scanWord[part.toLowerCase()]; return k && TIP.entries.has(k) ? scanKey(k, part) : esc(part); }).join('');
  const tipName = (key, label) => TIP.entries.has(key) ? scanKey(key, label) : esc(label);
  /** Rule entries shared by every glossary (battle scan, guide, Codex). */
  function ruleGlossary(add) {
    add('focus', 'Focus', 'Battle rule', `Focus triggers automatically when you cannot use any equipped move. Focus restores stamina, heals, raises ATK and DEF, and recharges an eligible summon.`, ['st', 'resolve', 'summon-rule']);
    add('resolve', 'Resolve', 'Battle rule', `After the first Focus, Resolve can be used once to heal, raise ATK, lower DEF, and gain ${D.RESOLVE_STAMINA} ST. It activates class and trait bonuses.`, ['focus', 'trait-rule', 'st']);
    add('enhancer-rule', 'Enhancer', 'Move type', 'An enhancer changes stats, heals, drains resources, or applies a special effect. It costs 20 ST and uses its listed AP.', ['ap', 'st', 'focus']);
    add('trait-rule', 'Universe trait', 'Passive rule', 'A fighter’s universe grants a unique trait. Its effects can trigger from attacks, defense, Focus, Resolve, or other battle events.', ['focus', 'resolve', 'title-rule']);
    add('arm-rule', 'Arm', 'Equipment', 'An equipped arm can add protection, siphon, or power at battle start. Move Arms replace a move while equipped and gain XP when used.', ['title-rule', 'ap', 'shield', 'barrier']);
    add('title-rule', 'Title', 'Equipment', 'A title grants recurring bonuses or a standing battle rule. Its exact effects depend on the equipped title.', ['arm-rule', 'trait-rule', 'focus']);
    add('summon-rule', 'Summon', 'Free action', 'A summon is a free battle action. It normally unlocks after Resolve and recharges on Focus; Summoners begin with two charges.', ['resolve', 'focus', 'enhancer-rule']);
    add('ap', 'AP', 'Combat stat', 'Attack Power determines a move’s damage, healing, or enhancer strength. The move list shows each move’s current AP.', ['enhancer-rule', 'arm-rule']);
    add('st', 'ST', 'Combat stat', 'Stamina pays for battle actions. Focus restores it when you cannot use any equipped move.', ['focus', 'resolve']);
    add('hp', 'HP', 'Combat stat', 'Health Points. A fighter is knocked out when HP reaches zero.', ['shield']);
    add('atk', 'ATK', 'Combat stat', 'Attack sets your Engagement: the higher your ATK against the target\'s DEF, the more of each move\'s AP lands.', ['engagement', 'ap', 'def']);
    add('def', 'DEF', 'Combat stat', 'Defense lowers the Engagement of attacks against you, so each hit lands less of its AP.', ['engagement', 'atk', 'block']);
    add('spd', 'SPD', 'Combat stat', 'Speed influences turn order, accuracy, and evasion.', ['st']);
    add('shield', 'Shield', 'Protection', 'Shield absorbs incoming damage until its HP is depleted.', ['barrier', 'parry', 'block']);
    add('barrier', 'Barrier', 'Protection', 'Each Barrier charge nullifies one incoming attack.', ['shield', 'parry']);
    add('parry', 'Parry', 'Protection', 'Parry reflects part of an incoming attack.', ['barrier', 'shield']);
    add('block', 'Block', 'Battle action', `Block spends ${COST.block} ST to double DEF (Tanks triple it) until your next turn.`, ['st', 'def', 'engagement']);
    add('blitz', 'Blitz', 'Battle action', `At ${D.BLITZ_MAX} ST or less (Lv ${D.RESOLVE_UNLOCK}, after the first Focus), spend all ST to Focus at once: no heal, bigger ATK and DEF gains. It ends your turn, but unlike a normal Focus you don't lose the next one. Your own trait's Focus effect does not fire.`, ['focus', 'st', 'trait-rule']);
    add('engagement', 'Engagement', 'Damage rule', `Base damage is move AP × engagement. Engagement comes from your ATK ÷ the target's DEF: ×${E.engagementMult(50, 100).toFixed(2)} at half their DEF, ×${E.engagementMult(100, 100).toFixed(2)} when even, ×${E.engagementMult(200, 100).toFixed(2)} at double.`, ['atk', 'def', 'ap', 'crit']);
    add('crit', 'Critical hit', 'Hit roll', 'A natural 20 on the d20 hit roll deals ×2.5 damage. A 1 misses; 2–6 deal ×0.7, 16–19 ×1.2. Speed shifts the roll.', ['spd', 'engagement']);
    add('affinity', 'Affinities', 'Damage rule', 'Hitting a Weakness deals ×1.6 damage; a Resistance takes ×0.45. Some foes are immune, absorb or repel an element.', ['engagement']);
  }
  function scanGlossary(u, statuses) {
    const entries = new Map(), add = (key, title, kind, body, links = []) => entries.set(key, { title, kind, body, links });
    ruleGlossary(add);
    add('class', u.cls, 'Class', CLASSES[u.cls]?.desc || 'A fighter class with its own battle bonus.', ['trait-rule', 'resolve']);
    add('element', u.element, 'Element', ELEMENTS[u.element]?.desc || 'Determines damage affinity and attack effects.', ['ap']);
    const personalTrait = fighterTrait(u);
    add('trait', personalTrait?.name || 'No trait', 'Universe trait', personalTrait?.desc || 'This fighter has no universe trait.', ['trait-rule', 'focus', 'resolve']);
    const enh = u.moves.enhancer, en = enh && ENHANCERS[enh.type];
    if (enh) add('enhancer', enh.name, `${D.enhancerTag(enh.type)} enhancer`, en ? D.enhancerWords(enh.type, enh.ap) : 'A stat or resource changing move.', [`enh:${enh.type}`, 'enhancer-rule', 'ap', 'st']);
    for (const m of Object.values(u.moves)) if (ENHANCERS[m.type]) add(`enh:${m.type}`, ENHANCERS[m.type].tag, 'Enhancer keyword', ENHANCERS[m.type].desc, ['enhancer-rule', 'ap']);
    if (u.title) add('title', u.title.n, 'Equipped title', TR.titleDesc(u.title), ['title-rule', 'focus', 'ap']);
    if (u.talisman) add('talisman', talismanName(u.talisman), 'Equipped talisman', talismanDesc(u.talisman), [`element:${u.talisman}`]);
    if (u.arm) add('arm', u.arm.n, 'Equipped arm', armDesc(u.arm), ['arm-rule', 'ap', 'shield']);
    if (u.summon) add('summon', u.summon.name, 'Equipped summon', `${u.summon.ability} · ${u.summon.power} power · ${u.summonUses} charge${u.summonUses === 1 ? '' : 's'} ready.`, ['summon-rule', 'focus', 'resolve']);
    for (const status of statuses) add(`status:${status.id}`, status.label, 'Active effect', status.detail, ['focus', 'resolve']);
    for (const [slot, move] of Object.entries(u.moves)) {
      const kind = `${D.SLOT_LABEL[slot] || slot} move`;
      if (ENHANCERS[move.type]) { add(`move:${slot}`, move.name, kind, `${D.enhancerDoes(move.type, move.ap)}. ${D.enhancerWords(move.type, move.ap)}`, [`enh:${move.type}`, 'enhancer-rule', 'st']); continue; }
      add(`move:${slot}`, move.name, kind, `${move.element === 'DRACONIC' ? `${(u.moves.basic?.ap || 0) + (u.moves.special?.ap || 0)} fixed AP` : `${move.ap} AP`} · ${move.element || 'effect'}. ${ELEMENTS[move.element]?.desc || ''}`, ['ap', 'st']);
    }
    for (const [element, detail] of Object.entries(ELEMENTS)) add(`element:${element}`, element, 'Element', detail.desc, ['ap']);
    return entries;
  }
  /** Glossary for the guide and the Codex: the rules plus every class, element, enhancer, trait, boss tactic,
   *  region, building and item, all read from the data tables. */
  let guideGlossaryCache = null;
  function guideGlossary() {
    if (guideGlossaryCache) return guideGlossaryCache;
    const entries = new Map(), add = (key, title, kind, body, links = []) => entries.set(key, { title, kind, body, links });
    ruleGlossary(add);
    const cap = k => k[0] + k.slice(1).toLowerCase();
    for (const [k, c] of Object.entries(CLASSES)) add(`class:${k}`, cap(k), 'Class', `${c.desc} Stats: HP ×${c.hp}, ATK ×${c.atk}, DEF ×${c.def}, SPD ${c.spd}. Starts with ${allowedEnh(k).map(D.enhancerTag).join(' and ')}.`, [...allowedEnh(k).map(e => `enh:${e}`), 'trait-rule']);
    for (const [k, e] of Object.entries(ELEMENTS)) add(`element:${k}`, cap(k), 'Element', `${e.desc}${e.weak.length ? ` Weak to ${e.weak.map(cap).join(', ')}.` : ''}${e.resist.length ? ` Resists ${e.resist.map(cap).join(', ')}.` : ''}`, [...e.weak.map(w => `element:${w}`), ...e.resist.map(w => `element:${w}`), 'affinity']);
    for (const [k, e] of Object.entries(ENHANCERS)) { const who = Object.keys(CLASSES).filter(c => allowedEnh(c).includes(k)); add(`enh:${k}`, e.tag, `${e.target === 'all' ? 'Any fighter (self, ally, or foe)' : e.target === 'any' ? 'Foe or ally' : e.target === 'enemy' ? 'Foe' : 'Self / ally'} enhancer`, `${e.desc} Costs ${COST.enhancer} ST.${who.length ? ` Starting enhancer for ${who.map(cap).join(' and ')}.` : ' Learn it on the road.'}`, ['enhancer-rule', ...who.map(c => `class:${c}`)]); }
    const hookLinks = { focus: 'focus', oppFocus: 'focus', resolve: 'resolve', blitz: 'blitz', block: 'block', summon: 'summon-rule' };
    for (const [u, T] of Object.entries(TR.TRAITS)) if (!DISABLED_UNIVERSES.has(u)) add(`trait:${u}`, T.name, `${u} trait`, T.desc, ['trait-rule', ...new Set(Object.keys(hookLinks).filter(h => typeof T[h] === 'function').map(h => hookLinks[h]))]);
    if (D.NEW_TRAITS.on) for (const [k, T] of Object.entries(TR.NEW_TRAITS)) add(`trait:${k}`, T.name, 'Playtest trait', T.desc, ['trait-rule']);
    for (const [k, m] of Object.entries(D.MECHANICS)) add(`mech:${k}`, m.name, 'Boss tactic', m.desc, []);
    D.REGIONS.forEach((r, i) => { const boss = r.stages[r.stages.length - 1].boss; add(`region:${r.id}`, r.name, `Region · Lv ${r.minLevel}+`, `${r.desc}${WD.TOWNS[i] ? ` Town: ${WD.TOWNS[i].name}.` : ''}${boss ? ` Boss: ${boss.name}.` : ''}`, (boss?.mechanics || []).map(k => `mech:${k}`)); });
    for (const [k, p] of Object.entries(WD.PLACE_INFO)) add(`place:${k}`, ({ inn: 'Inn', item: 'Item Shop', arcana: 'Arcana', dojo: 'Dojo', guild: 'Guild Hall' })[k] || k[0].toUpperCase() + k.slice(1), 'Building', p.blurb, []);
    for (const [k, it] of Object.entries(ITEMS)) add(`item:${k}`, it.name, 'Item', `${it.desc}${it.noShop ? '' : ` ${it.price} gold.`}`, []);
    return (guideGlossaryCache = entries);
  }

  function hideScanTooltip() {
    const pop = document.getElementById('scan-tooltip');
    if (pop) pop.hidden = true;
    clearTimeout(TIP.closeTimer); clearTimeout(TIP.hoverTimer); TIP.stack = []; TIP.pinned = false;
  }
  function showScanTooltip(key, anchor, nested = false, pinned = false) {
    if (!TIP.entries.has(key)) return;
    const pop = tipEl();
    clearTimeout(TIP.closeTimer);
    if (!pop.hidden && TIP.stack?.at(-1) === key) { TIP.pinned ||= pinned; return; }
    const keepPosition = nested && !pop.hidden, previousLeft = pop.style.left, previousTop = pop.style.top;
    TIP.stack = nested && TIP.stack?.length ? [...TIP.stack, key] : [key];
    TIP.pinned = pinned || TIP.pinned || false;
    const entry = TIP.entries.get(key);
    pop.innerHTML = `<div class="scan-tip-head"><div><small>${esc(entry.kind)}</small><h4>${esc(entry.title)}</h4></div><div class="scan-tip-actions">${TIP.stack.length > 1 ? '<button type="button" data-scan-back aria-label="Back to previous detail">←</button>' : ''}<button type="button" data-scan-close aria-label="Close detail">✕</button></div></div><p>${scanRich(entry.body)}</p>${entry.links.length ? `<div class="scan-tip-links"><small>RELATED</small>${entry.links.filter(k => TIP.entries.has(k) && k !== key).map(k => scanKey(k, TIP.entries.get(k).title)).join('')}</div>` : ''}`;
    pop.hidden = false;
    if (keepPosition) { pop.style.left = previousLeft; pop.style.top = previousTop; return; }
    const panel = (TIP.panel?.isConnected ? TIP.panel : document.getElementById('battle-inspect') || document.body).getBoundingClientRect();
    const width = pop.getBoundingClientRect().width;
    const left = panel.right + width + 12 < innerWidth ? panel.right + 8 : panel.left - width - 8 > 0 ? panel.left - width - 8 : Math.max(8, innerWidth - width - 8);
    pop.style.left = `${left}px`;
    pop.style.top = `${Math.max(8, Math.min((anchor?.getBoundingClientRect()?.top || panel.top) - 12, innerHeight - pop.getBoundingClientRect().height - 8))}px`;
  }

  /** Keep what the party learned about each foe's affinities for later fights (S.affinityLog by creature). */
  function recordAffinities(B) {
    const intel = B.intel?.party || {};
    for (const u of B.units) {
      if (u.side !== 'enemy' || !intel[u.uid]) continue;
      const key = E.creatureKey(u);
      S.affinityLog[key] = { ...(S.affinityLog[key] || {}), ...intel[u.uid] };
    }
  }

  // ---- Fighter bubbles: tapping a fighter floats its scan around it in the arena (name, HP, stats, effects, trait,
  // moves), with Full scan opening the big panel. Needs the 3D arena's screenAnchor; the 2D fallback keeps the panel.
  // Godot: a Control layer whose position follows Camera3D.unproject_position every frame.
  const ORBIT_STATS = [['atk', EM.mark('atk'), 'ATK'], ['def', EM.mark('def'), 'DEF'], ['spd', EM.mark('spd'), 'SPD'], ['st', '⚡', 'ST']];
  function orbitHtml(u, statuses, trait) {
    const cls = CLASSES[u.cls], el = ELEMENTS[u.element], hpPct = Math.max(0, Math.min(100, u.hp / u.maxHp * 100));
    const bubble = (key, icon, value, label, tone = '') => `<button type="button" class="ao-b ${tone}" data-scan-key="${esc(key)}" aria-label="${esc(label)}"><i>${icon}</i>${value !== '' ? `<b>${esc(value)}</b>` : ''}<small>${esc(label)}</small></button>`;
    const moves = Object.entries(u.moves).map(([slot, m]) => `<button type="button" class="ao-move" data-scan-key="move:${esc(slot)}"><b>${esc(m.name)}</b><small>${fmt(m.element === 'DRACONIC' ? (u.moves.basic?.ap || 0) + (u.moves.special?.ap || 0) : m.ap)} AP</small></button>`);
    const shown = statuses.slice(0, trait ? 3 : 4);
    let left, right;
    if (BT.orbitMoves) { left = moves.filter((_, i) => i % 2 === 0).join(''); right = moves.filter((_, i) => i % 2).join(''); }
    else {
      left = ORBIT_STATS.map(([key, icon, label]) => bubble(key, icon, fmt({ atk: u.atk, def: u.def, spd: u.spd, st: u.stamina }[key]), label, key)).join('');
      right = shown.map(s => bubble(`status:${s.id}`, EM.mark(STATUS_MARK[s.id]) || s.icon, typeof s.value === 'number' ? shortNum(s.value) : '', s.label.replace(/\s*[\d,./]+$/, ''), `fx ${s.tone}`)).join('')
        + (statuses.length > shown.length ? `<button type="button" class="ao-b more" data-orbit="full" aria-label="All active effects"><b>+${statuses.length - shown.length}</b><small>MORE</small></button>` : '')
        + (trait ? bubble('trait', '✨', '', 'TRAIT', 'trait') : '');
    }
    return `<div class="ao-ring" role="group" aria-label="${esc(u.name)}">
      <div class="ao-top"><div class="ao-name${u.side === 'party' ? '' : ' foe'}"><span class="ao-lv">LV ${u.level}</span>${u.side === 'party' ? '' : (eng => eng ? EM.engagement(eng.key, 22, `${eng.name} against ${u.name}`) : '')(E.engagementAgainst(BT.B, u))}<b>${esc(u.name)}</b>${cls ? `<button type="button" class="ao-tag" data-scan-key="class">${clsEm(u.cls)} ${esc(clsName(u.cls))}</button>` : ''}<button type="button" class="ao-tag" data-scan-key="element">${elEm(u.element)} ${esc(u.element[0] + u.element.slice(1).toLowerCase())}</button><button type="button" class="ao-x" data-orbit="close" aria-label="Close fighter bubbles">✕</button></div>
        <div class="ao-hp ${hpPct < 30 ? 'low' : ''}"><i style="width:${hpPct}%"></i><span>${fmt(Math.max(0, u.hp))} / ${fmt(u.maxHp)}</span></div></div>
      <div class="ao-col l${BT.orbitMoves ? ' moves' : ''}">${left}</div><div class="ao-col r${BT.orbitMoves ? ' moves' : ''}">${right}</div>
      <div class="ao-btns"><button type="button" class="ao-btn${BT.orbitMoves ? ' on' : ''}" data-orbit="moves" aria-pressed="${!!BT.orbitMoves}">⚔ Moves</button><button type="button" class="ao-btn pink" data-orbit="full">📋 Full scan</button></div>
    </div>`;
  }
  /** Keep the bubbles on the fighter while the camera moves, inside the open arena band (never over the HUD). */
  function placeOrbit() {
    const box = document.getElementById('ah-orbit'), ring = box?.firstElementChild;
    if (!box || box.hidden || !ring || !BT?.inspectUid) return;
    const a = BT.scene?.screenAnchor?.(BT.inspectUid), band = document.querySelector('.ahud .ah-spacer')?.getBoundingClientRect(), hud = box.getBoundingClientRect();
    if (a && band) {
      // A party card raised over the arena (its turn, a target) ends the band early on short phones.
      let bottom = band.bottom;
      for (const card of document.querySelectorAll('.ahud .ah-party .bp')) {
        const r = card.getBoundingClientRect();
        if (r.left < band.right && r.right > band.left && r.top > band.top + 120) bottom = Math.min(bottom, r.top - 14);
      }
      // Too little room: the ring shrinks (to 62% at most) rather than cover the HUD.
      const w = ring.offsetWidth, h = ring.offsetHeight, k = Math.max(0.62, Math.min(1, (bottom - band.top - 8) / h)), sw = w * k, sh = h * k, mid = (a.head + a.feet) / 2;
      const x = Math.max(band.left + sw / 2 + 4, Math.min(band.right - sw / 2 - 4, a.x));
      const y = Math.max(band.top + sh / 2 + 4, Math.min(bottom - sh / 2 - 4, mid));
      ring.style.transform = `translate(${Math.round(x - hud.left - sw / 2)}px, ${Math.round(y - hud.top - sh / 2)}px) scale(${k.toFixed(3)})`;
      ring.style.visibility = '';
    } else ring.style.visibility = 'hidden';
    BT.orbitFrame = requestAnimationFrame(placeOrbit);
  }
  function renderOrbit(u) {
    const box = document.getElementById('ah-orbit');
    if (!box) return false;
    cancelAnimationFrame(BT.orbitFrame);
    const show = !!u && !u.dead && !BT.scanFull && !!BT.scene?.screenAnchor;
    box.hidden = !show;
    if (BT.scene) BT.scene.quietUid = show ? u.uid : null;
    if (!show) { box.innerHTML = ''; return false; }
    const statuses = window.AVStatus.list(u), trait = fighterTrait(u);
    const scanStatuses = statuses.slice().sort((a, b) => (b.id === 'focus' ? 2 : b.id === 'resolved' ? 1 : 0) - (a.id === 'focus' ? 2 : a.id === 'resolved' ? 1 : 0));
    useTips(scanGlossary(u, statuses), null);
    if (TIP.stack?.length && !TIP.entries.has(TIP.stack.at(-1))) hideScanTooltip();
    const keep = box.firstElementChild?.style.transform;
    box.innerHTML = orbitHtml(u, scanStatuses, trait);
    if (keep) box.firstElementChild.style.transform = keep;
    else box.firstElementChild.style.visibility = 'hidden';
    placeOrbit();
    return true;
  }

  // Use the card/deck footprint, leaving the turn timeline, arena and dock in place.
  function fitFighterScan(panel) {
    if (!panel.isConnected || panel.hidden) return;
    const rail = document.getElementById('side-party');
    const row = rail.getBoundingClientRect();
    const flank = document.querySelector('#ah-dock .ah-flank').getBoundingClientRect();
    // Portrait plates are raised with a transform. Use their resting height, not the idle bob.
    const raised = sidewaysBattle() ? 0 : Math.max(0, ...Array.from(
      rail.querySelectorAll('.bp.up'), card => card.offsetHeight + 2 - row.height));
    panel.style.height = (flank.top - row.top + raised) + 'px';
  }

  function renderBattleInspection() {
    const panel = document.getElementById('battle-inspect');
    const u = BT.inspectUid && E.byUid(BT.B, BT.inspectUid);
    panel.hidden = renderOrbit(u) || !u;
    if (panel.hidden) {
      panel.scanObserver?.disconnect();
      delete panel.dataset.fighter;
      panel.scanObserver = null;
      if (!u) hideScanTooltip();
      return;
    }
    if (!panel.scanObserver && window.ResizeObserver) {
      panel.scanObserver = new ResizeObserver(() => fitFighterScan(panel));
      for (const node of document.querySelectorAll('#side-party, .ah-stage, #ah-dock')) panel.scanObserver.observe(node);
    }
    if (panel.dataset.fighter !== String(u.uid)) panel.dataset.page = 'moves';
    panel.dataset.fighter = u.uid;
    panel.querySelector('#scan-page').textContent = panel.dataset.page === 'moves' ? 'Build' : 'Moves';
    fitFighterScan(panel);
    panel.querySelector('h3').textContent = u.name;
    // Foes' affinities stay hidden until the party learns them: by hitting them, or with Psychic insight.
    const foe = u.side === 'enemy';
    const pairs = E.affinityPairs(u).filter(([el, kind]) => !foe || E.knownAffinity(BT.B, 'party', u, el) === kind);
    const affinities = [['Weak to', 'weak'], ['Resists', 'resist'], ['Immune to', 'immune'], ['Absorbs', 'absorb'], ['Repels', 'repel']]
      .map(([label, kind]) => [label, pairs.filter(([, k]) => k === kind).map(([el]) => el)]);
    const total = E.affinityPairs(u).length, learned = affinities.reduce((n, [, values]) => n + values.length, 0);
    const trait = fighterTrait(u);
    const statuses = window.AVStatus.list(u);
    const scanStatuses = statuses.slice().sort((a, b) => (b.id === 'focus' ? 2 : b.id === 'resolved' ? 1 : 0) - (a.id === 'focus' ? 2 : a.id === 'resolved' ? 1 : 0));
    useTips(scanGlossary(u, statuses), panel);
    if (TIP.stack?.length && !TIP.entries.has(TIP.stack.at(-1))) hideScanTooltip();
    panel.querySelector('.inspect-content').innerHTML = `
      <div class="inspect-meta">LV ${u.level} <span>✦</span> ${scanKey('class', u.cls)} <span>✦</span> ${scanKey('element', u.element)}</div>
      <div class="inspect-hp"><span>HP</span><b>${fmt(Math.max(0, u.hp))} / ${fmt(u.maxHp)}</b></div>
      <div class="inspect-meter${u.hp / u.maxHp < 0.3 ? ' low' : ''}"><i style="width:${Math.max(0, Math.min(100, u.hp / u.maxHp * 100))}%"></i></div>
      <div class="inspect-stats">${[['ST', u.stamina], ['SPD', u.spd], ['ATK', u.atk], ['DEF', u.def]].map(([label, value]) => `<div><small>${scanKey(label.toLowerCase(), label)}</small><b>${fmt(value)}</b></div>`).join('')}</div>
      <div class="inspect-affinities">${affinities.filter(([, values]) => values.length).map(([label, values]) => `<span><small>${esc(label)}</small>${values.map(v => scanKey(`element:${v}`, v)).join(' ')}</span>`).join('')}${foe && learned < total ? `<span class="aff-unknown"><small>Affinities</small>❔ ${learned} of ${total} learned · hit it or use 🔮 Psychic</span>` : ''}</div>
      <div class="inspect-grid"><div class="inspect-compact"><small>✦ BUILD</small>${u.subclass ? `<span title="${esc(u.subclass)}">Subclass · ${esc(u.subclass)}</span>` : ''}${trait ? `<span>${scanKey('trait', trait.name)}</span>` : ''}${u.moves.enhancer ? `<span>${scanKey('enhancer', `Enhancer · ${u.moves.enhancer.name}`)}</span>` : ''}${u.title ? `<span>${scanKey('title', `Title · ${u.title.n}`)}</span>` : ''}${u.arm ? `<span>${scanKey('arm', `Arm · ${u.arm.n}`)}</span>` : ''}${u.talisman ? `<span>${scanKey('talisman', talismanName(u.talisman))}</span>` : ''}${u.summon ? `<span>${scanKey('summon', `Summon · ${u.summon.name}`)}</span>` : ''}</div><div class="inspect-compact"><small>ACTIVE EFFECTS</small>${scanStatuses.length ? scanStatuses.slice(0, 4).map(s => `<span class="inspect-status ${s.tone}">${EM.mark(STATUS_MARK[s.id]) || s.icon} ${scanKey(`status:${s.id}`, s.label)}${s.summary ? `<small class="inspect-effect-total" title="${esc(s.detail)}">${esc(s.summary)}</small>` : ''}</span>`).join('') + (scanStatuses.length > 4 ? `<span>${scanKey('status-list', `+${scanStatuses.length - 4} more`)}</span>` : '') : '<span class="inspect-empty">None</span>'}</div></div>
      <div class="inspect-moves"><div>${E.actionList(BT.B, u).filter(a => D.SLOT_ORDER.includes(a.action)).map(a => scanMoveCard(BT.B, u, a)).join('')}</div></div>`;
    if (scanStatuses.length > 4) TIP.entries.set('status-list', { title: 'All active effects', kind: 'Battle status', body: scanStatuses.map(s => `${s.label}: ${s.detail}`).join(' · '), links: scanStatuses.map(s => `status:${s.id}`) });
  }

  /** The tutorial player's first fight: a line or two under the foes, on their own turns only. */
  function renderFirstTip() {
    const tip = document.getElementById('ah-tip');
    if (!tip) return;
    const u = BT.firstTip && BT.waiting && E.byUid(BT.B, BT.B.current), now = u ? window.AVCombatTutorial.firstFight(u, E.actionList(BT.B, u)) : null;
    tip.hidden = !now;
    if (now) tip.innerHTML = `<strong>${esc(now.title)}</strong> <span>${esc(now.text)}</span>`;
    for (const b of document.querySelectorAll('.ahud [data-act]')) b.classList.toggle('tutorial-next', !!now?.act && b.dataset.act === now.act);
  }
  const VIEW_TILE = D.SETTINGS_BOARD.tiles.find(t => t.key === 'battleView');
  /** The setting that holds the battle camera: auto battle keeps its own, so taking control brings the player's camera back. */
  const viewKey = state => state?.settings?.auto ? 'autoView' : 'battleView';
  /** The battle camera in use, as [key, name, what it does]. Saves without the setting get the tile's `start` for it. */
  const battleView = state => VIEW_TILE.options.find(([k]) => k === state?.settings?.[viewKey(state)]) || VIEW_TILE.options.find(([k]) => k === VIEW_TILE.start[viewKey(state)]);
  function battlePlace(spec,state) {
    const biome = spec ? (R.BIOMES[spec.biome] ? spec.biome : D.REGIONS[spec.ri]?.id || 'outskirts') : 'outskirts';
    const site = biome === 'cave' || biome === 'crypt' ? 'cave' : spec?.type === 'rift' || spec?.type === 'crystalfront' || (spec?.type === 'stage' && D.REGIONS[spec.ri]?.stages[spec.si]?.boss) ? 'castle' : spec?.type === 'stage' || state.world.map.startsWith('town:') || biome === 'storm' ? 'town' : ['coast', 'marsh'].includes(biome) ? 'river' : 'wild';
    // a fight in an expansion area, or at one of its bout posts, stands in that area, in its hour
    const areaMap = spec?.area || spec?.mapId, place = areaMap && AR.byMap.has(areaMap) ? AR.battlePlace(state, areaMap, spec.fight || AR.byMap.get(areaMap).area.fights.find(f => f.mission === spec.id)?.key) : null;
    // a fight on a city map stands in a street (js/battle_city.js)
    const city = !place && AJ.scenes.get(spec?.mapId || state.world.map)?.look === 'city';
    return {biome,site,place,city};
  }

  function buildBattleLayout() {
    setView(null);
    const B = BT.B;
    const spec = BT.spec;
    const {biome,site,place,city} = battlePlace(spec,S);
    $app.innerHTML = `<div class="battle full ahud">
      <div class="arena-box"><canvas id="arena" class="arena"></canvas></div>
      <div class="hud" inert>
        <div class="ah-top">
          <div class="ah-title"><span class="ah-enc">${esc(BT.enc.title)}</span><span class="ah-chip round" id="roundtag"></span><button type="button" class="ah-chip auto" id="autochip" hidden title="Auto battle is on. Tap to take control.">🤖 Auto</button><button type="button" class="ah-chip speed" id="spdchip" hidden title="Battle speed"></button><button type="button" class="ah-chip icon" id="logbtn" ${BT.practice ? 'hidden ' : ''}aria-pressed="false" aria-label="Battle log" title="Battle log">📜</button><button type="button" class="ah-chip icon" id="menubtn" aria-label="Battle menu" title="Battle menu">☰</button></div>
          <div class="ah-turns" id="ah-turns" role="list" aria-label="Turn order"></div>
          <div class="ah-logpanel" id="ah-logpanel" hidden><div class="log" id="log"></div></div>
          <div class="ah-foes" id="side-enemy"></div>
        </div>
        <div class="ah-spacer">${BT.practice ? '<aside class="ah-practice" id="ah-practice" aria-live="polite"></aside>' : BT.firstTip ? '<aside class="ah-tip" id="ah-tip" role="status" hidden></aside>' : ''}<div class="battle-status-ribbon" id="battle-status-ribbon" role="status" aria-live="polite" hidden></div><div class="ah-prompt" id="ah-prompt" role="status" hidden></div></div>
        <div class="ah-orbit" id="ah-orbit" hidden></div>
        <div class="ah-bottom">
          <div class="ah-party" id="side-party"></div>
          <div class="ah-stage">
            <div class="ah-deck" id="actions"></div>
            <div class="ah-dock-wrap">
              <aside id="battle-inspect" class="panel battle-inspect" aria-labelledby="fighter-inspect-name" hidden>
                <div class="row inspect-head"><span class="inspect-kicker">SCAN</span><h3 id="fighter-inspect-name"></h3><span class="spacer"></span><button id="scan-page" type="button">Build</button><button class="btn small" id="close-inspect" aria-label="Close fighter details">✕</button></div>
                <div class="inspect-content"></div>
              </aside>
              <div class="ah-dock" id="ah-dock"></div>
            </div>
          </div>
        </div>
        <div class="ah-menu" id="ah-menu" hidden>
          <div class="ah-scrim" data-menu-close></div>
          <div class="ah-menu-card" role="dialog" aria-label="Battle menu">
            <h3>Battle Menu</h3>
            <div class="ah-menu-grid">
              <button type="button" class="ah-mbtn" id="auto" ${BT.practice ? 'hidden' : ''}></button>
              <button type="button" class="ah-mbtn" id="spd"></button>
              <button type="button" class="ah-mbtn" id="snd"></button>
              <button type="button" class="ah-mbtn" id="viewbtn"></button>
              <button type="button" class="ah-mbtn" id="foecards"></button>
              <button type="button" class="ah-mbtn" id="bguide">📖<b>Guide</b><small>Battle rules</small></button>
              <button type="button" class="ah-mbtn danger" id="flee">${BT.practice ? `🏳️<b>${esc(D.TUTORIAL.skip.label)}</b><small>${esc(D.TUTORIAL.skip.small)}</small>` : BT.enc.ambush ? '🏃<b>Run</b><small></small>' : BT.enc.flee ? '🏃<b>Flee</b><small>Leave this fight</small>' : '🏳️<b>Retreat</b><small>No rewards</small>'}</button>
              <button type="button" class="ah-mbtn" data-menu-close>✕<b>Close</b><small>Back to battle</small></button>
            </div>
          </div>
        </div>
      </div>
      <div class="battle-entry${BT.enc.boss ? ' boss-entry' : ''}" role="status">
        <div class="battle-entry-copy"><div class="battle-entry-kicker">${BT.enc.boss ? 'Boss battle' : 'Battle start'}</div><h2>${esc(BT.enc.title)}</h2></div>
      </div>
    </div>`;
    // Full-screen 3D stadium with a cinematic camera; the 2D diorama is the fallback without WebGL.
    const makeScene = () => {
      let scene = null;
      BT.view = battleView(S)[0];
      if (R.Battle3D && R.Battle3D.supported()) {
        try { scene = new R.Battle3D(document.getElementById('arena'), B, { biome, site, place, city, view: BT.view, spriteFor: spriteForUnit, summonSpriteFor, onPick: pickUnit, onResize: battleInsets, renderHeight: battleRenderHeight() }); }
        catch (e) {
          console.warn('3D battle unavailable', e);
          // A canvas that acquired WebGL cannot be reused by the 2D fallback.
          const failed = document.getElementById('arena');
          failed.replaceWith(failed.cloneNode(false));
        }
      }
      if (!scene) scene = new R.BattleScene(document.getElementById('arena'), B, { biome, site, place, spriteFor: spriteForUnit, onPick: pickUnit, onResize: battleInsets });
      BT.scene = scene;
      setView(scene);
    };
    makeScene();
    /** Switch to the battle camera in use, if it changed: the arena is built again around the same fight. */
    const syncView = BT.syncView = () => {
      if (BT.view === battleView(S)[0]) return;
      if (BT.inspectUid) inspectBattleUnit(null);
      setView(null);
      const old = document.getElementById('arena'); old.replaceWith(old.cloneNode(false)); // a released WebGL canvas cannot be used again
      makeScene(); renderBattle();
    };
    const cycleView = () => {
      const all = VIEW_TILE.options.map(([k]) => k); S.settings[viewKey(S)] = all[(all.indexOf(battleView(S)[0]) + 1) % all.length]; save();
      syncView(); renderBattle();
    };
    const toggleAuto = () => {
      if (BT.practice) return;
      S.settings.auto = !S.settings.auto; save();
      // Auto battle has its own camera. Mid-action the switch waits for the next turn (loop), so no attack is cut short.
      if (BT.waiting) syncView();
      if (S.settings.auto && BT.waiting) {
        BT.waiting = false; BT.pending = null;
        const u = E.byUid(B, B.current), c = E.aiChoose(B, u);
        const result = E.act(B, u, c.action, c.target);
        if (result.armTrained) save();
        renderBattle();
        BT.timer = setTimeout(result.keepTurn ? () => aiAgain(u) : loop, actionDelay(900));
        return;
      }
      renderBattle();
    };
    if (BT.practice) document.getElementById('auto').disabled = true;
    on('#ah-practice', 'click', (_, e) => {
      if (!e.target.closest('[data-practice-next]') || !BT.practice?.pause) return;
      BT.practice.pause = BT.practice.meet = false;
      renderBattle();
      clearTimeout(BT.timer); // a quick Start can beat the entry's own timer, and two loops would skip a turn
      BT.timer = setTimeout(loop, actionDelay(300));
    });
    on('#auto', 'click', toggleAuto);
    on('#autochip', 'click', toggleAuto);
    on('#snd', 'click', () => { AU.cycle(); renderBattle(); });
    const cycleSpeed = () => { S.settings.speed = S.settings.speed >= 4 ? 1 : S.settings.speed * 2; save(); renderBattle(); };
    on('#spd', 'click', cycleSpeed);
    on('#spdchip', 'click', cycleSpeed);
    on('#bguide', 'click', () => { setBattleMenu(false); openGuide('battle'); });
    on('#foecards', 'click', () => { S.settings.showFoeCards = S.settings.showFoeCards !== true; save(); renderBattle(); renderBattleReadouts(); });
    on('#viewbtn', 'click', cycleView);
    on('#menubtn', 'click', () => setBattleMenu(!BT.menu));
    on('#ah-menu', 'click', (_, e) => { if (e.target.closest('[data-menu-close]')) setBattleMenu(false); });
    on('#logbtn', 'click', b => {
      BT.logOpen = !BT.logOpen;
      document.getElementById('ah-logpanel').hidden = !BT.logOpen;
      b.setAttribute('aria-pressed', String(BT.logOpen)); b.classList.toggle('on', BT.logOpen);
      renderBattleLog();
      battleInsets();
    });
    on('#flee', 'click', () => {
      if (BT.practice) return leavePractice();
      if (BT.spec.type === 'abyssRoom') return retreatAbyss();
      if (BT.enc.ambush) {
        const B = BT.B; if (!BT.waiting || BT.cutting || B.over) return toast('You can only run on your own turn.');
        setBattleMenu(false); BT.pending = null;
        if (!E.tryRun(B, E.byUid(B, B.current))) { BT.waiting = false; toast('🏃 No way out! That cost your turn.'); renderBattle(); BT.timer = setTimeout(loop, actionDelay(1000)); return; }
        toast('🏃 You got away! They are still waiting on the road.');
      } else if (!confirm(BT.enc.flee ? 'Flee from this encounter?' : 'Retreat? You will get no rewards.')) return;
      clearTimeout(BT.timer); writeBackHp(BT.B); S.battleCheckpoint=null; save(); BT.ended = true; BT = null; enterWorld(true);
    });
    on('#ah-prompt', 'click', (_, e) => { if (e.target.closest('[data-cancel]')) { BT.pending = null; renderBattle(); } });
    // The dock re-renders every turn, so its buttons are delegated. The FAB scans whoever it shows.
    on('#ah-dock', 'click', (_, e) => {
      const b = e.target.closest('button'); if (!b || b.disabled) return;
      if (b.id === 'bfab') { const uid = b.dataset.uid; if (uid) inspectBattleUnit(BT.inspectUid === uid ? null : uid); return; }
      if (b.dataset.act) chooseAction(b.dataset.act);
    });
    // Delegated clicks for the parts that re-render.
    const field = $app.querySelector('.battle .hud');
    // A tucked party card: the first tap raises it for 2 s, a tap on a raised card opens the scan.
    // Targeting and foe plates act at once. A mouse already raises the card on hover, so one click scans.
    const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
    const tapPlate = el => {
      const uid = el.dataset.uid, u = E.byUid(BT.B, uid);
      if (BT.pending || !u || u.side !== 'party' || u.dead || el.classList.contains('up') || finePointer.matches) return pickUnit(uid);
      BT.peek = { uid, until: performance.now() + 2000 };
      el.classList.add('up');
      clearTimeout(BT.peekTimer);
      const battle = BT;
      BT.peekTimer = setTimeout(() => { if (BT === battle && !BT.ended && BT.peek?.uid === uid) { BT.peek = null; renderBattleReadouts(); } }, 2000);
    };
    // An icon or number on a card that is up (or in the strip below) explains itself; the rest of the card opens the scan.
    const explain = el => {
      const card = el?.closest('[data-uid]'), u = card && E.byUid(BT.B, card.dataset.uid);
      if (!u || BT.pending || card.matches('.bp.party:not(.up)')) return false;
      useTips(scanGlossary(u, window.AVStatus.list(u)), el); hideScanTooltip(); showScanTooltip(el.dataset.term, el, false, true);
      const pop = tipEl(), r = el.getBoundingClientRect();
      pop.style.left = `${Math.max(8, Math.min(r.left, innerWidth - pop.offsetWidth - 8))}px`; pop.style.top = `${Math.max(8, r.top - pop.offsetHeight - 8)}px`;
      return true;
    };
    field.addEventListener('click', e => {
      if (explain(e.target.closest('[data-term]'))) return;
      const turn = e.target.closest('[data-turn-uid]'); if (turn) return pickUnit(turn.dataset.turnUid); // targets, or scans, that fighter
      const el = e.target.closest('.bp[data-uid]'); if (el) tapPlate(el);
    });
    field.addEventListener('keydown', e => {
      const el = e.target.closest('.bp[data-uid]');
      if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); tapPlate(el); }
    });
    const hoverCard = e => {
      if (e.pointerType !== 'mouse') return;
      const uid = e.target.closest('.bp[data-uid]')?.dataset.uid ?? e.target.closest('[data-turn-uid]')?.dataset.turnUid ?? null;
      BT?.scene?.hoverUnit?.(uid, 'card');
      const foe = uid && E.byUid(BT.B, uid);
      const next = foe?.side === 'enemy' && !foe.dead ? uid : null;
      if (BT.hoverUid !== next) {
        BT.hoverUid = next;
        if (BT.waiting) drawDeck();
      }
    };
    field.addEventListener('pointerover', hoverCard);
    field.addEventListener('pointermove', hoverCard);
    field.addEventListener('pointerout', e => {
      if (e.pointerType === 'mouse' && !e.relatedTarget?.closest?.('.bp[data-uid], [data-turn-uid]')) {
        BT?.scene?.hoverUnit?.(null, 'card');
        if (BT.hoverUid) { BT.hoverUid = null; if (BT.waiting) drawDeck(); }
      }
    });
    on('#scan-page', 'click', btn => {
      hideScanTooltip();
      const panel = btn.closest('.battle-inspect');
      const moves = panel.dataset.page !== 'moves';
      panel.dataset.page = moves ? 'moves' : 'build';
      btn.textContent = moves ? 'Build' : 'Moves';
      panel.querySelector('.inspect-content').scrollTop = 0;
    });
    on('#close-inspect', 'click', () => inspectBattleUnit(null));
    on('#ah-orbit', 'click', (_, e) => {
      const b = e.target.closest('[data-orbit]'); if (!b) return;
      hideScanTooltip();
      if (b.dataset.orbit === 'close') { inspectBattleUnit(null); return; }
      if (b.dataset.orbit === 'moves') BT.orbitMoves = !BT.orbitMoves; else BT.scanFull = true;
      renderBattleInspection();
    });
    document.getElementById('actions').addEventListener('click', e => {
      const b = e.target.closest('[data-act]'); if (b && !b.disabled) chooseAction(b.dataset.act);
    });
  }

  // ---- CK3-style nested tooltip, shared by the battle Fighter Scan, the guide and the Codex ----
  // TIP.entries: key -> { title, kind, body, links }. Underlined [data-scan-key] terms open an entry; terms inside
  // the tooltip open nested entries (← goes back). Hover previews on mouse, tap/click pins.
  // Godot: one RichTextLabel popup with meta links (meta_hover_started / meta_clicked) and a back stack.
  const TIP = { entries: new Map(), stack: [], pinned: false, closeTimer: 0, hoverTimer: 0, panel: null };
  const scanButton = target => target.closest?.('[data-scan-key]');
  function tipEl() {
    let pop = document.getElementById('scan-tooltip');
    if (pop) return pop;
    pop = document.createElement('aside');
    pop.id = 'scan-tooltip'; pop.className = 'scan-tooltip'; pop.hidden = true; pop.setAttribute('aria-live', 'polite');
    document.body.appendChild(pop);
    pop.addEventListener('pointerenter', () => clearTimeout(TIP.closeTimer));
    pop.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !TIP.pinned) TIP.closeTimer = setTimeout(hideScanTooltip, 350); });
    pop.addEventListener('pointerover', e => { const b = scanButton(e.target); if (e.pointerType === 'mouse' && b && pop.contains(b)) { clearTimeout(TIP.hoverTimer); TIP.hoverTimer = setTimeout(() => { if (b.isConnected && pop.matches(':hover')) showScanTooltip(b.dataset.scanKey, b, true); }, 480); } });
    pop.addEventListener('pointerout', () => clearTimeout(TIP.hoverTimer));
    pop.addEventListener('click', e => {
      clearTimeout(TIP.hoverTimer);
      if (e.target.closest('[data-scan-close]')) { hideScanTooltip(); return; }
      if (e.target.closest('[data-scan-back]')) { const prior = TIP.stack.at(-2); if (prior) { TIP.stack = TIP.stack.slice(0, -2); showScanTooltip(prior, pop, true, true); } return; }
      const b = scanButton(e.target); if (b) showScanTooltip(b.dataset.scanKey, b, true, true);
    });
    return pop;
  }
  /** Point the tooltip at a glossary and the panel it should sit beside. */
  function useTips(entries, panel) { TIP.entries = entries; TIP.panel = panel || null; }
  const outsideTip = el => !document.getElementById('scan-tooltip')?.contains(el);
  document.addEventListener('pointerover', e => { const b = scanButton(e.target); if (e.pointerType === 'mouse' && b && outsideTip(b)) showScanTooltip(b.dataset.scanKey, b); });
  document.addEventListener('pointerout', e => { if (e.pointerType === 'mouse' && scanButton(e.target) && outsideTip(e.target) && !e.relatedTarget?.closest?.('[data-scan-key], #scan-tooltip')) TIP.closeTimer = setTimeout(() => { if (!TIP.pinned) hideScanTooltip(); }, 350); });
  document.addEventListener('click', e => { const b = scanButton(e.target); if (b && outsideTip(b)) { e.stopPropagation(); e.preventDefault(); showScanTooltip(b.dataset.scanKey, b, false, true); } }, true);
  document.addEventListener('pointerdown', e => { const tip = document.getElementById('scan-tooltip'); if (tip && !tip.hidden && !tip.contains(e.target) && !e.target.closest?.('[data-scan-key]')) hideScanTooltip(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.getElementById('scan-tooltip') && !document.getElementById('scan-tooltip').hidden) { e.stopPropagation(); hideScanTooltip(); } }, true);

  /** Next living fighter after the current one (the round rebuilds when the queue runs dry). */
  function nextActor(B) {
    if (B.over || !B.current) return null;
    return E.byUid(B, E.turnForecast(B, 1)[0]) || null;
  }
  /** Dock: Blitz flank · current-actor FAB ringed by stamina (tap to scan) · Block flank. */
  function dockHtml(B) {
    const cur = E.byUid(B, B.current), mine = cur && cur.side === 'party' && BT.waiting && !B.over;
    const face = cur || B.units.find(x => x.side === 'party');
    const st = face ? Math.max(0, Math.min(100, face.stamina)) : 0;
    const T = face && traitOf(face.universe);
    const fab = `<button type="button" class="ah-fab ${face ? face.side : ''}" id="bfab" ${face ? `data-uid="${face.uid}"` : ''} aria-label="Scan ${face ? esc(face.name) : 'fighter'}" title="${face ? esc([face.name, clsName(face.cls), face.subclass, T && T.name].filter(Boolean).join(' · ')) : ''}" style="--st:${st}">${face ? pxIcon(spriteForUnit(face), 48, face.side === 'enemy' ? 'transform:scaleX(-1);' : '') : ''}${face && CLASSES[face.cls] ? `<span class="ah-fab-cls">${clsEm(face.cls)}</span>` : ''}<span class="ah-fab-st">${face ? fmt(face.stamina) : ''}<small>ST</small></span></button>`;
    const blitz = mine && E.actionList(B, cur).find(a => a.action === 'blitz');
    let left;
    if (blitz) {
      const Tc = traitOf(cur.universe), muted = Tc && Tc.focus && !Tc.blitzKeepsFocus;
      const tip = `Spend all ST and Focus now: bigger ATK/DEF, no heal. Ends this turn; you start the next one at ${D.FOCUS_RECOVERY} ST.${!Tc ? '' : muted ? ` Your ${Tc.name.split(' · ')[0]} focus effect does not trigger.` : ` Your ${cur.universe} trait keeps its Focus effects.`}`;
      // Blitz spends whatever stamina is left. No price while it can't be used: next to the requirement it read as one.
      const sub = blitz.requiresLevel ? `Unlocks Lv ${D.RESOLVE_UNLOCK}` : blitz.requiresFocus ? 'Focus first' : !blitz.enabled ? `Needs ≤ ${D.BLITZ_MAX} ST` : 'Focus now · ends turn';
      left = `<button type="button" class="ah-flank l blitz" data-act="blitz" ${blitz.enabled ? '' : 'disabled'} title="${esc(tip)}"><b>${EM.ability('blitz')} Blitz${blitz.enabled ? ' <em>All</em>' : ''}</b><small>${sub}</small></button>`;
    } else left = `<button type="button" class="ah-flank l blitz" disabled><b>${EM.ability('blitz')} Blitz</b><small>${B.over ? 'Battle over' : cur ? `${esc(cur.name)} acting` : 'Get ready'}</small></button>`;
    const nx = nextActor(B);
    const next = nx ? `Next: ${esc(nx.name)}` : 'New round';
    const block = mine && E.actionList(B, cur).find(a => a.action === 'block');
    const right = mine
      ? `<button type="button" class="ah-flank r go" data-act="block" ${block && block.enabled ? '' : 'disabled'} title="Spend ${COST.block} ST: DEF ×${cur.cls === 'TANK' ? 3 : 2} until your next turn.${cur.cls === 'TACTICIAN' ? ' Block into Focus to craft Strategy.' : ''}"><b>${EM.ability('block')} Block <em>${COST.block}</em></b><small>${next}</small></button>`
      : `<button type="button" class="ah-flank r" disabled><b>${B.over ? 'Done' : 'Wait'}</b><small>${next}</small></button>`;
    // Info strip under the FAB: a party fighter's live ATK / DEF / SPD and Focus count.
    // Always one of your fighters: the one acting, else the next one up in the queue, else the first still standing.
    const ally = cur && cur.side === 'party' ? cur : E.turnForecast(B, 12).map(uid => E.byUid(B, uid)).find(x => x && x.side === 'party' && !x.dead) || B.units.find(x => x.side === 'party' && !x.dead);
    const info = ally ? unitStatChips(ally, `ah-statline${ally === cur ? '' : ' waiting'}`).replace('<div ', `<div data-uid="${ally.uid}" `) : '<div class="ah-statline" aria-hidden="true"></div>';
    return left + fab + right + info;
  }
  function setBattleMenu(open) {
    if (!BT) return;
    BT.menu = !!open;
    const m = document.getElementById('ah-menu');
    if (m) m.hidden = !BT.menu;
    const run = BT.enc.ambush && document.querySelector('#flee small'), B = BT.B; // the chance now: it changes with who still stands and with every try
    if (run) run.textContent = `${runPct(...['party', 'enemy'].map(side => E.alive(B).filter(u => u.side === side)), B.runs || 0)}% · costs a turn`;
    $app.querySelector('.battle')?.classList.toggle('menu-open', BT.menu);
  }
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && BT && BT.menu && !$modal.firstChild) setBattleMenu(false); });

  function renderBattle() {
    if (!BT?.scene || !document.getElementById('arena')) return;
    const B = BT.B;
    for (const unit of B.units) {
      if (unit.tr?.digivolvedForm) BT.scene.setUnitSprite?.(unit.uid, spriteForUnit(unit));
    }
    BT.scene.setSpeed?.(S.settings.speed);
    const impact = BT.entering ? null : BT.scene.consume();
    if (impact != null) {
      const battle = BT;
      battle.readoutsAt = impact;
      setTimeout(() => { if (BT === battle && !BT.ended) renderBattleReadouts(); }, Math.ceil(Math.max(0, impact - performance.now())));
    }
    BT.scene.setTargets(targetUids());
    document.getElementById('roundtag').textContent = `R${B.round} · T${B.turn}`;
    renderTurns();
    const auto = !!S.settings.auto, speed = S.settings.speed || 1;
    document.getElementById('autochip').hidden = !auto;
    const chip = document.getElementById('spdchip');
    chip.hidden = speed === 1; chip.textContent = `⏩ x${speed}`;
    const set = (id, html, on) => { const el = document.getElementById(id); el.innerHTML = html; el.classList.toggle('on', !!on); };
    set('auto', `🤖<b>Auto</b><small>${auto ? 'On' : 'Off'}</small>`, auto);
    set('spd', `⏩<b>Speed</b><small>x${speed}</small>`, speed > 1);
    set('snd', `${AU.icon()}<b>Sound</b><small>${esc(AU.label())}</small>`);
    set('viewbtn', `${VIEW_TILE.icon}<b>Camera</b><small>${esc(battleView(S)[1])}</small>`, true);
    const foeCards = S.settings.showFoeCards === true;
    set('foecards', `👹<b>Enemy cards</b><small>${foeCards ? 'Shown' : 'Hidden'}</small>`, foeCards);
    $app.querySelector('.battle')?.classList.toggle('foes-off', !foeCards);
    const prompt = document.getElementById('ah-prompt'), ph = promptHtml(B);
    prompt.innerHTML = ph; prompt.hidden = !ph;
    document.getElementById('ah-dock').innerHTML = dockHtml(B);
    const deck = document.getElementById('actions');
    drawDeck();
    deck.classList.toggle('waiting', !!BT.waiting && !B.over);
    if (!(performance.now() < BT.readoutsAt)) renderBattleReadouts();
    else battleInsets();
  }
  /** The move buttons. A mouse over a foe redraws them too, so the lesson's outline is put back every time. */
  function drawDeck() {
    document.getElementById('actions').innerHTML = actionsHtml(BT.B);
    renderPracticeHint(); renderFirstTip();
    // Redrawing drops the keyboard's place: give it the next button to press. Godot: grab_focus() on the same button.
    if (!viaKeys || BT.menu || $modal.firstChild || document.activeElement !== document.body) return;
    const next = BT.practice?.pause ? '[data-practice-next]' : !BT.waiting ? null : BT.practice ? '.tutorial-next' : '.ah-move[data-act]:not(:disabled)';
    if (next) document.querySelector('.ahud ' + next)?.focus({ preventScroll: true });
  }
  function renderPracticeHint() {
    const host = document.getElementById('ah-practice');
    if (!host || !BT.practice) return;
    const t = window.AVCombatTutorial, p = BT.practice, step = t.current(p), card = t.card(p, !BT.waiting, BT.B.units[0]);
    if (card && host.dataset.lesson !== card.key) {
      host.dataset.lesson = card.key;
      host.innerHTML = `<small>${esc(card.small)}${card.tag ? `<em class="${card.later ? 'later' : ''}">${esc(card.tag)}</em>` : ''}</small><strong>${esc(card.title)}</strong>${card.note ? `<p class="note">${esc(card.note)}</p>` : ''}<p>${EM.marks(esc(card.text))}</p>${card.press ? `<p class="press">${esc(card.press)}</p>` : ''}${card.button ? `<button type="button" class="btn small primary" data-practice-next>${esc(card.button)}</button>` : ''}`;
    }
    for (const b of document.querySelectorAll('.ahud [data-act]')) {
      b.classList.toggle('tutorial-next', BT.waiting && !p.pause && b.dataset.act === step?.action);
    }
  }

  function renderBattleReadouts() {
    const B = BT.B;
    const party = B.units.filter(u => u.side === 'party'), foes = B.units.filter(u => u.side === 'enemy');
    const sp = document.getElementById('side-party'), se = document.getElementById('side-enemy');
    // Up to 3 fighters a side get full plates; more turn into stacked tokens so each side stays on one row.
    sp.innerHTML = party.map(u => unitHtml(B, u)).join('');
    sp.style.setProperty('--n', party.length); sp.classList.toggle('dense', party.length > 3); sp.dataset.n = party.length;
    se.innerHTML = foes.map(u => unitHtml(B, u)).join('');
    se.style.setProperty('--n', foes.length > 3 ? foes.length : Math.min(3, foes.length)); se.classList.toggle('dense', foes.length > 3);
    renderBattleInspection();
    renderBattleLog();
    const fresh = B.log.slice(BT.statusLogSeen || 0);
    BT.statusLogSeen = B.log.length;
    const update = fresh.filter(l => ['eff', 'dot', 'prot', 'resolve'].includes(l.cls)).at(-1);
    if (update) {
      const ribbon = document.getElementById('battle-status-ribbon');
      ribbon.innerHTML = EM.swap(esc(update.text), update.cls);
      ribbon.className = `battle-status-ribbon ${update.cls}`;
      ribbon.hidden = false;
      clearTimeout(BT.statusTimer);
      const battle = BT;
      BT.statusTimer = setTimeout(() => { if (BT === battle && ribbon.isConnected) ribbon.hidden = true; }, 3300);
    }
    battleInsets();
  }
  /** The log panel is a header toggle; it only renders while open. */
  function renderBattleLog() {
    if (!BT || !BT.logOpen) return;
    document.getElementById('log').innerHTML = BT.B.log.slice(-80).reverse().map(l => `<div class="${l.cls}">${EM.swap(esc(l.text), l.cls)}</div>`).join('');
  }
  /** Tell the arena which parts of the screen the HUD covers, so the camera frames the open space. */
  function battleInsets() {
    if (!BT || !BT.scene || !BT.scene.setInsets) return;
    const box = $app.querySelector('.battle'), top = $app.querySelector('.battle .ah-top'), stage = $app.querySelector('.battle .ah-stage'), rail = document.getElementById('side-party');
    if (!box || !top || !stage || !rail) return;
    const b = box.getBoundingClientRect(), t = top.getBoundingClientRect(), c = stage.getBoundingClientRect(), r = rail.getBoundingClientRect();
    const beside = getComputedStyle(box).getPropertyValue('--ah-side-layout').trim() === '1';
    BT.scene.setInsets({ top: Math.max(0, t.bottom - b.top), bottom: beside ? 0 : Math.max(0, b.bottom - Math.min(r.top, c.top)), right: beside ? Math.max(0, b.right - c.left) : 0, left: 0 });
  }


  // ------------------------------------------------------------------
  //  Rewards
  // ------------------------------------------------------------------
  function writeBackHp(B) {
    for (const u of B.units) {
      if (u.side !== 'party' || !u.charId) continue;
      const c = char(u.charId); if (!c) continue;
      const mx = maxHpOf(c);
      c.hp = u.dead ? 0 : Math.max(1, Math.min(mx, Math.round(u.hp)));
      if (c.hp >= mx) c.hp = null;
    }
  }
  /** Points of the story a Willowmere quest can wait for (`after` in js/willowmere_quests.js). */
  const storyMet = () => ({ boggrin: !BA.held(S) });
  function grantRecruit(id) {
    if (S.recruited.includes(id)) return null;
    const def = D.RECRUITS[id], level = Math.max(1, partyAvgLevel() - 1);
    const ch = E.createCharacter({ name: def.name, cls: def.cls, element: def.element, level, recruitId: id,
      universe: def.universe || 'Unbound', gear: { title: null, arm: null, pet: null }, moves: def.moves || null });
    ch.classTier = D.tierForLevel(ch.level);
    const look = def.look || def.world && FW.worlds.find(w => w.key === def.world)?.dressed?.[def.name]; // somebody of the five worlds who wears their own clothes keeps them
    if (look) { ch.look = JSON.parse(JSON.stringify(look)); ch.spriteMode = 'custom'; }
    { const trait = E.recruitTrait(id); if (trait) ch.testTrait = trait; } // the trait's name, as the battle reads it; the row holds the tuning key
    if (def.sprite) ch.sprite = def.sprite; // somebody of the five worlds keeps the look they stood in
    S.roster.push(ch);
    S.recruited.push(id);
    if (window.AVCompanionStories[id] && !window.AVCompanionStories[id].quiet) S.ws.keys[introKey(id)] = 1; // a quiet story waits to be asked
    if (S.party.length < MAX_PARTY) S.party.push(ch.id);
    return { ch, def };
  }
  function endBattle() {
    if (!BT || BT.ended) return;
    if (BT.practice) return finishPractice(BT.B.winner === 'party');
    if (BT.spec.type === 'abyssRoom' && BT.B.winner === 'party' && !BT.victoryShown && cutsceneMode() !== 'off' && CUT) {
      BT.victoryShown = true;
      const sprites = BT.B.units.filter(x => x.side === 'party' && !x.tr?.copyOf).map(spriteForUnit);
      return playCutscene(CUT.victory({ sprites }), 'Victory', endBattle);
    }
    if (BT.spec.type === 'abyssRoom') return finishAbyssBattle();
    S.battleCheckpoint = null;
    const settled = BT;
    BT.scene?.pause?.(true, 'results');
    BT.ended = true; clearTimeout(BT.timer);
    // Enhancer mastery: off-class enhancers used in this battle count toward unlocking them for the class.
    const mastery = { unlocked: [], progress: [] };
    for (const u of BT.B.units) {
      if (u.side !== 'party' || !u.charId || !u.stats.enh) continue;
      const c = char(u.charId); if (!c) continue;
      const r = E.recordEnhancerUses(PROFILE.enhMastery, c.cls, u.stats.enh);
      mastery.unlocked.push(...r.unlocked); mastery.progress.push(...r.progress);
    }
    if (mastery.unlocked.length || mastery.progress.length) saveProfile();
    // Earned affinities: new weaknesses from critical hits, resistance -> immunity -> Repel/Absorb progress.
    const affinity = [];
    for (const u of BT.B.units) {
      if (u.side !== 'party' || !u.charId || !u.grow) continue;
      const c = char(u.charId); if (!c) continue;
      for (const e of E.recordAffinity(c, u)) affinity.push({ ...e, name: c.name });
    }
    if (mastery.unlocked.length) AU.sfx('levelup', 900);
    const armsLearned = settleLearnedArms();
    const { B, spec, enc } = BT;
    const win = B.winner === 'party';
    const pokemonClinic = spec.trainer === PK.gym.id ? PK.cityClinic : PK.clinic;
    const journey = spec.type === 'animeJourney' ? AJ.scenes.get(spec.mapId) : null;
    const worldQuest = spec.type === 'willowmere' && WQ.quests[spec.id].universe ? WQ.quests[spec.id] : null;
    const winsBefore = S.wins, goldBefore = S.gold, gemsBefore = S.ws.gems, essenceBefore = S.essence;
    const progress = S.universeProgress;
    const floor = spec.type === 'universeTower' ? P.completeFloor(progress, spec, win) : null;
    const dropBonus = floor?.dropBonus || 0;
    writeBackHp(B);
    recordAffinities(B);
    if (floor) partyChars().forEach(fighter => { fighter.hp = null; });
    AU.stopMusic(); AU.sfx(win ? 'victory' : 'defeat');
    let wiped = false;
    if (!win) {
      // Defeat: wake up at the last inn, fully healed, minus some gold.
      wiped = true;
      const lost = Math.round(S.gold * 0.2); S.gold -= lost;
      S.roster.forEach(c => { c.hp = null; });
      if (spec.type === 'pokemon' || spec.type === 'pokemonTrainer') {
        S.world = { map: PK.id, x: pokemonClinic.x, y: pokemonClinic.y + 1, dir: 'up' };
      } else if (spec.type === 'crystalfront') {
        S.world = { map: CF.id, ...CF.home };
      } else if (spec.type === 'wallMariaTitan') {
        S.world = { map: WM.id, x: WM.infirmary.x, y: WM.infirmary.y, dir: WM.infirmary.dir };
      } else if (spec.type === 'digital') {
        S.world = { map: DW.id, x: DW.clinic.x, y: DW.clinic.y, dir: DW.clinic.dir };
      } else if (journey) {
        const { to: map, ...spawn } = journey.retryHere ? AJ.warp(journey.key, journey.spawn) : AJ.warp(journey.campaign.start);
        S.world = { map, ...spawn };
      } else if (worldQuest) {
        const { name, ...bed } = WQS.recovery(worldQuest.universe);
        S.world = bed;
      } else if (spec.type === 'mission') {
        // A lost mission round leaves the party where it opened the Mission Board; won rounds still count.
      } else {
        const t = WD.town(S.lastInn); const inn = t.buildings.find(b => b.type === 'inn');
        S.world = { map: `town:${S.lastInn}`, x: inn.door.x, y: inn.door.y + 1, dir: 'down' };
      }
      BT.lostGold = lost;
    }
    let areaWon = true; // false after a round that is not the last
    const areaFight = journey?.areaMap ? AR.encounter(S, spec.mapId, spec.fight) : null, areaRoad = AR.byMap.get(journey?.areaMap ? spec.mapId : spec.area)?.world, roadBefore = areaRoad && AR.standing(S, areaRoad);
    if (win) {
      S.shopSeed++;
      if (spec.type === 'wallMariaTitan') S.ws.gone[WM.titanUid(spec.titan)] = true;
      if (spec.type === 'digital') S.ws.gone[DW.fightUid(spec.fight)] = true;
      if (journey) {
        if (journeyFight(spec.mapId, spec.fight).area) areaWon = AR.winRound(S, spec.mapId, spec.fight);
        else if (!journeyFight(spec.mapId, spec.fight).repeat) S.ws.gone[AJ.uid(spec.mapId, spec.fight)] = true;
        const commission = RS.records.get(spec.mapId);
        if (commission?.target === spec.fight && journeyFight(spec.mapId, spec.fight).repeat) S.ws.keys[RS.stateKey(commission, 'battle')] = true;
      }
    }
    const mission = spec.type === 'mission' ? missionOf(spec) : null;
    let missionResult = null, missionReward = null;
    // A scenario scene (js/souls_journey.js) is cleared once every foe on its map is down: its scenario counts as done.
    const sceneDone = win && journey ? clearedScenario(spec.mapId) : null;
    let sceneReward = null;
    if (sceneDone) {
      S.ws.keys[MS.doneKey(sceneDone.id)] = 1;
      sceneReward = MS.reward(sceneDone, true);
      S.gold += sceneReward.gold;
      if (sceneReward.essence) progress.essence[sceneDone.universe] = (progress.essence[sceneDone.universe] || 0) + sceneReward.essence;
    }
    const missionGear = [];
    if (win && areaWon && areaFight && AR.byMap.get(spec.mapId).area.operation?.target === spec.fight) {
      for (const [kind,name] of OPS.reward(S,journey.key,E)) {
        const gear = grantGear(kind,name);
        if (gear) missionGear.push(gear);
      }
    }
    if (win && mission) {
      const chapterWasOpen = MS.board(mission.universe).chapters.map((c, i) => MS.chapterOpen(S.ws.keys, MS.board(mission.universe), i + 1));
      missionResult = MS.winRound(S.ws.keys, mission, spec.round);
      if (missionResult.completed) {
        missionReward = MS.reward(mission, missionResult.first);
        S.gold += missionReward.gold;
        if (missionReward.essence) progress.essence[mission.universe] = (progress.essence[mission.universe] || 0) + missionReward.essence;
        if (missionResult.first) for (const [kind, name] of (mission.drops || []).slice(0, D.MISSIONS.gearDrops)) { const g = grantGear(kind, name); if (g) missionGear.push(g); }
        const b = MS.board(mission.universe);
        missionResult.opened = b.chapters.find((c, i) => !chapterWasOpen[i] && MS.chapterOpen(S.ws.keys, b, i + 1)) || null;
        if (missionResult.first) missionResult.next = MS.nextQuest(mission);
      }
    }
    let rivalArm = null;
    if (win && spec.type === 'rival') {
      S.ws.gone[spec.uid] = true;
      const gems = 25 + spec.ri * 20 + E.randInt(0, 20), bonusGold = 60 + spec.ri * 60;
      S.ws.gems += gems; S.gold += bonusGold;
      const mv = E.pick(Object.values(enc.enemies[0].moves));
      rivalArm = moveArm({ ...mv, ap: Math.round(mv.ap), learnedAt: enc.enemies[0].level }, enc.enemies[0].universe);
      S.moveArms.push(rivalArm);
    }
    let xp = 0, gold = 0;
    for (const e of enc.enemies) { xp += E.foeXp(e.level, e.isBoss); gold += (8 + e.level * 6) * (e.isBoss ? 4 : 1); }
    if (floor) gold = Math.round(gold * floor.goldMultiplier);
    if (areaFight) xp = Math.round(xp * AR.xpRate(areaFight.level, partyTop(), win));
    const encounterXp = xp;
    if (!win) { xp = Math.round(xp * 0.25); gold = 0; }
    const baseXp = xp;
    // Early victories teach the level-up loop without changing later encounters.
    const hero = char(S.heroId);
    if (win && hero && winsBefore === 0 && hero.level === 1) xp = Math.max(xp, E.xpToNext(1) + 10 - hero.xp);
    if (win && hero && winsBefore === 1 && hero.level === 2) xp = Math.max(xp, Math.round(E.xpToNext(2) * 0.9) - hero.xp);
    S.gold += gold;
    if (win) S.essence += E.battleEssence(spec.ri, enc.enemies.some(e => e.isBoss), spec.type === 'rival');
    if (win) S.wins++; else S.losses++;

    const levelUps = [];
    const xpRows = [];
    for (const c of S.roster) {
      // A Duel gives the duelist the full share; the rest of the team gets the bench half share.
      const active = spec.format === 'duel' ? c.id === spec.fighter : S.party.includes(c.id);
      const share = active ? xp : Math.round(xp / 2);
      askGrowth(c); // before the XP: an unasked fighter's plan would spend the points by itself
      const beforeLevel = c.level, beforeXp = c.xp, before = growthSnap(c);
      const r = E.gainXp(c, share);
      xpRows.push({ c, active, share, beforeLevel, beforeXp, before, ...r });
      if (r.levels) { levelUps.push({ c, ...r }); c.hp = null; }
    }
    const beforeBeats = Beats.scenes(S);
    const traitAward = win && spec.type === 'traitBoss' && hero ? P.clearBoss(progress, hero, spec.universe) : null;

    // Move Arm drops
    const drops = [];
    if (win) {
      // A campaign fight with `armDrop` (AVAnimeJourneys) always drops that slot's move, e.g. Langris before Zagred.
      const sureSlot = journey ? journeyFight(spec.mapId, spec.fight).armDrop : null;
      for (const e of enc.enemies) {
        if (sureSlot && e.moves[sureSlot]) {
          const mv = e.moves[sureSlot];
          drops.push(moveArm({ ...mv, ap: Math.round(mv.ap), learnedAt: e.level }, e.universe));
        } else if (E.chance(Math.min(1, (e.isBoss ? 1 : 0.2) + dropBonus))) {
          const mv = E.pick(Object.values(e.moves));
          drops.push(moveArm({ ...mv, ap: Math.round(mv.ap), learnedAt: e.level }, e.universe));
        }
      }
      S.moveArms.push(...drops);
    }

    // Small consumable drops make the battle spoils useful between fights.
    const itemDrops = [];
    if (win) {
      const addItem = id => { const found = itemDrops.find(item => item.id === id); if (found) found.count++; else itemDrops.push({ id, count: 1 }); grantItem(id); };
      for (const e of enc.enemies) if (e.isBoss) addItem('potion'); else if (Math.random() < Math.min(0.95, 0.25 + dropBonus)) addItem('herb');
      if (winsBefore === 0 && !itemDrops.length) addItem('herb');
    }

    // Gear drops, Abyss and Crown Rift rewards
    const gearGot = [];
    let skinGot = null;
    if (win) {
      for (const e of enc.enemies) if (e.card && e.universe && Math.random() < Math.min(0.95, (e.isBoss ? 0.5 : 0.08) + dropBonus)) { const g = universeGear(e.universe); if (g) gearGot.push(g); }
      if (spec.type === 'abyss') {
        const fl = VS.abyss[spec.f];
        if (spec.f >= S.abyss) {
          S.abyss = spec.f + 1;
          if (S.abyss >= 10 && findSkin('abyss')) skinGot = SKINS.find(k => k.find === 'abyss');
          for (const [k, n] of [['titles', fl.title], ['arms', fl.arm], ['pets', fl.pet]]) { const g = grantGear(k, n); if (g) gearGot.push(g); }
          S.ws.gems += 5 + spec.f; S.gold += 40 + spec.f * 15;
        }
      }
      if (spec.type === 'rift') {
        const b = VS.bosses[spec.bi], u = VS.universes.find(x => x.n === b.u) || {};
        const first = !S.rifts[b.n]; S.rifts[b.n] = true;
        for (const [k, n] of [['titles', b.title], ['arms', b.arm], ['pets', b.pet]].concat(first ? [['titles', u.utitle], ['arms', u.uarm], ['pets', u.upet]] : [])) { const g = grantGear(k, n); if (g) gearGot.push(g); }
        S.ws.gems += first ? 150 : 40; S.gold += first ? 1500 : 300;
        if (findSkin('rift')) skinGot = SKINS.find(k => k.find === 'rift');
      }
    }

    // Progress & recruits
    const earnedGymBadge = win && spec.type === 'pokemonTrainer' && spec.trainer === PK.gym.id && !S.pokemonTrainers[PK.gym.id];
    if (win && spec.type === 'pokemonTrainer') S.pokemonTrainers[spec.trainer] = true;
    const riftSealEarned = win && spec.type === 'crystalfront' && spec.camp && !S.crystalfront.seals[spec.camp];
    if (win && spec.type === 'crystalfront') {
      if (spec.camp) S.crystalfront.seals[spec.camp] = true;
      else if (!S.crystalfront.won) {
        S.crystalfront.won = true;
        S.ws.gems += 120;
        S.gold += 200;
      }
    }
    // A quest fight in rounds only counts once its last round is won; earlier wins are kept in the save.
    const questFight = worldQuest && WQS.resolve(worldQuest.objectives[spec.index], S.quests[spec.id]);
    const areaMore = win && !areaWon, moreRounds = win && worldQuest && !WQS.winRound(worldQuest, S.quests[spec.id], spec.index);
    const questObjectiveDone = win && !moreRounds && spec.type === 'willowmere' && completeWillowmereObjective(spec.id, spec.index);
    if (win && spec.type === 'questSite') UI.siteWon = { id: spec.id, index: spec.index, after: spec.after, told: spec.told, here: spec.foes.map(f => f[0]), found: finishSite(spec.id, spec.index) };
    if (win && spec.type === 'ending') { EN.advance(S); UI.endingWon = { after: spec.after, here: spec.foes.map(f => f[0]) }; }
    if (win && spec.type === 'five') UI.fiveWon = { map: spec.map, part: spec.part, scene: fiveScene(spec.map, spec.part), title: spec.title, after: spec.after, here: spec.foes.map(f => f[0]), result: FW.use(S, spec.map, spec.part) };
    if (win && spec.type === 'memory') { UI.memoryWon = { universe: spec.universe, after: spec.after, here: spec.foes.map(f => f[0]), fresh: UB.missing(S).length }; keepMemory(spec.universe); }
    let recruit = null, regionClear = null;
    if (win && spec.type === 'stage') {
      const r = D.REGIONS[spec.ri];
      if (spec.si === cleared(r.id)) S.progress[r.id] = spec.si + 1;
      const st = r.stages[spec.si];
      if (st.recruit) recruit = grantRecruit(st.recruit);
      if (st.boss && spec.si === r.stages.length - 1) {
        regionClear = r;
        if (!storyObjective()) S.finished = true;
      }
    }
    const chickAward = unlockChick(S);
    const memories = UB.battleMemories(S, B.units), found = win && spec.type === 'sister';
    const personalNotes = Arcs.battle(S, B.units, win);
    queueBeats(beforeBeats);
    if (found) { UB.remember(S, 'home'); if (S.follow === UB.id) S.follow = S.followIn = null; } // saved before the last film: a reload never costs the win
    // Keep the rolled Pokémon result with the settled battle so reload cannot roll or award it again.
    const pokemonCapture = win && spec.type === 'pokemon' ? winSpin(spec, enc) : null;
    if (pokemonCapture) S.pendingPokemonCapture = pokemonCapture;
    const checkpoint = save();
    if (!checkpoint) toast('Could not save the battle. Check available storage before leaving.');

    const mvp = B.units.filter(u => u.side === 'party' && !u.tr?.copyOf).sort((a, b) => b.stats.dealt - a.stats.dealt)[0];
    const armsFound = rivalArm ? [rivalArm, ...drops] : drops;
    const goldChange = S.gold - goldBefore, gemsChange = S.ws.gems - gemsBefore, essenceChange = S.essence - essenceBefore;
    const money = amount => `${amount < 0 ? '−' : '+'}${fmt(Math.abs(amount))}`;
    const spoils = [
      { title: 'Gold', detail: money(goldChange), icon: '🪙' },
      ...(earnedGymBadge ? [{ title: PK.gym.badge, detail: 'Copperleaf Gym cleared', icon: '🏅' }] : []),
      ...(gemsChange ? [{ title: 'Gems', detail: money(gemsChange), icon: '💎' }] : []),
      ...(essenceChange ? [{ title: 'Essence', detail: money(essenceChange), icon: '✨' }] : []),
      ...(floor ? [{ title: `${floor.universe.name} Essence`, detail: `+${fmt(floor.essence)}`, icon: '💠' }] : []),
      ...(missionReward?.essence ? [{ title: `${portalName(mission.universe)} Essence`, detail: `+${fmt(missionReward.essence)}`, icon: '💠' }] : []),
      ...(sceneDone ? [{ title: sceneDone.title, detail: 'Scenario cleared · the road ahead is open', icon: '🔥' }] : []),
      ...(sceneReward?.essence ? [{ title: `${portalName(sceneDone.universe)} Essence`, detail: `+${fmt(sceneReward.essence)}`, icon: '💠' }] : []),
      ...missionGear.map(gear => ({ title: gear.rec.n, detail: `${areaFight ? "Operation" : "Scenario"} reward · ${gear.kind === 'pets' ? 'Summon' : gear.kind === 'arms' ? 'Arm' : 'Title'}${gear.isNew ? '' : ' · Duplicate'}`, icon: '🎁' })),
      ...(traitAward ? [{ title: traitOf(traitAward.universe).name, detail: traitAward.equipped ? 'Universe trait equipped' : 'Universe trait unlocked', icon: '✴️' }] : []),
      ...itemDrops.map(item => ({ title: ITEMS[item.id].name, detail: `×${item.count}`, icon: '✦' })),
      ...armsFound.map(move => ({ title: move.name, detail: 'Move Arm', icon: '🦾' })),
      ...gearGot.map(gear => ({ title: gear.rec.n, detail: `${gear.kind === 'pets' ? 'Summon' : gear.kind === 'arms' ? 'Arm' : 'Title'}${gear.isNew ? '' : ' · Duplicate'}`, icon: '🎁' })),
    ];
    if (skinGot) spoils.push({ title: skinGot.name, detail: 'Boombox skin unlocked', icon: '🎵' });
    const levelRewards = [];
    const notes = personalNotes.map(esc);
    const defeatSite = {
      crystalfront: 'Azure Nexus', pokemon: pokemonClinic.name, pokemonTrainer: pokemonClinic.name,
      wallMariaTitan: WM.infirmary.name, digital: DW.clinic.name,
      animeJourney: journey && (journey.areaMap ? journey.name : AJ.scenes.get(AJ.id(journey.campaign.start)).name),
      willowmere: worldQuest && WQS.recovery(worldQuest.universe).name,
    }[spec.type] || `${WD.TOWNS[S.lastInn].name} Inn`;
    if (!win && mission) notes.push(`${mission.place ? `Your party regroups. Speak to ${esc(mission.place.giver)} to try again.` : `Your party regroups at the ${esc(MS.theme(mission.universe).board)}.`}${MS.roundsWon(S.ws.keys, mission) ? ' Rounds you already won still count.' : ''}`);
    else if (!win) notes.push(`You wake up at the ${esc(defeatSite)}.`);
    if (missionResult && !missionResult.completed) notes.push(`⚔️ Round ${spec.round + 1} won. ${missionResult.roundsLeft} round${missionResult.roundsLeft > 1 ? 's' : ''} to go: ${esc(mission.rounds[spec.round + 1].foes.join(', '))}.`);
    if (missionResult?.completed) notes.push(`${mission.raid ? `👑 ${esc(MS.theme(mission.universe).raid)}` : `${MS.theme(mission.universe).emblem} ${esc(MS.theme(mission.universe).mission)}`} complete · ${esc(mission.title)}${missionResult.first ? '' : ' (replay)'}.`);
    if (missionResult?.next) notes.push(`📜 Next: ${esc(missionResult.next.title)}. ${esc(missionResult.next.place.giver)} waits in ${esc(questArea(missionResult.next))}.`);
    if (missionResult?.opened) notes.push(`📜 ${esc(MS.theme(mission.universe).chapter)} ${missionResult.opened.number} of the ${esc(MS.theme(mission.universe).board)} is open.`);
    if (win && spec.type === 'digital') {
      const f = DW.fights[spec.fight];
      if (f.relay) notes.push(digitalAccess() ? 'Both relays restored. The Core Airlock is open.' : `${f.name} restored. One relay remains.`);
      if (f.boss) notes.push('Diaboromon defeated. The Digital World Core is stable.');
    }
    if (win && journey) {
      const f = journeyFight(spec.mapId, spec.fight);
      if (f.victory) notes.push(f.victory);
    }
    if (earnedGymBadge) notes.push(`You earned the ${PK.gym.badge}.`);
    if (win && spec.type === 'crystalfront') notes.push(spec.camp
      ? `${riftSealEarned ? 'Camp seal recovered' : 'Camp rematch won'} · ${riftStatus()}`
      : 'The Siege Regent has fallen. Crystalfront is secure.');
    if (floor) notes.push(`❤️ Party fully healed. ${progress.run ? `Floor ${progress.run.floor} is ready.` : `${floor.mode.name} cleared!${floor.mode === P.MODES.tale ? ` The ${floor.universe.name} Dungeon is open at any level.` : ''}`}`);
    if (!win && spec.type === 'universeTower') notes.push('The tower run ended. You kept the rewards from earlier floors.');
    if (traitAward) notes.push(traitAward.equipped
      ? `✴️ You learned and equipped ${esc(D.universeName(traitAward.universe))}. Switch traits in Gear at any time.`
      : `✴️ ${esc(D.universeName(traitAward.universe))} trait earned. Equip it in Gear from level ${P.EQUIP_LEVEL} with ${P.ESSENCE_COST} matching Essence.`);
    if (win && spec.type === 'abyss') notes.push(`🗼 Abyss floor ${spec.f} cleared${S.abyss === RIFT_FLOOR && spec.f === RIFT_FLOOR - 1 ? ' · Crown Rifts are now open' : ''}.`);
    if (recruit) notes.push(`🤝 ${esc(recruit.def.name)} joined the ${S.party.includes(recruit.ch.id) ? 'party' : 'reserve'} at LV ${recruit.ch.level}. ${esc(recruit.def.blurb)}`);
    if (regionClear) notes.push(`${regionClear.emoji} ${esc(regionClear.name)} cleared! ${storyObjective() ? `They’ll want to hear about it in ${esc(WD.TOWNS[D.REGIONS.indexOf(regionClear)].name)}.` : 'All six regions are safe. Someone in Starfall Sanctum has been watching for you.'}`);
    for (const m of mastery.unlocked) notes.push(`🏆 <b>${clsEm(m.cls)} ${m.cls} mastered ${ENHANCERS[m.type].tag}.</b> The class can choose it at level 2 and train it at the Dojo.`);
    // A quest fight's closing line goes on the first page of the results, where nobody can miss it.
    const wonRounds = areaFight ? AR.roundsWon(S, spec.mapId, spec.fight) : worldQuest ? WQS.roundsWon(S.quests[spec.id], spec.index) : 0;
    const story = win && areaFight ? areaMore ? areaFight.fight.between[areaFight.number] : areaFight.fight.won : win && worldQuest ? moreRounds ? questFight.between[wonRounds - 1] : questFight.won : null;
    const areaNews = areaRoad ? AR.standing(S, areaRoad).filter(line => !roadBefore.includes(line)) : []; // gates this win opened, and the morning
    const storyNote = areaMore || moreRounds || !win && wonRounds ? window.AVWorldQuestData.roundsKept : areaNews.join(' ') || null;
    if (story) notes.push(esc(story));
    notes.push(...memories.map(esc));
    if (areaNews.length) notes.push(...areaNews.map(esc));
    if (!win && wonRounds) notes.push('Rounds you already won still count.');
    if (questObjectiveDone) notes.push(`Quest objective complete · ${questNext(spec.id)}`);
    for (const a of armsLearned) notes.push(`📘 ${esc(a.name)} learned <b>${esc(a.move.name)}</b> from using it. Tap the matching move in Party to equip it.`);
    for (const e of affinity) {
      const el = `${elEm(e.el)} ${e.el}`;
      if (e.kind === 'weak') notes.push(`⚠️ ${esc(e.name)} is now weak to ${el} after a critical hit. A Dojo can train it away, or into a resistance.`);
      else if (e.kind === 'immune') notes.push(`🛡️ ${esc(e.name)}'s ${el} resistance became an IMMUNITY!`);
      else if (e.kind === 'choose') notes.push(`✨ ${esc(e.name)} mastered ${el} immunity: choose Repel or Absorb at a Dojo.`);
      else notes.push(`${esc(e.name)} · ${el} ${e.toward} ${fmt(e.n)} / ${fmt(e.need)}`);
    }
    for (const m of mastery.progress) notes.push(`${clsEm(m.cls)} ${m.cls} · ${enhEm(m.type)} ${ENHANCERS[m.type].tag} mastery ${m.uses} / ${D.ENHANCER_MASTERY}`);
    if (win && partyChars().some(c => hpOf(c) < maxHpOf(c))) notes.push('❤️ HP carries over. Rest at an Inn or use items from the Bag.');
    const rankOrder = [...partyChars(), ...S.roster.filter(c => !S.party.includes(c.id))];
    for (const fighter of rankOrder) {
      const levelUp = levelUps.find(row => row.c === fighter);
      const slots = fighter.pendingChoices || [];
      const crossed = level => levelUp && level > fighter.level - levelUp.levels && level <= fighter.level;
      const grants = new Map();
      const grant = (level, detail) => {
        if (!grants.has(level)) grants.set(level, []);
        grants.get(level).push(detail);
      };
      for (const slot of D.SLOT_ORDER) {
        if (crossed(D.SLOT_UNLOCK[slot]) && !slots.includes(slot)) grant(D.SLOT_UNLOCK[slot], `${D.SLOT_LABEL[slot]} slot unlocked`);
      }
      if (chickAward === fighter) grant(D.RESOLVE_UNLOCK, 'Chick joined · Healing Chirp');
      if (crossed(D.RESOLVE_UNLOCK)) {
        grant(D.RESOLVE_UNLOCK, `Resolve unlocked · +${D.RESOLVE_STAMINA} ST`);
        if (fighter.cls !== 'SUMMONER') grant(D.RESOLVE_UNLOCK, 'Summoning unlocked');
      }
      if (crossed(D.TRAIN_UNLOCK)) grant(D.TRAIN_UNLOCK, 'Move training and equipment changes unlocked');
      if (fighter.id === S.heroId && crossed(P.PORTAL_LEVEL)) grant(P.PORTAL_LEVEL, 'Universe bosses will fight you for their trait');
      if (crossed(P.EQUIP_LEVEL)) grant(P.EQUIP_LEVEL, 'Universe trait equipment unlocked');
      if (fighter.id === S.heroId && crossed(P.MODES.dungeon.level)) grant(P.MODES.dungeon.level, 'Dungeons opened at Willowmere’s rift');
      for (const move of levelUp?.learned || []) grant(move.learnedAt, `${move.name} learned`);
      levelRewards.push(...[
        ...[...grants].map(([level, rewards]) => ({ fighter, level, grants: rewards, chick: chickAward === fighter && level === D.RESOLVE_UNLOCK })),
        ...slots.map(slot => ({ fighter, slot, level: D.SLOT_UNLOCK[slot] })),
      ].sort((a, b) => a.level - b.level));
    }

    const nextTower = floor && P.floorFor(progress.run);
    const nextRound = missionResult && !missionResult.completed ? { ...missionSpec(mission, spec.round + 1), ...(spec.area && { area: spec.area }) }
      : areaMore ? { ...spec } : moreRounds ? { type: spec.type, id: spec.id, index: spec.index, ri: spec.ri, biome: spec.biome } : null;
    const continueToWorld = (after = null) => {
      BT = null; closeModal();
      if (found) return comeHome();
      // Let the detached battle and reward canvases retire before rebuilding terrain.
      const mobile = matchMedia('(pointer: coarse)').matches;
      withWorld(() => {
        enterWorld(!wiped, false, null, true);
        siteAftermath();
        after?.();
      }, mobile);
    };
    const report = {
      win, title: enc.title, turns: B.turn, enemies: enc.enemies.length, mvp, fighters: fightRows(B), canGrow: true, gold: money(goldChange),
      lost: !win && partyTop() <= D.TUTORIAL.lost.until ? D.TUTORIAL.lost.text.replace('{n}', partyTop()) : null,
      xpRows, encounterXp, baseXp, xp, levelRewards, spoils, notes, story: found ? RU.victory(S, B.units) : story || memories.at(-1), storyNote,
      spin: spec.type === 'pokemon' ? pokemonCapture : win ? winSpin(spec, enc) : null,
      continueLabel: nextTower ? 'Next floor' : nextRound ? 'Next round' : floor ? 'Return to town' : found ? RU.fight.next : 'Continue',
      onContinue: nextTower ? () => { BT = null; closeModal(); const next = towerSpec(progress.run); startBattle(next, buildEncounter(next)); }
        : nextRound ? () => { BT = null; closeModal(); if (!conscious().length || (questFight || areaFight?.step)?.format === 'duel') { continueToWorld(() => { if (conscious().length) preBattle(nextRound); }); return; } startBattle(nextRound, buildEncounter(nextRound)); } : continueToWorld,
      menuLabel: nextTower ? 'Pause run' : nextRound ? moreRounds || areaMore ? 'Rest first' : 'Pause mission' : 'Open menu',
      openMenu: found ? null : nextTower || nextRound ? continueToWorld : levelUps.length || levelRewards.length || itemDrops.length || armsFound.length || gearGot.length || traitAward
        ? () => { BT = null; closeModal(); if (armsFound.length) UI.gear = 'arms'; hub(gearGot.length || chickAward || traitAward || armsFound.length ? 'gear' : levelRewards.some(reward => reward.slot) ? 'moves' : levelUps.length ? 'party' : 'bag'); }
        : null,
    };
    const present = () => { if (BT === settled) showBattleResults(report); };
    if (checkpoint && win && cutsceneMode() !== 'off' && S.settings.results !== 'quick' && CUT) {
      const sprites = B.units.filter(x => x.side === 'party' && !x.tr?.copyOf).map(spriteForUnit);
      return playCutscene(CUT.victory({ sprites }), 'Victory', present);
    }
    present();
  }

  /** The numbers a level or a growth point can move, for the before and after on the battle summary. */
  function growthSnap(c) {
    const s = E.charStats(c), g = E.growthLevels(c);
    return { hp: s.maxHp, atk: s.atk, def: s.def, spd: s.spd, tech: Math.round(D.moveAP('special', g.tech)), enh: Math.round(ENHANCERS.HLT.ap(g.enh)) };
  }
  /** What each party member did in a battle. */
  const fightRows = B => B.units.filter(u => u.side === 'party').map(u => ({ name: u.name, sprite: spriteForUnit(u), dead: u.dead, dealt: u.stats.dealt, healed: u.stats.mended || 0, taken: u.stats.taken }));

  function animateBattleXp(panel, rows) {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const painters = rows.map((row, index) => {
      const card = panel.querySelector(`[data-xp-row="${index}"]`);
      const fill = card.querySelector('.result-xp-bar');
      const levelLabel = card.querySelector('.result-fighter-level');
      const value = card.querySelector('.result-xp-value');
      const badge = card.querySelector('.result-level-badge');
      const duration = reducedMotion ? 0 : 850 + Math.min(row.levels, 5) * 350;
      const segmentLength = duration / (row.levels + 1);
      let lastLevel = row.beforeLevel;
      return (elapsed) => {
        const done = elapsed >= duration;
        const segment = done ? row.levels : Math.floor(elapsed / segmentLength);
        const level = row.beforeLevel + segment;
        const need = E.xpToNext(level);
        const start = segment === 0 ? row.beforeXp : 0;
        const target = segment === row.levels ? row.c.xp : need;
        const fraction = done ? 1 : Math.min(1, (elapsed / segmentLength - segment) / 0.84);
        const amount = Math.min(need, Math.floor(start + (target - start) * fraction));
        const percent = level >= D.ECONOMY.maxLevel ? 100 : Math.max(0, Math.min(100, amount / need * 100));
        fill.style.setProperty('--xp-fill', `${percent}%`);
        fill.setAttribute('aria-valuenow', Math.round(percent));
        levelLabel.textContent = `Lv ${level}`;
        value.textContent = level >= D.ECONOMY.maxLevel ? 'Max level' : `${fmt(amount)} / ${fmt(need)} XP`;
        if (level > lastLevel) {
          badge.hidden = false;
          if (!reducedMotion) {
            card.animate([{ boxShadow: 'inset 0 0 25px #ffe58ecc, 0 0 20px #ffbf6b88' }, { boxShadow: 'inset 0 0 0 transparent' }], { duration: 600, easing: 'ease-out' });
            badge.animate([{ transform: 'scale(.75)', opacity: .3 }, { transform: 'scale(1.16)', opacity: 1 }, { transform: 'scale(1)', opacity: 1 }], { duration: 390 });
          }
          lastLevel = level;
          return { done, leveled: true };
        }
        return { done, leveled: false };
      };
    });
    let frame = 0, started = null, played = false;
    const tick = now => {
      started ??= now;
      const states = painters.map(paint => paint(Math.max(0, now - started)));
      if (!played && !reducedMotion && states.some(state => state.leveled)) { AU.sfx('levelup'); played = true; }
      if (states.some(state => !state.done)) frame = requestAnimationFrame(tick);
    };
    tick(performance.now());
    return () => cancelAnimationFrame(frame);
  }

  /** Win spin (D.WIN_SPIN): beating a card in its own zone (wild Pokémon, Digital World Digimon) spins a reel:
   *  no capture, join the team as a fighter, or join as a summon. The outcome is rolled now with the seeded RNG;
   *  the reel only animates to it. Skipped when the card is already owned both ways. */
  function winSpin(spec, enc) {
    if (!D.WIN_SPIN.zones.includes(spec.type)) return null;
    const foe = enc.enemies[0], card = spec.type === 'digital' ? DW.fights[spec.fight]?.card : spec.card;
    if (!foe || !card || !E.findCard(card)) return null;
    const summon = E.cardSummon(card, foe.level);
    const owned = S.roster.some(c => c.card === card), hasSummon = !!summon && S.gear.pets.includes(summon.n);
    if (owned && hasSummon) return null;
    const roll = E.rollWinSpin({ boss: !!enc.boss, owned, hasSummon: hasSummon || !summon });
    return { foe, card, summon, zone: spec.type, ...roll, done: false, status: '' };
  }
  function applyWinSpin(spin) {
    if (spin.done) return spin.status;
    spin.done = true;
    const { foe, card } = spin;
    if (spin.key === 'fighter') {
      const fighter = E.charFromCard(E.findCard(card), { level: foe.level }); fighter.classTier = D.tierForLevel(fighter.level);
      S.roster.push(fighter);
      if (S.party.length < MAX_PARTY) S.party.push(fighter.id);
      if (spin.zone === 'pokemon') S.pokemonCaught[card] = fighter.id;
      spin.status = `${fighter.name} joins as a fighter · ${S.party.includes(fighter.id) ? 'active party' : 'reserves'}`;
    } else if (spin.key === 'summon') {
      if (spin.summon.fromCard && !S.cardSummons.some(pet => pet.n === spin.summon.n)) { S.cardSummons.push({ ...spin.summon }); E.registerPets([spin.summon]); }
      grantGear('pets', spin.summon.n);
      if (spin.zone === 'pokemon') S.pokemonCaught[card] ||= 'summon';
      spin.status = `${spin.summon.n} joins as a summon · ${spin.summon.an}, power ${spin.summon.p}`;
    } else spin.status = `${foe.name} got away. Win again for another spin.`;
    save();
    AU.sfx(spin.key === 'none' ? 'miss' : 'item');
    return spin.status;
  }
  /** Reel animation: the highlight runs along the outcomes, slowing down, and stops on the rolled one.
   *  // Godot: AnimationPlayer / Tween stepping a highlighted slot. */
  function animateSpin(reel, index, done) {
    const slots = [...reel.querySelectorAll('.ws-slot')];
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const steps = reduce ? 0 : slots.length * 3 + index;
    let i = 0, timer = null;
    const show = n => slots.forEach((slot, k) => slot.classList.toggle('on', k === n % slots.length));
    const tick = () => {
      show(i);
      if (i >= steps) { slots[index].classList.add('won'); done(); return; }
      AU.sfx('blip');
      i++;
      timer = setTimeout(tick, 60 + i * i * 2.2);
    };
    tick();
    return () => clearTimeout(timer);
  }

  function captureReveal(spin, animate = false) {
    const outcome = spin.declined ? 'declined' : spin.done ? spin.key : 'ready';
    const entry = D.WIN_SPIN.outcomes.find(result => result.key === outcome);
    const label = entry?.label || (spin.declined ? 'Capture skipped' : 'Ready to spin');
    return `<div class="capture-showcase" data-outcome="${outcome}"${animate ? ' data-reveal' : ''}>
      <div class="capture-art" aria-hidden="true">${pxIcon(spriteForUnit(spin.foe), 78)}${entry ? `<span class="capture-emblem">${entry.icon}</span>` : ''}</div>
      <div class="capture-copy"><b>${esc(label)}</b><p>${esc(spin.status || 'Spin for a chance to recruit this Pokémon.')}</p></div>
    </div>`;
  }

  function showBattleResults(report) {
    // The report owns the screen. Release the arena before allocating a reward preview.
    if (BT?.scene && VIEW === BT.scene) { setView(null); BT.scene = null; }
    const activeRows = report.xpRows.filter(row => row.active);
    const reserveRows = report.xpRows.filter(row => !row.active);
    const capture = report.spin?.zone === 'pokemon' ? report.spin : null;
    const stages = report.captureOnly ? ['Capture'] : ['Battle results', ...(capture ? ['Capture'] : []), 'Party XP',
      ...(report.levelRewards.length ? ['Level rewards'] : []), 'Summary'];
    const learned = [];
    // One page per fighter who levelled up, plus the active party while they have points to spend.
    const growRows = [...activeRows, ...reserveRows].filter(row => row.levels || (report.canGrow && row.active && E.growthFree(row.c)));
    const spentHere = new Map(); // fighter id -> tracks tapped on this screen, newest last, so a tap can be undone
    // Skipping: go straight to the summary, stopping only where the player has something to choose.
    let skipping = false;
    let rewardIndex = 0, summaryGroup = growRows.length ? 'Level up' : report.fighters?.length ? 'Battle' : 'Loot', summaryIndex = 0;
    const GROW_STATS = [['hp', '❤️', 'HP'], ['atk', '⚔️', 'ATK'], ['def', '🛡️', 'DEF'], ['spd', '💨', 'SPD'], ['tech', D.GROWTH.tracks.tech.icon, 'Attack AP'], ['enh', D.GROWTH.tracks.enh.icon, 'Enhancer AP']];
    const growCard = row => {
      const c = row.c, now = growthSnap(c), free = report.canGrow ? E.growthFree(c) : 0, G = D.GROWTH;
      // The two AP rows are power curves, not one move's AP, so they read as a percentage.
      const cell = ([k, icon, label]) => {
        const up = now[k] - row.before[k], pct = k === 'tech' || k === 'enh';
        return `<div class="${up > 0 ? 'up' : ''}"><small>${EM.mark(k) || icon} ${label}</small><b>${pct ? `+${Math.round((now[k] / row.before[k] - 1) * 100)}%` : up ? `${fmt(row.before[k])}<i>→</i>${fmt(now[k])}` : fmt(now[k])}</b></div>`;
      };
      return `<article class="result-grow" data-grow-char="${c.id}" style="${elc(c.element)}"><header>${pxIcon(spriteForChar(c), 40)}<div><b>${esc(c.name)}</b><small>${row.levels ? `Lv ${row.beforeLevel} → ${c.level}` : `Lv ${c.level}`}</small></div>
        ${report.canGrow ? `<span class="gr-free${free ? ' has' : ''}"><b>${free}</b> pts</span>` : ''}</header>
        <div class="result-grow-stats">${GROW_STATS.map(cell).join('')}</div>
        ${report.canGrow && (free || spentHere.get(c.id)?.length) ? `<div class="result-grow-add">${G.order.map(k => `<button type="button" class="btn small" data-result-grow="${k}" ${free && E.growthRoom(c, k) ? '' : 'disabled'} aria-label="Add a point to ${esc(G.tracks[k].name)}" title="${esc(G.tracks[k].desc)}"><i>${EM.mark(k) || G.tracks[k].icon}</i><span>${esc(G.tracks[k].name)}</span><b>${E.growthOf(c).pts[k]}</b></button>`).join('')}</div>
        <button type="button" class="btn ghost small" id="result-grow-undo" ${spentHere.get(c.id)?.length ? '' : 'disabled'}>↺ Undo</button>` : ''}</article>`;
    };
    const fightTable = rows => {
      const best = k => Math.max(1, ...rows.map(f => f[k]));
      return `<table class="result-fight"><thead><tr><th scope="col">Fighter</th><th scope="col">Damage</th><th scope="col">Healing</th><th scope="col">Taken</th></tr></thead><tbody>${rows.map(f => `<tr class="${f.dead ? 'ko' : ''}"><th scope="row">${pxIcon(f.sprite, 30)}<span>${esc(f.name)}${f.dead ? ' 💀' : ''}</span></th>${['dealt', 'healed', 'taken'].map(k => `<td class="${k}"><b>${fmt(f[k])}</b><i style="width:${Math.round(100 * f[k] / best(k))}%"></i></td>`).join('')}</tr>`).join('')}</tbody></table>`;
    };
    const infoCard = ({ title, detail, icon }) => `<div class="result-report-item"><span aria-hidden="true">${icon}</span><div><b>${esc(title)}</b><small>${esc(detail)}</small></div></div>`;
    const heading = (title, body = '') => `<header class="result-page-heading"><h2 tabindex="-1">${esc(title)}</h2>${body ? `<p>${esc(body)}</p>` : ''}</header>`;
    const levelProgress = (row, i) => `<article class="result-fighter" data-xp-row="${i}" style="${elc(row.c.element)}">
      ${pxIcon(spriteForChar(row.c), 39)}<div class="result-fighter-main"><div class="result-fighter-head"><b>${esc(row.c.name)}</b><span class="result-fighter-level"></span></div>
      <div class="result-xp-bar" role="progressbar" aria-label="${esc(row.c.name)} level progress" aria-valuemin="0" aria-valuemax="100"><i></i></div>
      <div class="result-xp-caption"><span class="result-xp-value"></span><em class="result-level-badge" hidden>✦ Level up</em><strong>+${fmt(row.share)} XP</strong></div></div></article>`;
    modal(`<div class="battle-results result-wizard ${report.win ? 'is-victory' : 'is-defeat'}">
      <ol class="result-steps" aria-label="Battle report progress"></ol><section class="result-page"></section><footer class="results-actions"></footer></div>`, m => {
      m.parentElement.dataset.dismiss = 'no';
      m.classList.add('battle-results-modal');
      m.parentElement.classList.add('battle-results-backdrop');
      const panel = m.querySelector('.result-page'), footer = m.querySelector('.results-actions');
      let cleanup = () => {};
      const render = stage => {
        cleanup();
        cleanup = () => {};
        panel.dataset.resultPage = stage;
        const index = stages.indexOf(stage);
        m.querySelector('.result-steps').innerHTML = stages.map((label, i) =>
          `<li class="${i < index ? 'is-complete' : ''}" ${i === index ? 'aria-current="step"' : ''}><span>${i + 1}</span>${label}</li>`).join('');
        const reward = stage === 'Level rewards' ? report.levelRewards[rewardIndex] : null;
        const advancesToSummary = reward ? rewardIndex + 1 === report.levelRewards.length : index === stages.length - 2;
        const nextText = advancesToSummary ? 'Summary' : 'Next';
        footer.innerHTML = stage === 'Capture'
          ? `<button type="button" class="btn ghost" id="capture-skip" ${capture.done || capture.declined ? 'hidden' : ''}>Skip capture</button><button type="button" class="btn primary" id="result-next" ${capture.done || capture.declined ? '' : 'disabled'}>${report.captureOnly ? 'Continue adventure' : 'Next: Party XP'}</button>`
          : stage === 'Summary'
          ? `${report.openMenu ? `<button class="btn" id="menu2">${esc(report.menuLabel)}</button>` : ''}<button class="btn primary" id="x">${esc(report.continueLabel)}</button>`
          : `${stage === 'Party XP' ? '<button class="btn ghost" id="result-back">Back</button>' : ''}${reward?.slot ? '<button class="btn primary" id="confirm-path"></button>' : `<button class="btn primary" id="result-next">${stage === 'Battle results' && capture ? 'Next: Capture' : nextText}</button>`}`;
        const canSkip = !report.captureOnly && !reward?.slot && !['Capture', 'Summary'].includes(stage);
        if (canSkip) footer.insertAdjacentHTML('afterbegin', '<button type="button" class="btn ghost" id="result-skip">Skip</button>');
        const nextReward = () => {
          rewardIndex++;
          if (skipping) return skipOn();
          render(rewardIndex < report.levelRewards.length ? stage : 'Summary');
        };
        if (stage === 'Battle results') {
          const spin = capture ? null : report.spin, W = D.WIN_SPIN;
          panel.innerHTML = `<header class="results-header"><h2 tabindex="-1">${report.win ? 'Victory' : 'Defeat'}</h2><p>${esc(report.title)}</p></header>
            ${report.lost ? `<div class="result-story" id="result-lost"><p>${esc(report.lost)}</p></div>` : ''}${report.story || report.storyNote ? `<div class="result-story">${report.story ? `<p>${esc(report.story)}</p>` : ''}${report.storyNote ? `<small>${esc(report.storyNote)}</small>` : ''}</div>` : ''}
            ${spin ? `<article class="result-report-item win-spin">${pxIcon(spriteForUnit(spin.foe), 42)}
              <div class="ws-body"><b>Win spin · ${esc(spin.foe.name)} Lv ${spin.foe.level}</b>
                <div class="ws-reel" role="list">${W.outcomes.map((o, k) => `<span role="listitem" class="ws-slot ws-${o.key} ${spin.done && k === spin.index ? 'on won' : ''}">${o.icon} ${esc(o.label)}</span>`).join('')}</div>
                <small id="spin-status" aria-live="polite">${spin.status || 'Spin to see if it joins your team.'}</small></div>
              <button type="button" class="btn primary" id="win-spin" ${spin.done ? 'disabled' : ''}>${spin.done ? 'Spun ✓' : 'Spin!'}</button>
            </article>` : ''}
            <div class="result-combat-stats">
              <div><small>Turns</small><strong>${fmt(report.turns)}</strong></div>
              <div><small>Enemies</small><strong>${fmt(report.enemies)}</strong></div>
              <div><small>Gold</small><strong>${report.gold}</strong></div>
            </div>
            ${report.mvp ? `<article class="result-mvp">${pxIcon(spriteForUnit(report.mvp), 61)}<div><small>Most damage</small><h3>${esc(report.mvp.name)}</h3><p>${fmt(report.mvp.stats.dealt)} damage dealt</p></div></article>` : ''}`;
        } else if (stage === 'Capture') {
          const settled = capture.done || capture.declined;
          panel.innerHTML = `${heading('Capture', `${capture.foe.name} · Lv ${capture.foe.level}`)}
            <div class="capture-reveal" aria-live="polite" aria-atomic="true">${captureReveal(capture)}</div>
            <div class="capture-controls" ${settled ? 'hidden' : ''}>
              <div class="ws-reel" role="list" aria-label="Possible outcomes">${D.WIN_SPIN.outcomes.map(result =>
                `<span class="ws-slot ws-${result.key}" role="listitem">${result.icon} ${esc(result.label)}</span>`).join('')}</div>
              <button type="button" class="btn primary" id="capture-spin">Spin!</button>
            </div>`;
          const next = footer.querySelector('#result-next'), skip = footer.querySelector('#capture-skip');
          const reveal = animate => {
            panel.querySelector('.capture-reveal').innerHTML = captureReveal(capture, animate);
            panel.querySelector('.capture-controls').hidden = true;
            skip.hidden = true;
            next.disabled = false;
            next.focus({ preventScroll: true });
          };
          on('#capture-spin', 'click', button => {
            if (capture.done || capture.declined) return;
            button.disabled = skip.disabled = true;
            applyWinSpin(capture); // Commit the award and receipt together before the animation plays.
            cleanup = animateSpin(panel.querySelector('.ws-reel'), capture.index, () => reveal(true));
          }, panel);
          on('#capture-skip', 'click', () => {
            if (capture.done || capture.declined) return;
            capture.declined = true;
            capture.status = 'You left this Pokémon in the wild.';
            save();
            reveal(false);
          }, footer);
        } else if (stage === 'Party XP') {
          const bonus = report.xp - report.baseXp;
          const reason = report.win ? `Enemies defeated · ${fmt(report.baseXp)} XP` : `Defeat XP · 25% of ${fmt(report.encounterXp)} XP`;
          panel.innerHTML = `${heading('Party XP')}<div class="result-xp-source"><span>${reason}</span>${bonus ? `<span>Early adventure bonus · +${fmt(bonus)} XP</span>` : ''}
            <b>Active party · +${fmt(report.xp)} XP each</b>${reserveRows.length ? `<small>Reserves · +${fmt(reserveRows[0].share)} XP each (half)</small>` : ''}</div>
            <div class="result-fighters">${activeRows.map(levelProgress).join('')}</div>`;
          cleanup = animateBattleXp(panel, activeRows);
        } else if (reward?.slot) {
          panel.innerHTML = `<div class="reward-counter">Reward ${rewardIndex + 1} of ${report.levelRewards.length}</div><section class="level-choice" id="result-choice"></section>`;
          cleanup = mountLevelChoice(panel.querySelector('#result-choice'), reward.fighter, move => {
            learned.push({ title: reward.fighter.name, detail: `${move.name} · ${D.SLOT_LABEL[reward.slot]} learned`, icon: '✦' });
            nextReward();
          }, footer.querySelector('#confirm-path'));
        } else if (reward) {
          const grantLimit = matchMedia('(max-height: 520px)').matches ? 2 : 3;
          panel.innerHTML = `<div class="reward-counter">Reward ${rewardIndex + 1} of ${report.levelRewards.length}</div>${heading(reward.fighter.name, `Level ${reward.level} rewards`)}
            <div class="result-auto-reward">${pxIcon(reward.chick ? 'npc_chicken' : spriteForChar(reward.fighter), 65)}</div>
            <div class="result-report-items">${reward.grants.slice(0, grantLimit).map(title => infoCard({ title, detail: 'Level reward', icon: '✦' })).join('')}
            ${reward.grants.length > grantLimit ? `<p class="result-more-grants">+${reward.grants.length - grantLimit} more in the summary</p>` : ''}</div>`;
        } else if (stage === 'Summary') {
          const progression = [
            ...report.xpRows.filter(row => row.levels).map(row => ({ title: row.c.name, detail: `Level ${row.beforeLevel} → ${row.c.level}`, icon: '✦' })),
            ...learned,
            ...report.levelRewards.flatMap(reward => (reward.grants || []).map(detail => ({ title: reward.fighter.name, detail, icon: '✦' }))),
          ];
          const captureNote = capture ? `<div class="result-report-note">${esc(capture.status)}</div>` : '';
          const groups = { 'Level up': growRows.map(growCard), Battle: report.fighters?.length ? [fightTable(report.fighters)] : [], Loot: report.spoils.map(infoCard), Progress: progression.map(infoCard), Notes: [...(captureNote ? [captureNote] : []), ...report.notes.map(note => `<div class="result-report-note">${note}</div>`)] };
          const pageSize = ['Level up', 'Battle'].includes(summaryGroup) ? 1 : matchMedia('(max-height: 520px)').matches ? 1 : matchMedia('(max-height: 650px)').matches ? 2 : 3;
          const count = Math.max(1, Math.ceil(groups[summaryGroup].length / pageSize));
          summaryIndex = Math.min(summaryIndex, count - 1);
          const leveled = report.xpRows.filter(row => row.levels).length;
          const totals = `+${fmt(report.xp)} XP per party member${leveled ? ` · ${leveled} ${leveled === 1 ? 'fighter' : 'fighters'} leveled up` : ''}`;
          panel.innerHTML = `${heading(skipping ? report.win ? 'Victory' : 'Defeat' : 'Battle summary', totals)}<div class="result-summary-nav" aria-label="Summary categories">
            ${Object.keys(groups).filter(key => groups[key].length).map(key => `<button class="btn ${key === summaryGroup ? 'sel' : ''}" data-summary-group="${key}" aria-pressed="${key === summaryGroup}">${key}</button>`).join('')}</div>
            <div class="result-report-items">${groups[summaryGroup].slice(summaryIndex * pageSize, (summaryIndex + 1) * pageSize).join('')}</div>
            ${count > 1 ? `<div class="result-summary-pages"><button class="btn ghost" data-summary-offset="-1" aria-label="Previous summary items" ${summaryIndex === 0 ? 'disabled' : ''}>‹</button>
            <span>${summaryIndex + 1} / ${count}</span><button class="btn ghost" data-summary-offset="1" aria-label="Next summary items" ${summaryIndex + 1 === count ? 'disabled' : ''}>›</button></div>` : ''}`;
          const row = summaryGroup === 'Level up' && report.canGrow ? growRows[summaryIndex] : null;
          if (row) {
            const c = row.c, spent = spentHere.get(c.id) || [];
            E.growthOf(c).askedLv = c.level; // asked here, so the party menu doesn't ask again
            save();
            const redraw = focus => { save(); AU.sfx('item'); render(stage); panel.querySelector(focus)?.focus({ preventScroll: true }); };
            on('[data-result-grow]', 'click', b => { const k = b.dataset.resultGrow; if (E.spendGrowth(c, k)) { spentHere.set(c.id, [...spent, k]); redraw(`[data-result-grow="${k}"]:not(:disabled)`); } }, panel);
            on('#result-grow-undo', 'click', () => { const k = spent.at(-1); if (k && E.unspendGrowth(c, k)) { spentHere.set(c.id, spent.slice(0, -1)); redraw('#result-grow-undo:not(:disabled)'); } }, panel);
          }
          on('[data-summary-group]', 'click', button => { summaryGroup = button.dataset.summaryGroup; summaryIndex = 0; render(stage); }, panel);
          on('[data-summary-offset]', 'click', button => { summaryIndex += Number(button.dataset.summaryOffset); render(stage); }, panel);
        }
        on('#win-spin', 'click', button => {
          const spin = report.spin;
          if (!spin || spin.done || button.disabled) return;
          button.disabled = true;
          const next = footer.querySelector('#result-next'), skip = footer.querySelector('#result-skip'); if (next) next.disabled = true; if (skip) skip.disabled = true;
          const stop = animateSpin(panel.querySelector('.ws-reel'), spin.index, () => {
            panel.querySelector('#spin-status').textContent = applyWinSpin(spin);
            button.textContent = 'Spun ✓';
            if (next) next.disabled = false;
            if (skip) skip.disabled = false;
          });
          const prev = cleanup; cleanup = () => { stop(); if (spin.index >= 0 && !spin.done) applyWinSpin(spin); prev?.(); };
        }, panel);
        on('#result-next', 'click', button => {
          if (button.disabled) return;
          if (stage === 'Capture') {
            if (!capture.done && !capture.declined) return;
            if (S.pendingPokemonCapture === capture) {
              S.pendingPokemonCapture = null;
              if (!save()) {
                S.pendingPokemonCapture = capture;
                toast('Could not save capture progress. Check available storage and try again.');
                return;
              }
            }
            if (report.captureOnly) return report.onContinue();
          }
          if (reward) nextReward(); else if (skipping) skipOn(); else render(stages[index + 1]);
        }, footer);
        on('#result-skip', 'click', () => {
          if (report.spin && !capture) applyWinSpin(report.spin); // the roll was already made: skipping never loses it
          skipping = true;
          if (reward) rewardIndex++;
          skipOn();
        }, footer);
        on('#result-back', 'click', () => render(stages[index - 1]), footer);
        const leave = action => () => { if (footer.isConnected) action(); };
        on('#x', 'click', leave(report.onContinue), footer);
        if (report.openMenu) on('#menu2', 'click', leave(report.openMenu), footer);
        if (report.story && stage === 'Battle results') { const early = [...$toast.children].map(t => t.innerHTML); $toast.innerHTML = ''; early.forEach(toast); }
        (panel.querySelector('h2') || panel.querySelector('h3'))?.focus({ preventScroll: true });
      };
      /** The next page that needs an answer, or the summary. */
      const skipOn = () => {
        if (capture && !capture.done && !capture.declined) return render('Capture');
        const at = report.levelRewards.findIndex((r, i) => i >= rewardIndex && r.slot);
        if (at >= 0) { rewardIndex = at; return render('Level rewards'); }
        render('Summary');
      };
      // "Summary" in Settings starts there after a win, unless the first page has a story line or a spin on it.
      const quick = report.win && !report.captureOnly && S.settings.results === 'quick' && !report.story && !report.storyNote && (capture || !report.spin || report.spin.done);
      if (quick) { skipping = true; skipOn(); } else render(stages[0]);
    });
  }

  window.render_game_to_text = () => JSON.stringify({
    screen: document.querySelector('.landing') ? 'title' : document.querySelector('.fighter-start') ? 'fighter-start' : document.querySelector('.settings-shell') ? 'settings' : document.querySelector('.create') ? 'fighter-selection' : BT ? 'battle' : VIEW instanceof window.AVExplore.Explorer ? 'world' : 'menu',
    arcade: document.querySelector('#arcade-lounge') ? {
      demo: document.querySelector('.arc-cab.duel') ? 'combat' : 'town',
      town: document.getElementById('cap-town')?.textContent,
      abyssCabinet: document.querySelector('.arc-cab.broken')?.dataset.power,
    } : undefined,
    selectionStage: document.querySelector('.premade-universe') ? 'universe' : document.querySelector('.premade-studio') ? 'fighter' : null,
    studioStep: document.querySelector('.custom-studio')?.dataset.stage || null,
    studioChoice: document.querySelector('.custom-studio .studio-detail h2')?.textContent || null,
    fighter: S ? partyChars()[0]?.name : null,
    moveArms: S?.moveArms.map(m => ({ name: m.name, level: m.armLevel, xp: m.armXp })) || [],
    gearTrait: document.querySelector('#universe-traits') ? (char(S.editChar) || S.roster[0]).universe : null,
    universeProgress: S?.universeProgress || null,
    world: S?.world || null,
    pokemonCaught: Object.keys(S?.pokemonCaught || {}),
    pokemonTrainers: Object.keys(S?.pokemonTrainers || {}),
    pokemonBadge: pokemonBadge(),
    crystalfront: S ? { seals: Object.keys(S.crystalfront.seals), won: S.crystalfront.won } : null,
    spinAvailable: document.getElementById('win-spin')?.disabled === false,
    pokemonRegion: VIEW instanceof window.AVExplore.Explorer && VIEW.map.pokemonRegion ? {
      area: VIEW.areaName,
      nearby: VIEW.npcs.filter(n => n.encounter && Math.hypot(n.x - VIEW.p.x, n.y - VIEW.p.y) <= 7)
        .map(n => ({ name: n.name, x: n.x, y: n.y, level: n.encounter.level, caught: isCaught(n.name) })),
    } : null,
    shinobiArea: VIEW instanceof window.AVExplore.Explorer &&
      (VIEW.map.id === SH.id || VIEW.map.id.startsWith(SH.id + ':')) ? VIEW.areaName || VIEW.map.name : null,
    wallMaria: VIEW instanceof window.AVExplore.Explorer && VIEW.map.id === WM.id ? {
      area: VIEW.areaName, titansRemaining: WM.titans.filter(entry => !S.ws.gone[WM.titanUid(entry.id)]).map(entry => entry.name),
    } : null,
    digitalWorld: VIEW instanceof window.AVExplore.Explorer && [DW.id, DW.caveId].includes(VIEW.map.id) ? {
      area: VIEW.areaName || VIEW.map.name, partner: S.ws.keys[DW.partnerKey] || null,
      relays: digitalRelays(), coreStable: digitalClear('core'),
    } : null,
    mapView: VIEW instanceof window.AVExplore.Explorer ? { mode: VIEW.mapExpanded ? VIEW.mapMode : 'local', expanded: VIEW.mapExpanded } : null,
    dialogue: VIEW instanceof window.AVExplore.Explorer ? VIEW.dialog?.lines[VIEW.dialog.i] || null : null,
    dialogueReplies: [...document.querySelectorAll('.xreplies:not([hidden]) button')].map(button => button.textContent),
    tutorial: document.querySelector('.xtutorial')?.textContent || null,
    battleResultPage: document.querySelector('[data-result-page]')?.dataset.resultPage || null,
    levelChoice: document.querySelector('.level-choice[data-choice-options]') ? { title: document.querySelector('.level-choice-head h3')?.textContent, options: JSON.parse(document.querySelector('.level-choice[data-choice-options]').dataset.choiceOptions), selected: document.querySelector('.level-choice [data-choice].sel, .level-choice-selected')?.dataset.choice || null } : null,
    battle: BT ? { turn: BT.B.turn, auto: S.settings.auto, scan: BT.inspectUid ? { fighter: E.byUid(BT.B, BT.inspectUid)?.name, term: TIP.stack?.at(-1) || null } : null,
      units: BT.B.units.map(u => ({ name: u.name, side: u.side, hp: u.hp, atk: u.atk, def: u.def, spd: u.spd, stamina: u.stamina })),
      latestLog: BT.B.log.at(-1)?.text || null,
    } : null,
  });
  window.advanceTime = ms => { if (VIEW instanceof window.AVExplore.Explorer && !VIEW.o.mapOnly && !VIEW._dead) { VIEW.update(ms); VIEW.draw(); } };
  titleScreen();
})();
