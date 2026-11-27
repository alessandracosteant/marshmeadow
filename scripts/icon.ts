/**
 * Renders the extension icon (128×128 PNG) from code: the strawberry
 * trotter pony on a pastel tile under a small rainbow. Generated at build
 * time, so the repository stays free of binary art.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { oklchToHex } from "../src/engine/color.ts";
import { PONY_PALETTES, seedPalette } from "../src/engine/pets/palettes.ts";
import { ponySprite } from "../src/engine/pets/pony.ts";
import { rainbow } from "../src/engine/rainbow.ts";
import { compose } from "../src/engine/sprite/compose.ts";
import { rasterize } from "../src/engine/sprite/raster.ts";
import { encodePng } from "../src/tools/png.ts";

const N = 32; // art pixels
const SCALE = 4;
const rgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const art = new Uint8ClampedArray(N * N * 4);
const put = (x: number, y: number, c: [number, number, number]): void => art.set([...c, 255], (y * N + x) * 4);

// Rounded tile with a soft pink-to-lilac gradient.
const top = rgb(oklchToHex({ L: 0.93, C: 0.05, h: 330 }));
const low = rgb(oklchToHex({ L: 0.95, C: 0.04, h: 355 }));
for (let y = 0; y < N; y++)
  for (let x = 0; x < N; x++) {
    const corner = Math.min(x, N - 1 - x) + Math.min(y, N - 1 - y);
    if (corner < 3) continue; // transparent rounded corners
    put(x, y, y < N / 2 ? top : low);
  }
// A small rainbow behind the pony.
const { primary } = rainbow({ radius: 13, width: 2, bands: 6 });
for (let y = 0; y < N; y++)
  for (let x = 0; x < N; x++) {
    const d = Math.hypot(x + 0.5 - 16, y + 0.5 - 24);
    const band = primary.find((b) => d > b.inner && d <= b.outer);
    if (band && art[(y * N + x) * 4 + 3]) put(x, y, rgb(band.hex));
  }
// The pony, centred.
const pony = rasterize(compose(ponySprite("trotter")).grid, seedPalette(PONY_PALETTES.strawberry));
for (let y = 0; y < 24; y++)
  for (let x = 0; x < 24; x++) {
    const s = (y * 24 + x) * 4;
    if (pony.data[s + 3]) art.set(pony.data.subarray(s, s + 4), ((y + 5) * N + x + 4) * 4);
  }

const out = new Uint8ClampedArray(N * SCALE * N * SCALE * 4);
for (let y = 0; y < N * SCALE; y++)
  for (let x = 0; x < N * SCALE; x++) {
    const s = (Math.floor(y / SCALE) * N + Math.floor(x / SCALE)) * 4;
    out.set(art.subarray(s, s + 4), (y * N * SCALE + x) * 4);
  }
mkdirSync("media", { recursive: true });
writeFileSync("media/icon.png", encodePng(N * SCALE, N * SCALE, out));
console.log("media/icon.png 128×128");
