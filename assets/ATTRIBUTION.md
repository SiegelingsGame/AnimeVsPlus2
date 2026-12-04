# Sprite attribution

`crystalfront-dungeon.png` is the packed **Tiny Dungeon** tileset by [Kenney](https://kenney.nl/assets/tiny-dungeon), released under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Crystalfront's caves use selected stone and floor art. The outdoor map reuses Tiny Town terrain.

`verdant-tilemap.png` is the packed **Tiny Town 1.1** tile sheet by [Kenney](https://kenney.nl/assets/tiny-town), released under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Verdant Reach uses selected terrain cells from this sheet in its 2D and 3D views.

`sprites.png` is packed from **Pixel Art Atlas · 1.4M Synthetic Sprites** by Angais:
https://huggingface.co/datasets/Angais/pixel-art-atlas-1.4m

License: [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The sprites are AI-generated (Krea 2 Turbo + a pixel-art LoRA); see the dataset card for provenance notes.
Rebuild with `tools/build_assets.py` (selection in `tools/asset_manifest.json`).

## Pokémon card sprites

The 154 Pokémon card sprite sets appended to `sprites.png` are resized frames of
idle, walk, pose, attack, and hurt animations from the [PMD Sprite Repository](https://sprites.pmdcollab.org/)
and [PMDCollab/SpriteCollab](https://github.com/PMDCollab/SpriteCollab).
They are used in the fighter picker, party UI, exploration, and battles. Pose
frames are used when a Pokémon guards in battle; species without a pose sheet
fall back to their idle frames.
`pokemon-credits.json` records each card's source page and the primary and
secondary sprite artists credited by the repository. The repository's
[use policy](https://github.com/PMDCollab/SpriteCollab/blob/master/README.md#submission-and-use-policy)
requires noncommercial use and attribution (CC BY-NC 4.0 for submitted art).
Original Chunsoft sprites in the collection are credited to CHUNSOFT.
Pokémon and related characters belong to their respective rights holders.
Rebuild these atlas rows with `python tools/build_pokemon_sprites.py`.
The Pokémon builder crops the atlas to its own rows, so run `python3 tools/build_franchise_sprites.py` again afterwards.

## Franchise card sprites (Naruto, Bleach, One Piece, Digimon, Dragon Ball Z, Seven Deadly Sins, Attack on Titan, Demon Slayer, Black Clover, Chainsaw Man, My Hero Academia)

379 of the 711 fighters in those eleven universes have frames in the same atlas (`cd_` plus the card name). Naruto, Bleach, One Piece and Digimon have resized idle, walk, attack and hurt frames; the MUGEN, Shimeji and illustration sources have idle and walk only. The rest keep their class sprite. `franchise-credits.json` records each match.

- One Piece: 112 fighters from the [One Piece Sprites DB](https://one-piece-sprites-data-base.onrender.com/) (fan pixel art; credit the artist named in the credits file). 6 more come from Sprite Database.
- Digimon: 22 from [dannyphang/digimon-up-sprites](https://github.com/dannyphang/digimon-up-sprites) and 4 (Cherubimon, Chrysalimon, Wendigomon, Ordinemon) from game sprites hosted on [Wikimon](https://wikimon.net/). Both Omnimon cards are from Sprite Database. The artwork belongs to Bandai Namco and is included for non-commercial fan use.
- Naruto (52) and Bleach (41), plus the remaining One Piece and Digimon sheets, are standing frames from [Sprite Database](https://spritedatabase.net/). That site allows private or non-commercial use. Naruto Online sheets that would cover many later-war ninja are not included; the host blocks this builder.
- Dragon Ball Z (49): standing frames from Sprite Database Super Butouden, Budokai-era and GBA/DS games. Super Saiyan forms and Goku Black use the base Goku frame. The Game Boy Legendary Super Warriors set is excluded because its frames are auras and rings. The artwork belongs to Akira Toriyama, Shueisha and Toei and is included for non-commercial fan use.
- Seven Deadly Sins (30): one full-body illustration per character from [dokkanart/SDSGC](https://github.com/dokkanart/SDSGC) (game art from Netmarble's mobile game), reduced to 16 px with a box filter. Each is a single pose, so these cards have idle and walk only. Credit the SDSGC repository and Netmarble if used.
- Attack on Titan (11): desktop-pet Shimeji packs from [shimejis.org](https://shimejis.org/) (Eren, Mikasa, Levi, Armin, Annie, Sasha, Ymir, Historia, Hange, Connie, Jean). The stand and walk poses are reduced to 16 px. The ZIPs name no license for the character art, so credit shimejis.org and the pack creators, and check before commercial use. Chibi heads read mostly by hair colour at 16 px.
- Demon Slayer (17), Black Clover (18), My Hero Academia (12) and Chainsaw Man (4): M.U.G.E.N JUS fan characters. The archives are public MediaFire or Google Drive downloads listed on [bmmugenforever.wixsite.com](https://brunomateus62.wixsite.com/bmmugenforever) (Demon Slayer, Black Clover and My Hero Academia), the [MUGEN Free For All](https://mugenfreeforall.com/topic/47866-demon-slayer/) Demon Slayer topic (Tanjiro, Fiction Fight), and the authors' own release posts (Chainsaw Man: Denji by Stand User X with sprites by Rekull, Reze by Dr Animation, Makima by Giojo MUGEN). The standing and walking animations are read from each character's SFF and AIR files (`tools/mugen_sff.py`) and reduced to 16 px. `franchise-credits.json` names the character author from each DEF file. Archives behind Linkvertise or other ad and account gates are not used. The sprites belong to their original publishers and are included for non-commercial fan use.
- Not covered: Death Note (its Sprite Database game only holds dialogue CGs and portraits, so those cards keep class sprites), Black Clover's and Chainsaw Man's other characters (no public archive found for Power, Aki, Himeno, Kobeni and the rest), and League of Legends (the available sources are portrait icons or fan art that does not downscale to a readable 16 px sprite).

Rebuild with `python3 tools/build_franchise_sprites.py` (needs `bsdtar`, `7z` or `unrar-free` to open the MUGEN archives). It only replaces `cd_` / `fa_` rows.

## Expansion effects and interiors

- Pixel Burst VFX: Elemental Spells by dotplays. Free game-use license in the supplied archive; eight projectile sheets are used in combat.
- Super Pixel Effects Gigapack (Free Version) by Will Tice / unTied Games. Its impact sheets are used in combat; attribution requested by the license.
- Modern Interiors Free v2.2 by LimeZu. Six rug tiles and four shop furniture sprites are used in interiors. The supplied free license allows **noncommercial use only**; replace or relicense these tiles before commercial release.
- AW VFX Mega Pack Free v1.1 by artistworld. Selected impact and muzzle sheets are used in combat at 15 fps. [Source and license](https://artistworld.itch.io/aw-vfx-mega-pack); the license allows game use and requests that the sprites not be redistributed as a reusable asset pack. Arrow and bullet projectiles are original code-drawn effects.
- pixelfx by Patch and Hugo Duprez. Its MIT-licensed sprite sheets provide additional battle projectiles, impacts, and status effects; see `assets/fx/LICENSE-pixelfx.txt` for the full license.
- Pixel Art Ancient Egypt, supplied archives. Pyramid, pillar, and vase images are used as desert scenery. The supplied archives contain no license text; confirm usage rights before distributing the game.

## LPC class sprites (`assets/lpc/`)

The 10 class sprites (22 weapon sets), the 30 subclass sprites and the 90 speciality variants are composited by `tools/build_lpc.js` from the
[Liberated Pixel Cup (LPC)](https://lpc.opengameart.org) layers in the
[Universal LPC Spritesheet Character Generator](https://github.com/LiberatedPixelCup/Universal-LPC-Spritesheet-Character-Generator).
The build only accepts source PNGs whose credit offers **CC0, OGA-BY or CC-BY** (CC-BY-SA- and GPL-only art is
refused). Several bodies and items are recoloured with the generator's own palettes. Required attribution:
- `assets/lpc/CREDITS.csv`: every source file with the licence used, all its licence options, authors and source URLs.
- `assets/lpc/kit/CREDITS.csv`: the same for the custom sprite kit (`tools/build_lpc_kit.js`), the LPC parts players combine in the sprite builder. The same licence rule applies: CC0, OGA-BY or CC-BY only. `assets/lpc/kit/AUTHORS.txt` lists its credited artists.
- `assets/lpc/AUTHORS.txt`: the credited artists.

Artists: AntumDeluge; Benjamin K. Smith (BenCreating); bluecarrot16; DarkwallLKE; Dr. Jamgo; drjamgo@hotmail.com; Durrani; Eliza Wyatt (ElizaWy); ElizaWy; ElizaWy; walk and down by JaidynReiman; Evert; JaidynReiman; Joe White; Johannes Sjölund (wulax); kcilds/Rocetti/Eredah; LordNeo; Mandi Paugh; Manuel Riecke (MrBeast); Marcel van de Steeg (MadMarcel); Matthew Krohn (makrohn); Matthew Krohn (Makrohn); Michael Whitlock (bigbeargames); MuffinElZangano; Napsio; Napsio (Vitruvian Studio); Nila122; Pierre Vigier (pvigier); Pierre Vigier and DCSS artists (see https://github.com/crawl/tiles/blob/master/ARTISTS.md); Sander Frenken (castelonia); Stephen Challener (Redshrike); thecilekli; TheraHedwig; Tracy; tskaufma; Tuomo Untinen (reemax); Zi Ye.

## LPC cast sprites (`assets/lpc/cast/`)

The townspeople (23 roles, 10–15 variants each), the region enemies and bosses with human or beast-folk bodies, and the 8
recruit heroes are composited by `tools/build_lpc_cast.py` (designs in `tools/lpc_cast_specs.py`) from the same
[Universal LPC Spritesheet Character Generator](https://github.com/LiberatedPixelCup/Universal-LPC-Spritesheet-Character-Generator)
layers, under the same rule: only files offering CC0, OGA-BY or CC-BY are used (share-alike or GPL-only layers fail the build).
The crowns and tiaras are drawn by the build script itself, because the LPC ones are share-alike only.

- `assets/lpc/cast/CREDITS.csv`: every source file with the licence used, all its licence options, authors and source URLs.
- `assets/lpc/cast/AUTHORS.txt`: the credited artists.

Animals and monsters without an LPC body (town animals, wildlife, slimes, golems, wraiths, the dragons) are drawn in code
(`js/creatures_hd.js`) and are original to this project.

## Shinobi Lands

The terrain sheet, gate, pipes, village plans and interiors are original to this project. The [Konoha Village background archived by The Spriters Resource](https://www.spriters-resource.com/game_boy_advance/narutorpg/asset/14388/) served as a visual reference for Konoha's palette and streetscape.

## Wall Maria & Marley

The terrain sheet, Titan and ferry sprites, wall plan and city layout are original to this project. The supplied Attack on Titan references informed the stone wall, rubble breach, and roof colors.

## Digital World

The region layout, terrain, circuit trees, nodes, airlock, and Core sprite are original to this project. The Digimon characters use the game's existing franchise sprite atlas.

## Demon Slayer, Seven Deadly Sins, Dragon Ball Z and Bleach campaigns

The map layouts, terrain atlas, train, neon signs, capsule ship, and Hueco Mundo landmarks are original to this project. The campaigns also reuse scenery and character sprites from the existing game atlas.
