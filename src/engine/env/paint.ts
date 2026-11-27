/** A tiny pixel painter shared by the environments (1 art pixel = 1 px). */
import { type Oklch, hexToRgb, oklchToHex, toNight } from "../color.ts";
import type { Rng } from "../rng.ts";
import type { Image } from "./meadow.ts";

export type Rgb8 = [number, number, number];

export function painter(width: number, height: number, night: boolean) {
  const data = new Uint8ClampedArray(width * height * 4);
  const cache = new Map<string, Rgb8>();
  const raw = (c: Oklch): Rgb8 => {
    const hex = oklchToHex(c);
    let v = cache.get(hex);
    if (!v) {
      const { r, g, b } = hexToRgb(hex);
      v = [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
      cache.set(hex, v);
    }
    return v;
  };
  /** Theme colour: the night version of `c` when it is night. */
  const col = (c: Oklch): Rgb8 => raw(night ? toNight(c) : c);
  const put = (x: number, y: number, c: Rgb8): void => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    data.set([c[0], c[1], c[2], 255], (y * width + x) * 4);
  };
  /** Vertical bands with a checkerboard row between neighbours. */
  const bands = (stops: readonly Oklch[], until: number): void => {
    const n = stops.length;
    for (let y = 0; y < height; y++) {
      const f = Math.min(n - 1, Math.floor((y / Math.max(1, until)) * n));
      const edge = y > 0 && Math.floor(((y - 1) / Math.max(1, until)) * n) !== f && f < n;
      for (let x = 0; x < width; x++) {
        const k = edge && (x + y) % 2 === 0 ? Math.max(0, f - 1) : f;
        put(x, y, col(stops[k] as Oklch));
      }
    }
  };
  const stars = (rng: Rng, count: number, maxY: number, light: Oklch): void => {
    for (let i = 0; i < count; i++) {
      const x = rng.int(0, width - 1);
      const y = rng.int(0, Math.max(0, maxY));
      put(x, y, raw(light));
      if (rng.next() < 0.15)
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ] as const)
          put(x + dx, y + dy, raw({ ...light, L: light.L - 0.25 }));
    }
  };
  const moon = (mx: number, my: number, r: number, crescent: boolean): void => {
    for (let y = -r; y <= r; y++)
      for (let x = -r; x <= r; x++) {
        if (x * x + y * y > r * r - 1) continue;
        if (crescent && (x + 3) ** 2 + (y - 1) ** 2 < r * r - 2) continue;
        put(mx + x, my + y, raw({ L: 0.95, C: 0.05, h: 95 }));
      }
  };
  const done = (): Image => ({ width, height, data });
  return { col, raw, put, bands, stars, moon, done };
}
