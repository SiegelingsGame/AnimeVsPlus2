#!/usr/bin/env python3
"""Pack Naruto, Bleach, One Piece and Digimon fighter sprites into the atlas.

Run from the repository root:

    python3 tools/build_franchise_sprites.py          # download and pack
    python3 tools/build_franchise_sprites.py --plan   # print matches only

Sources, in the order a fighter is filled:
  * One Piece Sprites DB (fan pixel frames, one character per file)
  * dannyphang/digimon-up-sprites (idle, walk, attack, faint)
  * Sprite Database sheets for the DS/GBA games that actually name the cast
  * a per-name Sprite Database search for anyone those indexes missed
  * Wikimon-hosted Digimon sprites for the four the animation repo does not have

Frames are fitted to the 16×16 atlas the way the Pokémon builder does.
Re-running replaces cd_/fa_ rows and leaves the rest of the atlas alone.
"""
import argparse
import html
import io
import json
import re
import shutil
import subprocess
import sys
import tempfile
import zipfile
import unicodedata
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from urllib.parse import unquote

import numpy as np
import requests
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
import mugen_sff as mugen  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
CACHE = Path('/tmp/franchise_sprite_cache')
UA = {'User-Agent': 'Mozilla/5.0 (compatible; AnimeVsSpriteBuilder/1.0)',
      'Accept': 'text/html,image/png,image/*;q=0.8,*/*;q=0.5'}
UNIVERSES = ('Naruto', 'Bleach', 'One Piece', 'Digimon', 'Dragon Ball Z', '7ds', 'Demon Slayer', 'Attack On Titan', 'Black Clover', 'Chainsawman', 'My Hero Academia')
# Earlier games win ties: chibi RPG sheets before huge fighting-game sheets.
GAMES = {
    'Naruto': [59, 1085, 58, 55, 62, 56, 1889, 1083, 1084, 57, 64, 63, 61,
               1082, 315, 2360, 903, 904, 2550, 2553, 2645],
    'Bleach': [3, 1717, 1637, 893, 892, 4, 2690, 2700, 923, 2678],
    'One Piece': [2000, 2232, 66, 905, 317, 3563],
    'Digimon': [957, 958, 1854, 1800, 873, 2085],
    # Super Butouden and the GBA/DS chibi games first; full-size Budokai sheets last.
    'Dragon Ball Z': [383, 384, 385, 979, 2731, 977, 978, 976, 1660, 2408, 2641, 282,
                      2820, 2742, 2793, 3023, 2393, 20, 116, 19, 382, 381, 386, 387, 2576,
                      2418, 2493, 896, 2545, 2629, 203, 3510],
    '7ds': [],
    'Demon Slayer': [],
    'Attack On Titan': [],
    'Black Clover': [],
    'Chainsawman': [],
    'My Hero Academia': [],
}
SKIP_NAME = re.compile(
    r'\b(?:intro|soundtrack|backgrounds?|mugshots?|portraits?|effects?|items?|'
    r'stages?|maps?|select|enemies|logos?|wallpapers?|events?|bonus|cutscenes?|'
    r'hud|menus?|tiles?|fonts?|komas?|overworld|extras|minigames?|gallery|'
    r'album|faces|animals|district|arena|forest|bridge|grassland|desert|street|ending)\b'
    r'|,|&| and ',
    re.I)
TITLE_TOKENS = {
    'six', 'paths', 'sage', 'kcm', 'kcm2', 'royal', 'gear', 'dms', 'ems', 'anbu',
    'captain', 'granny', 'first', 'hybrid', 'unleashed', 'imprisoned', 'imprisioned',
    'almighty', 'successor', 'fullbringer', 'vasto', 'lordes', 'bounceman', 'snakeman',
    'tankman', 'seal', 'adult', 'mr', 'miss', 'axe', 'hand', '100',
}
# Card name -> source character name, when the roster spelling will not score.
ALIASES = {
    'Aarlong': 'Arlong', 'Big Mom': 'Charlotte Lin Lin', 'Bon Clay': 'Bentham (Mr. 2 Bon Kure)',
    'Corazon': 'Donquixote Rosinante', 'Daz Bones': 'Daz Bonez (Mr. 1)',
    'Kozuki Oden': 'Kouzuki Oden', 'Mr. 4': 'Babe (Mr. 4)', 'Perospero': 'Charlotte Perospero',
    'Ryokugyu': 'Aramaki', 'Issho Fujitora': 'Issho', 'Axe Hand Morgan': 'Morgan',
    'Brulee': 'Charlotte Brulee', 'Daifuku': 'Charlotte Daifuku', 'Oven': 'Charlotte Oven',
    'Miss Valentine': 'Mikita (Miss Valentine)',
    'Miss Merry Christmas': 'Drophy (Miss Merry Christmas)',
    'Paulie': 'Pauly', 'Deidera': 'Deidara', 'TenTen': 'Tenten',
    'Luffy': 'Monkey D. Luffy', 'Gear 5 Luffy': 'Monkey D. Luffy',
    'Snakeman Luffy': 'Monkey D. Luffy', 'Bounceman Luffy': 'Monkey D. Luffy',
    'Tankman Luffy': 'Monkey D. Luffy', 'Monkey D. Luffy': 'Monkey D. Luffy',
    'X-Drake': 'X Drake', 'Black Beard': 'Blackbeard',
    'Diaboromon': 'Diaboromon', 'Omnimon Merciful Mode': 'Omnimon',
    'Yondamie Raikage': 'Fourth Raikage', 'Killer B': 'Killer Bee',
    'Toneri Otsusuki': 'Toneri Otsutsuki', 'Hogyoku Aizen': 'Sosuke Aizen',
    'Genryusai Yamamoto': 'Yamamoto', 'Jushiro Ukitake': 'Ukitake',
    'Starrk Coyote': 'Coyote Starrk', 'Ulquiorra Cifer': 'Ulquiorra Schiffer',
    'Starrk Coyote': 'Coyote Starrk', 'Ulquiorra Cifer': 'Ulquiorra',
    'Neliel Tu Odelschwanck': 'Nelliel', 'Soifon': 'Sui-Feng',
    'Eren Jaeger': 'Eren Yeager', 'Captain Levi': 'Levi Ackerman',
}
# Sprite Database files whose only extractable art is a title letter, an orb or a prop.
# Checked by eye on the contact sheet; those cards keep class art unless another sheet matches.
BLOCKED_FILES = {'10334', '10290', '12844', '10271', '10333', '1440', '10339', '10292', '612', '11018',
                 '17511', '2885', '17863'}
# Game Boy Legendary Super Warriors frames are rings and auras, not fighters; Cooler and Janemba in other games are effects.
BLOCKED_GAMES = {666}
VARIANT_HINT = {
    'Gear 5 Luffy': 'awaken', 'Snakeman Luffy': 'wano', 'Bounceman Luffy': 'whole cake',
    'Tankman Luffy': 'whole cake',
}
FRAME_LIMIT = {'idle': 4, 'walk': 6, 'attack': 8, 'hurt': 4}
# Direct frames for fighters the big indexes do not name. Wikimon hosts the game sprites;
# the art belongs to Bandai and is packed for non-commercial fan use, same as the other Digimon rows.
WIKI_SPRITES = {
    'Cherubimon': {
        'urls': ['https://wikimon.net/images/7/7e/Cherubimon_good_rpg.gif'],
        'page': 'https://wikimon.net/File:Cherubimon_good_rpg.gif',
        'note': 'Digimon World RPG frames of Cherubimon (Virtue), via Wikimon.',
    },
    'Chrysalimon': {
        'states': {
            'idle': ['https://wikimon.net/images/7/7c/Chrysalimon_dst_battle.png'],
            'attack': ['https://wikimon.net/images/5/54/Chrysalimon_dst_battle_attack.png'],
            'hurt': ['https://wikimon.net/images/5/55/Chrysalimon_dst_battle_hit.png'],
        },
        'page': 'https://wikimon.net/File:Chrysalimon_dst_battle.png',
        'note': 'Digimon Story battle, attack and hit frames, via Wikimon.',
    },
    'Wendigomon': {
        'states': {
            'idle': ['https://wikimon.net/images/7/77/Wendimon_dssm_battle.png'],
            'attack': ['https://wikimon.net/images/2/2a/Wendimon_dssm_battle_attack.png'],
            'hurt': ['https://wikimon.net/images/b/be/Wendimon_dssm_battle_hit.png'],
        },
        'page': 'https://wikimon.net/File:Wendimon_dssm_battle.png',
        'note': 'Digimon Story battle, attack and hit frames of Wendimon, via Wikimon.',
    },
    'Ordinemon': {
        'urls': ['https://wikimon.net/images/7/72/Ordinemon_vpet_dv.gif'],
        'page': 'https://wikimon.net/File:Ordinemon_vpet_dv.gif',
        'note': 'Digivice sprite of Ordinemon, via Wikimon.',
    },
}


def norm(value):
    text = unicodedata.normalize('NFKD', html.unescape(unquote(str(value))))
    text = ''.join(ch for ch in text if not unicodedata.combining(ch))
    return re.sub(r'[^a-z0-9]', '', text.lower())


def token_list(value):
    text = unicodedata.normalize('NFKD', html.unescape(unquote(str(value))))
    text = ''.join(ch for ch in text if not unicodedata.combining(ch)).lower()
    return [tok for tok in re.findall(r'[a-z0-9]+', text) if tok not in {'the', 'of'}]


def significant(value):
    return [tok for tok in token_list(value) if tok not in TITLE_TOKENS and not tok.isdigit()]


def edit_distance(left, right):
    if abs(len(left) - len(right)) > 2:
        return 9
    prev = list(range(len(right) + 1))
    for i, ch in enumerate(left, 1):
        cur = [i]
        for j, other in enumerate(right, 1):
            cur.append(min(prev[j] + 1, cur[-1] + 1, prev[j - 1] + (ch != other)))
        prev = cur
    return prev[-1]


def score_name(card, source):
    """Higher is a better name match. 0 means do not use this source."""
    card_norm, source_norm = norm(card), norm(source)
    if not source_norm:
        return 0
    if card_norm == source_norm:
        return 1000
    card_tokens, source_tokens = set(token_list(card)), set(token_list(source))
    if card_tokens and source_tokens and (card_tokens <= source_tokens or source_tokens <= card_tokens):
        shared = card_tokens & source_tokens
        single = (len(source_tokens) == 1 and len(next(iter(source_tokens))) >= 4
                  and source_tokens <= card_tokens)
        if any(len(tok) >= 4 for tok in shared) or single:
            both_long = len(significant(card)) >= 2 and len(significant(source)) >= 2
            if both_long and len(set(significant(card)) & set(significant(source))) < 2:
                pass
            else:
                return 860 + 8 * len(shared) - abs(len(source_norm) - len(card_norm))
    given = significant(card)
    source_sig = set(significant(source))
    # "Android 13" must not take the "Android 17" sprite: a number on the card has to appear in the source.
    numbers = {tok for tok in token_list(card) if tok.isdigit()}
    if numbers and not numbers <= set(token_list(source)):
        return 0
    if given and given[0] in source_sig and len(given[0]) >= 4:
        if len(given) >= 2 and len(source_sig) >= 2 and len(set(given) & source_sig) < 2:
            pass
        else:
            return 800 - 6 * len(source_sig - set(given))
    # Full-string edits turn "Might Duy" into "Might Guy". Multi-word names only match
    # through the token rules above.
    if len(significant(card)) >= 2 and len(significant(source)) >= 2:
        return 0
    if len(card_norm) >= 5 and len(source_norm) >= 5:
        distance = edit_distance(card_norm, source_norm)
        if distance <= 1 or (distance <= 2 and len(card_norm) >= 8):
            return 760 - distance * 12
    return 0


def session():
    http = requests.Session()
    http.headers.update(UA)
    return http


HTTP = session()


def get_text(url, timeout=40):
    CACHE.mkdir(parents=True, exist_ok=True)
    key = re.sub(r'[^a-z0-9]+', '_', url)[:180]
    path = CACHE / f'{key}.txt'
    if path.exists() and path.stat().st_size > 0:
        return path.read_text(encoding='utf-8', errors='replace')
    response = HTTP.get(url, timeout=timeout)
    response.raise_for_status()
    path.write_text(response.text, encoding='utf-8')
    return response.text


def get_bytes(url, timeout=40):
    CACHE.mkdir(parents=True, exist_ok=True)
    key = re.sub(r'[^a-z0-9]+', '_', url)[:180]
    path = CACHE / f'{key}.bin'
    if path.exists() and path.stat().st_size > 32:
        return path.read_bytes()
    response = HTTP.get(url, timeout=timeout)
    response.raise_for_status()
    path.write_bytes(response.content)
    return response.content


def roster():
    raw = subprocess.check_output(
        ['node', '-e', "require('./js/vs_data.js');console.log(JSON.stringify(globalThis.AVVS.cards.filter(c=>JSON.parse(process.argv[1]).includes(c.u)&&c.d!=='SKIN').map(c=>({n:c.n,u:c.u}))))", json.dumps(list(UNIVERSES))],
        cwd=ROOT, text=True)
    return json.loads(raw)


def scrape_game(game_id):
    page = get_text(f'https://spritedatabase.net/game/{game_id}')
    found = re.findall(r"href='file/(\d+)'[^>]*>\s*<div class='textview'>&#9642;\s*([^<]+)", page)
    rows = []
    seen = set()
    for file_id, name in found:
        name = html.unescape(name).strip()
        if file_id in seen or SKIP_NAME.search(name):
            continue
        seen.add(file_id)
        rows.append({'kind': 'sdb', 'name': name, 'game': int(game_id), 'file': file_id})
    return rows


def sprite_database_sources():
    sources = {uni: [] for uni in UNIVERSES}
    jobs = [(uni, game) for uni, games in GAMES.items() for game in games]
    with ThreadPoolExecutor(max_workers=8) as pool:
        future_map = {pool.submit(scrape_game, game): (uni, game) for uni, game in jobs}
        for future in as_completed(future_map):
            uni, game = future_map[future]
            try:
                sources[uni].extend(future.result())
            except Exception as exc:
                print(f'  game {game} skipped ({exc})')
    for uni in sources:
        order = {game: index for index, game in enumerate(GAMES[uni])}
        sources[uni].sort(key=lambda row: (order.get(row['game'], 99), row['name']))
    return sources


def search_sprite_database(name, universe):
    try:
        page = HTTP.post('https://spritedatabase.net/search.php', data={'q': name}, timeout=30).text
    except requests.RequestException:
        return []
    needle = universe.lower()
    rows = []
    # Titles wrap the matched word in a highlight span, so tags have to be stripped.
    for file_id, title, game, game_name in re.findall(
            r"<a href='file/(\d+)'>(.*?)</a></td>\s*<td><a href='game/(\d+)'>([^<]+)</a>", page, re.S):
        title = html.unescape(re.sub(r'<[^>]+>', '', title)).strip()
        game_name = html.unescape(game_name)
        if SKIP_NAME.search(title) or needle not in game_name.lower():
            continue
        rows.append({'kind': 'sdb', 'name': title, 'game': int(game), 'file': file_id})
    return rows


def one_piece_catalog():
    page = get_text('https://one-piece-sprites-data-base.onrender.com/')
    pattern = re.compile(
        r'https://res\.cloudinary\.com/mqfnrwba/image/upload/(?:v\d+/)?'
        r'(?:Home/)?[Cc]haracters/([^/]+)/([^/]+)/([^/]+)/([A-Za-z]+)_([A-Z])_img_(\d+)\.png')
    groups = defaultdict(lambda: defaultdict(dict))
    for url in sorted(set(re.findall(r'https://res\.cloudinary\.com/mqfnrwba/image/upload/[^"\']+', page))):
        match = pattern.search(url)
        if not match:
            continue
        name, variant, artist, move, facing, frame = match.groups()
        name = unquote(name).replace('_', ' ')
        variant = unquote(variant).replace('_', ' ')
        key = (name, variant, artist)
        groups[key][f'{move.lower()}_{facing}'][int(frame)] = url
    by_name = defaultdict(list)
    for (name, variant, artist), moves in groups.items():
        by_name[name].append({'name': name, 'variant': variant, 'artist': artist, 'moves': moves})
    return by_name


def digimon_catalog():
    payload = json.loads(get_text('https://raw.githubusercontent.com/dannyphang/digimon-up-sprites/main/digimon.json'))
    catalog = {}
    for entry in payload:
        catalog[entry['name']['en']] = entry['folder']
    return catalog


def choose_variant(card, options):
    hint = VARIANT_HINT.get(card, '')

    def rank(option):
        moves = option['moves']
        value = 0
        if any(key.startswith('idle') for key in moves):
            value += 10
        if any(key.startswith('run') for key in moves):
            value += 12
        directions = {key.split('_', 1)[1] for key in moves if '_' in key}
        value += 4 * len(directions)
        if hint and hint.lower() in option['variant'].lower():
            value += 40
        if option['artist'].lower() in {'peke', 'hecbator', 'ganbarion'}:
            value += 2
        return value

    hinted = [option for option in options if hint and hint.lower() in option['variant'].lower()]
    pool = hinted or options
    return max(pool, key=rank)


def file_image_url(file_id):
    page = get_text(f'https://spritedatabase.net/file/{file_id}')
    paths = re.findall(r"files/[^'\"\s>]+\.(?:png|gif|PNG|GIF)", page)
    sprite_paths = [path for path in paths if '/Sprite/' in path or '/sprite/' in path]
    chosen = sprite_paths[-1] if sprite_paths else (paths[-1] if paths else None)
    return None if not chosen else f'https://spritedatabase.net/{chosen}'


def open_image(url):
    data = get_bytes(url)
    image = Image.open(io.BytesIO(data)).convert('RGBA')
    return image


def to_tile(frame):
    bounds = frame.getbbox()
    if not bounds:
        return Image.new('RGBA', (16, 16))
    frame = frame.crop(bounds)
    scale = min(16 / frame.width, 16 / frame.height, 1)
    resized = frame.resize((max(1, round(frame.width * scale)), max(1, round(frame.height * scale))),
                           Image.Resampling.NEAREST)
    tile = Image.new('RGBA', (16, 16))
    tile.alpha_composite(resized, ((16 - resized.width) // 2, 16 - resized.height))
    return tile


def flip(image):
    return image.transpose(Image.Transpose.FLIP_LEFT_RIGHT)


def chroma(image):
    image = image.convert('RGBA')
    data = np.array(image)
    corners = [data[0, 0], data[0, -1], data[-1, 0], data[-1, -1]]
    background = None
    for color in corners:
        if color[3] > 200 and sum(np.max(np.abs(color[:3].astype(int) - other[:3].astype(int))) <= 28 for other in corners) >= 3:
            background = color
            break
    if background is not None:
        distance = np.max(np.abs(data[:, :, :3].astype(int) - background[:3].astype(int)), axis=2)
        data[(distance <= 28) | (data[:, :, 3] < 16), 3] = 0
    else:
        data[data[:, :, 3] < 16, 3] = 0
    return Image.fromarray(data)


def components(image):
    data = np.array(image)
    mask = data[:, :, 3] >= 16
    height, width = mask.shape
    seen = np.zeros_like(mask, dtype=bool)
    found = []
    ys, xs = np.nonzero(mask)
    for y, x in zip(ys.tolist(), xs.tolist()):
        if seen[y, x]:
            continue
        stack = [(x, y)]
        seen[y, x] = True
        min_x = max_x = x
        min_y = max_y = y
        area = 0
        while stack:
            cx, cy = stack.pop()
            area += 1
            if cx < min_x: min_x = cx
            elif cx > max_x: max_x = cx
            if cy < min_y: min_y = cy
            elif cy > max_y: max_y = cy
            for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
                if 0 <= nx < width and 0 <= ny < height and mask[ny, nx] and not seen[ny, nx]:
                    seen[ny, nx] = True
                    stack.append((nx, ny))
        box_w, box_h = max_x - min_x + 1, max_y - min_y + 1
        if area < 70 or box_h < 16 or box_w < 8 or box_w > 110 or box_h > 170:
            continue
        ratio = box_h / box_w
        if ratio < 0.65 or ratio > 3.4:
            continue
        found.append((min_x, min_y, box_w, box_h, area))
    return found


def frame_readable(frame):
    """Reject blank sheets and single-color scraps left after a bad key."""
    data = np.array(frame.convert('RGBA'))
    opaque = data[:, :, 3] > 16
    count = int(opaque.sum())
    if count < 20:
        return False
    height, width = opaque.shape
    # Portraits and banners are filled rectangles; a fighter leaves transparent gaps.
    if count / (height * width) > 0.8:
        return False
    pixels = data[opaque][:, :3].astype(int)
    quantized = (pixels // 24) * 24
    if len({tuple(color) for color in quantized}) < 5:
        return False
    # Title letters and orbs are one saturated hue; fighters mix skin, cloth and neutrals.
    top, bottom = pixels.max(axis=1), pixels.min(axis=1)
    saturated = (top - bottom) > 60
    if saturated.sum() > 0.5 * count:
        red, green, blue = pixels[saturated].T
        hue = np.arctan2(1.7320508 * (green - blue), 2 * red - green - blue)
        bins = np.floor((hue + np.pi) / (np.pi / 6)).astype(int)
        if np.bincount(bins, minlength=13).max() > 0.7 * saturated.sum():
            return False
    return True


def sheet_frames(image):
    """Pull a standing strip out of a sprite sheet. Frames face screen-right when the sheet does."""
    keyed = chroma(image)
    parts = components(keyed)
    if not parts:
        # A lone cut-out with no flat background still counts.
        bounds = keyed.getbbox()
        if not bounds:
            return []
        lone = keyed.crop(bounds)
        return [lone] if frame_readable(lone) else []
    groups = []
    for part in sorted(parts, key=lambda item: (item[1], item[0])):
        placed = False
        for group in groups:
            sample = group[0]
            if abs(part[1] - sample[1]) <= 10 and abs(part[2] - sample[2]) <= max(8, sample[2] * 0.35) and abs(part[3] - sample[3]) <= max(8, sample[3] * 0.35):
                group.append(part)
                placed = True
                break
        if not placed:
            groups.append([part])
    groups.sort(key=lambda group: (-len(group), group[0][1], group[0][0]))
    for chosen in groups:
        chosen.sort(key=lambda part: part[0])
        frames = [keyed.crop((min_x, min_y, min_x + box_w, min_y + box_h))
                  for min_x, min_y, box_w, box_h, _area in chosen[:FRAME_LIMIT['walk']]]
        if frames and frame_readable(frames[0]):
            return frames
    return []


def actions_from_frames(frames, mirrored=True):
    """Build idle/walk clips. Mirrored sheets store left-facing pixels under 'right'
    because AVSpriteAnim swaps horizontal labels for every clip in this atlas."""
    if not frames:
        return {}
    idle = [frames[0]]
    walk = frames if len(frames) > 1 else frames
    right = idle  # screen-right pixels
    left = [flip(frame) for frame in idle] if mirrored else idle
    walk_right = walk
    walk_left = [flip(frame) for frame in walk] if mirrored else walk

    def pack(face_right, face_left, duration):
        return {
            # Asking the renderer for 'right' reads the 'left' clip.
            'left': {'images': face_right, 'duration': duration},
            'right': {'images': face_left, 'duration': duration},
            'down': {'images': face_right, 'duration': duration},
            'up': {'images': face_right, 'duration': duration},
        }

    actions = {'idle': pack(right, left, 160), 'walk': pack(walk_right, walk_left, 110)}
    return actions


def actions_from_directions(by_state):
    """by_state[state][facing] = [images], facing in R/L/F/B. Missing sides are mirrored."""
    actions = {}
    durations = {'idle': 160, 'walk': 110, 'attack': 90, 'hurt': 100}
    for state, facings in by_state.items():
        right = facings.get('R') or facings.get('F')
        left = facings.get('L') or ([flip(frame) for frame in right] if right else None)
        front = facings.get('F') or right
        back = facings.get('B') or front
        if not right:
            continue
        actions[state] = {
            'left': {'images': right, 'duration': durations[state]},
            'right': {'images': left, 'duration': durations[state]},
            'down': {'images': front, 'duration': durations[state]},
            'up': {'images': back, 'duration': durations[state]},
        }
    if 'idle' not in actions and 'walk' in actions:
        actions['idle'] = actions['walk']
    return actions


def limit_frames(frames):
    ordered = [frames[index] for index in sorted(frames)]
    return ordered[:6]


def load_one_piece(option, card):
    moves = option['moves']
    by_state = {}
    mapping = {'idle': 'idle', 'run': 'walk', 'attack': 'attack', 'punch': 'attack', 'hurt': 'hurt'}
    for key, frames in moves.items():
        move, facing = key.split('_', 1)
        state = mapping.get(move)
        if not state:
            continue
        images = []
        for url in limit_frames(frames)[:FRAME_LIMIT[state]]:
            images.append(open_image(url))
        if images:
            by_state.setdefault(state, {})[facing] = images
    actions = actions_from_directions(by_state)
    credit = {'source': 'https://one-piece-sprites-data-base.onrender.com/',
              'character': option['name'], 'variant': option['variant'], 'artist': option['artist'],
              'note': f'Matched from roster card {card}'}
    return actions, credit


def load_digimon(folder, card):
    base = f'https://raw.githubusercontent.com/dannyphang/digimon-up-sprites/main/baked/{folder}'
    by_state = {}
    for remote, state in (('idle', 'idle'), ('walking', 'walk'), ('attack', 'attack'), ('faint', 'hurt')):
        images = []
        for index in range(FRAME_LIMIT[state]):
            url = f'{base}/{remote}/f_{index:03d}.png'
            try:
                images.append(open_image(url))
            except Exception:
                break
        if images:
            by_state[state] = {'R': images}
    actions = actions_from_directions(by_state)
    credit = {'source': f'https://github.com/dannyphang/digimon-up-sprites/tree/main/baked/{folder}',
              'character': folder, 'artist': 'Bandai Namco (fan rip, non-commercial)',
              'note': f'Matched from roster card {card}'}
    return actions, credit


def knock_out_background(image):
    """Clear a flat corner color by flood fill, so a white backdrop does not eat white ink."""
    image = image.convert('RGBA')
    data = np.array(image)
    height, width = data.shape[:2]
    if width < 2 or height < 2:
        return image
    corners = [(0, 0), (0, width - 1), (height - 1, 0), (height - 1, width - 1)]
    colors = [data[y, x, :3].astype(int) for y, x in corners]
    opaque = [data[y, x, 3] > 200 for y, x in corners]
    if sum(opaque) < 3:
        return image
    color = colors[0]
    if sum(np.max(np.abs(color - other)) <= 28 for other in colors) < 3:
        return image
    mask = (data[:, :, 3] > 16) & (np.max(np.abs(data[:, :, :3].astype(int) - color), axis=2) <= 28)
    seen = np.zeros((height, width), dtype=bool)
    stack = [(x, y) for y, x in corners]
    for x, y in stack:
        seen[y, x] = True
    while stack:
        x, y = stack.pop()
        if not mask[y, x]:
            continue
        data[y, x, 3] = 0
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < width and 0 <= ny < height and not seen[ny, nx]:
                seen[ny, nx] = True
                stack.append((nx, ny))
    return Image.fromarray(data)


def frames_from_url(url):
    image = Image.open(io.BytesIO(get_bytes(url)))
    frames = []
    for index in range(getattr(image, 'n_frames', 1)):
        image.seek(index)
        frames.append(knock_out_background(image))
    return frames


def illust_catalog():
    """Full-body illustrations from the SDSGC asset directory, keyed by character name."""
    listing = json.loads(get_text('https://api.github.com/repos/dokkanart/SDSGC/contents/Characters'))
    catalog = []
    for item in listing:
        match = re.match(r'hero_illust_(.+)_\d{6,}\.png$', item['name'])
        if not match:
            continue
        catalog.append({'kind': 'illust', 'name': match.group(1).replace('_', ' '),
                        'url': item['download_url'], 'file': item['name']})
    return catalog


def load_illust(source, card):
    """One pose per character. Scaled to 16 px with a box filter and a hard alpha cut, so edges stay crisp."""
    image = open_image(source['url'])
    box = image.getbbox()
    if not box:
        raise RuntimeError(f'empty illustration {source["file"]}')
    image = image.crop(box)
    scale = 16 / image.height
    small = image.resize((max(1, round(image.width * scale)), 16), Image.Resampling.BOX)
    pixels = np.array(small)
    pixels[:, :, 3] = np.where(pixels[:, :, 3] >= 128, 255, 0)
    actions = actions_from_frames([Image.fromarray(pixels)], mirrored=True)
    credit = {'source': f'https://github.com/dokkanart/SDSGC/blob/master/Characters/{source["file"]}',
              'sheet': source['url'], 'character': source['name'],
              'artist': 'Netmarble (game art ripped in dokkanart/SDSGC)',
              'note': f'Matched from roster card {card}. Full illustration reduced to 16 px; credit the SDSGC repository if used.'}
    return actions, credit


# Shimeji desktop-pet packs (shimejis.org CDN) for Attack on Titan characters. The ZIPs carry no
# license for the character art, so credit the pack and treat these as fan art.
AOT_SHIMEJI = {
    'Eren Yeager': 'eren-yeager', 'Mikasa Ackerman': 'mikasa-ackerman', 'Levi Ackerman': 'levi-ackerman',
    'Armin Arlert': 'armin-arlert', 'Annie Leonhart': 'annie-leonhart', 'Sasha Braus': 'sasha-braus',
    'Ymir': 'ymir-attack-on-titan', 'Historia Reiss': 'historia-reiss', 'Hange Zoe': 'hange-zoe',
    'Connie Springer': 'connie-springer', 'Jean Kirstein': 'jean-kirstein',
}
# MUGEN JUS characters whose archives download directly from MediaFire or Google Drive (no ad or account gate).
# Demon Slayer and Black Clover links come from bmmugenforever.wixsite.com's download posts, Tanjiro (FF) from the
# MUGEN Free For All Demon Slayer topic and the Chainsaw Man pair from the author release posts. Characters on
# MugenDB or behind Linkvertise are not used. The name is matched to roster cards like any other source.
MUGEN_JUS = [
    {'name': 'Tanjiro Kamado', 'u': 'Demon Slayer', 'page': 'https://www.mediafire.com/file/amx9jqegehes5u0/TanjiroKamadoFF.rar/file'},
    {'name': 'Tanjiro Kamado', 'u': 'Demon Slayer', 'page': 'https://www.mediafire.com/file/2p69hsxfcyfijv4/file'},
    {'name': 'Zenitsu Agatsuma', 'u': 'Demon Slayer', 'page': 'https://www.mediafire.com/file/eqj23vl9yxzp3ug/file'},
    {'name': 'Nezuko Kamado', 'u': 'Demon Slayer', 'page': 'https://www.mediafire.com/file/yspkffypjh7s9c5/file'},
    {'name': 'Inosuke Hashibira', 'u': 'Demon Slayer', 'page': 'https://www.mediafire.com/file/xb2bxnzhdfay1c2/Inosuke.rar/file'},
    {'name': 'Giyu Tomioka', 'u': 'Demon Slayer', 'page': 'https://www.mediafire.com/file/143ltives67vgn8/Tomioka.rar/file'},
    {'name': 'Gyomei Himejima', 'u': 'Demon Slayer', 'page': 'https://www.mediafire.com/file/4846tga7rvp7yfy/Gyomei.zip/file'},
    {'name': 'Sabito', 'u': 'Demon Slayer', 'page': 'https://www.mediafire.com/file/6i3j1dwo6l0hj0k/Sabito.rar/file'},
    {'name': 'Akaza', 'u': 'Demon Slayer', 'page': 'https://www.mediafire.com/file/6j3l2ma1a1ems6h/Akaza.zip/file'},
    {'name': 'Mitsuri Kanroji', 'u': 'Demon Slayer', 'page': 'https://www.mediafire.com/file/7uzmaph7e66zcya/Mitsuri_Kanroji.rar/file'},
    {'name': 'Kyojuro Rengoku', 'u': 'Demon Slayer', 'page': 'https://www.mediafire.com/file/7xpqg1aesvibe7h/Rengoku_V2.rar/file'},
    {'name': 'Muichiro Tokito', 'u': 'Demon Slayer', 'page': 'https://www.mediafire.com/file/8j31u0q72ul1rcw/Tokito.zip/file'},
    {'name': 'Doma', 'u': 'Demon Slayer', 'page': 'https://www.mediafire.com/file/9hmuwyr0qnldma5/Doma.rar/file'},
    {'name': 'Shinobu Kocho', 'u': 'Demon Slayer', 'page': 'https://www.mediafire.com/file/k9xshg7wl5wzung/shinobu+kocho.zip/file'},
    {'name': 'Tengen Uzui', 'u': 'Demon Slayer', 'page': 'https://www.mediafire.com/file/kdmewarj1qbd0te/Uzui_TengenV2.zip/file'},
    {'name': 'Enmu', 'u': 'Demon Slayer', 'page': 'https://www.mediafire.com/file/p8icse4mkun9s69/Enmu.rar/file'},
    {'name': 'Muzan Kibutsuji', 'u': 'Demon Slayer', 'page': 'https://www.mediafire.com/file/ssvxexhdjacny2p/Muzan.rar/file'},
    {'name': 'Kokushibo', 'u': 'Demon Slayer', 'page': 'https://www.mediafire.com/file/xb94suez9iv315q/Kokushibo.zip/file'},
    {'name': 'Yuno', 'u': 'Black Clover', 'page': 'https://www.mediafire.com/file/b1w9g6lmjzozuzw/file'},
    {'name': 'Julius Nova Chrono', 'u': 'Black Clover', 'page': 'https://www.mediafire.com/file/gd0x6o5g9gpgyj0/file'},
    {'name': 'Yami Sukehiro', 'u': 'Black Clover', 'page': 'https://www.mediafire.com/file/4jkxy5m1z7c9jv9/JX_Yami.rar/file'},
    {'name': 'Finral', 'u': 'Black Clover', 'page': 'https://www.mediafire.com/file/b8jcltjrzs7c4a4/Finral.rar/file'},
    {'name': 'Mereoleona', 'u': 'Black Clover', 'page': 'https://www.mediafire.com/file/cct47qnwv2te7lo/Mereoleona.zip/file'},
    {'name': 'Gordon Agrippa', 'u': 'Black Clover', 'page': 'https://www.mediafire.com/file/ehdaco42oszau41/Gordon.rar/file'},
    {'name': 'Noelle Silva', 'u': 'Black Clover', 'page': 'https://www.mediafire.com/file/hkts6kyj7gztnqq/E99_Noelle.rar/file'},
    {'name': 'Zagred', 'u': 'Black Clover', 'page': 'https://www.mediafire.com/file/lcan3cdpf6g2t1j/Zagred.rar/file'},
    {'name': 'Langris', 'u': 'Black Clover', 'page': 'https://www.mediafire.com/file/ldj6p11hm7iel6h/Langris_Vaude.rar/file'},
    {'name': 'Fana', 'u': 'Black Clover', 'page': 'https://www.mediafire.com/file/oa7h1xsqapwoaa9/Fana.rar/file'},
    {'name': 'Zenon Zogratis', 'u': 'Black Clover', 'page': 'https://www.mediafire.com/file/osavbfk6r9otmyq/Zenon.rar/file'},
    {'name': 'Dorothy Unsworth', 'u': 'Black Clover', 'page': 'https://www.mediafire.com/file/q9kau6xp4l4bwyh/Dorothy.rar/file'},
    {'name': 'Asta', 'u': 'Black Clover', 'page': 'https://www.mediafire.com/file/qu8t9mmk4hhom74/Asta_All_Forms_MateoG9.rar/file'},
    {'name': 'Vanica Zogratis', 'u': 'Black Clover', 'page': 'https://www.mediafire.com/file/r7thz1yyaxtav1t/Vanica.zip/file'},
    {'name': 'Luck', 'u': 'Black Clover', 'page': 'https://www.mediafire.com/file/v6asm5043ri4ixz/Luck_Voltia.rar/file'},
    {'name': 'Denji', 'u': 'Chainsawman', 'page': 'https://www.mediafire.com/file/u3t0z9biqo79w8g/Chainsaw+Man+JUS_SX+by+Stand+User+X.zip/file'},
    {'name': 'Reze', 'u': 'Chainsawman', 'page': 'https://www.mediafire.com/file/i3ydp2v5eym80xr/BombDevil.zip/file'},
    {'name': 'Makima', 'u': 'Chainsawman', 'page': 'https://drive.google.com/file/d/1RtnX8pbv0wqX10VeBJqK90I17hCpbf7b/view?usp=drive_link'},
    # My Hero Academia: bmmugenforever.wixsite.com "My Hero Academia (Downloads)"
    {'name': 'Bakugo', 'u': 'My Hero Academia', 'page': 'https://www.mediafire.com/file/41grc4v7lwvoluu/JX_Bakugou.rar/file'},
    {'name': 'Shoto Todoroki', 'u': 'My Hero Academia', 'page': 'https://www.mediafire.com/file/7i7psekov66nfkv/file'},
    {'name': 'Tokoyami', 'u': 'My Hero Academia', 'page': 'https://www.mediafire.com/file/kccg9adh1zrpi59/file'},
    {'name': 'All Might', 'u': 'My Hero Academia', 'page': 'https://www.mediafire.com/file/s7vrq636q7rporp/file'},
    {'name': 'Dabi', 'u': 'My Hero Academia', 'page': 'https://www.mediafire.com/file/snfsf4rifh3g163/file'},
    {'name': 'Deku', 'u': 'My Hero Academia', 'page': 'https://www.mediafire.com/file/zf87o504tw836oy/file'},
    {'name': 'Kaminari', 'u': 'My Hero Academia', 'page': 'https://www.mediafire.com/file/6l3cdtxim3j99c6/Denki_Kaminari.rar/file'},
    {'name': 'Iida', 'u': 'My Hero Academia', 'page': 'https://www.mediafire.com/file/6mbiog9zpga2alu/Iida.zip/file'},
    {'name': 'Ochaco Uraraka', 'u': 'My Hero Academia', 'page': 'https://www.mediafire.com/file/z6owkm535tsi9k7/Uraraka_Uravity_.rar/file'},
]
ACTION_STAND, ACTION_WALK = 0, 20


def shrink16(image):
    """Fit a frame into 16 px with a box filter and a hard alpha cut, so the edges stay crisp."""
    image = image.convert('RGBA')
    box = image.getbbox()
    if not box:
        return None
    image = image.crop(box)
    scale = min(16 / image.width, 16 / image.height)
    small = image.resize((max(1, round(image.width * scale)), max(1, round(image.height * scale))),
                         Image.Resampling.BOX)
    pixels = np.array(small)
    pixels[:, :, 3] = np.where(pixels[:, :, 3] >= 128, 255, 0)
    return Image.fromarray(pixels)


def shime_catalog():
    return [{'kind': 'shime', 'name': name, 'slug': slug} for name, slug in AOT_SHIMEJI.items()]


def load_shime(source, card):
    url = f'https://cdn.shimejis.org/packs/{source["slug"]}/{source["slug"]}.zip'
    archive = zipfile.ZipFile(io.BytesIO(get_bytes(url)))
    character = json.loads(archive.read('character.json'))
    sprites = character['sprites']
    by_action = {action['name']: action for action in character['actions'] if action.get('type') in ('Stay', 'Move') and 'animations' in action}

    def pose_frames(action_name, limit):
        frames, seen = [], set()
        for animation in by_action[action_name]['animations']:
            for pose in animation['poses']:
                key = pose['sprite']
                if key in seen or len(frames) >= limit:
                    continue
                seen.add(key)
                image = Image.open(io.BytesIO(archive.read(sprites[key]['url']))).convert('RGBA')
                small = shrink16(image)
                if small is not None:
                    frames.append(small)
        return frames

    by_state = {'idle': {'R': pose_frames('立つ', FRAME_LIMIT['idle'])},
                'walk': {'R': pose_frames('歩く', FRAME_LIMIT['walk'])}}
    by_state = {state: facing for state, facing in by_state.items() if facing['R']}
    actions = actions_from_directions(by_state)
    credit = {'source': f'https://shimejis.org/shimeji/{source["slug"]}', 'sheet': url,
              'character': source['name'], 'artist': 'Shimeji pack creator (named on shimejis.org)',
              'note': f'Matched from roster card {card}. Shimeji desktop-pet pack; the ZIP states no license for the art. Credit shimejis.org if used.'}
    return actions, credit


def mugen_catalog():
    return [{'kind': 'mugen', 'name': entry['name'], 'u': entry['u'], 'page': entry['page'], 'hint': entry.get('hint')}
            for entry in MUGEN_JUS]


def mediafire_direct(page):
    html_text = get_text(page)
    link = re.search(r'href="(https://download\d+\.mediafire\.com/[^"]+)"', html_text)
    if not link:
        raise RuntimeError(f'no direct download on {page}')
    return link.group(1)


def drive_bytes(page):
    """A public Google Drive file; large files answer with a virus-scan form that has to be confirmed."""
    ident = re.search(r'/file/d/([\w-]+)', page).group(1)
    CACHE.mkdir(parents=True, exist_ok=True)
    cached = CACHE / f'drive_{ident}.bin'
    if cached.exists() and cached.stat().st_size > 1024:
        return cached.read_bytes()
    first = HTTP.get('https://drive.google.com/uc', params={'export': 'download', 'id': ident}, timeout=60)
    response = first
    if 'text/html' in first.headers.get('content-type', ''):
        fields = dict(re.findall(r'name="([^"]+)" value="([^"]*)"', first.text))
        response = HTTP.get('https://drive.usercontent.google.com/download', params=fields, timeout=900)
    response.raise_for_status()
    cached.write_bytes(response.content)
    return response.content


def unpack_archive(archive, target):
    tools = (['bsdtar', '-xf', str(archive), '-C', str(target)],
             ['7z', 'x', '-y', f'-o{target}', str(archive)],
             ['unrar-free', '-x', str(archive), f'{target}/'])
    for tool in tools:
        if shutil.which(tool[0]):
            subprocess.run(tool, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            if any(target.rglob('*.def')):
                return
    raise RuntimeError('could not open the archive; install bsdtar, 7z or unrar to read MUGEN archives')


def find_in(folder, name):
    wanted = name.replace('\\', '/').strip().lower()
    for path in folder.rglob('*'):
        if path.is_file() and str(path.relative_to(folder)).replace('\\', '/').lower() == wanted:
            return path
    return None


def character_def(root, hint=None):
    """The fighter's DEF: it names a sprite, an animation and a command file that all exist."""
    best = None
    for path in root.rglob('*.def'):
        text = path.read_text(encoding='latin-1', errors='replace')
        sprite, anim, cmd = (mugen.def_value(text, key) for key in ('sprite', 'anim', 'cmd'))
        if not (sprite and anim and cmd):
            continue
        sff, air = find_in(path.parent, sprite), find_in(path.parent, anim)
        if not sff or not air:
            continue
        low = str(path).lower()
        key = (bool(hint) and hint.lower() not in low, 'backup' in low, len(path.relative_to(root).parts), -sff.stat().st_size)
        if best is None or key < best[0]:
            best = (key, path, text, sff, air)
    if not best:
        raise RuntimeError('no character DEF with sprites and animations')
    return best[1:]


def shrink_set(images):
    """Fit a character's frames into 16 px with one scale, so the idle bob does not change the size."""
    boxes = [image.getbbox() for image in images]
    sizes = [(box[2] - box[0], box[3] - box[1]) for box in boxes if box]
    if not sizes:
        return []
    scale = min(16 / max(w for w, _h in sizes), 16 / max(h for _w, h in sizes), 1)
    out = []
    for image, box in zip(images, boxes):
        if not box:
            continue
        crop = image.crop(box)
        small = crop.resize((max(1, round(crop.width * scale)), max(1, round(crop.height * scale))), Image.Resampling.BOX)
        pixels = np.array(small)
        pixels[:, :, 3] = np.where(pixels[:, :, 3] >= 128, 255, 0)
        out.append(Image.fromarray(pixels))
    return out


def load_mugen(source, card):
    page = source['page']
    data = drive_bytes(page) if 'drive.google.com' in page else get_bytes(mediafire_direct(page), timeout=600)
    with tempfile.TemporaryDirectory() as work:
        archive = Path(work) / 'archive'
        archive.write_bytes(data)
        target = Path(work) / 'extract'
        target.mkdir()
        unpack_archive(archive, target)
        _path, def_text, sff, air = character_def(target, source.get('hint'))
        sprites = mugen.read_sff(sff)
        air_text = air.read_text(encoding='latin-1', errors='replace')
        author = mugen.def_value(def_text, 'author')
        groups = {}
        for state, action, limit in (('idle', ACTION_STAND, FRAME_LIMIT['idle']), ('walk', ACTION_WALK, FRAME_LIMIT['walk'])):
            images, seen = [], set()
            for group, number in mugen.air_frames(air_text, action):
                if (group, number) in seen or len(images) >= limit:
                    continue
                seen.add((group, number))
                try:
                    image = sprites.frame(group, number)
                except Exception:
                    image = None
                if image is not None:
                    images.append(image)
            groups[state] = images
    if not groups['idle']:
        raise RuntimeError('no readable standing frames')
    fitted = shrink_set(groups['idle'] + groups['walk'])
    idle = fitted[:len(groups['idle'])]
    walk = fitted[len(groups['idle']):]
    by_state = {'idle': {'R': idle}}
    if walk:
        by_state['walk'] = {'R': walk}
    actions = actions_from_directions(by_state)
    credit = {'source': source['page'], 'character': source['name'],
              'artist': f'{author} (MUGEN JUS author)' if author else 'MUGEN JUS author (see the download page)',
              'note': f'Matched from roster card {card}. MUGEN JUS character archive, fan use; the author credit is taken from the DEF file.'}
    return actions, credit


def load_wiki(spec, card):
    if spec.get('states'):
        by_state = {}
        for state, urls in spec['states'].items():
            images = []
            for url in urls:
                images.extend(frames_from_url(url))
            if images:
                by_state[state] = {'R': images[:FRAME_LIMIT[state]]}
        actions = actions_from_directions(by_state)
    else:
        images = []
        for url in spec['urls']:
            images.extend(frames_from_url(url))
        actions = actions_from_frames(images[:FRAME_LIMIT['walk']], mirrored=True)
    credit = {
        'source': spec['page'], 'character': card,
        'artist': 'Bandai Namco (Wikimon-hosted game sprite, non-commercial)',
        'note': spec.get('note') or f'Matched from roster card {card}',
    }
    return actions, credit


def load_sheet(source, card):
    url = file_image_url(source['file'])
    if not url:
        raise RuntimeError(f'no image for file {source["file"]}')
    frames = sheet_frames(open_image(url))
    if not frames:
        raise RuntimeError(f'no character pixels in {url}')
    actions = actions_from_frames(frames, mirrored=True)
    credit = {'source': f'https://spritedatabase.net/file/{source["file"]}',
              'sheet': url, 'character': source['name'], 'game': source['game'],
              'note': f'Matched from roster card {card}. Sprite Database allows private or non-commercial use.'}
    return actions, credit


def candidates_for(card, pool):
    """Sources worth trying, best name match first."""
    ranked = []
    alias = ALIASES.get(card['n'])
    for index, source in enumerate(pool):
        if source.get('file') in BLOCKED_FILES or source.get('game') in BLOCKED_GAMES:
            continue
        # 'King' the illustration is not Demon King, Fairy King Harlequin or King of Chaos.
        if source['kind'] == 'illust' and norm(source['name']) == 'king' and norm(card['n']) != 'king':
            continue
        # A human Shimeji is not a Titan form.
        if source['kind'] == 'shime' and 'titan' in card['n'].lower():
            continue
        value = score_name(card['n'], source['name'])
        if alias and (norm(source['name']) == norm(alias) or score_name(alias, source['name']) >= 860):
            value = max(value, 940)
        if value >= 740:
            ranked.append((value, -index, source))
    if not ranked and card['u'] in UNIVERSES:
        queries = []
        for query in (card['n'], alias or '', significant(card['n'])[-1] if significant(card['n']) else ''):
            query = (query or '').strip()
            if len(query) >= 4 and query.lower() not in {item.lower() for item in queries}:
                queries.append(query)
        for query in queries:
            for source in search_sprite_database(query, card['u']):
                if source.get('file') in BLOCKED_FILES or source.get('game') in BLOCKED_GAMES:
                    continue
                value = score_name(card['n'], source['name'])
                if alias:
                    value = max(value, score_name(alias, source['name']))
                if value >= 800 or norm(source['name']) == norm(card['n']) or (alias and norm(source['name']) == norm(alias)):
                    pool.append(source)
                    ranked.append((value, 0, source))
            if ranked:
                break
    ranked.sort(key=lambda item: (item[0], item[1]), reverse=True)
    unique = []
    seen = set()
    for _value, _index, source in ranked:
        key = (source['kind'], source.get('file'), source.get('folder'), source['name'])
        if key in seen:
            continue
        seen.add(key)
        unique.append(source)
    return unique[:6]


def pack(animations, credits):
    meta_path = ROOT / 'assets/sprites.json'
    meta = json.loads(meta_path.read_text(encoding='utf-8'))
    frames = {key: value for key, value in meta['frames'].items()
              if not key.startswith(('cd_', 'fa_'))}
    anims = meta.get('pokemonAnimations') or {}
    owners = meta.get('pokemonAnimationFor') or {}
    for key in [key for key in owners if key.startswith('cd_')]:
        species = owners.pop(key)
        if str(species).startswith('cd_'):
            anims.pop(species, None)
    base_rows = max(y for _x, y in frames.values()) // 16 + 1
    packed = []
    animation_meta = {}
    for card, actions in animations.items():
        species = 'cd_' + card
        animation_meta[species] = {}
        for state, directions in actions.items():
            animation_meta[species][state] = {}
            for direction, data in directions.items():
                keys = []
                for index, image in enumerate(data['images']):
                    key = f'fa_{card}_{state}_{direction}_{index}'
                    packed.append((key, to_tile(image)))
                    keys.append(key)
                animation_meta[species][state][direction] = {
                    'frames': keys, 'durations': [data['duration']] * len(keys)}
        owners[species] = species
        frames[species] = None  # filled after coordinates exist
    width = max(1024, Image.open(ROOT / 'assets/sprites.png').width)
    columns = width // 16
    old = Image.open(ROOT / 'assets/sprites.png').convert('RGBA')
    height = (base_rows + (len(packed) + columns - 1) // columns) * 16
    atlas = Image.new('RGBA', (width, height))
    atlas.alpha_composite(old.crop((0, 0, min(old.width, width), min(old.height, base_rows * 16))))
    for index, (key, tile) in enumerate(packed):
        x = (index % columns) * 16
        y = (base_rows + index // columns) * 16
        atlas.alpha_composite(tile, (x, y))
        frames[key] = [x, y]
    for card in animations:
        species = 'cd_' + card
        frames[species] = frames[animation_meta[species]['idle']['down']['frames'][0]]
    anims.update(animation_meta)
    meta['frames'] = frames
    meta['width'] = width
    meta['pokemonAnimations'] = anims
    meta['pokemonAnimationFor'] = owners
    atlas.save(ROOT / 'assets/sprites.png', optimize=True)
    encoded = json.dumps(meta, separators=(',', ':'))
    meta_path.write_text(encoded, encoding='utf-8')
    (ROOT / 'assets/sprites.js').write_text('window.AVSprites = ' + encoded + ';\n', encoding='utf-8')
    (ROOT / 'assets/franchise-credits.json').write_text(json.dumps(credits, indent=2) + '\n', encoding='utf-8')
    print(f'Packed {len(packed)} frames for {len(animations)} fighters; atlas {atlas.width}x{atlas.height}')


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--plan', action='store_true', help='print matches without downloading sheets')
    args = parser.parse_args()
    cards = roster()
    print('Indexing sprite databases...')
    pools = sprite_database_sources()
    one_piece = one_piece_catalog()
    digimon = digimon_catalog()
    for name in one_piece:
        pools['One Piece'].insert(0, {'kind': 'op', 'name': name})
    for name, folder in digimon.items():
        pools['Digimon'].insert(0, {'kind': 'digimon', 'name': name, 'folder': folder})
    pools['7ds'] = illust_catalog()
    pools['Attack On Titan'] = shime_catalog()
    for entry in mugen_catalog():
        pools[entry['u']].append(entry)
    for name, spec in WIKI_SPRITES.items():
        pools['Digimon'].insert(0, {'kind': 'wiki', 'name': name, 'spec': spec})
    # Omnimon is on Sprite Database under that English name; the repo calls the line Omegamon and omits it.
    matched = {}
    for card in cards:
        options = candidates_for(card, pools[card['u']])
        if options:
            matched[card['n']] = (card, options)
    print(f'Matched {len(matched)} / {len(cards)}')
    missing = [card for card in cards if card['n'] not in matched]
    for card in missing:
        print(f'  missing {card["u"]}: {card["n"]}')
    if args.plan:
        for name, (card, options) in sorted(matched.items(), key=lambda item: (item[1][0]['u'], item[0])):
            source = options[0]
            print(f'{card["u"]:12} {name:32} <- {source["kind"]:8} {source["name"]}')
        return

    def attempt(card_name, source):
        if source['kind'] == 'op':
            best = choose_variant(card_name, one_piece[source['name']])
            ordered = [best] + [option for option in one_piece[source['name']] if option is not best]
            last = 'no idle frames'
            for option in ordered[:8]:
                try:
                    actions, credit = load_one_piece(option, card_name)
                except Exception as exc:
                    last = str(exc)
                    continue
                if 'idle' in actions:
                    return actions, credit
            raise RuntimeError(last)
        if source['kind'] == 'digimon':
            return load_digimon(source['folder'], card_name)
        if source['kind'] == 'illust':
            return load_illust(source, card_name)
        if source['kind'] == 'shime':
            return load_shime(source, card_name)
        if source['kind'] == 'mugen':
            return load_mugen(source, card_name)
        if source['kind'] == 'wiki':
            return load_wiki(source['spec'], card_name)
        return load_sheet(source, card_name)

    animations = {}
    credits = {}
    for name, (card, options) in sorted(matched.items()):
        loaded = None
        for source in options:
            try:
                actions, credit = attempt(name, source)
            except Exception as exc:
                print(f'  retry {name} via {source["name"]}: {exc}')
                continue
            if 'idle' not in actions:
                print(f'  retry {name} via {source["name"]}: no idle frames')
                continue
            loaded = (actions, credit, source)
            break
        if not loaded:
            print(f'  failed {name}')
            continue
        actions, credit, source = loaded
        animations[name] = actions
        credit['universe'] = card['u']
        credits[name] = credit
        print(f'  {card["u"]:12} {name} ({source["kind"]})')
    if not animations:
        raise SystemExit('No sprites packed')
    pack(animations, credits)
    still = [card['n'] for card in cards if card['n'] not in animations]
    print(f'Without a dedicated sprite ({len(still)}): {", ".join(still)}')


if __name__ == '__main__':
    main()
