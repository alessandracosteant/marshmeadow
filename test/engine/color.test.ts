import { describe, expect, it } from "vitest";
import { ANCHORS } from "../../src/engine/anchors.ts";
import {
  LIGHT_HUE,
  NIGHT_L_MAX,
  NIGHT_L_MIN,
  SHADOW_HUE,
  contrastRatio,
  ensureContrast,
  gamutMap,
  hexToRgb,
  hueDelta,
  inGamut,
  oklabToOklch,
  oklabToRgb,
  oklchToOklab,
  oklchToRgb,
  rgbToHex,
  rgbToOklab,
  rgbToOklch,
  shade,
  toNight,
} from "../../src/engine/color.ts";

const close = (a: number, b: number, eps: number): void => expect(Math.abs(a - b)).toBeLessThan(eps);

describe("sRGB <-> OKLab <-> OKLCH", () => {
  it("matches the CSS Color 4 reference for pure red", () => {
    const c = rgbToOklch(hexToRgb("#ff0000"));
    close(c.L, 0.62796, 1e-4);
    close(c.C, 0.25768, 1e-4);
    close(c.h, 29.2339, 1e-2);
  });

  it("maps white to L = 1 with no chroma", () => {
    const c = rgbToOklch(hexToRgb("#ffffff"));
    close(c.L, 1, 1e-6);
    close(c.C, 0, 1e-6);
  });

  it("round-trips the whole 8-bit cube (step 15) with error < 1/255", () => {
    let worst = 0;
    for (let r = 0; r <= 255; r += 15)
      for (let g = 0; g <= 255; g += 15)
        for (let b = 0; b <= 255; b += 15) {
          const src = { r: r / 255, g: g / 255, b: b / 255 };
          const back = oklabToRgb(oklchToOklab(oklabToOklch(rgbToOklab(src))));
          worst = Math.max(worst, Math.abs(back.r - src.r), Math.abs(back.g - src.g), Math.abs(back.b - src.b));
        }
    expect(worst).toBeLessThan(1 / 255);
  });

  it("parses and prints hex", () => {
    expect(rgbToHex(hexToRgb("#a1B2c3"))).toBe("#a1b2c3");
    expect(() => hexToRgb("pink")).toThrow();
  });
});

describe("gamut mapping", () => {
  it("leaves in-gamut colours alone", () => {
    expect(gamutMap(ANCHORS.mint)).toEqual(ANCHORS.mint);
    expect(inGamut(ANCHORS.pink)).toBe(false);
  });

  it("only lowers chroma, keeping L and h, and lands on the gamut edge", () => {
    const wild = { L: 0.7, C: 0.4, h: 150 };
    expect(inGamut(wild)).toBe(false);
    const m = gamutMap(wild);
    expect(m.L).toBe(0.7);
    expect(m.h).toBe(150);
    expect(m.C).toBeLessThan(0.4);
    expect(inGamut(m)).toBe(true);
    expect(inGamut({ ...m, C: m.C + 1e-3 })).toBe(false);
  });

  it("brings every anchor into sRGB with a small chroma loss", () => {
    // pink (max C 0.072) and peach (max C 0.075) are slightly out of gamut.
    for (const a of Object.values(ANCHORS)) {
      const m = gamutMap(a);
      expect(inGamut(m)).toBe(true);
      expect(a.C - m.C).toBeLessThan(0.02);
    }
  });
});

describe("hue-shifted ramps", () => {
  const dist = (h: number, t: number): number => Math.abs(hueDelta(h, t));

  it.each(Object.entries(ANCHORS))("%s: shadows go darker and bluer, lights lighter and warmer", (_, base) => {
    const dark = shade(base, -1);
    const light = shade(base, 1);
    expect(dark.L).toBeLessThan(base.L);
    expect(light.L).toBeGreaterThan(base.L);
    expect(dist(dark.h, SHADOW_HUE)).toBeLessThanOrEqual(dist(base.h, SHADOW_HUE));
    expect(dist(light.h, LIGHT_HUE)).toBeLessThanOrEqual(dist(base.h, LIGHT_HUE));
    expect(inGamut(dark) && inGamut(light)).toBe(true);
  });

  it("never overshoots the target hue", () => {
    expect(shade({ L: 0.8, C: 0.1, h: 280 }, -3).h).toBe(SHADOW_HUE);
  });
});

describe("day -> night", () => {
  it.each(Object.entries(ANCHORS))("%s keeps its hue, L in [0.22, 0.35], chroma -30%%", (_, day) => {
    const night = toNight(day);
    expect(night.h).toBe(day.h);
    expect(night.L).toBeGreaterThanOrEqual(NIGHT_L_MIN);
    expect(night.L).toBeLessThanOrEqual(NIGHT_L_MAX);
    expect(night.C).toBeLessThanOrEqual(day.C * 0.7 + 1e-12);
  });
});

describe("WCAG contrast", () => {
  it("gives 21:1 for black on white and 1:1 for equal colours", () => {
    close(contrastRatio(hexToRgb("#000000"), hexToRgb("#ffffff")), 21, 1e-9);
    close(contrastRatio(hexToRgb("#777777"), hexToRgb("#777777")), 1, 1e-9);
  });

  it("matches the known value for #767676 on white (4.54:1)", () => {
    close(contrastRatio(hexToRgb("#767676"), hexToRgb("#ffffff")), 4.54, 0.01);
  });

  it.each(Object.entries(ANCHORS))("finds a text colour with >= 4.5:1 on %s, day and night", (_, bg) => {
    for (const b of [bg, toNight(bg)]) {
      const fg = ensureContrast({ L: b.L, C: 0.05, h: b.h }, b);
      expect(contrastRatio(oklchToRgb(fg), oklchToRgb(b))).toBeGreaterThanOrEqual(4.5);
    }
  });
});
