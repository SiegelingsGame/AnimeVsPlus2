/* The nine campaign recruits remember lost versions of their worlds. A
 * universe trait can survive the world that taught it. Godot: dialogue
 * Resources keyed by recruitId; the two questions can be asked in either order. */
(function (root) {
  'use strict';

  const stories = {
    tessa: {
      title: 'The way back',
      intro: 'I know every trail out of Willowmere. When my world folded up, I was six steps ahead of my dad. Six steps was enough.',
      questions: [
        ['What happened to the trail?', 'I stepped through a stand of birch. He called, “Wait up, Tess.” I turned around and there was a whole different sky between the trees.'],
        ['Will you take the lead?', 'Sure. But when I stop at a bend, call out your name. I like to hear who’s still behind me.']
      ]
    },
    kaede: {
      title: 'First to ten',
      intro: 'Draw your sword. Just one round. The sun never rose again in my world, and I owe somebody the end of a match.',
      questions: [
        ['Who were you fighting?', 'My wife. Nine wins each. When the demons came, we fought back to back until the last lamp went out. I woke here holding her wooden sword.'],
        ['What happens if I win?', 'I make you breakfast. Those were the stakes. I’ve had eleven years to learn how she rolled an omelet.']
      ]
    },
    brakk: {
      title: 'The weight of a gate',
      intro: 'Put me in front. I held the last gate in my world on my shoulders. Long enough for the schoolchildren to crawl under.',
      questions: [
        ['Did they make it through?', 'All thirty. I counted their shoes. Then the ground on their side fell into the sky. For a minute I just stood there holding up a gate to nowhere.'],
        ['Who got you out?', 'Their teacher. She came back for me. Last thing she said was, “Thirty-one.” You can count on me to come back for you.']
      ]
    },
    lumi: {
      title: 'Discharge papers',
      intro: 'Give me your hand. Good pulse. Mine was the only one I could find the night the healing guild let our world go.',
      questions: [
        ['You could have saved it?', 'We could give the world another hour by taking a year off every patient in the ward. We did it twice. Then a little boy asked how old he was.'],
        ['Who stopped the spell?', 'I did. I took the children up to the roof to see the last snow. If I ever ask to use your life for a spell, you get to say no.']
      ]
    },
    riko: {
      title: 'Still on the line',
      intro: 'Don’t touch my hair. Static. I’ve been keeping one tiny lightning spell alive since the day every star in my world blew out.',
      questions: [
        ['What does the spell do?', 'It ran the line between our kitchen and Mum’s workshop. When the dark hit, she kept talking me through the wiring. I built a way out. She ran out of wire.'],
        ['Can you still hear her?', 'Only the last little crackle before she spoke. Sometimes I tell it what I built today. Today I get to tell her I made a friend.']
      ]
    },
    garrow: {
      title: 'Six shots at sea',
      intro: 'Mind where you sit. There’s a pup in my coat. Last time I saw my ocean it was pouring over the edge of the world, and this fool was swimming after me.',
      questions: [
        ['Did you look for your crew?', 'Fired all six shots into the fog so my crew could find the boat. Six whistles came back. Then the fog lifted. No sea. No ship. Just the pup.'],
        ['What’s his name?', 'Captain. Used to be my job. He got us both here, though, so I put it to a vote. Lost two to nothing.']
      ]
    },
    vex: {
      title: 'Say it once',
      intro: 'Call me Nim. The curse that ate my world traveled from mouth to mouth. All it needed was somebody’s real name.',
      questions: [
        ['How did you survive?', 'My brother cut my name out of every register. Burned the school rolls. Then he paid me to kill the last person who knew it. I couldn’t do it.'],
        ['What’s the coin for?', 'My last fee. My brother walked out to the square and shouted his own name before I could give it back. I’d rather you didn’t leave me alone tonight.']
      ]
    },
    onimaru: {
      title: 'Tomorrow’s rent',
      intro: 'You got plans for tomorrow? Good. Tell me every one. Back home we sold tomorrow to a devil for one more night with the people we loved.',
      questions: [
        ['What did you do that night?', 'My little girl painted my horns blue. We stayed up waiting for the paint to dry. I figured a world ending would make a noise. It didn’t.'],
        ['What’s your plan for tomorrow?', 'Buy blue paint. You’ll have to do the tips. My hands shake when I try to get those little stars right.']
      ]
    },
    seren: {
      title: 'The second sunrise',
      intro: 'At the dawn temple we greeted the sun with a hundred punches. On the last morning there were two suns. The second was coming straight at us.',
      questions: [
        ['Could you turn it aside?', 'All of us together moved it the width of a hand. Enough for one escape pod to get past. My students put me in it. I was still counting.'],
        ['Will you teach me?', 'Tomorrow at first light. I’ll show you ninety-nine strikes. On the hundredth, open your hand. I wish I’d waved back.']
      ]
    }
  };

  /* The Rangers who were at Lootas Bae (owner's lore, docs/UNBOUND_STORY.md). `quiet`: no card pops up when they join;
   * the player has to ask. Yohan is only ever a memory: he and York were never Rangers at the same time. */
  Object.assign(stories, {
    cora: {
      title: 'Lootas Bae', quiet: true,
      intro: 'Ask, if you must. I was there. So were Eralos and Sprocket. We do not bring it up.',
      questions: [
        ['What happened at Lootas Bae?', 'Duke Ungie put a spear through Yohan and hung him on a cross in the middle of the harbour, where every orc in the city could see. Vex on one side of him. Bobo on the other.'],
        ['Who were Vex and Bobo?', 'A devil’s child, with horns too big for the head under them. And a dragonling small enough to sleep in a helmet. He did that to children.']
      ]
    },
    eralos: {
      title: 'Unfinished', quiet: true,
      intro: 'I finish what I start. There is one thing I started in Lootas Bae.',
      questions: [
        ['What did you start?', 'Getting three people out of an orc harbour. A warden called Yohan, a horned child called Vex, a dragonling called Bobo. Duke Ungie got there first. Spears, and then the crosses, in the centre of the city.'],
        ['Did York know Yohan?', 'No. Yohan was gone before York ever walked with us. They were never in the same room. Sometimes York stands where he stood, and I lose my place.']
      ]
    },
    sprocket: {
      title: 'The middle of town', quiet: true,
      intro: 'Lootas Bae! Best harbour there is. Orcs, ships, coin. I don’t walk through the middle of it.',
      questions: [
        ['Why not the middle?', 'That’s where the Duke put them up. Yohan, Vex, Bobo. Three crosses. I’ve bowed to that whole city and I still go round the square.'],
        ['Do the others talk about it?', 'Me, Cora and Eralos were there. We don’t. You asked nice, so that’s your one.']
      ]
    },
  });
  root.AVCompanionStories = stories;
})(typeof window !== 'undefined' ? window : globalThis);
