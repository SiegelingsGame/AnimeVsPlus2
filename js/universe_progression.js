/* Universe trials share one set of rules across portals, battles and saved runs. */
(function (root) {
  'use strict';
  const D = root.AVData, V = root.AVVS;
  const PORTAL_LEVEL = D.UNBOUND.traitLevel;
  const BOSS_LEVEL = 10;
  const EQUIP_LEVEL = 20;
  const ESSENCE_COST = 40;
  const PORTAL = { uid: 'willowmere-universe-portal', x: 20, y: 13, returnX: 20, returnY: 14 };
  const MODES = {
    tale: { name: 'Tale', level: 6, length: 8, essence: 5, essenceStep: 2, goldStep: 0.15, dropStep: 0.045 },
    dungeon: { name: 'Dungeon', level: 50, length: 12, essence: 12, essenceStep: 4, goldStep: 0.24, dropStep: 0.055 },
  };
  const EXTRA_BOSSES = {
    'Soul Eater': ['Asura', 'The Kishin’s Chamber', ['PETRIFIED_FEAR', 'ENRAGE']],
    'Fairy Tail': ['Dark Zeref', 'The Alvarez Throne', ['BLOODLUST', 'REGENERATION']],
    'Overlord': ['Ainz Ooal Gown', 'Throne Room of Nazarick', ['DEATH_BLOW', 'DAMAGE_CHECK']],
    'Jujutsu Kaisen': ['Ryomen Sukuna (Heian)', 'Malevolent Shrine', ['DEATH_BLOW', 'STAGGER']],
    'That Time I Got Reincarnated as a Slime': ['Rimuru Tempest', 'Tempest Audience Hall', ['DAMAGE_CHECK', 'ALMIGHTY_WILL']],
    'Full Metal Alchemist': ['Truth', 'The Gate of Truth', ['INTIMIDATION', 'OVERWHELMING_POWER']],
  };
  const BIOMES = { Naruto: 'grove', 'One Piece': 'coast', Pokemon: 'meadow', 'Demon Slayer': 'crypt', 'God Of War': 'highlands', 'Dragon Ball Z': 'ember', 'League Of Legends': 'marsh' };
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
      : extra && { name: extra[0], card: extra[0], domain: extra[1], intro: '', tactics: extra[2] };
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
    return { universe, mode, number: run.floor, total: roster.length, card, level: mode.level + step,
      essence: mode.essence + step * mode.essenceStep, goldMultiplier: 1 + step * mode.goldStep, dropBonus: step * mode.dropStep };
  }

  function restore(saved = {}) {
    saved ||= {};
    const progress = { unlocked: {}, essence: {}, run: null };
    for (const { name } of entries) {
      if (saved.unlocked?.[name]) progress.unlocked[name] = true;
      const essence = saved.essence?.[name];
      if (Number.isSafeInteger(essence) && essence > 0) progress.essence[name] = essence;
    }
    if (floorFor(saved.run)) progress.run = { universe: saved.run.universe, kind: saved.run.kind, floor: saved.run.floor };
    return progress;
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
    return floor;
  }

  root.AVUniverseProgression = { PORTAL_LEVEL, BOSS_LEVEL, EQUIP_LEVEL, ESSENCE_COST, PORTAL, MODES, entries, byName, byId,
    restore, floorFor, clearBoss, attuneCost, attune, completeFloor };
})(typeof window !== 'undefined' ? window : globalThis);
