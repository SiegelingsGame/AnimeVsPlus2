#!/usr/bin/env python3
"""Pack pixelfx effect sprite sheets into the game's effect assets.

pixelfx (MIT, https://github.com/patch-gg/pixelfx, by Patch and Hugo Duprez) draws pixel-art effects in code and
exports each one as a transparent PNG sprite sheet plus Aseprite-style JSON. This script turns those exports into
compact game assets:

  1. Export the effects listed in FX_IDS with pixelfx (Node 18+), from a checkout of the pixelfx repo:
       node <pixelfx>/tools/render.mjs <ids...> --sheet --no-actor --out <raw-dir>
     (`python3 tools/build_fx.py --list` prints the ids.)
  2. python3 tools/build_fx.py <raw-dir>

For every effect this trims the frames to the visible area, drops empty lead-in/tail frames, cuts the frame rate
(30 -> 10 fps), quantizes to an 8-bit palette, finds the impact frame (the brightest/fullest one) and writes:
  assets/fx/<category>-<name>.png   one sheet per effect (frame grid)
  js/fx_data.js                     window.AVFX = { '<category>/<name>': {img, fw, fh, cols, n, fps, loop, px, py, hit} }
px/py is the pivot (the ground/contact point) inside a trimmed frame, hit is the impact frame index.
Godot: the same PNGs + AVFX metadata import as SpriteFrames (fps, loop) with the pivot as the sprite offset.
Requires Pillow.
"""
import glob, json, os, sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT, 'assets', 'fx')

# Effects used by the game (see FX in js/data.js for what plays when).
FX_IDS = """
impacts/blunt-hit impacts/bullet-impact impacts/crit-hit impacts/hit-spark impacts/parry impacts/shield-block
projectiles/bullet-tracer projectiles/muzzle-pistol projectiles/muzzle-smg projectiles/arrow projectiles/plasma-shot projectiles/magic-missile
fire/fireball fire/flame-pillar fire/fire-breath fire/meteor
explosions/small-explosion explosions/implosion explosions/plasma-explosion explosions/cartoon-pow
ice/ice-lance ice/ice-shatter ice/frost-nova water/water-orb water/splash water/wave-crash
nature/earth-spike nature/quake nature/tornado nature/poison-cloud nature/toxic-puddle nature/thorns
lightning/zap-hit lightning/lightning-strike lightning/charge-up arcane/mana-burst arcane/time-stop
shadow/shadow-tendrils shadow/dark-explosion shadow/life-steal shadow/black-hole shadow/curse shadow/necro-skulls
holy/smite holy/holy-pillar holy/heal holy/divine-shield holy/blessing moves/ground-pound
melee/sword-slash melee/double-slash melee/spin-slash melee/claw-swipe scifi/force-field spawn/summon-rise spawn/soul-rise
status/burning status/poisoned status/frozen status/stunned status/sleep
status/bleeding status/charmed status/confused status/cursed status/haste status/petrified status/rage status/slowed
""".split()

STEP = 3          # keep every 3rd frame (30 -> 10 fps)
MAX_FRAMES = 18   # cap one-shots (the tail is a fade-out)
MAX_LOOP = 16     # cap loops
MAX_W = 2048


def load(raw, fid):
    cat, name = fid.split('/')
    base = os.path.join(raw, cat, name, name)
    meta = json.load(open(base + '.json'))
    sheet = Image.open(base + '.png').convert('RGBA')
    frames = [sheet.crop((f['frame']['x'], f['frame']['y'], f['frame']['x'] + f['frame']['w'], f['frame']['y'] + f['frame']['h'])) for f in meta['frames']]
    return frames, meta['meta']['pixelfx']


def energy(im):
    """How much is going on in a frame: alpha weighted by brightness."""
    a = im.getchannel('A').point(lambda v: 1 if v > 8 else 0)
    lum = im.convert('L')
    return sum(l for l, m in zip(lum.tobytes(), a.tobytes()) if m)


def main():
    if '--list' in sys.argv:
        print(' '.join(FX_IDS)); return
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    raw = sys.argv[1]
    os.makedirs(OUT_DIR, exist_ok=True)
    for f in glob.glob(os.path.join(OUT_DIR, '*.png')):
        os.remove(f)
    data, total = {}, 0
    for fid in FX_IDS:
        frames, px = load(raw, fid)
        loop = bool(px.get('loop'))
        # drop empty lead-in and tail frames (moves have a wind-up with no effect yet)
        alive = [i for i, im in enumerate(frames) if im.getchannel('A').getbbox()]
        if not alive:
            print('skip (empty)', fid); continue
        if not loop:
            frames = frames[alive[0]:alive[-1] + 1]
        frames = frames[::STEP]
        if len(frames) > (MAX_LOOP if loop else MAX_FRAMES):
            frames = frames[:MAX_LOOP if loop else MAX_FRAMES]
        # trim every frame to the union of visible pixels
        box = None
        for im in frames:
            b = im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()
            if b: box = b if box is None else (min(box[0], b[0]), min(box[1], b[1]), max(box[2], b[2]), max(box[3], b[3]))
        x0, y0, x1, y1 = box
        fw, fh = x1 - x0, y1 - y0
        frames = [im.crop(box) for im in frames]
        en = [energy(im) for im in frames]
        hit = max(range(len(frames)), key=lambda i: en[i]) if not loop else 0
        cols = max(1, min(len(frames), MAX_W // fw))
        rows = (len(frames) + cols - 1) // cols
        sheet = Image.new('RGBA', (cols * fw, rows * fh), (0, 0, 0, 0))
        for i, im in enumerate(frames):
            sheet.paste(im, ((i % cols) * fw, (i // cols) * fh))
        fname = fid.replace('/', '-') + '.png'
        path = os.path.join(OUT_DIR, fname)
        # 8-bit palette PNG with transparency: pixel art keeps its look at a fraction of the size
        sheet.quantize(colors=96, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(path, optimize=True)
        total += os.path.getsize(path)
        pv = px.get('pivot', [fw // 2, fh])
        data[fid] = {'img': 'assets/fx/' + fname, 'fw': fw, 'fh': fh, 'cols': cols, 'n': len(frames), 'fps': round(px.get('fps', 30) / STEP),
                     'loop': loop, 'px': pv[0] - x0, 'py': pv[1] - y0, 'hit': hit}
        print(f"{fid:32s} {len(frames):3d} frames {fw}x{fh}  {os.path.getsize(path)//1024} KB")
    js = os.path.join(ROOT, 'js', 'fx_data.js')
    with open(js, 'w') as f:
        f.write('/* Generated by tools/build_fx.py from pixelfx exports (MIT, github.com/patch-gg/pixelfx). Do not edit by hand. */\n')
        f.write('(typeof window !== "undefined" ? window : globalThis).AVFX = ' + json.dumps(data, separators=(',', ':')) + ';\n')
    print(f"{len(data)} effects, {total // 1024} KB -> assets/fx/, js/fx_data.js")


if __name__ == '__main__':
    main()
