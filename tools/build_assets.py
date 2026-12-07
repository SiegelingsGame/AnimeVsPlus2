#!/usr/bin/env python3
"""Build the game's sprite atlas from the Pixel Art Atlas dataset (CC0).

Dataset: https://huggingface.co/datasets/Angais/pixel-art-atlas-1.4m
  1. Download pixel-art-16x16-1.4m.zip from the dataset and extract it to a folder.
  2. python3 tools/build_assets.py <extracted-folder>            -> writes assets/sprites.png + assets/sprites.json
     python3 tools/build_assets.py <extracted-folder> --sheet K  -> contact sheet of 24 candidates for keys matching K
     python3 tools/build_assets.py <extracted-folder> --append   -> add manifest keys missing from the current atlas
       (keeps every existing frame, including the Pokemon and franchise sheets added by other build scripts)
Requires numpy and pillow.
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CELL = 16

def load(src):
    tokens = np.load(os.path.join(src, 'tokens.npy'), mmap_mode='r', allow_pickle=False)
    palette = np.load(os.path.join(src, 'palette.npy'), allow_pickle=False)
    with open(os.path.join(src, 'objects.json'), encoding='utf-8') as f:
        objects = json.load(f)
    index = {}
    for i, s in enumerate(objects):
        index.setdefault(s, []).append(i)
    return tokens, palette, index

def rgba(tokens, palette, i):
    px = np.asarray(tokens[i]).reshape(16, 16)
    rgb = palette[px].astype('uint8')
    a = ((px != 0).astype('uint8') * 255)[..., None]
    return Image.fromarray(np.concatenate([rgb, a], axis=2), 'RGBA')

def main():
    src = sys.argv[1]
    with open(os.path.join(ROOT, 'tools', 'asset_manifest.json'), encoding='utf-8') as f:
        manifest = {k: v for k, v in json.load(f).items() if not k.startswith('_')}
    tokens, palette, index = load(src)
    if '--sheet' in sys.argv:
        pat = sys.argv[sys.argv.index('--sheet') + 1]
        keys = [k for k in manifest if pat in k]
        n = 24; scale = 4
        sheet = Image.new('RGBA', (220 + n * (CELL * scale + 4), len(keys) * (CELL * scale + 6)), (40, 40, 60, 255))
        d = ImageDraw.Draw(sheet)
        for r, k in enumerate(keys):
            subj = manifest[k][0]
            ids = index.get(subj, [])
            y = r * (CELL * scale + 6)
            d.text((4, y + 24), f'{k[:22]}\n{subj[:24]} ({len(ids)})', fill=(255, 255, 255, 255))
            for c, i in enumerate(ids[:n]):
                im = rgba(tokens, palette, i).resize((CELL * scale, CELL * scale), Image.NEAREST)
                x = 220 + c * (CELL * scale + 4)
                sheet.alpha_composite(im, (x, y))
                d.text((x + 1, y), str(c), fill=(255, 255, 0, 255))
        out = os.path.join(os.getcwd(), f'sheet_{pat or "all"}.png')
        sheet.save(out); print(out); return
    if '--append' in sys.argv:
        return append(manifest, tokens, palette, index)
    keys = list(manifest)
    cols = 16
    rows = (len(keys) + cols - 1) // cols
    atlas = Image.new('RGBA', (cols * CELL, rows * CELL), (0, 0, 0, 0))
    frames = {}
    missing = []
    for n, k in enumerate(keys):
        subj, pick = manifest[k]
        ids = index.get(subj, [])
        if not ids:
            missing.append(k); continue
        i = ids[min(pick, len(ids) - 1)]
        x, y = (n % cols) * CELL, (n // cols) * CELL
        atlas.alpha_composite(rgba(tokens, palette, i), (x, y))
        frames[k] = [x, y]
    os.makedirs(os.path.join(ROOT, 'assets'), exist_ok=True)
    atlas.save(os.path.join(ROOT, 'assets', 'sprites.png'), optimize=True)
    meta = {'cell': CELL, 'source': 'https://huggingface.co/datasets/Angais/pixel-art-atlas-1.4m', 'license': 'CC0-1.0', 'frames': frames}
    with open(os.path.join(ROOT, 'assets', 'sprites.json'), 'w', encoding='utf-8') as f:
        json.dump(meta, f, separators=(',', ':'))
    # Also emit a JS file so the game works from file:// without fetch().
    with open(os.path.join(ROOT, 'assets', 'sprites.js'), 'w', encoding='utf-8') as f:
        f.write('window.AVSprites = ' + json.dumps(meta, separators=(',', ':')) + ';\n')
    print(f'{len(frames)} sprites packed; missing: {missing}')

def write_meta(meta):
    with open(os.path.join(ROOT, 'assets', 'sprites.json'), 'w', encoding='utf-8') as f:
        json.dump(meta, f, separators=(',', ':'))
    with open(os.path.join(ROOT, 'assets', 'sprites.js'), 'w', encoding='utf-8') as f:
        f.write('window.AVSprites = ' + json.dumps(meta, separators=(',', ':')) + ';\n')

def append(manifest, tokens, palette, index):
    """Pack manifest keys that the atlas does not have yet into new rows at the bottom of assets/sprites.png."""
    with open(os.path.join(ROOT, 'assets', 'sprites.json'), encoding='utf-8') as f:
        meta = json.load(f)
    frames = meta['frames']
    todo = [k for k in manifest if k not in frames]
    old = Image.open(os.path.join(ROOT, 'assets', 'sprites.png')).convert('RGBA')
    cols = old.width // CELL
    rows = (len(todo) + cols - 1) // cols
    atlas = Image.new('RGBA', (old.width, old.height + rows * CELL), (0, 0, 0, 0))
    atlas.alpha_composite(old, (0, 0))
    missing = []
    for n, k in enumerate(todo):
        subj, pick = manifest[k]
        ids = index.get(subj, [])
        if not ids:
            missing.append(k); continue
        x, y = (n % cols) * CELL, old.height + (n // cols) * CELL
        atlas.alpha_composite(rgba(tokens, palette, ids[min(pick, len(ids) - 1)]), (x, y))
        frames[k] = [x, y]
    atlas.save(os.path.join(ROOT, 'assets', 'sprites.png'), optimize=True)
    write_meta(meta)
    print(f'{len(todo) - len(missing)} sprites appended; missing: {missing}')

if __name__ == '__main__':
    main()
