# The Unbound • campaign guide

You spend the journey learning to reach your sister. Along the way, you discover what a rescue costs the people left behind. Nine survivors have reasons to want the same miracle you do. Ask them what they would give up for it.

This is a local gameplay update based on a1b6978. It keeps the existing opening, six roads, 27 world memories, four required postmarks, boss gates and reunion. No party member or optional universe becomes compulsory.

## How to play

- A new recruit introduces themselves during a quiet moment on the road. Ask either question or both. Close the card to move on. Earlier recruits wait in Party, including reserves.
- Open **Party → Talk → Journey**. Take the request and look for its objective in Quests. Bring that companion to a fight and win under the listed conditions. A loss leaves the request open. No gear or stat rewards depend on the answer.
- Open **Quests → Find your sister** to revisit unlocked interludes. Use Back, Next or Skip. Keyboard players can also use the arrow keys and Escape. With cinematics off the interludes still have readable pages.
- Memories are optional. The four familiar postmarks still open the route. The other worlds can change what you remember at the door, what she tells you at home and where the next request comes from.

## Spoilers • the road to the Orrery

| Trigger | What changes |
|---|---|
| First hero Summon | A kitchen door stays open while somebody answers you. |
| Two postmarks | A clerk asks for a missing child’s height after eleven years. |
| Two marks and three cleared regions, either order | You meet the child who called for help. |
| Each regional boss | A separate dream shows Aurelion rescuing someone or taking a kindness too far. |
| First learned trait for a custom Unbound fighter, or Focus for a premade with card moves | Your discipline gives the borrowed law a physical expression. |
| Six bosses and the cord reply | Aurelion offers the sister a permanent supper. You can leave before the confrontation. |
| At the door | Listen to two companions, then open the roster for the others. A finished request can receive one lasting answer. The latest answer gives you words to take to your sister. |
| After the fight | Her response reflects the battle. In Willowmere, talk again, check the mailbox and choose when to share a watch. Party still accepts late answers. |

Aurelion can keep people safe by taking away the next moment. Focus lets you hear your sister through the noise of the call. Resolve buys enough time for her to refuse. The mailbox lets you practice the alternative by sharing a shift on terms she can change.

## Save and integration notes

Only new recruitment sets a pending introduction. Old saves can read previously earned scenes from Quests. An unresolved first visit to the door can surface the child and supper in sequence. Each can be skipped and each has an exit afterwards. The first table visit is still recorded before combat, so losing skips the film on retry.

The latest completed world memory supplies the callback. Saves without that history use known postmarks or the letter. The postgame assignment locks after an answer. Existing summons and battle costs are unchanged. Permission to answer is explored in the story and through the new mailbox decision.

## Verification guide

Run node tools/test_campaign_beats.js, node tools/test_companion_arcs.js, node tools/test_unbound.js, node tools/test_sister_scenes.js and node tools/test_reunion.js. For browser tests serve the root over loopback and set GAME_URL and CHROMIUM_PATH. Run the campaign, companion_stories, unbound, reunion and arcade_style browser scripts under tools. FLAT=1 on the reunion script selects the 2D exploration fixture. The scripts seed progress and settle selected battles to exercise transitions. They do not represent a full playthrough with every possible party.

The independent review and pass history are in CAMPAIGN_REVIEW.md.
