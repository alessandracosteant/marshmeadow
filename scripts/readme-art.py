"""
Lays out the cast sheet for the README: each featured pet (drawn by
scripts/readme-art.ts) on a shared baseline, with a small label set in Jost
(SIL Open Font License, https://fonts.google.com/specimen/Jost; the font is
not stored in the repository).

Usage: python scripts/readme-art.py <Jost.ttf>
Needs Pillow. Writes docs/media/cast.png.
"""
import json
import sys

from PIL import Image, ImageDraw, ImageFont

jost = sys.argv[1]


def font(size: int, weight: int) -> ImageFont.FreeTypeFont:
    f = ImageFont.truetype(jost, size)
    f.set_variation_by_axes([weight])
    return f


def tracked(draw: ImageDraw.ImageDraw, cx: int, y: int, text: str, fnt, fill, tracking: float) -> None:
    """Centred text with extra letter spacing (tracking, in em)."""
    gap = fnt.size * tracking
    widths = [draw.textlength(c, font=fnt) for c in text]
    total = sum(widths) + gap * (len(text) - 1)
    x = cx - total / 2
    for c, w in zip(text, widths):
        draw.text((x, y), c, font=fnt, fill=fill)
        x += w + gap


PAPER = (252, 248, 250)
INK = (78, 52, 76)
MUTED = (150, 126, 146)
SHADOW = (238, 224, 232)

pets = json.load(open("preview/art/featured.json"))
col, pad_x, top, baseline, H = 300, 50, 50, 250, 380
W = pad_x * 2 + col * len(pets)
sheet = Image.new("RGB", (W, H), PAPER)
d = ImageDraw.Draw(sheet)
name_f = font(26, 500)
note_f = font(24, 400)
for i, pet in enumerate(pets):
    cx = pad_x + col * i + col // 2
    sprite = Image.open(f"preview/art/pet-{pet['id']}.png").convert("RGBA")
    sprite = sprite.crop(sprite.getbbox())
    d.ellipse((cx - 70, baseline - 8, cx + 70, baseline + 8), fill=SHADOW)
    sheet.paste(sprite, (cx - sprite.width // 2, baseline - sprite.height + 4), sprite)
    tracked(d, cx, baseline + 42, pet["label"].upper(), name_f, INK, 0.14)
    w = d.textlength(pet["blurb"], font=note_f)
    d.text((cx - w / 2, baseline + 84), pet["blurb"], font=note_f, fill=MUTED)
sheet.save("docs/media/cast.png", optimize=True)
print("docs/media/cast.png", sheet.size)
