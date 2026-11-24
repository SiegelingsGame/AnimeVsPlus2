"""Render the simple HUD star favicon to PNG and ICO fallbacks."""

from pathlib import Path

from PIL import Image, ImageDraw


ROOT = Path(__file__).resolve().parents[1]
SCALE = 8
SIZE = 64 * SCALE


def point(x, y):
    return (round(x * SCALE), round(y * SCALE))


def star(cx, cy, outer, inner):
    return [
        point(cx, cy - outer), point(cx + inner, cy - inner),
        point(cx + outer, cy), point(cx + inner, cy + inner),
        point(cx, cy + outer), point(cx - inner, cy + inner),
        point(cx - outer, cy), point(cx - inner, cy - inner),
    ]


im = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
draw = ImageDraw.Draw(im)
draw.rounded_rectangle((point(2, 2), point(62, 62)), radius=14 * SCALE, fill="#2a0f4a")

# The magenta-to-violet panel echoes the menu band.
panel = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
pd = ImageDraw.Draw(panel)
for y in range(5 * SCALE, 59 * SCALE):
    t = (y - 5 * SCALE) / (54 * SCALE)
    color = (round(255 * (1 - t) + 113 * t), round(61 * (1 - t) + 57 * t), round(158 * (1 - t) + 220 * t), 255)
    pd.line((5 * SCALE, y, 59 * SCALE, y), fill=color)
mask = Image.new("L", (SIZE, SIZE))
ImageDraw.Draw(mask).rounded_rectangle((point(5, 5), point(59, 59)), radius=11 * SCALE, fill=255)
im.paste(panel, (0, 0), mask)
draw = ImageDraw.Draw(im)
draw.polygon(star(32, 34, 24, 5.8), fill="#2a0f4a")
draw.polygon(star(32, 32, 24, 5.8), fill="#ffe768")
draw.polygon(star(32, 32, 9, 2.6), fill="#fffdf0")

png = im.resize((32, 32), Image.Resampling.LANCZOS)
png.save(ROOT / "favicon-32.png", optimize=True)
im.save(ROOT / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])
