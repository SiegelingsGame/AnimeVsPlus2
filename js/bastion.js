/* The Bastion: where the Phoenix Rangers live, and the way to the five worlds (docs/UNBOUND_STORY.md). Pure data and rules, no drawing.
 * Reached through the Old Arch in Willowmere. It is only an arch until the hero's cord opens it (PORTAL in js/universe_progression.js):
 * Gorran, the first region's boss, has him in a cage. Beat Gorran and walk Boggrin home. His key, his sister's bangle, was stolen,
 * so he can't open the door; the red cord on the hero's wrist does. He takes the hero in to meet Domminus.
 * On the road to the cage the hero meets Bobo and Yohan, Boggrin fights beside the hero on the way home, Vex is met in the hall, and at the
 * promise to go the player decides who leaves with them (`road`, `due`, `company` below; owner, 2027-01-01).
 * Every Ranger's key is something they hold dear. Nobody says yet whose the cord was: that is found out later.
 * XIA IS SEEN BY NOBODY BUT THE HERO. No other line in the game may name her, answer her or notice her, and nothing she says is
 * a lie (tools/test_bastion.js checks the first part). Don't explain her in code that a player can see.
 * What has happened is kept as `bastion:<part>` in state.ws.keys. Godot: one scene, a Resource per person, and the flags in the save. */
(function (root) {
  'use strict';
  const V = root.AVVS, P = root.AVUniverseProgression;
  const id = 'bastion:hall', name = 'The Bastion', universe = 'Unbound';
  const ARCH = { x: P.PORTAL.x, y: P.PORTAL.y, back: { to: 'town:0', x: P.PORTAL.returnX, y: P.PORTAL.returnY, dir: 'up' } }; // in Willowmere
  const ARRIVE = { to: id, x: 17, y: 23, dir: 'up' }, CHAIR = { x: 20, y: 15 }, RIFT = { x: 22, y: 23 }; // RIFT: the way to the universes that were here before the five worlds
  const seen = (state, part) => !!state.ws.keys['bastion:' + part];
  const remember = (state, part) => { state.ws.keys['bastion:' + part] = 1; };
  const open = state => P.portalFormed(state);

  /* Act one. `held`: Boggrin is in the cage in Gorran's camp. `freeable`: Gorran is beaten and nobody has let him out yet.
   * `escort`: he is walking with the party to the arch. `inside`: it is open, and he is taking the hero in to Domminus. A save whose portal was already open never sees any of it. */
  const CAGE = { uid: 'gorran-cage', from: [4, 0] }; // tiles from Gorran's own spot
  const beaten = state => { const r = root.AVData.REGIONS[0]; return (state.progress?.[r.id] || 0) >= r.stages.length; };
  const held = state => !seen(state, 'freed') && !open(state), freeable = state => held(state) && beaten(state), escort = state => seen(state, 'freed') && !open(state),
    inside = state => seen(state, 'freed') && open(state) && !seen(state, 'in') && !seen(state, 'met');
  /* The road to the cage (owner, 2027-01-01). Nobody fights beside the hero before Boggrin is out. After the second fight Bobo is
   * found at the boat hut by the lake and walks along; after the third a note turns up that points at the fourth, where Yohan is; he
   * walks along too. Gorran falls, Boggrin comes out and is the first to fight beside the hero, for the walk home only, and Bobo can be
   * called as a summon. What has happened: `bastion:bobo`, `bastion:note`, `bastion:yohan`. Every line here is a draft for the owner. */
  const HUT = { uid: 'boat-hut', name: 'Boat Hut', from: [-4, 2], w: 3, d: 2, theme: 'willowHobb' }; // tiles from the second fight's spot, on the lake shore; x, y and door are set by decorateCamp
  const YOHAN = { from: [2, 1] }; // where he stands before the fourth fight, from its spot
  const fought = state => { const r = root.AVData.REGIONS[0]; return state.progress?.[r.id] || 0; };
  const road = {
    bobo: { // at the hut, after the second fight
      meet: ['Hey! HEY. Down here.', 'Bobo. Dragon. Don’t say small.', 'You’re the one knocking bandits about. Good. I’m looking for a smith called Boggrin, and a big grey sulk called Yohan.',
        'Bandits took the smith. They’ve a camp past the lake. I know the way. You do the hitting.'],
      late: ['You! You walk fast. Bobo. Dragon. Don’t say small.', 'I’m looking for a smith called Boggrin, and a big grey sulk called Yohan. You’re going my way.'],
      joined: 'Bobo is walking with you. He doesn’t fight: he points.', waits: ['You’re slow. Camp’s that way.'] },
    note: { title: 'A note', found: 'A folded note is pinned to a tent pole with a dagger.',
      text: ['“Gorran has the smith. I am at the grove, north of here. If the lizard is with you, do not bring him. Y.”'],
      bobo: ['That’s Yohan’s dagger. “Do not bring him.” He’s been dodging me for three weeks.', 'North, then. Bring me.'] },
    yohan: { // at the fourth fight
      before: ['Not now. They’re in the trees.'],
      meet: [['yohan', ['You fight well enough. Yohan. Warden.']], ['bobo', ['Found you! Three weeks! You owe me a boot.']],
        ['yohan', ['I told you not to bring him.']], ['bobo', ['We’re after the same smith, you sulk.']],
        ['yohan', ['Boggrin. Yes. Gorran has him caged in the camp up the road. I can’t take the camp alone.', 'I’ll walk with you that far. The lizard keeps his mouth shut.']],
        ['bobo', ['Dragon.']]],
      joined: 'Yohan is walking with you. He doesn’t fight yet.' },
    // at the cage, after Boggrin's own words
    freed: [['bobo', ['Boggrin! You’re thinner. I’ll tell everybody.']], ['yohan', ['Can you walk?']], ['boggrin', ['I can fight. Give me the front. It’s been a dull month.']],
      ['bobo', ['And me. You call, I come. I’ll bite what you bite and burn what you burn.']]],
    fights: 'Boggrin fights beside you until he is home.', full: 'Your party is full, so Boggrin only walks with you. Make room in Party and he will fight.',
    summon: 'Bobo can be called as a summon: Gear → Summon. You have more than one now, so choose who goes with whom.',
    home: 'Boggrin is home. He has left your party.',
  };
  /** What the road owes next, before Boggrin is out: 'boboWaits' (he is at the hut), 'boboLate' (the hut was passed by, so he catches up),
   *  'note', 'yohan', or null. A save that is further along hears each missed part once, in order. */
  function due(state) {
    if (!held(state)) return null;
    const n = fought(state), met = who => seen(state, who) || heroIs(state) === who; // a hero who is Bobo or Yohan does not meet himself
    if (n >= 2 && !met('bobo')) return n >= 3 ? 'boboLate' : 'boboWaits';
    if (n === 3 && !seen(state, 'note')) return 'note';
    if (n >= 4 && !met('yohan')) return 'yohan';
    return null;
  }
  /** [speaker, lines] rows without the ones the hero would be saying to themselves. */
  const spoken = (state, rows) => rows.filter(([who]) => people[who].recruit !== heroIs(state));
  const walking = state => escort(state) || inside(state); // Boggrin is on the way home
  /** Who walks behind the party without fighting, in order. Boggrin is not listed: he is in the party, or at its tail (js/game.js). */
  const followers = state => [seen(state, 'bobo') && held(state) && 'bobo', seen(state, 'yohan') && (held(state) || walking(state)) && 'yohan'].filter(Boolean);
  const yohanWaits = state => held(state) && fought(state) === 3 && !seen(state, 'yohan') && heroIs(state) !== 'yohan';

  /* Bobo the summon, and who leaves with the hero (owner, 2027-01-01). Boggrin and Domminus stay to hold the rifts. When the hero
   * promises to go, the player decides once: Yohan comes and Bobo stays a summon, or Bobo walks as a fighter and Yohan stays behind,
   * because he will not travel with him. Vex comes either way. The decision is `bastion:company` in the save: 'yohan' or 'bobo'. */
  const heroIs = state => (state.roster || []).find(c => c.id === state.heroId)?.recruitId || null;
  const company = { key: 'company', pet: { n: 'Bobo', u: universe, an: 'Mixed Breath', p: 0, ty: 'DRACONIC', attack: true, mix: true, d: 'TALES', av: false }, // `mix`: D.SUMMON_MIX
    ask: ['Boggrin and Domminus hold the rifts. They stay.', 'Vex is coming with you. Yohan won’t walk beside Bobo as one of the party, so only one of those two can come.'],
    options: {
      yohan: { label: 'Yohan comes. Bobo stays my summon', joins: ['rg_vex', 'yohan'], summon: true,
        lines: [['vex', ['Good. I was getting bored of holding a door.']], ['yohan', ['I’ll take the front.']]] },
      bobo: { label: 'Bobo comes. Yohan stays', joins: ['rg_vex', 'bobo'], summon: false,
        lines: [['yohan', ['Then I keep the door. I don’t walk with the lizard.']], ['vex', ['He’ll sulk. I’m ready.']]], note: 'Bobo is in your party now, so he is no longer a summon.' } },
    stays: ['I keep the door. You know why.'], asked: 'Vex is ready when you are.' };
  if (V && !V.pets.some(a => a.n === company.pet.n)) V.pets.push(company.pet); // owned summons are saved by name and looked up in the table
  const chosen = state => state.ws.keys['bastion:' + company.key] || null;
  /** Which of the two the player may pick. A hero who is Yohan can only take Vex (and keeps Bobo as a summon); a hero who is Bobo is already the fighter, so Yohan stays. */
  const companyOptions = state => chosen(state) ? [] : heroIs(state) === 'yohan' ? ['yohan'] : heroIs(state) === 'bobo' ? ['bobo'] : ['yohan', 'bobo'];
  /** What a choice brings, without changing anything: who joins (never the hero, never somebody who already has) and whether Bobo is a summon. */
  function companyPlan(state, choice) {
    const o = company.options[choice]; if (!o) return null;
    const me = heroIs(state), has = state.recruited || [];
    return { choice, joins: o.joins.filter(id => id !== me && !has.includes(id)), summon: o.summon && me !== 'bobo' };
  }
  /** Make the decision. Sets the key and the list of owned summons; the caller adds the fighters. Null if it was made before or can't be made. */
  function applyCompany(state, choice) {
    if (!companyOptions(state).includes(choice)) return null;
    const plan = companyPlan(state, choice), pets = state.gear.pets ||= [], name = company.pet.n;
    state.ws.keys['bastion:' + company.key] = choice;
    if (plan.summon) { if (!pets.includes(name)) pets.push(name); }
    else { state.gear.pets = pets.filter(p => p !== name); for (const c of state.roster || []) if (c.gear && (c.gear.pet === name || c.gear.pet?.n === name)) c.gear.pet = null; }
    return plan;
  }
  /** Bobo becomes a summon when Boggrin is out. True if he was added now. Never for a hero who is Bobo, or once he walks as a fighter. */
  function grantSummon(state) {
    const pets = state.gear.pets ||= [], name = company.pet.n;
    if (!seen(state, 'freed') || heroIs(state) === 'bobo' || chosen(state) === 'bobo' || pets.includes(name)) return false;
    pets.push(name); return true;
  }
  /** Who stands in the hall for this save: Vex and Yohan until they are in the party, and never the Ranger the hero is. Yohan is not there while he is on the road with the hero. */
  function inHall(state, who) {
    if (who !== 'vex' && who !== 'yohan') return true;
    const rid = people[who].recruit; if (heroIs(state) === rid || (state.recruited || []).includes(rid)) return false;
    return who === 'vex' || !followers(state).includes('yohan');
  }

  const rescue = {
    captive: ['Psst. Over here. No, don’t shake the bars, he’ll hear you. Gorran keeps the key on his belt.', 'He wants swords. I’ve made him eleven. Not one of them will hold an edge.'],
    here: 'That was you? Good. Stand clear of the door, it sticks.', away: 'You’re the one who beat Gorran. I’ve been trying to catch you up. The leg’s not built for running.',
    freed: ['Boggrin Azureflame. I’m a smith, and I’m one of the Phoenix Rangers. I came out for iron, and he’s had me in there ever since.',
      'That cord on your wrist. I know that knot. I couldn’t tell you where from.',
      'Walk me home? You know the old arch, south end of Willowmere. That’s our front door.'],
    note: 'Boggrin is walking with you. Take him to the Old Arch in Willowmere.',
    door: ['Here we are. Only… I can’t open it. I should have told you on the road.',
      'Every Ranger has a key, and it’s always something we hold dear. Mine’s my sister’s bangle.', 'They had it off my wrist the night they caught me. It wasn’t on Gorran. Somebody’s got it.', 'Without it, this is just an old arch.'],
    told: 'The red cord on your wrist starts to glow. The ground shakes, and half of Willowmere comes running. A thread of light runs from your wrist to the old stones, and the space under the arch tears open.',
    troubled: ['That door has never opened for anybody but a Ranger.', 'And I know that cord. I’ve known it since the cage. I just can’t…'], stops: 'Boggrin reaches for the cord, and stops. His hand is shaking.',
    come: ['Come inside. There’s somebody you should meet.'],
    // in the Bastion, at Domminus's table: [speaker, lines]
    meeting: [['boggrin', ['Domminus. I’m back.', 'This is Domminus, the newest of us. Been holding the rifts alone since I got myself caught.']],
      ['domminus', ['Both halves. I haven’t slept. You look terrible, Boggrin. Where’s your bangle?']],
      ['boggrin', ['Gone. I didn’t open the door. That cord did.']],
      ['domminus', ['It only opens for one of us.', '…The owl won’t look at anything else. It’s like it knows you.']],
      ['boggrin', ['You joined us last. Does that cord mean anything to you?']], ['domminus', ['No. Should it?']],
      ['boggrin', ['I don’t know. That’s what’s bothering me.', 'And that’s Vex. Don’t let her light anything.']],
      ['vex', ['Vex. My father is Lucius, a Prince of Hell. I say it first, so nobody has to whisper it.', 'I stayed to mind the hearth. It’s minded. If you’re going anywhere, I want to come.']],
      ['boggrin', ['Have a look round. I’ll get the forge lit.']]],
  };
  /** Close enough to the arch for the scene there? */
  const atDoor = (mapId, x, y) => mapId === 'town:0' && y >= ARCH.y - 3 && Math.abs(x - ARCH.x - 0.5) < 4;

  /* The five worlds, in the order their arches stand. `rangers`: who went through. The arches can be stepped through once the hero has promised to go; the lands behind them are js/five_worlds.js. */
  const worlds = [
    { key: 'anchors', name: 'Siegelings', rangers: ['Amnus', 'Raiz'], x: 6, y: 11, light: '#ffb35c', look: 'A fountain, and a bell a long way off. Something small is looking back at you through the light. It seems to be making up its mind.' }, // the key is the world's first name; the player sees Ele
    { key: 'magik', name: 'Magik & Curses', rangers: ['Cora', 'Sprocket'], x: 11, y: 8, light: '#c77dff', look: 'Something in there is reading aloud. It stops when you lean in.' },
    { key: 'supercity', name: 'Super City', rangers: ['Mace', 'York'], x: 17, y: 6, light: '#5fd4ff', look: 'Traffic, a siren, and a crowd shouting somebody’s name.' },
    { key: 'sinners', name: 'Sinners', rangers: ['Lunarion', 'Gog'], x: 23, y: 8, light: '#ff5a5a', look: 'Sand, and a light that never moves. Something in there is counting days.' },
    { key: 'rifters', name: 'Rifters', rangers: ['Telani', 'Eralos'], x: 28, y: 11, light: '#79efd8', look: 'A street at dusk. A neon sign flickers pink and orange, and somebody is singing a birthday song.' },
  ];

  /* `look` is a fighter's look (js/lpc_custom.js); `key` stands in until it is dressed, or if it can't be. */
  const people = {
    xia: { id: 'bastion:xia', name: 'Xia', key: 'npc_girl', x: 15, y: 21, dir: 'right', offMap: true, brief: true, // says her piece: no “Where is…?”, no goodbye
      look: { body: 'female', build: 'lean', head: 'elf', hair: 'bob', torso: 'longcloak', cape: 'none', legs: 'pants', feet: 'boots', weapon: 'none', colors: { skin: 'light', eye: 'red', hair: 'white', torso: 'gray', legs: 'gray', feet: 'charcoal' } } },
    boggrin: { id: 'bastion:boggrin', name: 'Boggrin', key: 'npc_blacksmith', x: 9, y: 17, dir: 'right', shop: 'bastion',
      look: { body: 'male', build: 'buff', height: 'short', head: 'dwarf', hair: 'none', torso: 'plate', cape: 'none', hands: 'gloves', legs: 'plate', feet: 'plate', weapon: 'none', colors: { skin: 'olive', eye: 'brown', hair: 'dark_brown', torso: 'steel', hands: 'brown', legs: 'steel', feet: 'steel' } } },
    domminus: { id: 'bastion:domminus', name: 'Domminus', key: 'npc_wizard', x: 25, y: 17, dir: 'left', shop: 'bastion',
      look: { body: 'female', height: 'average', head: 'human', hair: 'wavy', headwear: 'hood', torso: 'robe', cape: 'tattered', legs: 'pants', feet: 'shoes', weapon: 'none', colors: { skin: 'light', eye: 'purple', hair: 'blonde', headwear: 'purple', torso: 'tan', cape: 'purple', legs: 'brown', feet: 'brown' } } },
    // Three more Rangers (owner, 2027-01-01). `recruit`: their RECRUITS row. Bobo has no place in the hall: he walks, or is called.
    vex: { id: 'bastion:vex', name: 'Vex', key: 'npc_wizard', x: 23, y: 15, dir: 'down', part: 'vex', recruit: 'rg_vex', look: root.AVData.RECRUITS.rg_vex.look,
      lines: ['I’m a fire savant. It means I never had to learn it, and I never learned to stop.', 'Domminus keeps the rifts. I keep the hearth. One of us is bored.'] },
    yohan: { id: 'bastion:yohan', name: 'Yohan', key: 'npc_guard', x: 12, y: 13, dir: 'right', part: 'yohan', recruit: 'yohan', look: root.AVData.RECRUITS.yohan.look,
      lines: ['I’m a warden. I hunt what hunts people. Some nights that’s me.', 'Boggrin is home. That’s one.'] },
    bobo: { id: 'bastion:bobo', name: 'Bobo', key: 'npc_boy', part: 'bobo', recruit: 'bobo', look: root.AVData.RECRUITS.bobo.look },
  };

  /** While Boggrin makes the introductions nobody looks at her. After that she is beside the empty chair, until she has spoken. Where the hero stands to meet Domminus: `meetAt`. */
  const byChair = { x: 21, y: 14, dir: 'right', near: 3.3 }, meetAt = { x: 24, y: 17 };
  const greeting = ['You came through the arch. It’s been a long time since anybody did.',
    'I’m Xia. This is the Bastion. The Phoenix Rangers live here, when they’re home.',
    'There’s somebody missing from that table. They can all feel it. Not one of them can tell you who.',
    'So they went to look. Ten of them, two through each rift. None of them came back.',
    'Boggrin and Domminus are holding the rifts shut. If they let go, there’s no home to come back to. They can’t leave.', 'You could.'];
  /** What she says first: a hero who walked Boggrin home hears about it. */
  const welcome = state => !seen(state, 'freed') ? greeting : ['You came through the arch. It’s been a long time since anybody new did.', greeting[1],
    'You brought Boggrin home. I’ve been counting the days.', greeting[2], greeting[3], 'It takes Boggrin and Domminus together to hold the rifts shut. They can’t both be spared again.', greeting[5]];
  /** What Xia says next. She says each once, in order, then goes round again. */
  const before = [['Go and look at the table. The chair on the end.'], ['Talk to Boggrin and Domminus. They don’t really talk to me.']];
  const after = [['You said you’d go. I’ve waited a long time to hear somebody say that.'],
    ['I’d come with you, if I could. I stay here.'],
    ['Cora’s my sister. We were born on the same night. If you find her, don’t tell her I said hello. She’d ask you how.'],
    ['See the bricks in the old wall, out past Domminus’s cauldron? That was a door. You could see the lake from it. It was a good door.'],
    ['I remember somebody laughing, down at that end of the table. Much too loud. I’d tell them who, if they’d only ask me.'],
    ['People walk straight past me. You get used to it. You stopped, though.']];
  function count(state, part) { const k = 'bastion:talk:' + part, n = state.ws.keys[k] || 0; state.ws.keys[k] = n + 1; return n; }
  function xiaLines(state) {
    const list = seen(state, 'promised') ? after : before;
    return list[count(state, seen(state, 'promised') ? 'xia2' : 'xia') % list.length].slice();
  }

  /* The keepers tell a little more each visit; once the story is told they only have `usual`. */
  const keepers = {
    boggrin: { title: 'Boggrin’s Forge', note: 'Protections. Equip them in Gear → Arms → Protections.', story: [
      ['Mind the step. It’s loose on purpose. Tells me when somebody’s come in.', 'Boggrin Azureflame. I make the things that stand between you and whatever’s coming.', 'The leg’s my work as well. A demon has the old one. I got the better of that trade.'],
      ['I lay twelve plates every night. Ten of them stay clean.', 'You don’t stop laying a place because somebody’s late.'],
      ['See that katana on the wall? I made it one night, half asleep. Best edge I ever put on anything.', 'I know every hand in this hall. It doesn’t fit one of them.'],
      ['I can hold my half of the rifts and swing a hammer at the same time. I can’t do it from the other side. So here I am.']],
      freed: { 0: ['Mind the step. It’s loose on purpose. Tells me when somebody’s come in.', 'You got me home, so you see the good shelf. I make the things that stand between you and whatever’s coming.', 'The leg’s my work as well. A demon has the old one. I got the better of that trade.'],
        3: ['I went out for iron once, and you saw how that went.', 'I can hold my half of the rifts and swing a hammer at the same time. I can’t do it from the other side. So here I stay.'] },
      usual: ['Still standing, then. Let’s keep it that way.', 'If it breaks, bring it back. If you break, get carried back.', 'Try the weight first. Everybody forgets the weight.'] },
    domminus: { title: 'Domminus’s Table', note: 'Ability arms. Any fighter can carry one: Gear → Arms → Moves.', story: [
      ['You’re thinking about going after the ten.', 'I hadn’t told you there were ten.', 'Never mind. I’m a witch, by the way. Some people like to hear that first.', 'Domminus. I sell things that bite. Only other people, if you hold them right.'],
      ['The owl keeps staring at that chair on the end. So does the fox. I asked them who they’re looking for.', 'They both say “her”. That’s as far as we ever get.'],
      ['A witch called Maevra raised me. She said where you come from is only where you start.', 'She also said not to eat anything that thanks you. That one’s come up more.'],
      ['I get hungry sometimes. I don’t mean for supper.', 'The animals can tell. They come and sit on my feet until it goes away.']],
      freed: { 0: ['You’re thinking about going after the other ten.', 'I hadn’t told you there were ten.', 'Never mind. I’m a witch, by the way, and I sell things that bite. Only other people, if you hold them right.'] },
      usual: ['Careful with the jar on the left. No. Your left.', 'That one likes you. Buy it before it changes its mind.', 'New things turn up whenever you win. I don’t ask where from.'] },
  };
  const keeperOf = npc => Object.keys(keepers).find(k => people[k].id === npc.id) || null;
  /** A visit: what the keeper says before showing the goods. Counts the visit. */
  function visit(state, who) {
    const k = keepers[who]; if (seen(state, 'in') && !seen(state, 'met')) return [k.usual[0]]; // only just introduced: the stories come later
    const n = count(state, who); remember(state, who);
    return n < k.story.length ? (seen(state, 'freed') && k.freed[n] || k.story[n]).slice() : [k.usual[(n - k.story.length) % k.usual.length]];
  }

  /* Goods. The names are ours. `av: false` keeps them out of random drops and shop pools: they are only sold here. */
  const arm = (n, k, v, e, price) => ({ n, u: universe, k, v, e, d: 'TALES', av: false, price });
  const goods = {
    boggrin: [arm('Hearthplate', 'SHIELD', 500, 'PHYSICAL', 240), arm('Doorward Shield', 'SHIELD', 1000, 'PHYSICAL', 520), arm('Nine-Rivet Bulwark', 'SHIELD', 1500, 'PHYSICAL', 880),
      arm('Runelit Buckler', 'BARRIER', 3, 'PHYSICAL', 220), arm('Twin Ward Charm', 'BARRIER', 6, 'PHYSICAL', 560), arm('Forgehand Gauntlet', 'PARRY', 2, 'PHYSICAL', 220), arm('Turnblade Bracer', 'PARRY', 4, 'PHYSICAL', 540),
      arm('Hot Coal Flask', 'SIPHON', 100, 'PHYSICAL', 420), arm('Anvil Heart', 'ULTIMAX', 100, 'PHYSICAL', 480), arm('Lamp Oil Rune', 'MANA', 50, 'PHYSICAL', 420)],
    // six on the table at a time: two of each slot, turning over after each victory. Priced by level like any Move Arm.
    domminus: [arm('Raven Peck', 'BASIC', 150, 'WIND'), arm('Nettle Flick', 'BASIC', 150, 'POISON'), arm('Cinder Pinch', 'BASIC', 150, 'FIRE'), arm('Puddle Kick', 'BASIC', 150, 'WATER'), arm('Tin Soldier Jab', 'BASIC', 150, 'PHYSICAL'),
      arm('Borrowed Thunder', 'SPECIAL', 250, 'ELECTRIC'), arm('Unblinking Owl', 'SPECIAL', 250, 'PSYCHIC'), arm('Hungry Lantern', 'SPECIAL', 250, 'DARK'), arm('Frostbite Waltz', 'SPECIAL', 250, 'ICE'), arm('Moonlit Snare', 'SPECIAL', 250, 'LIGHT'),
      arm('Every Raven at Once', 'ULTIMATE', 400, 'WIND'), arm('Stampede of Small Things', 'ULTIMATE', 400, 'EARTH'), arm('The Cupboard Opens', 'ULTIMATE', 400, 'DARK'), arm('Midnight Kettle', 'ULTIMATE', 400, 'FIRE')],
  };
  // Owned gear is saved by name and looked up in the arm table, so the goods have to be in it.
  if (V) { const have = new Set(V.arms.map(a => a.n)); for (const { price, ...a } of Object.values(goods).flat()) if (!have.has(a.n)) V.arms.push(a); }
  /** What `who` has out today. */
  function stock(state, who) {
    if (who !== 'domminus') return goods[who];
    return ['BASIC', 'SPECIAL', 'ULTIMATE'].flatMap(k => { const l = goods.domminus.filter(a => a.k === k), at = (state.shopSeed || 0) * 2; return [l[at % l.length], l[(at + 1) % l.length]]; });
  }

  const RANGERS = 'Lunarion, Cora, Gog, Amnus, Raiz, York, Sprocket, Boggrin, Domminus, Telani, Eralos, Mace';
  const examines = {
    table: ['Twelve plates, twelve cups, twelve chairs. Two of the plates have been used.', `Names are cut into the wood in front of each one. ${RANGERS}.`],
    chair: ['A thirteenth chair, at the end. There’s no plate and no name. It’s pulled out a little, as if somebody is just about to sit down.', 'A groove is worn into one leg. Something thin was tied here. Something like a cord.', 'The cord on your wrist gives one small tug.'],
    bricks: ['A doorway, bricked up. The bricks are as worn as the wall. Whoever closed this did it a very long time ago.'],
    katana: ['A katana with no owner. The grip is wrapped for a smaller hand than Boggrin’s.'],
  };
  const offer = { lines: ['Ten Rangers are out there, looking for whoever sat here.'], go: 'I’ll find them', stay: 'Not yet',
    boggrin: ['You’d do that? You’ve not even had supper.', 'Take these, then. And come back. I’m not laying another plate for somebody who’s late.'],
    domminus: ['All five rifts are wide enough for a person now. Not two at once, so mind your elbows.', 'There’s an arch like these on the other side of each one. It brings you back here.'], gift: ['potion', 2] };
  const ready = state => seen(state, 'in') ? seen(state, 'met') : seen(state, 'boggrin') && seen(state, 'domminus');
  const riftLines = w => [`${w.name}. ${w.rangers.join(' and ')} went through here.`, w.look];
  const throughRift = { ask: 'The rift pulls at the cord on your wrist.', go: 'Step through', stay: 'Not yet', wait: 'It isn’t open far enough for a person yet.' };
  const archLines = ['An old stone arch, where the street leaves town. The ivy is holding most of it up.', 'The road goes on past it. Nobody in Willowmere can tell you where to.'];

  /** What to do next, as a goal to follow (js/journal.js). Null until Boggrin is free, and once the hero has promised to go. */
  function goal(state) {
    const at = (o, label, map = id) => [{ map, x: o.x, y: o.y, label }];
    if (due(state) === 'boboWaits' && HUT.door) return { id: 'bastion', name: 'The boat hut', where: root.AVData.REGIONS[0].name, kind: 'main', ready: true, step: 'Somebody small is waving at you from the boat hut by the lake', targets: at(HUT.door, HUT.name, 'world') };
    if (escort(state)) return { id: 'bastion', name: 'Take Boggrin home', where: 'Willowmere', kind: 'main', ready: true, step: 'Walk him to the Old Arch, at the south end of the street', targets: at(ARCH, 'Old Arch', 'town:0') };
    if (inside(state)) return { id: 'bastion', name: 'Go in with Boggrin', where: name, kind: 'main', ready: true, step: 'There’s somebody he wants you to meet', targets: [...at(meetAt, 'Domminus'), ...at(ARCH, 'Old Arch', 'town:0')] };
    if (open(state) && seen(state, 'promised') && companyOptions(state).length) { const vex = inHall(state, 'vex'); // the decision is still to make
      return { id: 'bastion', name: 'Who comes with you', where: name, kind: 'side', ready: true, step: vex ? 'Talk to Vex in the Bastion' : 'Look at the empty chair', targets: vex ? at(people.vex, people.vex.name) : at(CHAIR, 'Empty chair') }; }
    if (!open(state) || seen(state, 'promised')) return null;
    const [step, targets] = seen(state, 'in') ? ['Look at the empty chair', at(CHAIR, 'Empty chair')] : !seen(state, 'met') ? ['Step through the rift in Willowmere’s Old Arch', at(ARCH, 'Old Arch', 'town:0')]
      : !seen(state, 'boggrin') ? ['Talk to Boggrin at his forge', at(people.boggrin, 'Boggrin')] : !seen(state, 'domminus') ? ['Talk to Domminus', at(people.domminus, 'Domminus')]
      : ['Look at the empty chair', at(CHAIR, 'Empty chair')];
    // main: once the rift is open, the way to the five worlds is the story (owner, 2027-01-02)
    return { id: 'bastion', name: 'The empty chair', where: name, kind: 'main', ready: false, step, targets };
  }

  /* The main story once the hero has promised to go: the five arches, in the order they stand, then the table (js/ending.js).
   * Every word the goal chip, the goal picker and the Quests tab show for it is here. {world} {rangers} {done} {of} are filled in. */
  const PORTALS = {
    id: 'portals', name: 'The five worlds', icon: '🌀',
    step: 'Step through the arch to {world} · {done} of {of} worlds', inside: 'Follow the trail of {rangers} · {done} of {of} worlds', fetch: 'Bring {rangers} home from {world}',
    arch: 'Arch to {world}', table: { name: 'The eleventh chair', step: 'Every Ranger is home. Sit down at the table', label: 'Empty chair' },
    why: 'Ten Rangers went through the five arches of the Bastion and did not come back. Walk each world’s trail and bring them home.',
    status: { go: 'Next: {world}. Step through its arch in the Bastion, past Willowmere’s Old Arch.', chair: 'Look at the empty chair in the Bastion, past Willowmere’s Old Arch. The five arches open once you promise to go.',
      table: 'All ten Rangers are home. Sit down at the Bastion table when you are ready: the arches go dark after that.', won: 'The pull has stopped. The five arches are plain stone.' },
    row: '{trail} of {steps} trail steps · {home} of {rangers} Rangers home',
  };
  const fill = (text, with_) => text.replace(/\{(\w+)\}/g, (_, k) => with_[k]);
  /** How the five worlds stand: one row each, in arch order. A world is `done` when its trail is walked and its Rangers are home. */
  function portalRows(state) {
    const F = root.AVFiveWorlds, R = root.AVData.RECRUITS, ten = root.AVEnding?.RANGERS || [], got = state.recruited || [];
    return worlds.map(w => {
      const t = F?.progress(state, w.key) || { done: 0, of: 1 }, ids = w.rangers.map(n => ten.find(id => R[id]?.name === n)).filter(Boolean), home = ids.filter(id => got.includes(id)).length;
      return { key: w.key, name: w.name, x: w.x, y: w.y, rangers: w.rangers, trail: t.done, steps: t.of, home, walked: t.done >= t.of, done: t.done >= t.of && home === ids.length };
    });
  }
  /** The five worlds as the goal to follow (js/journal.js). Null before the promise (goal() leads there) and once the ending is won.
   *  `here`: standing in one of the five that isn't finished, that world is the next one; else the first unfinished in arch order. */
  function portals(state, here) {
    const EN = root.AVEnding; if (!open(state) || !seen(state, 'promised') || EN?.won(state)) return null;
    const rows = portalRows(state), of = rows.length, done = rows.filter(r => r.done).length, at = root.AVFiveWorlds?.parse(here?.map)?.world.key;
    const base = { id: PORTALS.id, kind: 'main', ready: false };
    if (EN?.due(state) || done === of) return { ...base, name: PORTALS.table.name, where: name, ready: true, step: PORTALS.table.step, targets: [{ map: id, x: CHAIR.x, y: CHAIR.y, label: PORTALS.table.label }] };
    const next = rows.find(r => r.key === at && !r.done) || rows.find(r => !r.done), words = { world: next.name, rangers: next.rangers.join(' and '), done, of };
    return { ...base, name: PORTALS.name, where: next.name, world: next.key,
      step: fill(next.walked ? PORTALS.fetch : next.key === at ? PORTALS.inside : PORTALS.step, words), targets: [{ map: id, x: next.x, y: next.y, label: fill(PORTALS.arch, words) }] };
  }
  /** The same for the Quests tab: { name, icon, progress, status, done, rows: [{ name, line, done }] }. Null while the rift is shut. */
  function portalsJournal(state) {
    if (!open(state)) return null;
    const EN = root.AVEnding, rows = portalRows(state), done = rows.filter(r => r.done).length, goal = portals(state), S = PORTALS.status;
    return { name: PORTALS.name, icon: PORTALS.icon, progress: `${done} / ${rows.length}`, done: !!EN?.won(state),
      status: EN?.won(state) ? S.won : !seen(state, 'promised') ? S.chair : goal.world ? fill(S.go, { world: goal.where }) : S.table,
      rows: rows.map(r => ({ name: r.name, done: r.done, line: fill(PORTALS.row, { trail: r.trail, steps: r.steps, home: r.home, rangers: r.rangers.length }) })) };
  }
  const archSign = { x: ARCH.x, y: ARCH.y, dx: 0.5, lift: 2.2, label: 'Old Arch' };
  /** The sign over the next thing to look at on this map. People carry their own signs. */
  function marker(state, mapId) {
    const t = goal(state)?.targets[0];
    if (t?.map === 'town:0') return mapId === t.map ? { ...archSign, kind: 'questClue' } : null;
    return t && t.map === mapId && !Object.values(people).some(p => p.name === t.label) ? { x: t.x, y: t.y, kind: 'questClue', label: t.label, action: 'Look' } : null;
  }

  /** The Old Arch in the last row of Willowmere: the main street runs through it and on, but the map ends there, so nobody gets behind it.
   *  A low wall joins it to the trees. Its two feet block; the opening between them can be stood in. The portal
   *  appears in it as an object of its own (`uid`), and only then do the warps under it work (js/explore.js enterTile). `size` scales a model. */
  function decorateHome(m, key) {
    const { x, y } = ARCH, see = { name: 'Old Arch', act: 'bastion', part: 'arch' }, at = { dx: 0.5, size: 1.5 };
    m.objs.push({ x, y, key: 'lm_gate', scale: 1.5, block: false, model: 'arch', look: { ivy: true }, ...see, ...at });
    // what is left of a gatehouse: a broken tower on each side. Godot: two PackedScenes
    for (const [tx, n] of [[x - 3, 0], [x + 4, 1]]) m.objs.push({ x: tx, y, key: 'map_outskirts_c', scale: 1.4, block: true, model: 'tower', look: { n }, size: 1 });
    for (const w of [x - 5, x - 4, x - 2, x + 3, x + 5, x + 6]) m.objs.push({ x: w, y, key: 'map_outskirts_c', scale: 1, block: true, model: 'lowwall', look: { n: w % 3 } });
    for (const foot of [x - 1, x + 2]) m.objs.push({ x: foot, y, key: 'none', scale: 1, block: true, model: 'none', ...see });
    m.objs.push({ x, y, key: 'lm_portal', scale: 1.7, block: false, light: '#b47bff', model: 'rift', look: { light: '#b47bff' }, uid: P.PORTAL.uid, wide: P.PORTAL.wide, note: 'To the Bastion', ...see, ...at });
    for (let i = 0; i < P.PORTAL.wide; i++) m.warps[key(x + i, y)] = { ...ARRIVE, uid: P.PORTAL.uid };
  }
  /** The cage in Gorran's camp, a few steps from him. Boggrin stands in it (captive) until he is let out. */
  function decorateCamp(m) {
    const [x, y] = m.pois[0].stages.at(-1); CAGE.x = x + CAGE.from[0]; CAGE.y = y + CAGE.from[1];
    m.objs.push({ x: CAGE.x, y: CAGE.y, key: 'f_crate', scale: 1, block: true, model: 'cage', uid: CAGE.uid, act: 'bastion', part: 'cage', name: 'Iron cage' });
    decorateRoad(m);
  }
  /** The boat hut on the lake shore by the second fight, and Yohan's spot by the fourth. Nothing else on the map moves for them. */
  function decorateRoad(m) {
    const [sx, sy] = m.pois[0].stages[1], x = sx + HUT.from[0], y = sy + HUT.from[1], at = (a, b) => b * m.w + a;
    Object.assign(HUT, { x, y, door: { x: x + 1, y: y + HUT.d - 1 } });
    m.objs = m.objs.filter(o => o.act || o.site || o.uid || o.x < x - 1 || o.x > x + HUT.w || o.y < y || o.y > y + HUT.d + 1); // the shore in front of it is kept clear
    m.buildings.push({ type: 'owhouse', name: HUT.name, x, y, w: HUT.w, d: HUT.d, door: HUT.door, theme: HUT.theme, wallH: 16, noDoor: true, uid: HUT.uid });
    if (m.bmask) for (let b = y; b < y + HUT.d; b++) for (let a = x; a < x + HUT.w; a++) m.bmask[at(a, b)] = 1;
    m.objs.push({ x: x + HUT.w, y: y + HUT.d - 1, key: 'f_barrel', scale: 0.9, block: true }, { x: x - 1, y: y + HUT.d - 1, key: 'f_crate', scale: 0.9, block: true });
    const [yx, yy] = m.pois[0].stages[3]; Object.assign(YOHAN, { x: yx + YOHAN.from[0], y: yy + YOHAN.from[1] });
  }
  /** Bobo in front of the hut, and Yohan by the fourth fight: who stands on the world map for this save, as plain people. */
  function waiting(state) {
    const out = [], one = (who, x, y, dir) => { const p = people[who]; out.push({ id: p.id, name: p.name, key: p.key, x, y, home: { x, y }, dir, wander: 0, lines: [], act: 'bastion', part: p.part }); };
    if (due(state) === 'boboWaits' && HUT.door) one('bobo', HUT.door.x, HUT.door.y + 1, 'down');
    if (yohanWaits(state) && YOHAN.x != null) one('yohan', YOHAN.x, YOHAN.y, 'left');
    return out;
  }
  const captive = () => { const { id, name, key } = people.boggrin; return { id, name, key, x: CAGE.x, y: CAGE.y, home: { x: CAGE.x, y: CAGE.y }, wander: 0, lines: rescue.captive.slice() }; };
  let map = null;
  /** `model`, `look`, `turn`, `dx` and `dz` say which 3D model stands there (js/bastion_models.js); `key` is the plain picture for a
   *  device without 3D. Godot: PackedScene names and their exported settings.
   *  An island of paving among the stars: the hall in the middle, five arches along the north edge, the way home in the south. */
  function build({ K, makeMap, set }) {
    if (map) return map;
    const m = makeMap(id, 37, 29, { biome: 'rift', name, kind: 'town', theme: 'townSanctum' });
    Object.assign(m, { biomeAt: () => 'rift', region: 0, litStreets: true, island: true, modelled: true, music: 'home', spawn: { x: ARRIVE.x, y: ARRIVE.y } });
    m.tiles.fill(K.VOID);
    const disk = (cx, cy, rx, ry = rx) => { for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (Math.hypot((x - cx) / rx, (y - cy) / ry) < 1) set(m, x, y, K.PLAZA); };
    const path = (ax, ay, bx, by) => { const n = Math.max(Math.abs(bx - ax), Math.abs(by - ay)); for (let i = 0; i <= n; i++) { const x = Math.round(ax + (bx - ax) * i / n), y = Math.round(ay + (by - ay) * i / n); for (let d = -1; d <= 1; d++) { set(m, x + d, y, K.PLAZA); set(m, x, y + d, K.PLAZA); } } };
    disk(17, 16, 13.4, 5.6); disk(17, 25, 3.6, 2.9); path(17, 20, 17, 25);
    for (const w of worlds) { disk(w.x, w.y + 0.6, 2.7, 2.2); path(w.x, w.y + 1, Math.round(17 + (w.x - 17) * 0.75), 14); }
    disk(RIFT.x, RIFT.y + 0.6, 2.7, 2.2); path(18, 23, RIFT.x, RIFT.y + 1);
    for (let y = 14; y <= 18; y++) for (let x = 28; x <= 33; x++) set(m, x, y, K.PLAZA); // the east wing, where the old wall stands at the drop
    const put = (x, y, key, scale = 1, data = {}) => m.objs.push({ x, y, key, scale, block: true, ...data });
    const see = (part, label) => ({ act: 'bastion', part, name: label });
    for (const w of worlds) {
      put(w.x, w.y, 'lm_portal', 1.7, { ...see('rift:' + w.key, w.name), landmark: true, light: w.light, model: 'arch', look: { light: w.light } });
      put(w.x - 2, w.y + 1, 'tp_starlamp', 1.2, { model: 'lantern', look: { light: w.light } });
    }
    put(RIFT.x, RIFT.y, 'lm_portal', 1.7, { act: 'universePortal', name: 'Universe Rift', light: '#b47bff', model: 'arch', look: { light: '#b47bff' } });
    put(17, 27, 'lm_gate', 1.1, { ...see('home', 'Way home'), light: '#ffd9a0', model: 'home', look: { light: '#ffd9a0' } });
    // one long table over six tiles; a cushion in each Ranger's colour. `turn` is in radians, `dx` and `dz` in tiles.
    const cushions = ['#26335a', '#45305c', '#23484a', '#5a2730', '#6e5026', '#37482a'];
    for (let x = 14; x <= 19; x++) {
      const place = see('table', 'Long table'), i = x - 14;
      put(x, 15, 'f_table', 1, { ...place, model: x === 16 ? 'table' : 'none', dx: x === 16 ? 0.5 : 0, light: x === 16 ? '#ffc27a' : undefined });
      put(x, 14, 'f_chair', 1, { ...place, model: 'chair', look: { tone: cushions[i] }, dz: 0.16, turn: (i % 3 - 1) * 0.05 });
      put(x, 16, 'f_chair', 1, { ...place, model: 'chair', look: { tone: cushions[(i + 3) % 6] }, dz: -0.16, turn: Math.PI + (i % 2 ? 0.06 : -0.04) });
    }
    put(CHAIR.x, CHAIR.y, 'f_chair', 1, { ...see('chair', 'Empty chair'), model: 'chair', look: { tone: '#8a2636', groove: true }, dx: 0.1, turn: -Math.PI / 2 + 0.45 });
    put(7, 16, 'f_forge', 1.4, { light: '#ff9a4a', model: 'forge' }); put(8, 18, 'f_anvil', 1, { model: 'anvil', turn: 0.35 }); put(5, 17, 'f_barrel', 1, { model: 'barrel' }); put(7, 18, 'f_crate', 1, { model: 'crate', turn: 0.2 }); put(10, 14, 'nk_rack', 1.2, { ...see('katana', 'Katana on the wall'), model: 'rack' });
    put(26, 14, 'f_potionshelf', 1.2, { model: 'shelf' }); put(27, 17, 'f_cauldron', 1.2, { light: '#b47bff', model: 'cauldron' }); put(24, 19, 'f_flowerpot', 1, { model: 'plant' }); put(25, 14, 'f_bookshelf', 1, { model: 'shelf', look: { books: true }, dx: -0.2 });
    put(26, 16, 'f_table', 1, { model: 'witchtable' });
    put(20, 12, 'f_fireplace', 1.3, { act: 'field_rest', name: 'Hearth', light: '#ffb873', model: 'hearth' });
    for (const [x, y] of [[12, 19], [22, 19], [15, 26], [19, 26]]) put(x, y, 'tp_starlamp', 1.3, { model: 'lantern' });
    m.buildings.push({ x: 31, y: 14, w: 3, d: 1, name: 'Old wall', type: 'owhouse', noDoor: true, theme: 'townSanctum', wallH: 22, door: { x: 32, y: 14 }, model: 'wall' });
    put(32, 14, 'none', 1, see('bricks', 'Bricked-up door')); for (const y of [15, 16, 17]) put(33, y, 'none'); // the door, and the wall's low return along the edge
    put(30, 14, 'tp_starlamp', 1.3, { model: 'lantern', light: '#ffd08a' });
    for (const p of Object.values(people)) if (p.x != null) m.npcs.push({ id: p.id, name: p.name, key: p.key, x: p.x, y: p.y, home: { x: p.x, y: p.y }, dir: p.dir, wander: 0, lines: [], shop: p.shop, offMap: p.offMap, brief: p.brief, ...(p.part && { act: 'bastion', part: p.part }) });
    for (const [key, x, y] of [['w_owl', 24, 16], ['w_fox', 26, 20], ['npc_cat', 23, 18]]) m.npcs.push({ id: `bastion:${key}`, name: '', key, size: key === 'w_owl' ? 0.5 : 0.7, x, y, home: { x, y }, wander: key === 'w_owl' ? 0 : 1, animal: true, lines: [{ w_owl: 'The owl is looking at the empty chair.', w_fox: 'The fox sniffs the cord on your wrist and sits down.', npc_cat: 'The cat is asleep on somebody’s hat.' }[key]] });
    return map = m;
  }

  root.AVBastion = { HUT, YOHAN, road, due, spoken, fought, walking, followers, yohanWaits, waiting, company, chosen, heroIs, companyOptions, companyPlan, applyCompany, grantSummon, inHall, CAGE, held, freeable, escort, inside, byChair, meetAt, rescue, atDoor, welcome, decorateCamp, captive, id, name, ARCH, ARRIVE, CHAIR, RIFT, archSign, worlds, people, greeting, seen, remember, open, xiaLines, keepers, keeperOf, visit, goods, stock, examines, offer, ready, throughRift, riftLines, archLines, goal, PORTALS, portals, portalsJournal, marker, decorateHome, build };
})(typeof window !== 'undefined' ? window : globalThis);
