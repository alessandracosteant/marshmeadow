/** Every species the engine knows: sprites, behaviour and palettes. */
import type { BehaviorModel } from "../behavior.ts";
import type { SpriteDef } from "../sprite/types.ts";
import { bunSprite, puffSprite } from "./kawaii.ts";
import { MARSH_PALETTES, marshBehavior, marshSprite } from "./marsh.ts";
import { ROYAL_PALETTES, ROYAL_VARIANTS, pupSprite, royalKittenSprite } from "./royal.ts";
import type { PaletteSeed } from "./palettes.ts";
import { PONY_PALETTES } from "./palettes.ts";
import { PONY_EVENTS, PONY_VARIANTS, type PonyVariant, ponyBehavior, ponySprite } from "./pony.ts";

export interface SpeciesDef {
  label: string;
  variants: readonly string[];
  variantInfo: Readonly<Record<string, string>>;
  palettes: Readonly<Record<string, PaletteSeed>>;
  sprite(variant: string): SpriteDef;
  behavior(variant: string): BehaviorModel;
  /** Variants that fly. */
  winged(variant: string): boolean;
  /** Effect when happy. */
  sparkles(variant: string): boolean;
}

export const SPECIES_DEFS = {
  pony: {
    label: "Pastel pony",
    variants: PONY_VARIANTS,
    variantInfo: { trotter: "Trots and hops", winged: "Flies and leaves a trail of little stars", horned: "Sparkles when happy" },
    palettes: PONY_PALETTES,
    sprite: (v) => ponySprite(v as PonyVariant),
    behavior: (v) => ponyBehavior(v as PonyVariant),
    winged: (v) => v === "winged",
    sparkles: (v) => v === "horned",
  },
  kawaii: {
    label: "Kawaii friend",
    variants: ["marsh", "bun", "puff"],
    variantInfo: {
      marsh: "A marshmallow kitten that loves naps",
      bun: "A lop-eared bunny with a heart-shaped tail",
      puff: "A cloud-wool lamb that floats",
    },
    palettes: MARSH_PALETTES,
    sprite: (v) => (v === "bun" ? bunSprite() : v === "puff" ? puffSprite() : marshSprite()),
    behavior: (v) => (v === "puff" ? ponyBehavior("winged") : v === "bun" ? ponyBehavior("trotter") : marshBehavior(PONY_EVENTS)),
    winged: (v) => v === "puff",
    sparkles: () => false,
  },
  royal: {
    label: "Palace pet",
    variants: ROYAL_VARIANTS,
    variantInfo: { kitten: "A long-haired kitten with a fluffy ruff", pup: "A toy pup with long feathered ears" },
    palettes: ROYAL_PALETTES,
    sprite: (v) => (v === "pup" ? pupSprite() : royalKittenSprite()),
    behavior: (v) => (v === "pup" ? ponyBehavior("trotter") : marshBehavior(PONY_EVENTS)),
    winged: () => false,
    sparkles: () => true,
  },
} as const satisfies Record<string, SpeciesDef>;

export type SpeciesId = keyof typeof SPECIES_DEFS;

export const speciesDef = (id: string): SpeciesDef | undefined => (SPECIES_DEFS as Record<string, SpeciesDef>)[id];
