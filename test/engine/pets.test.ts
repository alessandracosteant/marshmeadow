import { describe, expect, it } from "vitest";
import { ACCESSORIES, accessory, placeAccessory, sortAccessories } from "../../src/engine/accessories.ts";
import { SLOTS } from "../../src/engine/sprite/types.ts";
import { isIrreducible, period, validateModel } from "../../src/engine/behavior.ts";
import { MARSH_PALETTES, marshSprite } from "../../src/engine/pets/marsh.ts";
import { SPECIES_DEFS, speciesDef } from "../../src/engine/pets/registry.ts";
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

describe("marsh kitten", () => {
  const def = marshSprite();

  it("passes the sprite validator", () => {
    expect(validateSprite(def)).toEqual([]);
  });

  it("keeps its ears apart at the outer corners (never a bow in the middle)", () => {
    const ears = def.parts["ears"]!;
    const w = ears[0]!.length;
    for (const row of ears) expect(row.slice(5, w - 5)).toMatch(/^\.+$/);
  });

  it.each(Object.entries(MARSH_PALETTES))("%s: the outline stands out from the body (>= 3:1)", (_, seed: PaletteSeed) => {
    const p = seedPalette(seed, "soft");
    expect(contrastRatio(hexToRgb(p.o), hexToRgb(p.b))).toBeGreaterThanOrEqual(3);
  });

  it("has a valid, irreducible, aperiodic behaviour chain", () => {
    const m = speciesDef("kawaii")!.behavior("marsh");
    expect(validateModel(m)).toEqual([]);
    expect(isIrreducible(m.P)).toBe(true);
    expect(period(m.P)).toBe(1);
  });
});

describe("accessories", () => {
  it.each(ACCESSORIES.map((a) => [a.id, a] as const))("%s: valid slots, pivot inside its grid", (_, a) => {
    for (const row of a.grid) for (const c of row) expect(c in SLOTS).toBe(true);
    expect(a.grid[a.pivot.y]?.[a.pivot.x]).toBeDefined();
  });

  it("mirrors with the pet around the anchor", () => {
    const bow = accessory("bow")!;
    const right = placeAccessory(bow, { x: 10, y: 10 }, false);
    const left = placeAccessory(bow, { x: 13, y: 10 }, true);
    expect(left.grid).toEqual(right.grid.map((r) => [...r].reverse().join("")));
    expect(left.x).toBe(13 - (7 - 1 - 3));
  });

  it("draws in z order, cape behind the bow, tiara last", () => {
    expect(sortAccessories(["tiara", "bow", "cape", "pearls"]).map((a) => a.id)).toEqual(["cape", "pearls", "bow", "tiara"]);
  });
});

describe.each(Object.entries(SPECIES_DEFS))("species %s", (species, def) => {
  it.each([...def.variants])("%s: valid sprite, chain, and a fly state only for floaters", (variant) => {
    const sprite = def.sprite(variant);
    expect(validateSprite(sprite)).toEqual([]);
    const m = def.behavior(variant);
    expect(validateModel(m)).toEqual([]);
    expect(isIrreducible(m.P)).toBe(true);
    expect(period(m.P)).toBe(1);
    for (const s of m.states) expect(sprite.animations).toHaveProperty(s);
    expect("fly" in sprite.animations).toBe(def.winged(variant));
  });

  it.each(Object.keys(def.palettes))("%s palette: outline >= 3:1 on the body, in both styles", (name) => {
    for (const style of ["soft", "ink"] as const) {
      const p = seedPalette((def.palettes as Record<string, PaletteSeed>)[name]!, style);
      expect(contrastRatio(hexToRgb(p.o), hexToRgb(p.b))).toBeGreaterThanOrEqual(3);
    }
  });
});
