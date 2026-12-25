/* Universe trials share one set of rules across portals, battles and saved runs. */
(function (root) {
  'use strict';
  const D = root.AVData, V = root.AVVS;
  const PORTAL_LEVEL = D.UNBOUND.traitLevel;
  const BOSS_LEVEL = 10;
  const EQUIP_LEVEL = 20;
  const ESSENCE_COST = 40;
  const PORTAL = { uid: 'willowmere-universe-portal', x: 20, y: 13, returnX: 20, returnY: 14 };
  // Floor levels follow the party: a run snapshots the highest fighter level when it starts (run.level).
  //   floor level = clamp(level + offset + step × perFloor, min + step, cap)
  // `level` is the fighter level that opens the mode (and the floor base for old runs without run.level).
  // Tales track the party up to Lv 100. Dungeons sit above it, climb faster and go to Lv 500, with extra HP
  // (hpBase + step × hpStep). A cleared Tale opens that universe's Dungeon at any level.
  const MODES = {
    tale: { name: 'Tale', level: 6, length: 8, essence: 5, essenceStep: 2, goldStep: 0.15, dropStep: 0.045,
      min: 6, cap: 100, offset: -3, perFloor: 1, hpBase: 0.65, hpStep: 0.045, hpMax: 1.15 },
    dungeon: { name: 'Dungeon', level: 50, length: 12, essence: 12, essenceStep: 4, goldStep: 0.24, dropStep: 0.055,
      min: 6, cap: 500, offset: 2, perFloor: 1.5, hpBase: 0.9, hpStep: 0.06, hpMax: 1.6, opensAfter: 'tale' },
  };
  // Bosses for universes the card database gives no boss record: [name, domain, tactics, intro].
  // Intros are original lines in the style of the database's own boss text.
  const EXTRA_BOSSES = {
    'Soul Eater': ['Asura', 'The Kishin’s Chamber', ['PETRIFIED_FEAR', 'ENRAGE'],
      'Madness seeps out of the chamber walls like black ink. Wrapped in his own scarves, the Kishin laughs, and the room starts to laugh with him.'],
    'Fairy Tail': ['Dark Zeref', 'The Alvarez Throne', ['BLOODLUST', 'REGENERATION'],
      'The emperor of Alvarez waits alone on his throne. Every step you take toward him, the air grows colder and the black magic around him grows louder.'],
    'Overlord': ['Ainz Ooal Gown', 'Throne Room of Nazarick', ['DEATH_BLOW', 'DAMAGE_CHECK'],
      'The Sorcerer King rests his staff across his knees and studies you with glowing eyes. You were expected, and he has already planned how this ends.'],
    'Jujutsu Kaisen': ['Ryomen Sukuna (Heian)', 'Malevolent Shrine', ['DEATH_BLOW', 'STAGGER'],
      'A shrine of bone rises from a pool of blood, and four arms rest on its steps. The King of Curses opens his domain, and there is nowhere left to run.'],
    'That Time I Got Reincarnated as a Slime': ['Rimuru Tempest', 'Tempest Audience Hall', ['DAMAGE_CHECK', 'ALMIGHTY_WILL'],
      'The ruler of Tempest greets you with a friendly smile from the audience hall. Then the hall goes quiet, and you feel how much power hides behind it.'],
    'Full Metal Alchemist': ['Truth', 'The Gate of Truth', ['INTIMIDATION', 'OVERWHELMING_POWER'],
      'Endless white surrounds a single stone gate. A faceless figure grins at you and asks what you are willing to give up.'],
  };
  // Tale, Dungeon and boss arenas per universe (biome keys from AVData.BIOMES / the renderers). Unlisted → 'rift'.
  const BIOMES = {
    Naruto: 'grove', 'One Piece': 'coast', Pokemon: 'meadow', 'Demon Slayer': 'crypt', 'God Of War': 'highlands',
    'Dragon Ball Z': 'ember', 'League Of Legends': 'marsh',
    Souls: 'crypt', Overlord: 'crypt', 'Death Note': 'abyss', Chainsawman: 'abyss',
    'One Punch Man': 'storm', 'My Hero Academia': 'storm', 'Jujutsu Kaisen': 'storm',
    'Fairy Tail': 'ruins', 'Black Clover': 'ruins', Fate: 'ruins', 'Solo Leveling': 'cave', Persona: 'cave',
    'Full Metal Alchemist': 'ember', 'Soul Eater': 'ember', 'That Time I Got Reincarnated as a Slime': 'grove',
    'YuYu Hakusho': 'highlands', '7ds': 'meadow', 'Attack On Titan': 'meadow', Bleach: 'rift', Digimon: 'rift',
  };
  const cards = new Map(V.cards.map(card => [card.n, card]));
  const unique = list => [...new Set(list)];

  function towerRoster(names, size) {
    const last = names.length - 1;
    const count = Math.min(size, names.length);
    return Array.from({ length: count }, (_, index) => names[count === 1 ? 0 : Math.floor(index * last / (count - 1))]);
  }

  function universeEntry(meta) {
    const established = V.bosses.find(boss => boss.u === meta.n && (boss.n === meta.boss || boss.card === meta.boss))
      || V.bosses.find(boss => boss.u === meta.n);
    const extra = EXTRA_BOSSES[meta.n];
    const boss = established
      ? { name: established.n, card: cards.has(established.card) ? established.card : established.n, domain: established.desc[0], intro: established.desc[2] || established.desc[1], tactics: established.tac,
        gear: { title: established.title, arm: established.arm, pet: established.pet } }
      : extra && { name: extra[0], card: extra[0], domain: extra[1], intro: extra[3] || '', tactics: extra[2] };
    if (!boss || !cards.has(boss.card)) return null;
    const same = V.cards.filter(card => card.u === meta.n && card.n !== boss.card && card.d !== 'SKIN' && card.d !== 'BOSS');
    const names = new Set(same.map(card => card.n));
    const tale = meta.tales.filter(name => names.has(name));
    const dungeon = same.slice().sort((a, b) => a.t - b.t).filter(card => card.d === 'DUNGEON' || card.d === 'RAID' || card.d === 'SCENARIO').map(card => card.n);
    const reserve = same.map(card => card.n);
    const route = (primary, fallback, count) => towerRoster(primary.length >= count ? unique(primary) : unique([...primary, ...fallback]), count);
    return {
      id: encodeURIComponent(meta.n), name: meta.n, biome: BIOMES[meta.n] || 'rift', boss,
      towers: {
        tale: route(tale, reserve, MODES.tale.length),
        dungeon: route(dungeon, [...tale].reverse().concat(reserve), MODES.dungeon.length),
      },
    };
  }

  const entries = V.universes
    .filter(meta => meta.n !== 'Unbound' && !(root.AVData.HIDDEN_UNIVERSES || []).includes(meta.n) && root.AVTraits.TRAITS[meta.n])
    .map(universeEntry).filter(Boolean).sort((a, b) => a.name.localeCompare(b.name));
  const byName = new Map(entries.map(entry => [entry.name, entry]));
  const byId = new Map(entries.map(entry => [entry.id, entry]));

  function floorFor(run) {
    const universe = byName.get(run?.universe);
    if (!universe || !Object.hasOwn(MODES, run.kind) || !Number.isInteger(run.floor) || run.floor < 1) return null;
    const mode = MODES[run.kind], roster = universe.towers[run.kind], card = roster[run.floor - 1];
    if (!card) return null;
    const step = run.floor - 1;
    const scaled = Number.isInteger(run.level) ? Math.round(run.level + mode.offset + step * mode.perFloor) : 0;
    const level = Math.min(mode.cap, Math.max((scaled ? mode.min : mode.level) + step, scaled));
    const hpMult = Math.min(mode.hpMax, mode.hpBase + step * mode.hpStep);
    return { universe, mode, number: run.floor, total: roster.length, card, level, hpMult,
      essence: mode.essence + step * mode.essenceStep, goldMultiplier: 1 + step * mode.goldStep, dropBonus: step * mode.dropStep };
  }

  function restore(saved = {}) {
    saved ||= {};
    const progress = { unlocked: {}, essence: {}, cleared: {}, run: null };
    for (const { name } of entries) {
      if (saved.unlocked?.[name]) progress.unlocked[name] = true;
      const cleared = Object.keys(MODES).filter(kind => saved.cleared?.[name]?.[kind] === true);
      if (cleared.length) progress.cleared[name] = Object.fromEntries(cleared.map(kind => [kind, true]));
      const essence = saved.essence?.[name];
      if (Number.isSafeInteger(essence) && essence > 0) progress.essence[name] = essence;
    }
    if (floorFor(saved.run)) {
      progress.run = { universe: saved.run.universe, kind: saved.run.kind, floor: saved.run.floor };
      if (Number.isInteger(saved.run.level) && saved.run.level > 0) progress.run.level = saved.run.level;
      if (D.BATTLE_FORMATS?.[saved.run.format]) progress.run.format = saved.run.format;
      if (typeof saved.run.fighter === 'string') progress.run.fighter = saved.run.fighter;
    }
    return progress;
  }

  /** Can a fighter at `level` start this universe's Tale or Dungeon? A cleared prerequisite (opensAfter) waives the level. */
  /* The scene that plays in Willowmere the first time the hero walks its streets at PORTAL_LEVEL. Times in ms.
   * Godot: an AnimationPlayer track; `sounds` are its audio keys, [ms, effect]. */
  const PORTAL_SCENE = {
    key: 'beat:portal', color: '#b47bff', pan: 1300, gather: 2600, open: 1100, hold: 1100,
    sounds: [[1300, 'rumble'], [2500, 'rumble'], [3000, 'summon'], [3500, 'whoosh'], [3900, 'thunder'], [4300, 'levelup']],
    title: 'Universe Portal', sub: 'The way is open', voice: 'Guard Holt', lines: [
      'That patch of air has been humming since breakfast. I wrote it down as bees.',
      'It didn’t open until you were strong enough to walk through. I don’t think that’s luck, and I don’t think it’s bees.',
      'I can’t follow you in there. So look around, mind yourself, and come home and tell me what to put in the tally.'],
  };
  /** How open the portal is `t` ms into the scene: `charge` as light gathers, `width` and `height` of the tear, 0 to 1. */
  function portalShape(t) {
    const S = PORTAL_SCENE, part = (from, ms) => Math.max(0, Math.min(1, (t - from) / ms));
    const charge = part(S.pan, S.gather), seam = part(S.pan + S.gather * 0.6, S.gather * 0.4), k = part(S.pan + S.gather, S.open) - 1;
    return { charge, height: seam, width: seam * 0.07 + 0.93 * (k <= -1 ? 0 : 1 + 2.7 * k ** 3 + 1.7 * k ** 2) }; // opens a little too far, then settles
  }
  const portalSceneLength = PORTAL_SCENE.pan + PORTAL_SCENE.gather + PORTAL_SCENE.open + PORTAL_SCENE.hold;
  /** The portal stands in the town once its scene has begun. */
  const portalFormed = state => portalOpen(state) && !!state.ws?.keys?.[PORTAL_SCENE.key];
  /** Willowmere's portal is not there at all until the hero reaches PORTAL_LEVEL. `state` is the save. */
  function portalOpen(state) {
    const hero = state.roster?.find(c => c.id === state.heroId);
    return !hero || hero.level >= PORTAL_LEVEL; // rule tests use saves without a hero
  }
  function canEnter(progress, universe, kind, level) {
    const mode = MODES[kind], entry = byName.get(universe);
    if (!mode || !entry?.towers[kind]?.length) return false;
    return level >= mode.level || !!(mode.opensAfter && progress.cleared?.[universe]?.[mode.opensAfter]);
  }
  /**
   * A new Tale/Dungeon run. The battle format (D.BATTLE_FORMATS key) and the duelist's character id are chosen once
   * here and kept for every floor of the run (old runs without a format fight the whole party vs the normal foe).
   */
  function startRun(progress, universe, kind, partyLevel, format, fighter) {
    const run = { universe, kind, floor: 1, level: Math.max(1, Math.round(partyLevel || 1)) };
    if (D.BATTLE_FORMATS?.[format]) run.format = format;
    if (format === 'duel' && fighter) run.fighter = fighter;
    return run;
  }

  function clearBoss(progress, fighter, universe) {
    if (fighter.level < PORTAL_LEVEL || !byName.has(universe) || progress.unlocked[universe]) return null;
    progress.unlocked[universe] = true;
    const equipped = fighter.unboundStarter && fighter.universe === 'Unbound' && !fighter.learnedTraits?.length;
    if (equipped) {
      fighter.learnedTraits = [universe];
      fighter.universe = universe;
    }
    return { universe, equipped };
  }

  function attuneCost(progress, fighter, universe) {
    if (fighter.unboundStarter && (universe === 'Unbound' || fighter.learnedTraits?.includes(universe))) return 0;
    if (byName.has(universe) && progress.unlocked[universe]) return ESSENCE_COST;
    return null;
  }

  function attune(progress, fighter, universe) {
    const cost = attuneCost(progress, fighter, universe);
    if (fighter.universe === universe || cost === null) return false;
    if (cost > 0) {
      if (fighter.level < EQUIP_LEVEL || (progress.essence[universe] || 0) < cost) return false;
      progress.essence[universe] -= cost;
      if (fighter.unboundStarter) (fighter.learnedTraits ||= []).push(universe);
    }
    fighter.universe = universe;
    return true;
  }

  function completeFloor(progress, played, won) {
    const run = progress.run;
    if (!run || run.universe !== played.universe || run.kind !== played.kind || run.floor !== played.floor) return null;
    const floor = floorFor(run);
    if (!floor) return null;
    if (!won) { progress.run = null; return null; }
    progress.essence[run.universe] = (progress.essence[run.universe] || 0) + floor.essence;
    progress.run = run.floor < floor.total ? { ...run, floor: run.floor + 1 } : null;
    if (!progress.run) {
      (progress.cleared ||= {})[run.universe] = { ...(progress.cleared[run.universe] || {}), [run.kind]: true };
      return { ...floor, cleared: true };
    }
    return floor;
  }

  root.AVUniverseProgression = { PORTAL_LEVEL, BOSS_LEVEL, EQUIP_LEVEL, ESSENCE_COST, PORTAL, MODES, entries, byName, byId,
    restore, floorFor, portalOpen, PORTAL_SCENE, portalShape, portalSceneLength, portalFormed, canEnter, startRun, clearBoss, attuneCost, attune, completeFloor };
})(typeof window !== 'undefined' ? window : globalThis);
