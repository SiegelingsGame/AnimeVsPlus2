// Optional personal journeys. Godot: recruit-keyed Resources, battle-end facts and existing world keys.
(function (root) {
  'use strict';
  const arcs = {};
  function arc(id, title, request, objective, test, earned, letter, dragon, offer, ...paths) {
    arcs[id] = { title, request, objective, test, earned, letter, dragon, offer, paths };
  }
  arc('tessa', 'Six steps back', 'Let me stop first this time. Give me a breath to hear your boots.',
    'Win with Tessa and the hero both standing after Tessa uses Focus.', (u,h) => u.focusGains && !u.dead && !h.dead,
    'I turned around. You were right there. I think I can start walking again.',
    'A notice at every bend. Your sister knows what it’s like to be six steps ahead.',
    'Aurelion could keep Dad six steps behind me forever. I want him to catch up.',
    'I’ve cut six white stakes. Which way should the arrows face?',
    ['Towards the call', 'I’ll mark the way out.', 'Tessa leads a search line. Your sister brings up the rear and counts boots.'],
    ['Towards home', 'Turn the first one with me.', 'Six arrows lead home. Tessa waits at the last until dark. Her father never comes.']);
  arc('kaede', 'Breakfast for two', 'One more match. Let me win it breathing hard enough to taste the morning.',
    'Win after Kaede uses Resolve.', u => u.resolveGains,
    'Ten. I said it aloud. Now I wish I’d asked how much salt she used.',
    'I know why your sister keeps taking jobs. There’s no empty chair on a battlefield.',
    'I’d take his bargain for one breakfast with my wife. I’d hate him by lunch.',
    'I owe somebody an omelet. Where do we put the second plate?',
    ['At the door', 'First stranger eats free.', 'Kaede serves sunrise meals. The first traveller leaves a jar of salt.'],
    ['Beside yours', 'Nine each, then. We can play tomorrow.', 'Kaede sets out two wooden swords every dawn. Your sister keeps score.']);
  arc('brakk', 'Thirty-one', 'Get hurt behind me and I’ll hear it. I need to learn to hear myself too.',
    'Win with Brakk standing after both he and the hero take damage.', (u,h) => u.stats.taken && h.stats.taken && !u.dead,
    'My ribs hurt. There. Said it before anyone asked. Count me in the wounded.',
    'Who counted her when everybody else crawled under the gate?',
    'A gate that stays down saves nobody. Tell that dragon I’ve tried.',
    'One old gate beam left. I can build a brace or a bench.',
    ['Brace the gate', 'Nobody has to hold it alone.', 'Brakk’s brace holds through the first storm. He shelters inside with the children.'],
    ['Build the bench', 'Make room for thirty-one.', 'The last seat bears a teacher’s tally. Brakk sits there after every watch.']);
  arc('lumi', 'Ask before dawn', 'I’m always checking somebody else’s pulse. Count my breaths while I get my strength back.',
    'Win after Lumi recovers HP and uses Focus.', u => u.stats.healed && u.focusGains,
    'Still my age. Still yours. I can let the ward clock run.',
    'Does anybody ask her permission before opening a circle?',
    'An endless ward would be my worst mistake made permanent.',
    'Help me write the first line on a new admission form.',
    ['Who can we call?', 'Leave two lines for names.', 'Lumi’s ward has a night rota. Your sister takes Tuesdays by choice.'],
    ['May we treat you?', 'A box for no. Same size as yes.', 'A patient declines a spell. Lumi stays to play cards until sunrise.']);
  arc('riko', 'Open circuit', 'Two quiet ends make a line. Breathe when I do and listen between sparks.',
    'Win after Riko and the hero both use Focus.', (u,h) => u.focusGains && h.focusGains,
    'There! I heard you swallow. A live line sounds messier than a memory.',
    'Her signal got through. I’m jealous. Give me a minute.',
    'Aurelion could loop Mum’s last crackle. She’d call that a wiring fault.',
    'My coil can carry one thing. A voice out, or a bell back?',
    ['Transmit', 'Testing. Mum, look what I built.', 'Riko broadcasts workshop lessons. A child sends back a drawing of a switch.'],
    ['Receive', 'Wire this bell where I can reach it.', 'The bell rings at dusk. It’s never Mum. For a week Riko won’t answer your calls either.']);
  arc('garrow', 'Whistle watch', 'Captain wants another voice in the fog. Call somebody while I cover you.',
    'Win with Garrow dealing damage and the hero summoning.', (u,h) => u.stats.dealt && h.stats.summons,
    'Captain sniffed around the circle after it closed. Checking everybody got back, I reckon.',
    'A whistle says where you are. It can’t tell another sailor what to risk.',
    'Never trust a harbour master who burns the boats.',
    'Captain’s learnt two signals. Which do we teach the crew first?',
    ['I need a hand', 'Short and sharp. Like that.', 'A lost deckhand whistles twice. Captain finds him before the patrol.'],
    ['All aboard', 'Count the tails too.', 'Garrow waits for the last reply before casting off. Captain rides in the bow.']);
  arc('vex', 'Keep the change', 'Let me fight beside you without calling a soul by name.',
    'Win after Vex deals damage, with no summons from any party member.', (u,h,p) => u.stats.dealt && p.every(a => !a.stats.summons),
    'You never asked my real name. I spent the whole fight waiting for you to.',
    'Her notice gives teeth, height, age. Clever woman. Names travel too easily.',
    'He wants a world where nobody can disappear. Some of us need to.',
    'My brother’s coin can buy a blank page or a night behind a locked door.',
    ['Buy the page', 'No signature. Just a drawing.', 'Vex keeps a book of faces for the missing. Each survivor may tear theirs out.'],
    ['Buy the night', 'Stay outside till I fall asleep?', 'Vex sleeps till noon. The inn starts renting rooms without a register.']);
  arc('onimaru', 'Wet paint', 'When the blood starts singing, save enough breath to see tomorrow.',
    'Win with Onimaru alive after he takes damage and uses Focus.', u => u.stats.taken && u.focusGains && !u.dead,
    'Hands are steady. See? One tiny star, right on the tip.',
    'I’d sell tomorrow again to see my girl. Don’t tell your sister I said that.',
    'One supper forever. I know what that costs the morning after.',
    'Half a pot of blue left. What do we paint tomorrow?',
    ['The school ceiling', 'Bring a ladder. And a little brush.', 'The class names a constellation for his girl. Onimaru slips outside before they sing.'],
    ['The sunrise bell', 'Let’s wake the whole street.', 'Blue flakes fall every morning. Onimaru keeps a standing order for paint.']);
  arc('seren', 'An open hand', 'One strike, one breath. I’ve taught the strike too well.',
    'Win after Seren deals damage and uses Focus.', u => u.stats.dealt && u.focusGains,
    'My hand opened. For a moment I could see the pod window again. I waved.',
    'Your sister taught you how to stand. Did she ever teach you how to leave?',
    'His sun never sets. When would my students rest?',
    'I have time before dawn for one last lesson. What shall I teach?',
    ['How to wave goodbye', 'Stand where I can see you.', 'Seren’s students line the road whenever a party leaves. Nobody counts punches.'],
    ['How to catch someone', 'Fall backwards. I’m here.', 'Seren takes the first fall every morning. The smallest student calls the timing.']);

  const temptations = {
    tessa: 'Aurelion parted the birches. Dad was six steps away. I put one foot through before I remembered to check who was behind me.',
    kaede: 'He let me smell her omelet. I wanted you to lose. For one breath, I wanted it so badly.',
    brakk: 'Thirty pairs of shoes on the other side. He offered to lift the gate. I asked where the teacher was. He stopped smiling.',
    lumi: 'He offered to give my patients their stolen years. I nearly signed for them. Then I remembered who signed the first time.',
    riko: 'Mum on the line, as long as I keep that door shut. I hate you a little for opening it. Give me a minute.',
    garrow: 'Six whistles. All my crew aboard if I hand him the tiller. Captain growled. Good thing one of us had sense.',
    vex: 'He says my brother can speak my name without dying. I want to hear it. Please stand between me and that door.',
    onimaru: 'He held out my girl’s brush. One more night while the stars dry. I almost took it. You remember what I paid last time.',
    seren: 'My students in the pod beside me. He even knew their seating order. I asked them to wave. They couldn’t move.'
  };

  const key = (id, step) => 'beat:arc:' + id + ':' + step;
  const has = (s,id,k) => !!s.ws?.keys?.[key(id,k)];
  const mark = (s,id,k) => { ((s.ws ||= {}).keys ||= {})[key(id,k)] = 1; return true; };
  const recruit = (s,id) => Object.hasOwn(arcs,id) && s.roster?.find(c => c.recruitId === id);
  function view(s,id) {
    const c = recruit(s,id);
    if (!c) return null;
    const a = arcs[id], ub = root.AVUnbound, home = ub.isHome(s);
    const started = has(s,id,'start'), done = has(s,id,'done');
    const response = [0,1].find(n => has(s,id,n)) ?? null;
    const lines = [has(s,id,'fallen') ? 'I was still standing when you went down. Kept counting your shoes till you stirred. Next time we both get out.' : done ? a.earned : a.request];
    if (done && response === null && !home) lines.push('Come back to Party when the Orrery door opens. I have something to ask you.');
    if (!home && (ub.seen(s,'campaign:chair') || ub.seen(s,'table'))) lines.push(a.dragon);
    else if (!home && ub.seen(s,'letter')) lines.push(a.letter);
    if (response !== null) lines.push(a.paths[response][1]);
    const postgame = !home ? '' : response !== null ? a.paths[response][2]
      : done ? a.offer : a.request;
    return { id, name: c.name || root.AVData.RECRUITS[id].name, title:a.title, temptation:temptations[id], lines, objective:a.objective,
      started, done, offer:a.offer, choices:a.paths.map(([label,reply]) => ({label,reply})), response, postgame };
  }
  const list = s => Object.keys(arcs).map(id => view(s,id)).filter(Boolean);
  const start = (s,id) => !!recruit(s,id) && !has(s,id,'start') && mark(s,id,'start');
  function battle(s,units,win) {
    const notes = [], party = units.filter(u => u.side === 'party'), hero = party.find(u => u.charId === s.heroId);
    if (!win || !hero) return notes;
    for (const id of Object.keys(arcs)) {
      if (!has(s,id,'start') || has(s,id,'done')) continue;
      const c = recruit(s,id), u = c && party.find(v => v.charId === c.id);
      if (!u || !arcs[id].test(u,hero,party)) continue;
      if (id === 'brakk' && hero.dead) mark(s,id,'fallen');
      mark(s,id,'done');
      notes.push(c.name + ' · ' + arcs[id].title + ' complete. Visit Party.');
    }
    return notes;
  }
  function respond(s,id,n) {
    const a = view(s,id), ub = root.AVUnbound;
    if (!a?.done || a.response !== null || (n !== 0 && n !== 1) || !(ub.isHome(s) || ub.reunionDue(s))) return false;
    mark(s,id,n);
    s.ws.keys['beat:arc:last'] = id;
    return true;
  }
  // Two lines per decision. First the hero speaks through the door, later the sister answers at home.
  const exchanges = {
    tessa: [
      ['I asked Tessa to mark the way out. Will you bring up the rear?', 'Tessa put me at the back. I can tell who’s coming by the sound of their boots now.'],
      ['I asked Tessa to point the arrows home. Can we follow them tonight?', 'I found Tessa at the last arrow. We waited for her dad till the stars came out.']],
    kaede: [
      ['We saved a place for a stranger. Would you eat with us?', 'You should see Kaede flip an omelet. Today a stranger paid us in salt.'],
      ['I put the second plate beside mine. Will you keep score tomorrow?', 'They keep tying at nine. I caught Kaede missing on purpose.']],
    brakk: [
      ['We’re bracing the gate. Could you let somebody else take the weight?', 'Brakk stood inside during the storm. He kept reaching up to hold the roof.'],
      ['I asked Brakk for a bench. Will you sit with me for a minute?', 'I asked about the last seat. Brakk counted to thirty-one and sat down.']],
    lumi: [
      ['Lumi asked who else we can call. Can I take the first shift?', 'I put my name down for Tuesdays. My hand shook when I left Wednesday blank.'],
      ['We put a box for no on Lumi’s form. What would you tick?', 'I asked a patient if I could heal him. “No,” he said. “Can you shuffle?” I lost every hand.']],
    riko: [
      ['We gave Riko a transmitter. Can we ask for help before you go?', 'A child sent Riko a drawing of a switch. I asked her to build me one too.'],
      ['I had Riko wire a bell. Could we let it ring once before we answer?', 'Riko let my call ring out. I went round with bread. We didn’t talk.']],
    garrow: [
      ['Captain knows the whistle for help. Could you use it too?', 'Captain brought in a deckhand. I had to ask which of them needed a towel.'],
      ['I picked the signal for all aboard. Will you wait for my whistle?', 'Garrow let me call the roll. Captain barked twice. He likes being counted.']],
    vex: [
      ['Vex bought a blank page. Would you like to take your name off the list?', 'Vex let me tear out my picture. I kept the piece with my crooked nose.'],
      ['We bought Vex a quiet night. Can I keep watch for you too?', 'I took the watch outside Vex’s room. At dawn a cup of tea slid out.']],
    onimaru: [
      ['We promised to paint stars tomorrow. Will you hold the ladder?', 'I found Onimaru outside when the singing began. I stayed till it ended.'],
      ['We’re painting the dawn bell blue. Will you wake me when it rings?', 'There’s blue in my hair again. Onimaru wants to paint the whole tower next.']],
    seren: [
      ['Seren’s teaching us to wave goodbye. Can we try it without letting go?', 'Seren waved from the road. I waved back with both hands.'],
      ['We’re learning to catch each other. Can I go first?', 'I caught Seren this morning. I’d forgotten how heavy a person is when they trust you.']]
  };
  function echo(s) {
    const a = view(s,s.ws?.keys?.['beat:arc:last']);
    return a && a.response !== null ? exchanges[a.id][a.response][0] : '';
  }
  function sister(s) {
    const ub = root.AVUnbound;
    if (!ub.isHome(s)) return [];
    const result = list(s).filter(a => a.response !== null).map(a => exchanges[a.id][a.response][1]);
    if (ub.answer(s) === 'here') result.unshift('Two tugs. I’d been sending them every night. When you answered, I woke the whole street.');
    else if (ub.answer(s) === 'come') result.unshift('Three tugs. I nearly pulled the slot off the mailbox. It was my first time asking you to come for me.');
    return result;
  }
  // Each speaker answers the earlier voice in this order. A pair always has the same exchange, even after a party swap.
  const replies = {
    kaede: {},
    onimaru: {
      kaede: 'For one breath? I sold a whole sunrise for a pot of blue paint. Don’t let him tell you it only costs breakfast.'
    },
    riko: {
      kaede: 'I wanted the same thing. Can we be angry together for a minute?',
      onimaru: 'Let me wire a lamp for the paint. You can keep the light without buying another night.'
    },
    tessa: {
      kaede: 'I’d have let him win if Dad had been at that stove. Take my hand till the smell goes.',
      onimaru: 'Tomorrow I’ll walk you to the paint shop. You can tell me where she put the stars.',
      riko: 'I’ll wait with you. I know how long a minute can get when somebody’s on the other side.'
    },
    garrow: {
      kaede: 'Captain’s followed that smell off three different piers. I’ll keep hold of your collar, you keep hold of mine.',
      onimaru: 'What colour would she pick next time? He’s offering you the same painting forever.',
      riko: 'Tell your mum you’ll call back. A proper signal works both ways.',
      tessa: 'Six steps? Give Captain a sniff of that bark. He’ll know if anyone really walked there.'
    },
    seren: {
      kaede: 'One breath is long enough to choose again. Take mine if you need it.',
      onimaru: 'My students drew stars on the pod glass. I can teach you the pattern, if you like.',
      riko: 'Keep the anger. It’s yours. He’d take even that to give you peace.',
      tessa: 'I’m behind you, Tess. Turn around as often as you like.',
      garrow: 'Ask them to whistle a seventh time. My students couldn’t do one thing he hadn’t planned.'
    },
    vex: {
      kaede: 'Don’t apologise. I wanted to hear my brother say my name more than I wanted any of us to win.',
      onimaru: 'Put the brush down. Here, take my coin. Sometimes I just need something in my hand.',
      riko: 'You can hate us. Just keep talking. I know what it costs to lose a voice.',
      tessa: 'Did he call you Tess? Don’t answer yet. Names can be bait.',
      garrow: 'Keep that dog close. Whistles are safer than names, but I wouldn’t answer either.',
      seren: 'You asked them to wave. I’d have been too scared to check.'
    },
    lumi: {
      kaede: 'You can want that breakfast. I’ll sit beside you till the smell goes. No decisions till then.',
      onimaru: 'I borrowed years for an extra hour. Ask whose morning pays for the paint this time.',
      riko: 'I’ll take the anger. Can I hold the wire while you let go?',
      tessa: 'Turn around. I’m here. You can check my pulse if you need proof.',
      garrow: 'Six whistles and a growl. I count seven votes. Let the crew speak for themselves.',
      seren: 'I’ve seen that stillness in a ward. You were right to ask them to move.',
      vex: 'I’ll stand here. If you change your mind, tap my shoulder. You don’t owe me a reason.'
    },
    brakk: {
      kaede: 'Your wife fought beside you till the lamps went out. Would she let a dragon call the tenth round?',
      onimaru: 'Give me the brush. I’ll keep it safe till tomorrow. That’s the part he can’t give her.',
      riko: 'Be angry. I can hold the door while you say goodbye. I can’t decide when you’re ready.',
      tessa: 'I’m behind you, Tess. I used to count shoes too. Turn around. Both boots are here.',
      garrow: 'Let Captain keep the tiller. I’ll haul the six aboard myself if they’re real.',
      seren: 'They put you in the pod because they wanted you to move. Keep going. I’ll watch the window.',
      vex: 'Right here? Good. Keep a hand on my belt. I won’t move till you do.',
      lumi: 'You nearly signed. I nearly thanked him. Let the children answer for themselves this time.'
    }
  };
  function council(all) {
    const [first, second] = Object.keys(replies).map(id => all.find(a => a.id === id)).filter(Boolean);
    if (!first) return [];
    const lines = [first.name + ' · ' + first.temptation];
    if (second) lines.push(second.name + ' · ' + replies[second.id][first.id]);
    return lines;
  }
  root.AVArcs = { council, list, view, start, battle, respond, echo, sister };
})(typeof window !== 'undefined' ? window : globalThis);
