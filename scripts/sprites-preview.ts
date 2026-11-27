/**
 * Renders a PNG gallery of the pony: every variant x two palettes x every
 * animation frame, at 1x and 4x, for both outline style directions; plus a
 * palette sheet (idle frame, all six palettes) per style.
 * Output: preview/ (gitignored).
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { composeAll } from "../src/engine/sprite/compose.ts";
import { type Palette, rasterize } from "../src/engine/sprite/raster.ts";
import { PONY_VARIANTS, ponySprite } from "../src/engine/pets/pony.ts";
import { PONY_PALETTES, type OutlineStyle, type PonyPaletteName, petPalette } from "../src/engine/pets/palettes.ts";
import { validateSprite } from "../src/engine/sprite/validate.ts";
import { encodePng } from "../src/tools/png.ts";

const OUT = "preview";
const PALETTES: PonyPaletteName[] = (process.argv[2]?.split(",") as PonyPaletteName[] | undefined) ?? ["strawberry", "mint"];
const BG = [0xfb, 0xf3, 0xf8];
const GAP = 2;

mkdirSync(OUT, { recursive: true });

function sheet(style: OutlineStyle, scale: number): { w: number; h: number; data: Uint8ClampedArray } {
  const rows: { pal: Palette; frames: string[][] }[] = [];
  for (const variant of PONY_VARIANTS) {
    const def = ponySprite(variant);
    const errors = validateSprite(def);
    if (errors.length) throw new Error(errors.join("\n"));
    const all = composeAll(def);
    for (const name of PALETTES) {
      const { body, accent } = PONY_PALETTES[name];
      rows.push({ pal: petPalette(body, accent, style), frames: Object.values(all).flat().map((f) => [...f.grid]) });
    }
  }
  const cell = 24 * scale + GAP * scale;
  const cols = Math.max(...rows.map((r) => r.frames.length));
  const w = cols * cell + GAP * scale;
  const h = rows.length * cell + GAP * scale;
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) data.set([BG[0] ?? 0, BG[1] ?? 0, BG[2] ?? 0, 255], i * 4);
  rows.forEach((row, ry) => {
    row.frames.forEach((grid, cx) => {
      const img = rasterize(grid, row.pal, scale);
      const ox = GAP * scale + cx * cell;
      const oy = GAP * scale + ry * cell;
      for (let y = 0; y < img.height; y++)
        for (let x = 0; x < img.width; x++) {
          const s = (y * img.width + x) * 4;
          if (img.data[s + 3] === 0) continue;
          data.set(img.data.subarray(s, s + 4), ((oy + y) * w + ox + x) * 4);
        }
    });
  });
  return { w, h, data };
}

for (const style of ["soft", "ink"] as const) {
  for (const scale of [1, 4]) {
    const { w, h, data } = sheet(style, scale);
    const file = `${OUT}/pony-${style}-${scale}x.png`;
    writeFileSync(file, encodePng(w, h, data));
    console.log(`${file} ${w}x${h}`);
  }
}

// Palette sheet: one row per variant, one column per palette, idle frame 0, 4x.
for (const style of ["soft", "ink"] as const) {
  const scale = 4;
  const names = Object.keys(PONY_PALETTES) as PonyPaletteName[];
  const cell = (24 + GAP) * scale;
  const w = names.length * cell + GAP * scale;
  const h = PONY_VARIANTS.length * cell + GAP * scale;
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) data.set([BG[0] ?? 0, BG[1] ?? 0, BG[2] ?? 0, 255], i * 4);
  PONY_VARIANTS.forEach((variant, ry) => {
    const grid = composeAll(ponySprite(variant))["idle"]?.[0]?.grid ?? [];
    names.forEach((name, cx) => {
      const { body, accent } = PONY_PALETTES[name];
      const img = rasterize(grid, petPalette(body, accent, style), scale);
      for (let y = 0; y < img.height; y++)
        for (let x = 0; x < img.width; x++) {
          const s = (y * img.width + x) * 4;
          if (img.data[s + 3] === 0) continue;
          data.set(img.data.subarray(s, s + 4), ((GAP * scale + ry * cell + y) * w + GAP * scale + cx * cell + x) * 4);
        }
    });
  });
  const file = `${OUT}/pony-palettes-${style}-4x.png`;
  writeFileSync(file, encodePng(w, h, data));
  console.log(`${file} ${w}x${h}`);
}
