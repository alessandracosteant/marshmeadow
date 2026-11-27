/**
 * Pastel rainbow: concentric arcs r_i = R - i w, hues equally spaced in OKLCH
 * at constant L and C, red outside. Optional secondary bow outside the
 * primary with the order reversed (red inside), as in nature.
 */
import { type Oklch, inGamut, oklchToHex } from "./color.ts";

export interface Band {
  inner: number;
  outer: number;
  color: Oklch;
  hex: string;
  alpha: number;
}

export interface RainbowOptions {
  bands?: number;
  /** Outer radius of the outermost band, px. */
  radius: number;
  /** Band width w, px. */
  width: number;
  L?: number;
  C?: number;
  /** Hue of the outer (red) band and of the inner (violet) band. */
  hueStart?: number;
  hueEnd?: number;
  /** Gap between primary and secondary bow, px; omit for no secondary bow. */
  secondaryGap?: number;
  secondaryAlpha?: number;
}

export function rainbow(o: RainbowOptions): { primary: Band[]; secondary: Band[] } {
  const n = o.bands ?? 6;
  const L = o.L ?? 0.86;
  // Constant C must fit the weakest hue: at L 0.86 blue tops out near 0.071.
  const C = o.C ?? 0.07;
  const h0 = o.hueStart ?? 20;
  const h1 = o.hueEnd ?? 310;
  const hues = Array.from({ length: n }, (_, i) => h0 + ((h1 - h0) * i) / Math.max(1, n - 1));
  const colours = hues.map((h): Oklch => ({ L, C, h }));
  for (const c of colours) {
    if (!inGamut(c)) throw new RangeError(`Rainbow colour oklch(${L} ${C} ${c.h}) is outside sRGB; lower C`);
  }
  const band = (outer: number, color: Oklch, alpha: number): Band => ({
    outer,
    inner: outer - o.width,
    color,
    hex: oklchToHex(color),
    alpha,
  });
  const primary = colours.map((c, i) => band(o.radius - i * o.width, c, 1));
  const secondary =
    o.secondaryGap === undefined
      ? []
      : [...colours].reverse().map((c, i) => band(o.radius + o.secondaryGap! + (n - i) * o.width, c, o.secondaryAlpha ?? 0.45));
  return { primary, secondary };
}

/** Index of the band containing distance d from the centre, or -1. */
export function bandAt(d: number, bands: readonly Band[]): number {
  return bands.findIndex((b) => d > b.inner && d <= b.outer);
}

/**
 * Shimmer: a slow travelling wave on lightness, L_i(t) = L + a sin(2 pi t / T - i k).
 * Returns the lightness offset for band i at time t.
 */
export function shimmer(i: number, t: number, amplitude = 0.02, period = 6, k = 0.6): number {
  return amplitude * Math.sin((2 * Math.PI * t) / period - i * k);
}
