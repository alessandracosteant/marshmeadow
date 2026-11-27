"""
Adds the lettering to the README art made by scripts/readme-art.ts.

Fonts (SIL Open Font License, not stored in the repository):
  Dancing Script  https://fonts.google.com/specimen/Dancing+Script
  Quicksand       https://fonts.google.com/specimen/Quicksand

Usage: python scripts/readme-art.py <DancingScript.ttf> <Quicksand.ttf>
Needs Pillow. Writes docs/media/banner.png and docs/media/cast.png.
"""
import json
import sys

from PIL import Image, ImageDraw, ImageFilter, ImageFont

script_path, sans_path = sys.argv[1], sys.argv[2]


def font(path: str, size: int, weight: int) -> ImageFont.FreeTypeFont:
    f = ImageFont.truetype(path, size)
    f.set_variation_by_axes([weight])
    return f


PLUM = (112, 52, 104)
ROSE = (236, 120, 170)
CREAM = (255, 251, 253)


def glow_text(img: Image.Image, xy, text, fnt, fill, glow, radius=10, stroke=0, stroke_fill=None, anchor="mm"):
    """Soft halo behind the text, so it reads on any part of the scene."""
    # Start from the glow colour at zero opacity: blurring then only spreads
    # alpha, with no dark fringe from transparent black.
    layer = Image.new("RGBA", img.size, glow + (0,))
    ImageDraw.Draw(layer).text(xy, text, font=fnt, fill=glow + (235,), anchor=anchor, stroke_width=radius // 2, stroke_fill=glow + (235,))
    layer = layer.filter(ImageFilter.GaussianBlur(radius))
    img.alpha_composite(layer)
    ImageDraw.Draw(img).text(xy, text, font=fnt, fill=fill, anchor=anchor, stroke_width=stroke, stroke_fill=stroke_fill)


# --- banner ---------------------------------------------------------------
bg = Image.open("preview/art/banner-bg.png").convert("RGBA")
W, H = bg.size
glow_text(bg, (W // 2, int(H * 0.25)), "Marshmeadow Pets", font(script_path, 150, 700), PLUM, CREAM, radius=18, stroke=3, stroke_fill=CREAM)
glow_text(bg, (W // 2, int(H * 0.25) + 108), "original pastel pixel pets that live in your editor", font(sans_path, 40, 600), PLUM, CREAM, radius=12)
bg.convert("RGB").save("docs/media/banner.png", optimize=True)

# --- cast -----------------------------------------------------------------
pets = json.load(open("preview/art/featured.json"))
card_w, card_h, gap, pad = 320, 400, 28, 40
CW = pad * 2 + len(pets) * card_w + (len(pets) - 1) * gap
cast = Image.new("RGBA", (CW, card_h + pad * 2), (253, 240, 246, 255))
d = ImageDraw.Draw(cast)
title_f = font(script_path, 56, 700)
blurb_f = font(sans_path, 26, 600)
tints = [(255, 228, 238), (222, 247, 236), (255, 246, 214), (250, 240, 232), (255, 232, 240)]
for i, pet in enumerate(pets):
    x0 = pad + i * (card_w + gap)
    y0 = pad
    d.rounded_rectangle((x0, y0, x0 + card_w, y0 + card_h), radius=36, fill=tints[i % len(tints)] + (255,), outline=(240, 196, 216, 255), width=4)
    sprite = Image.open(f"preview/art/pet-{pet['id']}.png").convert("RGBA")
    bbox = sprite.getbbox()
    if bbox:
        sprite = sprite.crop(bbox)
    sx = x0 + (card_w - sprite.width) // 2
    sy = y0 + 40 + (190 - sprite.height)
    cast.alpha_composite(sprite, (sx, max(y0 + 20, sy)))
    d.text((x0 + card_w // 2, y0 + 290), pet["label"], font=title_f, fill=PLUM, anchor="mm")
    d.text((x0 + card_w // 2, y0 + 350), pet["blurb"], font=blurb_f, fill=(150, 90, 140), anchor="mm")
cast.convert("RGB").save("docs/media/cast.png", optimize=True)
print("docs/media/banner.png", bg.size, "docs/media/cast.png", cast.size)
