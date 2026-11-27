/**
 * Colour science for palettes: sRGB <-> OKLab <-> OKLCH (Ottosson 2020),
 * gamut mapping by chroma bisection, hue-shifted ramps, day -> night and
 * WCAG 2.x contrast.
 *
 * Conventions: `Rgb` channels are gamma-encoded sRGB in [0, 1];
 * OKLCH hue `h` is in degrees [0, 360).
 */

export interface Rgb {
  r: number;
  g: number;
  b: number;
}
export interface Oklab {
  L: number;
  a: number;
  b: number;
}
export interface Oklch {
  L: number;
  C: number;
  h: number;
}

const clamp = (x: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, x));
export const normHue = (h: number): number => ((h % 360) + 360) % 360;

// --- transfer function (IEC 61966-2-1) ---------------------------------

export const srgbToLinear = (c: number): number => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

export const linearToSrgb = (c: number): number => (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.sign(c) * Math.abs(c) ** (1 / 2.4) - 0.055);

// --- OKLab -------------------------------------------------------------

export function linearRgbToOklab(r: number, g: number, b: number): Oklab {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return {
    L: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    a: 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    b: 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  };
}

/** Returns *linear* sRGB, possibly outside [0, 1] when out of gamut. */
export function oklabToLinearRgb({ L, a, b }: Oklab): [number, number, number] {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

export const rgbToOklab = ({ r, g, b }: Rgb): Oklab => linearRgbToOklab(srgbToLinear(r), srgbToLinear(g), srgbToLinear(b));

/** Unclamped: channels may fall outside [0, 1] for out-of-gamut colours. */
export function oklabToRgb(lab: Oklab): Rgb {
  const [r, g, b] = oklabToLinearRgb(lab);
  return { r: linearToSrgb(r), g: linearToSrgb(g), b: linearToSrgb(b) };
}

// --- OKLCH -------------------------------------------------------------

export function oklabToOklch({ L, a, b }: Oklab): Oklch {
  const C = Math.hypot(a, b);
  return { L, C, h: C < 1e-7 ? 0 : normHue((Math.atan2(b, a) * 180) / Math.PI) };
}

export function oklchToOklab({ L, C, h }: Oklch): Oklab {
  const rad = (h * Math.PI) / 180;
  return { L, a: C * Math.cos(rad), b: C * Math.sin(rad) };
}

export const rgbToOklch = (c: Rgb): Oklch => oklabToOklch(rgbToOklab(c));
export const oklchToRgbUnclamped = (c: Oklch): Rgb => oklabToRgb(oklchToOklab(c));

// --- gamut -------------------------------------------------------------

const GAMUT_EPS = 1e-6;

export function inGamut(c: Oklch): boolean {
  return oklabToLinearRgb(oklchToOklab(c)).every((v) => v >= -GAMUT_EPS && v <= 1 + GAMUT_EPS);
}

/**
 * Keeps L and h, lowers C by bisection until the colour fits in sRGB.
 * C = 0 is always in gamut for L in [0, 1], so the search is well defined.
 */
export function gamutMap(c: Oklch): Oklch {
  const L = clamp(c.L, 0, 1);
  if (inGamut({ ...c, L })) return { ...c, L };
  let lo = 0;
  let hi = c.C;
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2;
    if (inGamut({ L, C: mid, h: c.h })) lo = mid;
    else hi = mid;
  }
  return { L, C: lo, h: c.h };
}

/** Gamut-maps, then clamps away the last rounding error. */
export function oklchToRgb(c: Oklch): Rgb {
  const { r, g, b } = oklchToRgbUnclamped(gamutMap(c));
  return { r: clamp(r, 0, 1), g: clamp(g, 0, 1), b: clamp(b, 0, 1) };
}

// --- hex ---------------------------------------------------------------

export function hexToRgb(hex: string): Rgb {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m?.[1]) throw new SyntaxError(`Not a #rrggbb colour: ${hex}`);
  const n = parseInt(m[1], 16);
  return { r: ((n >> 16) & 255) / 255, g: ((n >> 8) & 255) / 255, b: (n & 255) / 255 };
}

export function rgbToHex({ r, g, b }: Rgb): string {
  const to = (v: number): string =>
    Math.round(clamp(v, 0, 1) * 255)
      .toString(16)
      .padStart(2, "0");
  return `#${to(r)}${to(g)}${to(b)}`;
}

export const oklchToHex = (c: Oklch): string => rgbToHex(oklchToRgb(c));

// --- hue-shifted ramps -------------------------------------------------

/** Shadows lean towards blue-violet, highlights towards warm yellow. */
export const SHADOW_HUE = 285;
export const LIGHT_HUE = 95;

/** Signed shortest angular difference to - from, in (-180, 180]. */
export function hueDelta(from: number, to: number): number {
  const d = normHue(to - from);
  return d > 180 ? d - 360 : d;
}

/** Moves hue h towards target by at most `maxDeg`, never overshooting. */
export function rotateHueTowards(h: number, target: number, maxDeg: number): number {
  const d = hueDelta(h, target);
  return normHue(h + Math.sign(d) * Math.min(Math.abs(d), maxDeg));
}

export interface ShadeOptions {
  /** Lightness change per step. */
  dL?: number;
  /** Maximum hue rotation per step, in degrees. */
  dH?: number;
  /** Relative chroma change per step (shadows gain, highlights lose). */
  dC?: number;
}

/**
 * One step of a hue-shifted ramp. k < 0 darkens (towards SHADOW_HUE, more
 * chroma), k > 0 lightens (towards LIGHT_HUE, less chroma). Result is in gamut.
 */
export function shade(c: Oklch, k: number, opts: ShadeOptions = {}): Oklch {
  const { dL = 0.08, dH = 12, dC = 0.12 } = opts;
  if (k === 0) return gamutMap(c);
  const target = k < 0 ? SHADOW_HUE : LIGHT_HUE;
  const n = Math.abs(k);
  return gamutMap({
    L: clamp(c.L + k * dL, 0, 1),
    C: Math.max(0, c.C * (1 - Math.sign(k) * dC * n)),
    h: c.C < 1e-7 ? c.h : rotateHueTowards(c.h, target, dH * n),
  });
}

// --- day -> night ------------------------------------------------------

export const NIGHT_L_MIN = 0.22;
export const NIGHT_L_MAX = 0.35;
export const NIGHT_CHROMA = 0.7;

/** Same hue, L mapped linearly from [0, 1] to [0.22, 0.35], chroma -30%. */
export function toNight(c: Oklch): Oklch {
  return gamutMap({
    L: NIGHT_L_MIN + (NIGHT_L_MAX - NIGHT_L_MIN) * clamp(c.L, 0, 1),
    C: c.C * NIGHT_CHROMA,
    h: c.h,
  });
}

// --- WCAG 2.x contrast -------------------------------------------------

export function relativeLuminance({ r, g, b }: Rgb): number {
  return 0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b);
}

export function contrastRatio(a: Rgb, b: Rgb): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/**
 * Adjusts only the lightness of `fg` (keeping hue, chroma gamut-mapped) until
 * its contrast against `bg` reaches `min`. Tries the direction that can reach
 * the target with the smallest change.
 */
export function ensureContrast(fg: Oklch, bg: Oklch, min = 4.5): Oklch {
  const bgRgb = oklchToRgb(bg);
  const ratio = (L: number): number => contrastRatio(oklchToRgb({ ...fg, L }), bgRgb);
  if (ratio(fg.L) >= min) return gamutMap(fg);
  const candidates: number[] = [];
  for (const end of [0, 1]) {
    if (ratio(end) < min) continue;
    // ratio is monotonic in L on each side of the background's lightness.
    let near = fg.L;
    let far = end;
    for (let i = 0; i < 40; i++) {
      const mid = (near + far) / 2;
      if (ratio(mid) >= min) far = mid;
      else near = mid;
    }
    candidates.push(far);
  }
  const best = candidates.sort((x, y) => Math.abs(x - fg.L) - Math.abs(y - fg.L))[0];
  if (best === undefined) throw new RangeError(`Contrast ${min}:1 unreachable on this background`);
  return gamutMap({ ...fg, L: best });
}
