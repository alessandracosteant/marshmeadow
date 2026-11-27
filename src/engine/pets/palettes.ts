import { type Oklch, SHADOW_HUE, oklchToHex, rotateHueTowards, shade } from "../color.ts";
import type { Palette } from "../sprite/raster.ts";

export const PONY_PALETTES = {
  strawberry: { body: { L: 0.93, C: 0.045, h: 355 }, accent: { L: 0.74, C: 0.13, h: 5 } },
  mint: { body: { L: 0.94, C: 0.05, h: 165 }, accent: { L: 0.78, C: 0.1, h: 310 } },
  lemon: { body: { L: 0.96, C: 0.07, h: 98 }, accent: { L: 0.8, C: 0.1, h: 55 } },
  blueberry: { body: { L: 0.9, C: 0.045, h: 265 }, accent: { L: 0.66, C: 0.12, h: 280 } },
  peach: { body: { L: 0.93, C: 0.05, h: 55 }, accent: { L: 0.82, C: 0.09, h: 170 } },
  cotton: { body: { L: 0.97, C: 0.015, h: 300 }, accent: { L: 0.83, C: 0.09, h: 335 } },
} as const satisfies Record<string, { body: Oklch; accent: Oklch }>;

export type PonyPaletteName = keyof typeof PONY_PALETTES;

/** Two style directions for the outline. */
export type OutlineStyle = "soft" | "ink";

export function petPalette(body: Oklch, accent: Oklch, style: OutlineStyle = "soft"): Palette {
  const outline: Oklch =
    style === "soft"
      ? { L: 0.5, C: Math.max(accent.C, 0.08), h: rotateHueTowards(accent.h, SHADOW_HUE, 20) }
      : { L: 0.27, C: 0.05, h: 330 };
  return {
    o: oklchToHex(outline),
    b: oklchToHex(body),
    B: oklchToHex(shade(body, -1, { dL: 0.07 })),
    h: oklchToHex(shade(body, 1, { dL: 0.04 })),
    m: oklchToHex(accent),
    M: oklchToHex(shade(accent, -1)),
    e: oklchToHex({ L: 0.3, C: 0.06, h: 295 }),
    w: "#ffffff",
    c: oklchToHex({ L: 0.8, C: 0.1, h: 5 }),
  };
}
