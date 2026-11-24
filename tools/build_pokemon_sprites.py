#!/usr/bin/env python3
"""Add PMDCollab animation frames for the Pokémon roster to the game atlas.

Run from the repository root: python tools/build_pokemon_sprites.py
Requires requests and Pillow. Re-running replaces the Pokémon rows rather than appending them.
"""
import concurrent.futures
import io
import json
import math
import re
import subprocess
import xml.etree.ElementTree as ET
from pathlib import Path

import requests
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
BASE = 'https://raw.githubusercontent.com/PMDCollab/SpriteCollab/master'
ALIASES = {
    'Ash Pikachu': 'Pikachu', 'Detective Pikachu': 'Pikachu',
    'Gigantomax Pikachu': 'Pikachu', 'Blissy': 'Blissey',
    'Feraligtr': 'Feraligatr', 'Gyrados': 'Gyarados',
    'Marshstomp': 'Marshtomp', 'Typlosion': 'Typhlosion',
    'Unknown Swarm': 'Unown', 'Latios And Latias': 'Latios',
    'Deoxys Invasion': 'Deoxys',
    **{f'Deoxys {form} Forme': 'Deoxys' for form in ('Attack', 'Normal', 'Shield', 'Speed')},
}
NON_POKEMON = {'Ash Ketchum', 'Blue', 'Brock', 'Dawn', 'May', 'Misty', 'Red',
               'Stephen Stone', 'Team Aqua', 'Team Galactic', 'Team Magma',
               'Team Rocket', 'Zinnia'}


def normalize(name):
    return re.sub(r'[^a-z0-9]', '', name.lower())


ANIMATIONS = {'idle': 'Idle', 'walk': 'Walk', 'pose': 'Pose',
              'attack': 'Attack', 'hurt': 'Hurt'}
# Preserve the shipped atlas keys: PMD row 2 visually faces screen-right and
# row 6 faces screen-left. AVSpriteAnim swaps those labels when selecting frames.
DIRECTIONS = {'down': 0, 'left': 2, 'up': 4, 'right': 6}
FRAME_LIMIT = {'idle': 6, 'walk': 8, 'pose': 8, 'attack': 12, 'hurt': 6}


def to_tile(frame):
    bounds = frame.getbbox()
    if not bounds:
        return Image.new('RGBA', (16, 16))
    frame = frame.crop(bounds)
    scale = min(16 / frame.width, 16 / frame.height, 1)
    frame = frame.resize((max(1, round(frame.width * scale)),
                          max(1, round(frame.height * scale))), Image.Resampling.NEAREST)
    tile = Image.new('RGBA', (16, 16))
    tile.alpha_composite(frame, ((16 - frame.width) // 2, 16 - frame.height))
    return tile


def download(species):
    number, info = species
    xml = requests.get(f'{BASE}/sprite/{number}/AnimData.xml', timeout=30)
    xml.raise_for_status()
    definitions = {a.findtext('Name'): a for a in ET.fromstring(xml.content).find('Anims')}
    result = {}
    for state, name in ANIMATIONS.items():
        anim = definitions.get(name)
        if anim is None or anim.find('CopyOf') is not None:
            continue
        response = requests.get(f'{BASE}/sprite/{number}/{name}-Anim.png', timeout=30)
        if response.status_code == 404:
            continue
        response.raise_for_status()
        sheet = Image.open(io.BytesIO(response.content)).convert('RGBA')
        width = int(anim.findtext('FrameWidth'))
        height = int(anim.findtext('FrameHeight'))
        ticks = [int(x.text) for x in anim.findall('./Durations/Duration')]
        count = min(len(ticks), sheet.width // width, FRAME_LIMIT[state])
        if not count:
            continue
        available_rows = sheet.height // height
        dirs = DIRECTIONS if available_rows >= 8 else {'down': 0}
        for direction, row in dirs.items():
            result.setdefault(state, {})[direction] = {
                'ticks': ticks[:count],
                'tiles': [to_tile(sheet.crop((i * width, row * height,
                                              (i + 1) * width, (row + 1) * height)))
                          for i in range(count)]}
    if 'idle' not in result:
        raise ValueError(f'Missing idle animation: {number} {info["name"]}')
    return number, result


def main():
    cards = json.loads(subprocess.check_output(
        ['node', '-e', "require('./js/vs_data.js');console.log(JSON.stringify(globalThis.AVVS.cards.filter(c=>c.u==='Pokemon').map(c=>c.n)))"],
        cwd=ROOT, text=True))
    tracker = requests.get(f'{BASE}/tracker.json', timeout=60).json()
    credit_lines = requests.get(f'{BASE}/credit_names.txt', timeout=30).text.splitlines()[1:]
    credit_names = {parts[1]: parts[0] for line in credit_lines
                    if len(parts := line.split('\t')) > 1 and parts[0]}
    by_name = {normalize(v['name']): (k, v) for k, v in tracker.items()}
    selections = {}
    missing = []
    for card in cards:
        if card in NON_POKEMON:
            continue
        species = by_name.get(normalize(ALIASES.get(card, card)))
        if not species:
            missing.append(card)
        else:
            selections[card] = species
    if missing:
        raise RuntimeError(f'Missing Pokémon art: {missing}')

    unique = {number: info for number, info in selections.values()}
    with concurrent.futures.ThreadPoolExecutor(max_workers=12) as pool:
        animations = dict(pool.map(download, unique.items()))

    meta_path = ROOT / 'assets/sprites.json'
    meta = json.loads(meta_path.read_text(encoding='utf-8'))
    frames = {k: v for k, v in meta['frames'].items()
              if not k.startswith(('pk_', 'pa_'))}
    base_rows = max(y for x, y in frames.values()) // 16 + 1
    old = Image.open(ROOT / 'assets/sprites.png').convert('RGBA')
    packed = []
    animation_meta = {}
    for number, actions in sorted(animations.items()):
        animation_meta[number] = {}
        for state, dirs in actions.items():
            animation_meta[number][state] = {}
            for direction, data in dirs.items():
                keys = []
                for i, tile in enumerate(data['tiles']):
                    key = f'pa_{number}_{state}_{direction}_{i}'
                    packed.append((key, tile))
                    keys.append(key)
                animation_meta[number][state][direction] = {
                    'frames': keys, 'durations': [max(50, round(t * 1000 / 60))
                                                  for t in data['ticks']]}
    width = 1024
    atlas = Image.new('RGBA', (width, (base_rows + math.ceil(len(packed) / (width // 16))) * 16))
    atlas.alpha_composite(old.crop((0, 0, 256, base_rows * 16)))
    credits = {}
    for index, (key, tile) in enumerate(packed):
        x = index % (width // 16) * 16
        y = (base_rows + index // (width // 16)) * 16
        atlas.alpha_composite(tile, (x, y))
        frames[key] = [x, y]
    card_species = {}
    for card, (number, info) in sorted(selections.items()):
        card_species['pk_' + card] = number
        frames['pk_' + card] = frames[animation_meta[number]['idle']['down']['frames'][0]]
        credit = info.get('sprite_credit', {})
        author = lambda value: credit_names.get(value, value)
        credits[card] = {'species': info['name'], 'dex': number,
                         'primary': author(credit.get('primary')),
                         'secondary': [author(v) for v in credit.get('secondary', [])],
                         'source': f'https://sprites.pmdcollab.org/#/{number}'}
    meta['frames'] = frames
    meta['width'] = width
    meta['pokemonAnimations'] = animation_meta
    meta['pokemonAnimationFor'] = card_species
    atlas.save(ROOT / 'assets/sprites.png', optimize=True)
    meta_path.write_text(json.dumps(meta, separators=(',', ':')), encoding='utf-8')
    (ROOT / 'assets/sprites.js').write_text('window.AVSprites = ' + json.dumps(meta, separators=(',', ':')) + ';\n', encoding='utf-8')
    (ROOT / 'assets/pokemon-credits.json').write_text(json.dumps(credits, indent=2) + '\n', encoding='utf-8')
    print(f'Added {len(packed)} animation frames for {len(selections)} cards / {len(unique)} species; atlas {atlas.width}x{atlas.height}')


if __name__ == '__main__':
    main()
