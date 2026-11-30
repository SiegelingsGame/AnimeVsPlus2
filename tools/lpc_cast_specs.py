"""
Designs for the LPC cast (composed by tools/build_lpc_cast.py).

Townspeople come in variants per role — 15 for everyday folk (villagers, farmers, fishers, merchants, shop and inn
keepers, barmaids, kids, elders, librarians, scholars, kings, queens) and 10 for specialist roles (guards,
captains, wizards, doctors, detectives, police, dealers, blacksmiths, miners). Variants are drawn from a fixed
seed per role, so they never change between builds unless the role's recipe does. Enemies, bosses and the
recruit heroes are hand-made. Monsters with no LPC body (slimes, golems, wraiths, animals, dragons) are drawn in
code (js/animated_cast.js); humanoid monsters use LPC beast heads (boar, lizard, troll, skeleton ...) or wolf ears and tails (the LPC wolf heads are share-alike).

An item is (definition, colour or variant). Colours are LPC palette names (cloth, hair, body, metal ...).
"""
import random

SKIN = ['ivory', 'porcelain', 'peach', 'light', 'tan', 'tawny', 'honey', 'bronze', 'amber', 'olive', 'taupe', 'brown', 'coffee', 'black']
HAIR = ['black', 'dark_brown', 'brown', 'light_brown', 'chestnut', 'blonde', 'sandy', 'gold', 'ginger', 'redhead', 'raven', 'ash_brown', 'strawberry', 'red']
OLD_HAIR = ['white', 'gray', 'silver', 'platinum', 'ash', 'dark_gray']
CLOTH = ['brown', 'leather', 'walnut', 'yellow', 'tan', 'orange', 'rose', 'maroon', 'red', 'pink', 'lavender', 'purple', 'blue', 'navy', 'teal', 'bluegray', 'forest', 'green', 'white', 'sky', 'slate', 'gray', 'black', 'charcoal']
EARTHY = ['brown', 'leather', 'walnut', 'tan', 'forest', 'gray', 'slate', 'charcoal', 'maroon', 'navy', 'bluegray']
METAL = ['steel', 'iron', 'bronze', 'brass', 'copper', 'silver', 'gold']

M_HEADS = ['heads_human_male', 'heads_human_male', 'heads_human_male_small', 'heads_human_male_gaunt']  # the plump head is share-alike only
F_HEADS = ['heads_human_female', 'heads_human_female', 'heads_human_female_small']
M_HAIR = ['hair_plain', 'hair_parted3', 'hair_buzzcut', 'hair_curly_short', 'hair_spiked', 'hair_cowlick', 'hair_page', 'hair_curtains', 'hair_halfmessy', 'hair_afro', 'hair_flat_top_fade', 'hair_twists_fade', 'hair_idol', 'hair_dreadlocks_short']
F_HAIR = ['hair_bob', 'hair_lob', 'hair_long_straight', 'hair_wavy', 'hair_high_ponytail', 'hair_ponytail2', 'hair_braid', 'hair_bangs_bun', 'hair_half_up', 'hair_long_tied', 'hair_curly_long', 'hair_xlong', 'hair_shoulderl', 'hair_curls_large', 'hair_long_center_part', 'hair_bob_side_part']
K_HAIR = ['hair_relm_short', 'hair_relm_ponytail', 'hair_topknot_short', 'hair_wavy_child', 'hair_messy', 'hair_jewfro', 'hair_parted_side_bangs', 'hair_swoop_side']
BEARDS = ['beards_medium', 'beards_trimmed', 'beards_winter', 'beards_chevron', 'beards_handlebar', 'beards_horseshoe', 'beards_walrus']
M_TOPS = ['torso_clothes_longsleeve2', 'torso_clothes_longsleeve2_buttoned', 'torso_clothes_longsleeve2_vneck', 'torso_clothes_longsleeve2_polo', 'torso_clothes_shortsleeve', 'torso_clothes_tshirt', 'torso_clothes_longsleeve2_cardigan']
F_TOPS = ['torso_clothes_blouse', 'torso_clothes_blouse_longsleeve', 'torso_clothes_longsleeve2', 'torso_clothes_longsleeve2_scoop', 'torso_clothes_shortsleeve', 'torso_clothes_tshirt_scoop', 'torso_clothes_longsleeve2_cardigan']
PANTS = ['legs_pants', 'legs_pants2', 'legs_cuffed', 'legs_formal']
SKIRTS = ['legs_skirt_straight', 'legs_skirts_plain', 'legs_skirt_belle', 'legs_skirt_overskirt']
SHOES = ['feet_boots_basic', 'feet_boots_fold', 'feet_shoes_basic', 'feet_shoes_revised', 'feet_boots_rim']
BELTS = ['belt_leather', 'belt_sash', 'belt_loose', 'belt_waistband']


def person(r, gender=None, age='adult', skin=None):
    """Body, head, hair and plain clothes for one townsperson: the base each role dresses up."""
    g = gender or r.choice(['m', 'f'])
    s = skin or r.choice(SKIN)
    if age == 'child':
        items = [('body', s), ('heads_human_child', s), (r.choice(K_HAIR), r.choice(HAIR)), ('torso_clothes_child_shirt', r.choice(CLOTH)),
                 ('legs_childskirts' if g == 'f' and r.random() < 0.6 else 'legs_childpants', r.choice(CLOTH))]
        return {'body': 'child', 'gender': g, 'skin': s, 'items': items}
    if age == 'elder':
        head = 'heads_human_male_elderly' if g == 'm' else r.choice(['heads_human_female_elderly', 'heads_human_elderly_small'])
        hair = r.choice(['hair_balding', 'hair_plain', 'hair_buzzcut']) if g == 'm' else r.choice(['hair_bangs_bun', 'hair_bob', 'hair_long_tied'])
        items = [('body', s), (head, s), (hair, r.choice(OLD_HAIR))]
    else:
        items = [('body', s), (r.choice(M_HEADS if g == 'm' else F_HEADS), s), (r.choice(M_HAIR if g == 'm' else F_HAIR), r.choice(HAIR))]
    items += [(r.choice(M_TOPS if g == 'm' else F_TOPS), r.choice(CLOTH)),
              (r.choice(PANTS if g == 'm' or r.random() < 0.4 else SKIRTS), r.choice(EARTHY)), (r.choice(SHOES), r.choice(['brown', 'black', 'leather', 'walnut', 'tan']))]
    return {'body': 'male' if g == 'm' else 'female', 'gender': g, 'skin': s, 'items': items}


def replace(p, prefix, item):
    """Swap the item whose definition starts with `prefix` (a top, legs ...)."""
    p['items'] = [i for i in p['items'] if not i[0].startswith(prefix)] + [item]


def beard(r, p, chance, colours=None):
    if p['gender'] == 'm' and r.random() < chance:
        hair = next((i[1] for i in p['items'] if i[0].startswith('hair_')), 'brown')
        p['items'].append((r.choice(BEARDS), r.choice(colours) if colours else hair))


# ── roles ───────────────────────────────────────────────────────────────────
def villager(r):
    p = person(r)
    if r.random() < 0.35: p['items'].append((r.choice(['hat_bandana2', 'hat_headband_kerchief', 'hat_cap_leather', 'hat_headband_tied']), r.choice(CLOTH)))
    if r.random() < 0.4: p['items'].append((r.choice(BELTS), r.choice(EARTHY)))
    beard(r, p, 0.25)
    return p
def farmer(r):
    p = person(r)
    p['items'].append(('torso_aprons_overalls', r.choice(['blue', 'navy', 'brown', 'leather', 'forest'])))
    if r.random() < 0.6: p['items'].append(('hat_cap_bonnie', r.choice(['tan', 'yellow', 'brown'])))
    if r.random() < 0.5: p['items'].append(('tool_hoe' if False else 'tool_watering_can', 'oak'))
    beard(r, p, 0.3)
    return p
def fisherman(r):
    p = person(r, 'm' if r.random() < 0.7 else 'f')
    p['items'].append(('hat_cap_leather', r.choice(['navy', 'yellow', 'teal', 'gray'])))
    p['items'].append(('torso_aprons_suspenders', r.choice(['yellow', 'navy', 'brown'])))
    beard(r, p, 0.5, ['white', 'gray', 'dark_brown', 'ginger'])
    return p
def merchant(r):
    p = person(r)
    p['items'].append(('torso_jacket_tabard', r.choice(['purple', 'maroon', 'teal', 'navy', 'forest', 'yellow'])))
    p['items'].append((r.choice(['neck_necklace_chain', 'neck_amulet_star', 'neck_gem_round']), 'gold'))
    p['items'].append(('belt_sash', r.choice(['red', 'yellow', 'purple'])))
    if r.random() < 0.4: p['items'].append(('hat_cap_cavalier', r.choice(['maroon', 'purple', 'navy'])))
    beard(r, p, 0.4)
    return p
def shopkeeper(r):
    p = person(r)
    p['items'].append((r.choice(['torso_aprons_apron', 'torso_aprons_apron_half']), r.choice(['white', 'tan', 'sky', 'green', 'rose'])))
    if r.random() < 0.3: p['items'].append(('facial_glasses', 'black'))
    beard(r, p, 0.3)
    return p
def innkeeper(r):
    p = person(r)
    p['items'].append(('torso_aprons_apron_full', r.choice(['white', 'tan', 'brown'])))
    if r.random() < 0.4: p['items'].append(('hat_headband_kerchief', r.choice(CLOTH)))
    beard(r, p, 0.45)
    return p
def barmaid(r):
    p = person(r, 'f')
    replace(p, 'legs_', (r.choice(['legs_skirt_belle', 'legs_skirt_overskirt', 'legs_skirts_plain']), r.choice(['maroon', 'forest', 'navy', 'brown', 'purple'])))
    replace(p, 'torso_clothes', ('torso_clothes_blouse', r.choice(['white', 'tan', 'rose', 'sky'])))
    p['items'].append(('torso_aprons_apron_half', 'white'))
    return p
def child(r): return person(r, age='child')
def girl(r):
    p = person(r, 'f', age='child')
    replace(p, 'legs_child', ('legs_childskirts', r.choice(['pink', 'rose', 'lavender', 'sky', 'yellow', 'red', 'teal'])))
    return p
def boy(r):
    p = person(r, 'm', age='child')
    replace(p, 'legs_child', ('legs_childpants', r.choice(['blue', 'brown', 'navy', 'forest', 'gray'])))
    return p
def oldman(r):
    p = person(r, 'm', age='elder')
    p['items'].append((r.choice(['beards_winter', 'beards_medium', 'beards_walrus', 'beards_handlebar']), r.choice(OLD_HAIR)))
    if r.random() < 0.4: p['items'].append(('facial_glasses_halfmoon', 'black'))
    return p
def oldwoman(r):
    p = person(r, 'f', age='elder')
    replace(p, 'legs_', (r.choice(SKIRTS), r.choice(['maroon', 'purple', 'navy', 'forest', 'brown', 'slate'])))
    p['items'].append(('cape_solid', r.choice(['maroon', 'purple', 'forest', 'brown', 'lavender'])))
    if r.random() < 0.4: p['items'].append(('facial_glasses_halfmoon', 'black'))
    return p
def librarian(r):
    p = person(r)
    p['items'].append(('facial_glasses', 'black'))
    p['items'].append(('torso_clothes_longsleeve2_cardigan', r.choice(['navy', 'forest', 'maroon', 'slate', 'purple'])))
    p['items'] = [i for i in p['items'] if not (i[0].startswith('torso_clothes') and i[0] != 'torso_clothes_longsleeve2_cardigan')]
    return p
def scholar(r):
    p = person(r)
    replace(p, 'legs_', ('legs_skirt_straight', r.choice(['navy', 'black', 'maroon', 'purple', 'slate'])))
    replace(p, 'torso_clothes', ('torso_clothes_longsleeve2', r.choice(['navy', 'black', 'maroon', 'purple', 'slate'])))
    p['items'].append(('belt_robe', r.choice(['yellow', 'red', 'white'])))
    if r.random() < 0.5: p['items'].append(('facial_glasses_halfmoon', 'black'))
    beard(r, p, 0.35)
    return p
def king(r):
    p = person(r, 'm', age='elder' if r.random() < 0.4 else 'adult')
    replace(p, 'torso_clothes', ('torso_clothes_longsleeve2', r.choice(['white', 'maroon', 'purple', 'navy'])))
    replace(p, 'legs_', ('legs_formal', r.choice(['black', 'navy', 'maroon', 'purple'])))
    p['items'] += [('cape_trim', r.choice(['red', 'purple', 'navy', 'maroon'])), ('neck_jabot', 'white'), ('neck_necklace_chain', 'gold')]
    beard(r, p, 0.75)
    p['overlay'] = 'crown'
    return p
def queen(r):
    p = person(r, 'f')
    replace(p, 'legs_', ('legs_skirt_belle', r.choice(['purple', 'red', 'white', 'sky', 'teal', 'rose'])))
    replace(p, 'torso_clothes', ('dress_bodice', r.choice(['purple', 'red', 'white', 'sky', 'teal', 'rose'])))
    p['items'] += [('cape_trim', r.choice(['red', 'purple', 'navy', 'white'])), (r.choice(['neck_gem_pearl', 'neck_gem_princess', 'neck_necklace_simple']), 'gold')]
    p['overlay'] = r.choice(['crown', 'tiara'])
    return p
def guard(r):
    p = person(r)
    p['items'] += [(r.choice(['torso_armour_plate', 'torso_chainmail', 'torso_armour_leather']), r.choice(['steel', 'iron'])),
                   (r.choice(['hat_helmet_nasal', 'hat_helmet_kettle', 'hat_helmet_norman', 'hat_helmet_barbuta_simple', 'hat_helmet_bascinet_round']), r.choice(['steel', 'iron'])),
                   ('weapon_sword_arming' if r.random() < 0.5 else 'weapon_magic_simple', None)]
    if r.random() < 0.4: p['items'].append(('shield_heater_revised_paint', r.choice(['red', 'blue', 'navy', 'forest'])))
    return p
def captain(r):
    p = person(r)
    p['items'] += [(r.choice(['hat_tricorne_captain', 'hat_bicorne_athwart_captain', 'hat_bicorne_athwart_admiral']), r.choice(['black', 'navy', 'maroon'])),
                   ('torso_jacket_tabard', r.choice(['navy', 'maroon', 'black'])), ('neck_cravat', 'white'), ('weapon_sword_rapier', None)]
    beard(r, p, 0.5)
    return p
def wizard(r):
    p = person(r, 'm' if r.random() < 0.7 else 'f', age='elder' if r.random() < 0.5 else 'adult')
    col = r.choice(['navy', 'purple', 'maroon', 'teal', 'forest', 'blue'])
    replace(p, 'torso_clothes', ('torso_clothes_longsleeve2', col))
    replace(p, 'legs_', ('legs_skirt_straight', col))
    p['items'] += [(r.choice(['hat_magic_celestial', 'hat_magic_celestial_moon', 'hat_magic_celestial_trim']), col), ('belt_robe', r.choice(['yellow', 'white'])),
                   (r.choice(['weapon_magic_gnarled', 'weapon_magic_crystal', 'weapon_magic_s']), None)]
    beard(r, p, 0.8, OLD_HAIR)
    return p
def doctor(r):
    p = person(r)
    replace(p, 'torso_clothes', ('torso_clothes_longsleeve2_buttoned', 'white'))
    replace(p, 'legs_', ('legs_formal', r.choice(['gray', 'navy', 'black'])))
    p['items'].append(('torso_aprons_apron_full', 'white'))
    if r.random() < 0.5: p['items'].append(('facial_glasses', 'black'))
    return p
def detective(r):
    p = person(r)
    replace(p, 'torso_clothes', ('torso_clothes_longsleeve2_cardigan', r.choice(['brown', 'tan', 'walnut', 'gray'])))
    replace(p, 'legs_', ('legs_formal', r.choice(['brown', 'gray', 'black'])))
    p['items'] += [('hat_cap_cavalier', r.choice(['brown', 'gray', 'black'])), ('neck_cravat', r.choice(['maroon', 'navy', 'forest']))]
    if r.random() < 0.3: p['items'].append(('facial_glasses_halfmoon', 'black'))
    return p
def police(r):
    p = person(r)
    replace(p, 'torso_clothes', ('torso_clothes_longsleeve2_buttoned', 'navy'))
    replace(p, 'legs_', ('legs_formal', 'navy'))
    p['items'] += [('hat_cap_leather', 'navy'), ('belt_leather', 'black'), ('feet_boots_basic', 'black')]
    p['items'] = [i for i in p['items'] if not (i[0].startswith('feet_') and i != ('feet_boots_basic', 'black'))]
    return p
def dealer(r):
    p = person(r)
    replace(p, 'torso_clothes', ('torso_clothes_longsleeve2_vneck', r.choice(['black', 'charcoal', 'maroon', 'purple'])))
    replace(p, 'legs_', ('legs_formal', 'black'))
    p['items'] += [('neck_necklace_chain', 'gold'), ('facial_glasses', 'black')]
    if r.random() < 0.5: p['items'].append(('hat_cap_cavalier', 'black'))
    return p
def blacksmith(r):
    p = person(r, 'm' if r.random() < 0.8 else 'f')
    if p['gender'] == 'm': p['body'] = 'muscular'
    replace(p, 'torso_clothes', ('torso_clothes_sleeveless2', r.choice(['brown', 'gray', 'maroon', 'black'])))
    p['items'] += [('torso_aprons_apron_full', r.choice(['leather', 'brown', 'black'])), ('tool_hammer', 'iron')]
    beard(r, p, 0.6)
    return p
def miner(r):
    p = person(r, 'm' if r.random() < 0.8 else 'f')
    p['items'] += [('torso_aprons_overalls', r.choice(['brown', 'navy', 'gray'])), ('hat_helmet_kettle', r.choice(['iron', 'brass', 'copper'])), ('tool_pickaxe', 'iron')]
    beard(r, p, 0.5)
    return p

ROLES = [
    ('villager', 15, villager, 'Villager'), ('farmer', 15, farmer, 'Farmer'), ('fisherman', 15, fisherman, 'Fisher'), ('merchant', 15, merchant, 'Merchant'),
    ('shopkeeper', 15, shopkeeper, 'Shopkeeper'), ('innkeeper', 15, innkeeper, 'Innkeeper'), ('barmaid', 15, barmaid, 'Barmaid'), ('child', 15, child, 'Child'),
    ('girl', 15, girl, 'Girl'), ('boy', 15, boy, 'Boy'), ('oldman', 15, oldman, 'Old man'), ('oldwoman', 15, oldwoman, 'Old woman'),
    ('librarian', 15, librarian, 'Librarian'), ('scholar', 15, scholar, 'Scholar'), ('king', 15, king, 'King'), ('queen', 15, queen, 'Queen'),
    ('guard', 10, guard, 'Guard'), ('captain', 10, captain, 'Captain'), ('wizard', 10, wizard, 'Wizard'), ('doctor', 10, doctor, 'Doctor'),
    ('detective', 10, detective, 'Detective'), ('police', 10, police, 'Police'), ('dealer', 10, dealer, 'Dealer'), ('blacksmith', 10, blacksmith, 'Blacksmith'), ('miner', 10, miner, 'Miner'),
]
ATLAS_ROLE = {'villager': 'npc_villager', 'farmer': 'npc_farmer', 'fisherman': 'npc_fisherman', 'merchant': 'npc_merchant', 'shopkeeper': 'npc_shopkeeper',
              'innkeeper': 'npc_innkeeper', 'barmaid': 'npc_barmaid', 'child': 'npc_child', 'girl': 'npc_girl', 'boy': 'npc_boy', 'oldman': 'npc_oldman',
              'oldwoman': 'npc_oldwoman', 'librarian': 'npc_librarian', 'scholar': 'npc_scholar', 'guard': 'npc_guard', 'captain': 'npc_captain',
              'wizard': 'npc_wizard', 'doctor': 'npc_doctor', 'detective': 'npc_detective', 'police': 'npc_police', 'dealer': 'npc_dealer',
              'blacksmith': 'npc_blacksmith', 'miner': 'npc_miner'}


# ── enemies, bosses, heroes (hand-made) ─────────────────────────────────────
def F(id_, label, body, items, aliases, attack='slash', overlay=None, cls='ENEMY', move=None):
    return {'id': id_, 'label': label, 'body': body, 'items': items, 'aliases': aliases, 'attack': attack, 'overlay': overlay, 'cls': cls, 'move': move}
M, Fe = 'heads_human_male', 'heads_human_female'
FOES = [
    F('FOE_thornback_boar', 'Thornback Boar', 'muscular', [('body', 'fur_brown'), ('heads_boarman', 'fur_brown'), ('torso_armour_leather', 'brown'), ('legs_pants', 'brown'), ('weapon_blunt_mace', None)], ['en_Thornback Boar'], 'thrust', move='charge'),
    F('FOE_hill_bandit', 'Hill Bandit', 'male', [('body', 'tan'), (M, 'tan'), ('hair_spiked', 'dark_brown'), ('hat_bandana2', 'red'), ('facial_mask_plain', None), ('torso_clothes_longsleeve2', 'brown'), ('belt_leather', 'black'), ('legs_pants', 'leather'), ('feet_boots_basic', 'brown'), ('weapon_sword_dagger', None)], ['en_Hill Bandit'], 'slash'),
    F('FOE_bandit_archer', 'Bandit Archer', 'female', [('body', 'light'), (Fe, 'light'), ('hair_high_ponytail', 'chestnut'), ('hat_hood_cloth', 'forest'), ('torso_clothes_tunic', 'forest'), ('legs_pants', 'brown'), ('feet_boots_fold', 'brown'), ('quiver', None), ('weapon_ranged_bow_normal', None)], ['en_Bandit Archer'], 'shoot'),
    F('FOE_moss_sprite', 'Moss Sprite', 'child', [('body', 'pale_green'), ('heads_human_child', 'pale_green'), ('hair_wavy_child', 'green'), ('wings_pixie', None), ('torso_clothes_child_shirt', 'green'), ('legs_childskirts', 'forest')], ['en_Moss Sprite'], 'spellcast', move='hover'),
    F('BOSS_gorran', 'Bandit King Gorran', 'muscular', [('body', 'bronze'), (M, 'bronze'), ('hair_halfmessy', 'redhead'), ('beards_medium', 'redhead'), ('torso_armour_leather', 'maroon'), ('cape_tattered', 'red'), ('legs_pants', 'leather'), ('feet_boots_rim', 'black'), ('weapon_blunt_mace', None)], ['en_Bandit King Gorran'], 'thrust', overlay='crown', move='charge'),
    F('FOE_cinder_hound', 'Cinder Hound', 'muscular', [('body', 'fur_copper'), (M, 'fur_copper'), ('head_ears_wolf', 'fur_copper'), ('tail_wolf', 'fur_copper'), ('hair_spiked', 'orange'), ('torso_bandages', None), ('legs_pants', 'maroon')], ['en_Cinder Hound'], 'slash', move='charge'),
    F('FOE_flame_cultist', 'Flame Cultist', 'male', [('body', 'taupe'), (M, 'taupe'), ('hat_hood_cloth', 'maroon'), ('facial_mask_plain', None), ('torso_clothes_longsleeve2', 'red'), ('legs_skirt_straight', 'maroon'), ('belt_robe', 'yellow'), ('weapon_magic_gnarled', None)], ['en_Flame Cultist'], 'spellcast', move='channel'),
    F('FOE_sand_viper', 'Sand Viper', 'male', [('body', 'olive'), ('heads_lizard_male', 'olive'), ('tail_lizard', 'olive'), ('torso_clothes_sleeveless2', 'tan'), ('legs_pants', 'tan'), ('weapon_sword_dagger', None)], ['en_Sand Viper'], 'thrust', move='blink'),
    F('BOSS_ignis', 'Ignis, Ash Tyrant', 'muscular', [('body', 'bronze'), (M, 'bronze'), ('head_horns_curled', None), ('hair_spiked', 'red'), ('torso_armour_plate', 'copper'), ('cape_solid', 'red'), ('legs_armour', 'copper'), ('feet_armour', 'copper'), ('weapon_sword_glowsword', None)], ['en_Ignis, Ash Tyrant'], 'slash', move='leap'),
    F('FOE_frost_wolf', 'Frost Wolf', 'male', [('body', 'fur_white'), (M, 'fur_white'), ('head_ears_wolf', 'fur_white'), ('tail_wolf_fluffy', 'fur_white'), ('hair_halfmessy', 'white'), ('torso_armour_leather', 'slate'), ('legs_pants', 'slate')], ['en_Frost Wolf'], 'slash', move='charge'),
    F('FOE_yeti_brute', 'Yeti Brute', 'muscular', [('body', 'fur_white'), ('heads_troll', 'fur_white'), ('torso_bandages', None), ('legs_pants', 'sky'), ('weapon_blunt_mace', None)], ['en_Yeti Brute'], 'thrust', move='leap'),
    F('FOE_glacier_witch', 'Glacier Witch', 'female', [('body', 'porcelain'), (Fe, 'porcelain'), ('hair_xlong', 'platinum'), ('hat_magic_celestial', 'navy'), ('torso_clothes_longsleeve2', 'sky'), ('legs_skirt_straight', 'navy'), ('belt_robe', 'white'), ('weapon_magic_crystal', None)], ['en_Glacier Witch'], 'spellcast', move='hover'),
    F('FOE_harpy', 'Harpy', 'female', [('body', 'tan'), (Fe, 'tan'), ('hair_curly_long', 'purple'), ('wings_feathered', None), ('torso_clothes_tunic', 'lavender'), ('legs_skirts_plain', 'purple')], ['en_Harpy'], 'slash', move='hover'),
    F('BOSS_glaciera', 'Glaciera, the White Queen', 'female', [('body', 'porcelain'), (Fe, 'porcelain'), ('hair_princess', 'white'), ('dress_bodice', 'white'), ('legs_skirt_belle', 'sky'), ('cape_trim', 'sky'), ('neck_gem_princess', 'silver'), ('weapon_magic_diamond', None)], ['en_Glaciera, the White Queen'], 'spellcast', overlay='tiara', move='hover'),
    F('FOE_volt_runner', 'Volt Runner', 'male', [('body', 'peach'), (M, 'peach'), ('hair_spiked', 'gold'), ('torso_clothes_tshirt', 'yellow'), ('legs_pants2', 'black'), ('feet_shoes_revised', 'black'), ('weapon_sword_dagger', None)], ['en_Volt Runner'], 'slash', move='blink'),
    F('FOE_syndicate_gunner', 'Syndicate Gunner', 'male', [('body', 'brown'), (M, 'brown'), ('hair_buzzcut', 'black'), ('hat_cap_leather', 'black'), ('torso_clothes_longsleeve2_buttoned', 'charcoal'), ('legs_formal', 'black'), ('feet_boots_basic', 'black'), ('weapon_ranged_crossbow', None)], ['en_Syndicate Gunner'], 'thrust', move='recoil'),
    F('FOE_psi_agent', 'Psi Agent', 'female', [('body', 'ivory'), (Fe, 'ivory'), ('hair_bob', 'purple'), ('facial_glasses', 'black'), ('torso_clothes_longsleeve2_buttoned', 'purple'), ('legs_formal', 'black'), ('feet_shoes_basic', 'black'), ('weapon_magic_wand', None)], ['en_Psi Agent'], 'spellcast', move='channel'),
    F('BOSS_director_null', 'Director Null', 'male', [('body', 'light'), (M, 'light'), ('hair_parted3', 'black'), ('facial_mask_plain', None), ('torso_clothes_longsleeve2_buttoned', 'black'), ('neck_cravat', 'purple'), ('legs_formal', 'black'), ('feet_shoes_revised', 'black'), ('cape_solid', 'black')], ['en_Director Null'], 'spellcast', move='channel'),
    F('FOE_grave_knight', 'Grave Knight', 'male', [('body_skeleton', None), ('heads_skeleton', None), ('torso_armour_plate', 'iron'), ('hat_helmet_greathelm', 'iron'), ('legs_armour', 'iron'), ('cape_tattered', 'black'), ('weapon_sword_longsword', None)], ['en_Grave Knight'], 'slash', move='lunge'),
    F('FOE_plague_doctor', 'Plague Doctor', 'male', [('body', 'ivory'), (M, 'ivory'), ('hat_hood_cloth', 'black'), ('facial_mask_plain', None), ('torso_clothes_longsleeve2', 'black'), ('legs_skirt_straight', 'black'), ('belt_leather', 'brown'), ('weapon_magic_simple', None)], ['en_Plague Doctor'], 'thrust', move='step'),
    F('FOE_shade_stalker', 'Shade Stalker', 'male', [('body', 'lavender'), (M, 'lavender'), ('hat_hood_cloth', 'black'), ('facial_mask_plain', None), ('torso_clothes_longsleeve2', 'black'), ('legs_pants', 'black'), ('cape_tattered', 'charcoal'), ('weapon_sword_dagger', None)], ['en_Shade Stalker'], 'slash', move='blink'),
    F('FOE_bone_colossus', 'Bone Colossus', 'male', [('body_skeleton', None), ('heads_skeleton', None), ('torso_armour_legion', 'bronze'), ('legs_skirts_legion', 'bronze'), ('weapon_blunt_mace', None)], ['en_Bone Colossus'], 'thrust', move='leap'),
    F('BOSS_morrigan', 'Morrigan, Queen of Ends', 'female', [('body', 'porcelain'), (Fe, 'porcelain'), ('hair_xlong', 'raven'), ('wings_bat', None), ('dress_slit', 'black'), ('cape_tattered', 'purple'), ('neck_amulet_spider', 'silver'), ('weapon_magic_s', None)], ['en_Morrigan, Queen of Ends'], 'spellcast', overlay='crown', move='hover'),
    F('FOE_seraph_sentinel', 'Seraph Sentinel', 'male', [('body', 'light'), (M, 'light'), ('wings_feathered', None), ('torso_armour_plate', 'gold'), ('hat_helmet_armet_simple', 'gold'), ('legs_armour', 'gold'), ('feet_armour', 'gold'), ('weapon_magic_simple', None)], ['en_Seraph Sentinel'], 'thrust', move='hover'),
]
HEROES = [
    F('HERO_kaede', 'Kaede Hoshiro', 'female', [('body', 'peach'), (Fe, 'peach'), ('hair_high_ponytail', 'black'), ('hat_headband_tied', 'red'), ('dress_kimono', 'red'), ('belt_obi', 'white'), ('legs_pants', 'black'), ('feet_sandals', 'brown'), ('weapon_sword_katana', None)], ['rec_kaede'], 'slash', cls='SWORDSMAN', move='charge'),
    F('HERO_brakk', 'Brakk Ironhide', 'muscular', [('body', 'tan'), (M, 'tan'), ('hair_buzzcut', 'brown'), ('beards_medium', 'brown'), ('torso_armour_plate', 'steel'), ('legs_armour', 'steel'), ('feet_armour', 'steel'), ('shield_heater_revised_paint', 'blue'), ('weapon_blunt_mace', None)], ['rec_brakk'], 'thrust', cls='TANK', move='charge'),
    F('HERO_lumi', 'Lumi Sorel', 'female', [('body', 'ivory'), (Fe, 'ivory'), ('hair_bangs_bun', 'blonde'), ('torso_clothes_longsleeve2', 'white'), ('legs_skirt_straight', 'white'), ('belt_sash', 'pink'), ('feet_shoes_basic', 'brown'), ('weapon_magic_loop', None)], ['rec_lumi'], 'spellcast', cls='HEALER', move='channel'),
    F('HERO_riko', 'Riko Tempest', 'male', [('body', 'light'), (M, 'light'), ('hair_halfmessy', 'gold'), ('hat_magic_celestial_trim', 'blue'), ('torso_clothes_longsleeve2', 'blue'), ('legs_skirt_straight', 'navy'), ('belt_robe', 'yellow'), ('weapon_magic_wand', None)], ['rec_riko'], 'spellcast', cls='MAGE', move='hover'),
    F('HERO_vex', 'Vex', 'male', [('body', 'lavender'), (M, 'lavender'), ('hat_hood_cloth', 'black'), ('facial_mask_plain', None), ('torso_clothes_longsleeve2', 'black'), ('belt_sash', 'purple'), ('legs_pants', 'black'), ('feet_boots_basic', 'black'), ('weapon_sword_dagger', None)], ['rec_vex'], 'slash', cls='ASSASSIN', move='blink'),
    F('HERO_garrow', 'Garrow Quill', 'male', [('body', 'bronze'), (M, 'bronze'), ('hair_curtains', 'chestnut'), ('hat_cap_cavalier', 'brown'), ('torso_clothes_longsleeve2', 'tan'), ('torso_jacket_tabard', 'brown'), ('legs_pants', 'leather'), ('feet_boots_fold', 'brown'), ('weapon_ranged_crossbow', None)], ['rec_garrow'], 'thrust', cls='RANGER', move='recoil'),
    F('HERO_onimaru', 'Onimaru', 'muscular', [('body', 'amber'), (M, 'amber'), ('head_horns_curled', None), ('hair_spiked', 'black'), ('torso_bandages', None), ('legs_pants', 'charcoal'), ('belt_sash', 'yellow')], ['rec_onimaru'], 'thrust', cls='MONSTROSITY', move='leap'),
    F('HERO_seren', 'Seren Vale', 'male', [('body', 'honey'), (M, 'honey'), ('hair_buzzcut', 'black'), ('torso_clothes_sleeveless2', 'orange'), ('legs_pants2', 'orange'), ('belt_sash', 'maroon'), ('feet_sandals', 'brown')], ['rec_seren'], 'thrust', cls='FIGHTER', move='charge'),
]


# Close substitutes when a piece has no art for a body type (LPC coverage differs per body).
SUBS = {
    'torso_aprons_apron_full': ['torso_aprons_apron', 'torso_aprons_apron_half'],
    'torso_clothes_sleeveless2': ['torso_clothes_sleeveless', 'torso_clothes_sleeveless_tanktop', 'torso_clothes_tshirt'],
    'legs_skirt_straight': ['legs_formal', 'legs_pants'], 'legs_skirts_plain': ['legs_formal', 'legs_pants'],
    'legs_pants2': ['legs_pants'], 'legs_cuffed': ['legs_pants'], 'belt_sash': ['belt_leather', 'belt_loose'],
    'weapon_sword_katana': ['weapon_sword_arming', 'weapon_sword_rapier'], 'torso_armour_leather': ['torso_chainmail'],
}
CLOTH_FOR_METAL = {'steel': 'gray', 'iron': 'charcoal', 'bronze': 'brown', 'brass': 'yellow', 'copper': 'orange', 'silver': 'white', 'gold': 'yellow', 'ceramic': 'white'}
HAIR_POOLS = [K_HAIR, M_HAIR, F_HAIR]


def sanitize(v, supports, material, names_of):
    """Keep every piece wearable by the body: substitute or drop what has no art, fix colours to the material."""
    def fit(body):
        out, dropped = [], 0
        for item in v['items']:
            ref, col = item[0], item[1] if len(item) > 1 else None
            if not supports(ref, body):
                pool = next((p for p in HAIR_POOLS if ref in p), None)
                alts = SUBS.get(ref, []) + ([h for h in pool if h != ref] if pool else [])
                ref = next((a for a in alts if supports(a, body)), None)
                if not ref: dropped += 1; continue
            mat = material(ref)
            if mat and mat != 'variants' and col and col not in names_of(mat):
                col = CLOTH_FOR_METAL.get(col) if mat == 'cloth' else ('steel' if mat == 'metal' else None)
                if col not in names_of(mat): col = None
            out.append((ref, col))
        return out, dropped
    items, dropped = fit(v['body'])
    if dropped and v['body'] == 'muscular':
        alt, d2 = fit('male')
        if d2 < dropped: v['body'], items = 'male', alt
    v['items'] = items
    return v


def build_specs(names_of, supports=lambda r, b: True, material=lambda r: None):
    """All sheets: one per townsperson role (its variants stacked), one for the enemies, one for the heroes."""
    sheets = _build()
    for sh in sheets:
        sh['variants'] = [sanitize(dict(v), supports, material, names_of) for v in sh['variants']]
    return sheets


def _build():
    sheets = []
    for role, n, make, label in ROLES:
        variants = []
        for k in range(n):
            r = random.Random(f'{role}#{k}')
            p = make(r)
            aliases = [f'hum_{role}_{k}'] + ([ATLAS_ROLE[role]] if k == 0 and role in ATLAS_ROLE else [])
            variants.append({'id': f'NPC_{role}_{k}', 'label': f'{label} {k + 1}', 'body': p['body'], 'items': p['items'], 'aliases': aliases, 'overlay': p.get('overlay')})
        sheets.append({'file': f'npc_{role}', 'town': True, 'variants': variants})
    # enemies in sheets of eight (an image taller than ~16M pixels fails to decode on some phones)
    for i in range(0, len(FOES), 8): sheets.append({'file': f'foes_{i // 8 + 1}', 'town': False, 'variants': FOES[i:i + 8]})
    sheets.append({'file': 'heroes', 'town': False, 'variants': HEROES})
    return sheets
