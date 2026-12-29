# Sprite coverage · first body pass

The browser report in [sprite-roster.jsonl](sprite-roster.jsonl) is an inventory of routes to art. It does not certify a likeness. Cards use AVData.cardKey (universe|name), summons use pet|universe|name, recruits use recruit|id. References from other modes attach roles to an existing ID only on a unique match. The atlas and world rows can refer to the same assets. Never sum the rows as a count of unique people.

| Runtime group | Coverage |
| --- | --- |
| 1,673 cards including 17 Siegelings added at boot | 534 atlas routes, 17 species, 6 new creature designs, 1,116 class fallbacks |
| 338 summons | 8 atlas, 5 new wing variants, 3 dedicated animal sprites, 322 indirect or generic routes |
| 9 recruits | 8 LPC routes and one new scout |
| Adventure | 43 region foes, 6 stage bosses, 46 named world and town placements, 6 resident sheets and atlas keys |
| Other references | 1,169 scenario identities, 27 raid records and 486 distinct Abyss names. Resolve 2 raid and 36 Abyss names before assigning art. These are database references, not proof of missing in-game encounters. |

## Art review queue

1. Review the new bodies beside existing heroes. Scout Tessa has a copper ponytail, gold scarf, forest tunic and bow. The three-headed pack has separate jaws, staggered ears and one collar. The colossal guardian has a single visor in a sun disk, heavy stone fists and a bright inset chest. The wing family uses jointed tails and folding sails with paired heads, spines or crests. The nine wing variants share silhouettes. Cat, Dog and Chick have separate summon designs. The large bodies use 64px frames and the scout and pets use 32px frames. Each animation keeps a transparent rim in both facings. None of these counts as an individually verified franchise likeness.
2. Resolve the two raid labels (Yhwach, Madara) and 36 historical Abyss labels against the source data. Review the 14 raid class fallbacks first. Use supplied art for named identities. For each reviewed row record family, bulk, palette and feature (silhouette, hair or face, costume, weapon or anatomy as applicable). Omitted fields are pending art direction. Keep existing art until reviewed.
3. Review the remaining scenario and card fallbacks by universe, then indirect summon routes. Verify expansion interiors, generated journey residents and temporary encounters beyond the base map census. Atlas, LPC and shared route labels alone do not mean bespoke art. Check for alias collisions before adding a name-only cd_ key.

## Reproduce

Serve the repository on port 8765. Run node tools/test_roster_browser.cjs with CHROMIUM_PATH where necessary. WRITE_ROSTER=1 refreshes the report. SHOTS points to an existing directory. GPU=1 allows WebGL. The test enters Continue with a seeded local fixture and starts controlled fights through the game's battle function. It checks registered frame pixels in both facings. Review screenshots for stance, headroom and panel clearance before promoting a design. No ledger is loaded by the game.
