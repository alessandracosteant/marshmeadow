import { describe, expect, it } from "vitest";
import { isIrreducible, period, validateModel } from "../../src/engine/behavior.ts";
import { MOCHI_PALETTES, mochiSprite } from "../../src/engine/pets/mochi.ts";
import { speciesDef } from "../../src/engine/pets/registry.ts";
import { contrastRatio, hexToRgb } from "../../src/engine/color.ts";
import { PONY_PALETTES, type PaletteSeed, seedPalette } from "../../src/engine/pets/palettes.ts";
import { PONY_VARIANTS, ponySprite } from "../../src/engine/pets/pony.ts";
import { composeAll } from "../../src/engine/sprite/compose.ts";
import { validateSprite } from "../../src/engine/sprite/validate.ts";

describe.each(PONY_VARIANTS)("pony %s", (variant) => {
  const def = ponySprite(variant);

  it("passes the sprite validator", () => {
    expect(validateSprite(def)).toEqual([]);
  });

  it("winged has a fly state, others do not", () => {
    expect("fly" in def.animations).toBe(variant === "winged");
  });

  it("keeps the hooves on the ground row while standing", () => {
    const idle = composeAll(def)["idle"]?.[0];
    expect(idle?.grid[23]).toMatch(/o/);
  });
});

describe("pony palettes", () => {
  it.each(Object.entries(PONY_PALETTES))("%s: the outline stands out from the body (>= 3:1)", (_, seed: PaletteSeed) => {
    for (const style of ["soft", "ink"] as const) {
      const p = seedPalette(seed, style);
      expect(contrastRatio(hexToRgb(p.o), hexToRgb(p.b))).toBeGreaterThanOrEqual(3);
    }
  });
});

describe("mochi kitten", () => {
  const def = mochiSprite();

  it("passes the sprite validator", () => {
    expect(validateSprite(def)).toEqual([]);
  });

  it("keeps its ears apart at the outer corners (never a bow in the middle)", () => {
    const ears = def.parts["ears"]!;
    const w = ears[0]!.length;
    for (const row of ears) expect(row.slice(5, w - 5)).toMatch(/^\.+$/);
  });

  it.each(Object.entries(MOCHI_PALETTES))("%s: the outline stands out from the body (>= 3:1)", (_, seed: PaletteSeed) => {
    const p = seedPalette(seed, "soft");
    expect(contrastRatio(hexToRgb(p.o), hexToRgb(p.b))).toBeGreaterThanOrEqual(3);
  });

  it("has a valid, irreducible, aperiodic behaviour chain", () => {
    const m = speciesDef("kawaii")!.behavior("mochi");
    expect(validateModel(m)).toEqual([]);
    expect(isIrreducible(m.P)).toBe(true);
    expect(period(m.P)).toBe(1);
  });
});
