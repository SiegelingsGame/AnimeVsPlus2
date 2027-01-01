/* Path titles: the title a fighter earns for the route they take. Pure data and rules (runs in Node).
 *
 * Every subclass (level 3 choice) and every speciality (level 5 choice) in D.MOVE_TREES comes with one title.
 *   NAMES[class][subclass element] = [subclass title, { ultimate element: speciality title }]
 * What a title does follows from the route, so the table holds names only:
 *   subclass title    ELEMENTAL BUFF for the subclass element (POWER.subclass %)
 *   speciality title  ELEMENTAL BUFF for the Ultimate element (POWER.speciality %) plus the class's own effect (CLASS_EFFECT)
 * Same record shape as the titles in js/vs_data.js: { n, u, a: [[effect, power, element, 0]], un, av }.
 * `av: false` keeps them out of shops and drops. Earned titles go to the shared gear list (S.gear.titles), so no save field.
 * Godot: a Resource per title, built from the same table; `earned` stays a pure function on a character. */
(function (root) {
  'use strict';
  const D = root.AVData;
  const POWER = { subclass: 12, speciality: 15 };
  // The class effects match each class's first deed title (js/class_deeds.js), which were measured in mirror fights.
  const CLASS_EFFECT = {
    FIGHTER: ['ATK', 12], MAGE: ['IQ', 0], RANGER: ['SHARPSHOOTER', 0], TANK: ['DEF', 14], HEALER: ['HLT', 3],
    ASSASSIN: ['FORESIGHT', 0], SWORDSMAN: ['ATK', 8], MONSTROSITY: ['CREATION', 8], SUMMONER: ['CREATION', 8], TACTICIAN: ['STRATEGIST', 0],
  };
  // The class effect in a few words, for choice screens. The Gear screen shows the engine's full rule text.
  const EFFECT_WORDS = {
    ATK: 'ATK rises each turn', DEF: 'DEF rises each turn', HLT: 'heals a little each turn', CREATION: 'max HP grows each turn',
    IQ: 'Focus gives 50% more', SHARPSHOOTER: 'attacks never miss', FORESIGHT: '10% chance to dodge', STRATEGIST: 'Block also gives a Parry',
  };
  const NAMES = {
    FIGHTER: {
      PHYSICAL: ['Bare-Knuckle Contender', { PHYSICAL: 'Fist That Breaks Stone', RANGED: 'Knuckles and Arrows', RECKLESS: 'Last One Swinging' }],
      RECKLESS: ['First Into the Fray', { RECKLESS: 'Herald of the Charge', SWORD: 'Point of the Spear', BLEED: 'Red Front Line' }],
      SWORD: ['Challenger of the Ring', { SWORD: 'Undefeated in Single Combat', PHYSICAL: 'Inside the Guard', BLEED: 'First Blood, Every Time' }],
    },
    MAGE: {
      FIRE: ['Keeper of the Ember', { FIRE: 'Heart of the Furnace', ELECTRIC: 'Fire From a Clear Sky', LIGHT: 'Bearer of the Noon Flame' }],
      WATER: ['Voice of the Tide', { WATER: 'The Sea Answers', ICE: 'Winter\'s Loom', LIFE: 'Tender of the Clear Spring' }],
      EARTH: ['Reader of Stone', { EARTH: 'Sculptor of Mountains', NATURE: 'Root and Rune', WIND: 'Dust on the Wind' }],
    },
    RANGER: {
      RANGED: ['Steady Aim', { RANGED: 'Sees the Feather Fall', GUN: 'One Shot, One Mark', ENERGY: 'Starlight Fletcher' }],
      GUN: ['Fastest Hand on the Road', { GUN: 'Six for Six', RANGED: 'Dust Road Wanderer', RECKLESS: 'Wanted in Nine Towns' }],
      SLEEP: ['Patient Hunter', { SLEEP: 'Stalker of Sleeping Game', POISON: 'Baited and Barbed', RANGED: 'Unseen in the Brush' }],
    },
    TANK: {
      PHYSICAL: ['Unstoppable Force', { PHYSICAL: 'The Immovable', RECKLESS: 'Gate Crasher', LIFE: 'Shield of the Living' }],
      LIFE: ['Sworn Protector', { LIFE: 'Keeper of Every Heartbeat', DEATH: 'Watcher at the Last Gate', DARK: 'Lantern in the Dark' }],
      EARTH: ['Stone That Stands', { EARTH: 'Cornerstone', GRAVITY: 'Weight of the World', LIFE: 'Fortress That Breathes' }],
    },
    HEALER: {
      LIFE: ['Mender of Wounds', { LIFE: 'Weaver of Second Chances', NATURE: 'Green Thumb Physician', SLEEP: 'Rest Cures All' }],
      DEATH: ['Walker Between', { DEATH: 'Death\'s Second Opinion', BLEED: 'Stitcher of Red Thread', POISON: 'Cure in the Poison' }],
      SLEEP: ['Guardian of Sleep', { SLEEP: 'Watcher of Quiet Nights', DEATH: 'Gentle Farewell', ROT: 'Mask Against the Miasma' }],
    },
    ASSASSIN: {
      SWORD: ['Edge in the Dark', { SWORD: 'Never Heard Coming', BLEED: 'Red Whisper', DARK: 'Moonless Cut' }],
      POISON: ['Brewer of Bad Ends', { POISON: 'One Drop Is Plenty', ROT: 'Carrier of the Slow Death', DEATH: 'Collector of Final Breaths' }],
      GUN: ['Contract Taken', { GUN: 'Done Before the Draw', RANGED: 'From Three Rooftops Away', SWORD: 'Close or Far, Same Result' }],
    },
    SWORDSMAN: {
      SWORD: ['Disciple of the Blade', { SWORD: 'Saint of a Thousand Cuts', RECKLESS: 'Storm of Steel', BLEED: 'Edge Dyed Red' }],
      RECKLESS: ['Reckless Edge', { RECKLESS: 'No Guard, No Fear', SWORD: 'Fury Forged True', BLEED: 'Carver of Red Roads' }],
      BLEED: ['Oathbound in Crimson', { BLEED: 'Lord of the Red Tide', RECKLESS: 'Drunk on Battle', SWORD: 'Knight of the Scarlet Oath' }],
    },
    MONSTROSITY: {
      PHYSICAL: ['Shaker of the Ground', { PHYSICAL: 'Taller Than the Walls', RECKLESS: 'Nothing Left Standing', BLEED: 'Claws Like Scythes' }],
      DARK: ['Thing Under the Bed', { DARK: 'Eyes in the Deep', LIFE: 'Hunger Without End', DEATH: 'Omen of the End' }],
      BLEED: ['Ever-Hungry Maw', { BLEED: 'Scent of Blood', POISON: 'Fangs That Fester', ROT: 'Rot on Four Legs' }],
    },
    SUMMONER: {
      PSYCHIC: ['Whisperer of Thoughts', { PSYCHIC: 'Crown of a Thousand Minds', ENERGY: 'Caller Beyond the Stars', DRACONIC: 'Friend of Dragons' }],
      ENERGY: ['Student of the Circle', { ENERGY: 'Master of the Seventh Circle', ELECTRIC: 'Thunder on a Leash', NATURE: 'Speaker for the Forest' }],
      TIME: ['Borrower of Moments', { TIME: 'Yesterday\'s Summoner', GRAVITY: 'Gate to Nowhere', DARK: 'Keeper of Borrowed Shadows' }],
    },
    TACTICIAN: {
      TIME: ['Student of the Board', { TIME: 'Checkmate in Five', GRAVITY: 'Holder of the High Ground', DARK: 'General of the Unseen' }],
      POISON: ['Wrench in the Works', { POISON: 'Poisoned the Well', ROT: 'Long Game of Ruin', SLEEP: 'Plans Made at Midnight' }],
      SLEEP: ['Puller of Strings', { SLEEP: 'Asleep at Their Post', BLEED: 'Counted the Cost in Red', DEATH: 'Last Move Is Mine' }],
    },
  };

  const record = (n, ...a) => ({ n, u: 'Class Paths', a: a.map(([ab, p, el]) => [ab, p, el || '', 0]), un: ['CLASS PATH', 1], av: false });
  const titles = [], byRoute = {};
  for (const [cls, tree] of Object.entries(NAMES)) for (const [element, [subclass, specialities]] of Object.entries(tree)) {
    titles.push(byRoute[`${cls}/${element}`] = record(subclass, ['ELEMENTAL BUFF', POWER.subclass, element]));
    for (const [ultimate, name] of Object.entries(specialities)) titles.push(byRoute[`${cls}/${element}/${ultimate}`] = record(name, ['ELEMENTAL BUFF', POWER.speciality, ultimate], CLASS_EFFECT[cls]));
  }
  /** The title for a subclass, or with `ultimate` for the speciality on that subclass. Null when the route has none. */
  const titleFor = (cls, element, ultimate) => byRoute[[cls, element, ultimate].filter(Boolean).join('/')] || null;
  /** Titles a character has earned so far: [subclass title?, speciality title?]. c: { cls, subclass: { element }, speciality: { element } } */
  function earned(c) {
    const sub = c && c.subclass && titleFor(c.cls, c.subclass.element);
    const spec = sub && c.speciality && titleFor(c.cls, c.subclass.element, c.speciality.element);
    return [sub, spec].filter(Boolean);
  }
  /** What a path title does, in a short line: "+15% Ice damage · attacks never miss". */
  const words = title => title.a.map(([ab, p, el]) => ab === 'ELEMENTAL BUFF' ? `+${p}% ${el[0] + el.slice(1).toLowerCase()} damage` : EFFECT_WORDS[ab]).join(' · ');
  if (root.AVVS) root.AVVS.titles.push(...titles); // so that E.findTitle knows them
  const AVPathTitles = { NAMES, POWER, CLASS_EFFECT, EFFECT_WORDS, titles, titleFor, earned, words };
  root.AVPathTitles = AVPathTitles;
  if (typeof module !== 'undefined' && module.exports) module.exports = AVPathTitles;
})(typeof window !== 'undefined' ? window : globalThis);
