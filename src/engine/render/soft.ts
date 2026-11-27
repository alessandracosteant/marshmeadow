/**
 * Software renderer for the display list: composites the background and the
 * draw items into an RGBA image at an integer scale. Used for the demo GIF
 * and for tests; the webview draws the same list on a canvas.
 */
import type { Image } from "../env/meadow.ts";
import type { DrawItem } from "../scene.ts";

/** 4×4 Bayer matrix: alpha becomes an ordered dither, so no new colours appear. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

const rgbCache = new Map<string, [number, number, number]>();
const toRgb = (hex: string): [number, number, number] => {
  let v = rgbCache.get(hex);
  if (!v) {
    const n = parseInt(hex.slice(1), 16);
    v = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    rgbCache.set(hex, v);
  }
  return v;
};

export function renderSoftware(bg: Image, items: readonly DrawItem[], scale: number): Image {
  const width = bg.width * scale;
  const height = bg.height * scale;
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const s = ((Math.floor(y / scale) * bg.width + Math.floor(x / scale)) * 4);
      data.set(bg.data.subarray(s, s + 4), (y * width + x) * 4);
    }
  for (const it of items) {
    const ox = Math.round(it.x * scale);
    const oy = Math.round(it.y * scale);
    it.grid.forEach((row, gy) => {
      for (let gx = 0; gx < row.length; gx++) {
        const ch = row[gx];
        if (ch === undefined || ch === ".") continue;
        const hex = it.palette[ch as keyof typeof it.palette];
        if (!hex) continue;
        const c = toRgb(hex);
        for (let sy = 0; sy < scale; sy++)
          for (let sx = 0; sx < scale; sx++) {
            const px = ox + gx * scale + sx;
            const py = oy + gy * scale + sy;
            if (px < 0 || py < 0 || px >= width || py >= height) continue;
            if (it.alpha < 1 && it.alpha <= (BAYER[(py % 4) * 4 + (px % 4)] ?? 0)) continue;
            data.set([c[0], c[1], c[2], 255], (py * width + px) * 4);
          }
      }
    });
  }
  return { width, height, data };
}
