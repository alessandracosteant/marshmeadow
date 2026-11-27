/**
 * The celebration rainbow (errors back to zero): the pastel rainbow drawn
 * over the scene for a few seconds, with a slow shimmer and a fade.
 */
import { oklchToHex } from "./color.ts";
import type { Image } from "./env/meadow.ts";
import { rainbow, shimmer } from "./rainbow.ts";

export const RAINBOW_SECONDS = 4;

/** Opacity over the show: fade in 0.5 s, hold, fade out 1 s. */
export function rainbowAlpha(t: number, total = RAINBOW_SECONDS): number {
  if (t <= 0 || t >= total) return 0;
  return Math.min(1, t / 0.5, (total - t) / 1);
}

export function rainbowOverlay(width: number, groundY: number, t: number, still: boolean): Image {
  const height = groundY;
  const data = new Uint8ClampedArray(width * height * 4);
  const R = Math.max(8, Math.min(Math.floor(width * 0.45), groundY - 2));
  const w = Math.max(2, Math.round(R / 10));
  const { primary } = rainbow({ radius: R, width: w });
  const cx = width / 2;
  const colours = primary.map((b, i) => {
    const n = parseInt(oklchToHex({ ...b.color, L: b.color.L + (still ? 0 : shimmer(i, t)) }).slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255] as const;
  });
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - groundY);
      const i = primary.findIndex((b) => d > b.inner && d <= b.outer);
      const c = colours[i];
      if (!c) continue;
      data.set([c[0], c[1], c[2], 255], (y * width + x) * 4);
    }
  return { width, height, data };
}
