import type { Oklch } from "./color.ts";

/**
 * Pastel colour anchors of the Marshmeadow world (day versions). Indicative:
 * pink and peach sit just outside sRGB and are gamut-mapped (C 0.072, 0.075).
 */
export const ANCHORS = {
  pink: { L: 0.88, C: 0.09, h: 355 },
  lilac: { L: 0.85, C: 0.08, h: 310 },
  mint: { L: 0.9, C: 0.07, h: 165 },
  peach: { L: 0.88, C: 0.08, h: 55 },
  butter: { L: 0.94, C: 0.08, h: 95 },
  sky: { L: 0.88, C: 0.06, h: 230 },
} as const satisfies Record<string, Oklch>;

export type AnchorName = keyof typeof ANCHORS;
