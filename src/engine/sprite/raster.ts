import type { Grid, PaintSlot } from "./types.ts";

/** Palette as #rrggbb per paint slot. */
export type Palette = Readonly<Record<PaintSlot, string>>;

const parse = (hex: string): [number, number, number] => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

/** Rasterizes a grid at an integer scale into RGBA bytes (row-major). */
export function rasterize(grid: Grid, palette: Palette, scale = 1): { width: number; height: number; data: Uint8ClampedArray } {
  const h = grid.length;
  const w = grid[0]?.length ?? 0;
  const width = w * scale;
  const height = h * scale;
  const data = new Uint8ClampedArray(width * height * 4);
  const cache = new Map<string, [number, number, number]>();
  for (let y = 0; y < h; y++) {
    const row = grid[y] ?? "";
    for (let x = 0; x < w; x++) {
      const c = row[x];
      if (c === undefined || c === ".") continue;
      let rgb = cache.get(c);
      if (!rgb) {
        const hex = palette[c as PaintSlot];
        if (!hex) throw new Error(`Palette has no colour for slot "${c}"`);
        rgb = parse(hex);
        cache.set(c, rgb);
      }
      for (let sy = 0; sy < scale; sy++) {
        let i = ((y * scale + sy) * width + x * scale) * 4;
        for (let sx = 0; sx < scale; sx++, i += 4) {
          data[i] = rgb[0];
          data[i + 1] = rgb[1];
          data[i + 2] = rgb[2];
          data[i + 3] = 255;
        }
      }
    }
  }
  return { width, height, data };
}
