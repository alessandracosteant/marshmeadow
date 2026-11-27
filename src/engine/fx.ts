/** Tiny sprites for effects: hearts, sparkles, trail stars, sleep "z", the thrown star. */
import { oklchToHex } from "./color.ts";
import type { Palette } from "./sprite/raster.ts";
import type { Grid } from "./sprite/types.ts";

export const FX = { heart: 0, sparkle: 1, trail: 2, zzz: 3, crumb: 4, bubble: 5 } as const;
export type FxKind = (typeof FX)[keyof typeof FX];

export const FX_GRIDS: Record<FxKind, Grid> = {
  [FX.heart]: [".o.o.", "obobo", "obbbo", ".obo.", "..o.."],
  [FX.sparkle]: [".h.", "hwh", ".h."],
  [FX.trail]: [".m.", "mwm", ".m."],
  [FX.zzz]: ["ooo", "..o", ".o.", "ooo"],
  [FX.crumb]: [".m", "mM"],
  [FX.bubble]: [".oo.", "ow.o", "o..o", ".oo."],
};

export const STAR_GRID: Grid = [
  "...o...",
  "..oho..",
  "ooohooo",
  "ohhwhho",
  ".ohhho.",
  "ohhohho",
  "oo...oo",
];

const hex = oklchToHex;
const base = (o: string, b: string, h: string, m: string): Palette => ({
  o, b, B: b, h, m, M: m, e: o, w: "#ffffff", c: b,
});

export const FX_PALETTES: Record<FxKind, Palette> = {
  [FX.heart]: base(hex({ L: 0.55, C: 0.16, h: 0 }), hex({ L: 0.78, C: 0.13, h: 2 }), "#ffffff", "#ffffff"),
  [FX.sparkle]: base("#000000", "#ffffff", hex({ L: 0.93, C: 0.1, h: 95 }), "#ffffff"),
  [FX.trail]: base("#000000", "#ffffff", "#ffffff", hex({ L: 0.9, C: 0.09, h: 95 })),
  [FX.zzz]: base(hex({ L: 0.6, C: 0.08, h: 285 }), "#ffffff", "#ffffff", "#ffffff"),
  [FX.crumb]: base("#000000", "#ffffff", "#ffffff", hex({ L: 0.72, C: 0.09, h: 60 })),
  [FX.bubble]: base(hex({ L: 0.82, C: 0.07, h: 230 }), "#ffffff", "#ffffff", "#ffffff"),
};

export const STAR_PALETTE: Palette = base(hex({ L: 0.62, C: 0.13, h: 70 }), "#ffffff", hex({ L: 0.93, C: 0.12, h: 95 }), "#ffffff");
