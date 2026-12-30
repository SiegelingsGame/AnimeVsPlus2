# Sprite coverage · creatures and guardians

The browser report in [sprite-roster.jsonl](sprite-roster.jsonl) is an inventory of routes to art. It does not certify a likeness. Cards use AVData.cardKey (universe|name), summons use pet|universe|name, recruits use recruit|id. References from other modes attach roles to an existing ID only on a unique match. The atlas and world rows can refer to the same assets. Never sum the rows as a count of unique people.

| Runtime group | Coverage |
| --- | --- |
| 1,673 cards including 17 Siegelings added at boot | 534 atlas routes, 267 named LPC sheets, 17 species, 15 authored creature routes, 840 class fallbacks |
| 338 summons | 8 atlas, 3 LPC sheets, 5 wing variants, 1 shadow bear, 1 crab, 3 dedicated animal sprites, 317 indirect or generic routes |
| 9 recruits | 8 LPC routes and one new scout |
| Adventure | 43 region foes, 6 stage bosses, 46 named world and town placements, 6 resident sheets and atlas keys |
| Other references | 1,169 scenario identities, 27 raid records and 486 distinct Abyss names. Resolve 2 raid and 36 Abyss names before assigning art. These are database references, not proof of missing in-game encounters. |

## Giant beasts and undead

The second batch adds 14 designs across six active card keys, five regional encounters, two wildlife keys and one reserve. Volibear keeps its named LPC sheet. The separate Thunder Bear design is available for review without overriding that character. Tank Shadow also uses its card art when summoned. Brown and polar bears use the same wildlife tiles and destination reservations. Clock sparks distinguish the Chrono Wraith from the winged Star Eater. GIANTS=1 selects this contact sheet and five representative fights. SHEET_ONLY=1 runs frame and footprint checks without starting fights.

## Six new silhouettes

WILD=1 captures the boar, hooded viper, airborne Aurelion, crab, centipede and walking tree, plus Party and three staged encounters (DESKTOP=1 adds a 1280×720 fight). The first three build on project designs in animated_cast.js and creatures_hd.js. The others use original forms. No new franchise reference sheets were supplied. The crab covers both a card and a summon. This pass adds six drawings across seven routes. Across all three passes there are 35 animated keys including shared variants, not 35 unique anatomies. The 33 original-family rows include duplicate routes, while Cat, Dog and Chick are counted under species. The test samples the afternoon city to keep resident counts consistent.

## Art review queue

1. Review the new bodies beside existing heroes. Scout Tessa has a copper ponytail, gold scarf, forest tunic and bow. The three-headed pack has separate jaws, staggered ears and one collar. The colossal guardian has a single visor in a sun disk, heavy stone fists and a bright inset chest. The wing family uses jointed tails and folding sails with paired heads, spines or crests. The nine wing variants share silhouettes. Cat, Dog and Chick have separate summon designs. The large bodies use 64px frames and the scout and pets use 32px frames. Each animation keeps a transparent rim in both facings. None of these counts as an individually verified franchise likeness.
2. Resolve the two raid labels (Yhwach, Madara) and 36 historical Abyss labels against the source data. Review the 11 raid class fallbacks first. Use supplied art for named identities. For each reviewed row record family, bulk, palette and feature (silhouette, hair or face, costume, weapon or anatomy as applicable). Omitted fields are pending art direction. Keep existing art until reviewed.
3. Review the remaining scenario and card fallbacks by universe, then indirect summon routes. Verify expansion interiors, generated journey residents and temporary encounters beyond the base map census. Atlas, LPC and shared route labels alone do not mean bespoke art. Check for alias collisions before adding a name-only cd_ key.

## Reproduce

Serve the repository on port 8765. Run node tools/test_roster_browser.cjs with CHROMIUM_PATH where necessary. WRITE_ROSTER=1 refreshes the report. SHOTS points to an existing directory. GPU=1 allows WebGL. The test enters Continue with a seeded local fixture and starts controlled fights through the game's battle function. It checks registered frame pixels in both facings. Review screenshots for stance, headroom and panel clearance before promoting a design. No ledger is loaded by the game.
