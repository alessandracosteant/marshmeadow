import { describe, expect, it } from "vitest";
import { hueDelta, inGamut } from "../../src/engine/color.ts";
import { bandAt, rainbow, shimmer } from "../../src/engine/rainbow.ts";

describe("rainbow", () => {
  const { primary, secondary } = rainbow({ radius: 60, width: 4, secondaryGap: 10 });

  it("uses concentric radii r_i = R - i w", () => {
    primary.forEach((b, i) => {
      expect(b.outer).toBe(60 - i * 4);
      expect(b.inner).toBe(b.outer - 4);
    });
  });

  it("puts red outside and spaces hues equally at constant L and C, all in gamut", () => {
    expect(Math.abs(hueDelta(primary[0]!.color.h, 25))).toBeLessThan(10);
    const steps = primary.slice(1).map((b, i) => b.color.h - primary[i]!.color.h);
    for (const s of steps) expect(s).toBeCloseTo(steps[0]!, 9);
    for (const b of primary) {
      expect(b.color.L).toBe(primary[0]!.color.L);
      expect(b.color.C).toBe(primary[0]!.color.C);
      expect(inGamut(b.color)).toBe(true);
    }
  });

  it("refuses a chroma that some hue cannot reach", () => {
    expect(() => rainbow({ radius: 60, width: 4, C: 0.3 })).toThrow(/outside sRGB/);
  });

  it("draws the secondary bow outside, fainter, with the order reversed", () => {
    expect(secondary.map((b) => b.color.h)).toEqual(primary.map((b) => b.color.h).reverse());
    expect(Math.min(...secondary.map((b) => b.inner))).toBeGreaterThan(primary[0]!.outer);
    expect(secondary.at(-1)!.outer).toBeLessThan(secondary[0]!.outer);
    for (const b of secondary) expect(b.alpha).toBeLessThan(1);
  });

  it("finds the band under a given distance", () => {
    expect(bandAt(59, primary)).toBe(0);
    expect(bandAt(56, primary)).toBe(1);
    expect(bandAt(30, primary)).toBe(-1);
  });

  it("shimmers with a bounded, periodic, travelling lightness wave", () => {
    for (let t = 0; t < 12; t += 0.25) {
      expect(Math.abs(shimmer(2, t))).toBeLessThanOrEqual(0.02);
      expect(shimmer(2, t + 6)).toBeCloseTo(shimmer(2, t), 12);
    }
    expect(shimmer(0, 1)).not.toBeCloseTo(shimmer(1, 1), 6);
  });
});
