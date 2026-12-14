"""Add recoloured rows to the portal campaigns' 16x16 ground sheet (assets/campaign-tiles.png).

The sheet has 12 tiles a row, one row per campaign look, in the slot order the maps use:
GROUND, ROAD, PLAZA/FLOOR, CLIFF/WALL, WATER, BRIDGE (two variants each).
A new look reuses the shading of an existing row's tile and maps its brightness onto a new
four-step colour ramp, so the pixel texture stays consistent with the hand-made rows.
Rows 0-9 are never changed. Run: python3 tools/build_campaign_rows.py
Godot: import the same sheet; the row offsets are the `artRows` table in js/anime_journeys.js.
"""
from pathlib import Path
from PIL import Image

SHEET = Path(__file__).resolve().parent.parent / 'assets' / 'campaign-tiles.png'
T, COLS, BASE_ROWS = 16, 12, 10
# Source rows by look (see artRows): 0 city, 1 wood, 2 field, 3 hell, 4 alien, 5 sky, 7 dunes, 8 menos, 9 palace.
# Each new row: (look, [(source_row, source_slot, ramp dark -> light) for slots 0..5]).
NEW_ROWS = [
    ('sea', [   # Going Merry deck on the open sea
        (7, 0, ['#c9a86f', '#dcc08a', '#ead3a0', '#f6e6bd']),      # sand
        (1, 5, ['#9a6c3e', '#b4854f', '#c99c62', '#dcb57a']),      # deck walkway planks
        (1, 2, ['#7d5232', '#93643d', '#a97748', '#be8a56']),      # deck boards
        (1, 5, ['#3c2219', '#4f2e22', '#62392a', '#744633']),      # hull rail
        (2, 4, ['#16466f', '#1f5d8d', '#2f78a8', '#7fc4e0']),      # open sea
        (1, 5, ['#8a6a44', '#a58257', '#bd9a6a', '#d4b483']),      # gangplank
    ]),
    ('wano', [  # Wano Country
        (2, 0, ['#3f5a39', '#4f6f45', '#628553', '#789c64']),      # moss
        (2, 1, ['#a69476', '#bba98a', '#cdbd9e', '#ddd0b3']),      # gravel path
        (2, 2, ['#a8955a', '#bfab6c', '#d3c07f', '#e4d396']),      # tatami stone
        (3, 3, ['#2b1c22', '#3d2530', '#51303c', '#663d49']),      # dark lacquer wall
        (2, 4, ['#1c2a52', '#26386a', '#334a84', '#7a8fc4']),      # indigo water
        (1, 5, ['#8b241d', '#a93226', '#c44633', '#dd6a4a']),      # vermilion bridge
    ]),
]


def lum(p):
    return 0.299 * p[0] + 0.587 * p[1] + 0.114 * p[2]


def hex_rgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def recolour(tile, ramp):
    ramp = [hex_rgb(c) for c in ramp]
    px = tile.load()
    values = [lum(px[x, y]) for y in range(T) for x in range(T)]
    lo, hi = min(values), max(values)
    out = Image.new('RGBA', (T, T))
    q = out.load()
    for y in range(T):
        for x in range(T):
            t = 0 if hi == lo else (lum(px[x, y]) - lo) / (hi - lo)
            q[x, y] = ramp[min(3, int(t * 4))] + (255,)
    return out


def main():
    src = Image.open(SHEET).convert('RGBA')
    rows = BASE_ROWS + len(NEW_ROWS)
    out = Image.new('RGBA', (COLS * T, rows * T))
    out.paste(src.crop((0, 0, COLS * T, BASE_ROWS * T)), (0, 0))
    for r, (look, slots) in enumerate(NEW_ROWS, start=BASE_ROWS):
        for slot, (row, sslot, ramp) in enumerate(slots):
            for v in range(2):
                col = sslot * 2 + v
                tile = src.crop((col * T, row * T, col * T + T, row * T + T))
                out.paste(recolour(tile, ramp), ((slot * 2 + v) * T, r * T))
        print(f'row {r} ({look}): artRows offset {r * COLS}')
    out.save(SHEET)


if __name__ == '__main__':
    main()
