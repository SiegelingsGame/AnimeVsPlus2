/* The ending (docs/UNBOUND_STORY.md, "The ending in six beats"): with all ten Rangers home, they sit down at the Bastion table and
 * work out that one pull is dragging every world to one place. The doors go dark, and what breaks worlds comes through in three
 * fights. Pure data and rules: no drawing, no DOM. The scene is in the step format of js/five_scenes.js, and each fight's `after`
 * holds the next fight, so a lost fight is taken up again at its own stage.
 * State is three keys in state.ws.keys: end:dark (the doors are out), end:stage (fights won), end:won.
 * Beat 6, the sister, is still the reunion in js/reunion.js. Godot: one Resource for the scene; `due`/`dark`/`won` are signals. */
(function (root) {
  'use strict';
  const enter = (...who) => ['enter', ...who], leave = (...who) => ['leave', ...who], say = (who, line) => ['say', who, line], note = line => ['note', line], jolt = sound => ['jolt', sound];
  const ask = (who, line, ...replies) => ['ask', who, line, ...replies], fight = (foes, after = []) => ['fight', foes, after];

  const RANGERS = ['amnus', 'raiz', 'mace', 'york', 'sprocket', 'cora', 'lunarion', 'gog', 'talani', 'eralos'];
  const STAGES = [{ title: 'What is left of a world', rise: 4 }, { title: 'The hand of the pull', rise: 5 }, { title: 'Abyssonis', rise: 6, boss: true }];
  const keys = st => st.ws.keys, stage = st => Math.min(STAGES.length, keys(st)['end:stage'] || 0);
  const home = st => RANGERS.every(id => (st.recruited || []).includes(id));
  const won = st => !!keys(st)['end:won'], dark = st => !!keys(st)['end:dark'], due = st => home(st) && !won(st);
  /** Has this save reached the beat where the sixth world's own name may be shown (AVData.unboundName)? For now that is the last
   *  built beat, the third fight won; when beat 6 (she says the name) is built, move it there. Safe on a save of any age. */
  const named = st => !!(st && st.ws && st.ws.keys && st.ws.keys['end:won']);
  const close = st => { keys(st)['end:dark'] = 1; }, advance = st => { keys(st)['end:stage'] = stage(st) + 1; return stage(st); };
  /** Of the people of the five worlds who could have come out (`world` in RECRUITS), how many did. */
  const tally = (st, recruits) => { const all = Object.keys(recruits).filter(id => recruits[id].world); return { all: all.length, out: all.filter(id => (st.recruited || []).includes(id)).length }; };
  const finish = st => { if (stage(st) < STAGES.length) return false; keys(st)['end:won'] = 1; return true; };

  const offer = {
    lines: ['Ten chairs are full. Nobody has sat down in the eleventh.', 'They are waiting for you to sit, and nobody will say why it matters.',
      'If you sit, this goes on to the end. The doors will not stay open: anybody you meant to bring out of the five worlds has to be out already.'],
    go: 'Sit down with them', stay: 'Not yet' };
  const again = ['The table is still warm. The doors are still dark. It is still coming.'];
  const cold = ['Plain stone. No light in it, and no draught through it.', 'Whoever was on the other side is not on any side now.'];
  const after = ['Five arches of plain stone. The table has eleven chairs, and ten of them are scuffed.'];

  const scene = {
    cast: { amnus: ['npc_miner', 'Amnus'], raiz: ['npc_boy', 'Raiz'], mace: ['npc_guard', 'Mace'], york: ['npc_scholar', 'York'], sprocket: ['npc_merchant', 'Sprocket'], cora: ['npc_captain', 'Cora'],
      lunarion: ['npc_scholar', 'Lunarion'], gog: ['npc_villager', 'Gog'], talani: ['npc_captain', 'Telani'], eralos: ['npc_detective', 'Eralos'],
      u1: ['en_Shade Stalker', 'Unmade'], u2: ['en_Chrono Wraith', 'Unmade'], u3: ['en_Shade Stalker', 'Unmade'],
      hand: ['en_Bone Colossus', 'The Hand'], h1: ['en_Chrono Wraith', 'Unmade'], h2: ['en_Shade Stalker', 'Unmade'],
      breaker: ['en_Star Eater', 'Abyssonis'], b1: ['en_Chrono Wraith', 'Unmade'], b2: ['en_Chrono Wraith', 'Unmade'] },
    steps: [
      note('You sit. The chair has a mark on one leg where a cord was tied.'),
      enter('gog', 'lunarion'), say('gog', 'In Celesto the ground hummed. Not footsteps. Something leaning on the world from outside.'),
      say('lunarion', 'A summoning has two ends. I have made enough bargains to know when I am the one being drawn.'),
      enter('sprocket', 'cora'), say('sprocket', 'Crown Coliseum. Fella wins the bout of his life, gets up when he shouldn’t, and there’s a ring of light under him. Gone. I kept the purse.'),
      say('cora', 'The Wardens strike out what they cannot explain. Half their files were people who stood up once, and were called away.'),
      enter('mace', 'york'), say('mace', 'Same in the Pit. It’s always the one who won’t stay down.'),
      say('york', 'Sixty renders of one invasion, and in every one the sky opens in the same place. Somebody was practising.'),
      enter('eralos', 'talani'), say('eralos', 'Forty-three names in my notebook. I thought it was one case. It is. Every world has the same missing person.'),
      say('talani', 'I counted the doors this morning. Five. I counted again, and it was not five.'),
      enter('amnus', 'raiz'), say('amnus', 'So it’s one pull? One big rope and every world tied on the end? Then somebody’s HAULING!'),
      say('raiz', 'Not a rope. A circle. Like the ones that take people. Only this one is taking places.'),
      ask('', 'They are all looking at the cord on your wrist.',
        ['“It took my sister.”', [say('cora', 'Then you have seen it closer than any of us.')]],
        ['Say nothing.', [say('gog', 'You do not need to. It is pulling now. I can feel it in the floor.')]]),
      jolt('thud'), note('The arch to Siegelings gutters like a candle and goes to plain stone.'),
      note('Then Magik & Curses. Then Super City. Then Sinners. Then Rifters. Five doors, and it takes less time than saying them.'),
      note('Whoever walked out with you is in this room. Everybody else was in there.'),
      say('lunarion', 'It has run out of worlds to pull. This one was never written down. It will have to come and fetch it.'),
      leave('gog', 'lunarion', 'sprocket', 'cora', 'mace', 'york', 'eralos', 'talani', 'amnus', 'raiz'), jolt('whoosh'),
      note('The dark doors open the wrong way. What comes out has the shape of things that used to be places.'), enter('u1', 'u2', 'u3'),
      fight([['u1', 'ASSASSIN', 'DARK'], ['u2', 'MAGE', 'TIME'], ['u3', 'FIGHTER', 'DARK']], [
        note('They come apart like wet paper. There is more behind them, and behind that, something with a grip.'), enter('hand', 'h1', 'h2'),
        fight([['hand', 'TANK', 'GRAVITY'], ['h1', 'MAGE', 'TIME'], ['h2', 'ASSASSIN', 'DARK']], [
          note('The Hand lets go. The floor of the Bastion tilts toward the doors, and stays tilted.'),
          ask('', 'This is how it ended last time. You remember the three tugs, and the cord breaking.',
            ['“Not this time.”', [note('The cord goes tight, and you do not let it run.')]],
            ['Get up.', [note('So this is what she felt when she got up.')]]),
          jolt('summon'), enter('breaker', 'b1', 'b2'), note('It does not come through a door. The doors come through it.'),
          fight([['breaker', 'MONSTROSITY', 'DEATH'], ['b1', 'MAGE', 'TIME'], ['b2', 'MAGE', 'TIME']], [
            jolt('thud'), note('It stops. Not beaten down: stopped, the way a hauled rope stops when the far end is made fast.'),
            note('The pull is still there. It is not winning any more.'),
            note('The cord on your wrist is tight, and it is not pulling toward any door. Somebody at the other end has stopped falling, and started holding on.'),
            ['gift', 'elixir', 3],
          ]),
        ]),
      ]),
    ],
  };
  /** The steps to play from, with `n` fights already won: a lost fight is taken up at its own stage. */
  function stepsFrom(n) { let steps = scene.steps; for (let i = 0; i < n; i++) steps = steps.at(-1)[2]; return n ? steps.slice(steps.findIndex(s => s[0] === 'fight' || s[0] === 'enter')) : steps; }

  root.AVEnding = { RANGERS, STAGES, stage, home, won, named, dark, due, tally, close, advance, finish, offer, again, cold, after, scene, stepsFrom };
  if (typeof module !== 'undefined') module.exports = root.AVEnding;
})(typeof window !== 'undefined' ? window : globalThis);
