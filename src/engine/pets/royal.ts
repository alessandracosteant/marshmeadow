/**
 * Palace pets: a long-haired `kitten` with a fluffy ruff and a plume tail,
 * and a toy-breed `pup` with long feathered ears. Original designs; they
 * look their best in the dress-up accessories.
 */
import type { Grid, Placement, SpriteDef } from "../sprite/types.ts";
import { standardAnimations } from "./common.ts";

export const ROYAL_VARIANTS = ["kitten", "pup"] as const;

const LEGS = { layer: "legs", stand: "legsStand", stepA: "legsStepA", stepB: "legsStepB", tuck: "legsTuck" };

const body: Grid = [
  "...oooooooo...",
  ".oohhhhhhhhoo.",
  "ohhhbbbbbbbbbo",
  "ohbbbbbbbbbbbo",
  "obbbbbbbbbbbbo",
  "obbbbbbbbbbbBo",
  ".oBbbbbbbbbBo.",
  "..oooooooooo..",
];
const legs: Record<string, Grid> = {
  legsStand: ["..obo....obo..", "..oBo....oBo..", "..ooo....ooo.."],
  legsStepA: ["..obo....obo..", ".oBo......oBo.", ".ooo......ooo."],
  legsStepB: ["..obo....obo..", "...oBo..oBo...", "...ooo..ooo..."],
  legsTuck: ["..............", "..............", "..ooo....ooo.."],
};

const kittenParts: Record<string, Grid> = {
  body,
  ...legs,
  ears: [".o......o..", "omo....omo.", "ommo..ommo."],
  head: [
    "..ooooooo..",
    ".ohhhhhhbo.",
    "ohhbbbbbbbo",
    "ohbbbbbbbbo",
    "obbbbbbewbo",
    "obbbbbbeebo",
    "obbbbbcbbco",
    ".obbbbbbbo.",
    "..oBBBBBo..",
    "...ooooo...",
  ],
  // A fluffy ruff under the chin.
  ruff: ["ohohohoho", "ohhhhhhho", ".ohhhhho.", "..ohhho..", "...ooo..."],
  // A raised plume of a tail, with a tip in the accent colour.
  tail: ["..oo..", ".omho.", "ommho.", "ohbbo.", ".obbo.", ".obbo.", "..obbo", "..obbo", "...obb", "...obb", "....oo"],
};

export function royalKittenSprite(): SpriteDef {
  const rest: Record<string, Placement> = {
    tail: { part: "tail", x: 1, y: 4 },
    legs: { part: "legsStand", x: 4, y: 21 },
    body: { part: "body", x: 4, y: 14 },
    ears: { part: "ears", x: 11, y: 2 },
    head: { part: "head", x: 11, y: 4 },
    ruff: { part: "ruff", x: 11, y: 12 },
  };
  return {
    id: "royal-kitten",
    author: "Marshmeadow contributors",
    license: "MIT",
    size: 24,
    parts: kittenParts,
    layers: ["tail", "legs", "body", "ears", "head", "ruff"],
    rest,
    anchors: { head: { layer: "head", x: 5, y: 0 }, neck: { layer: "ruff", x: 4, y: 1 }, eyes: { layer: "head", x: 6, y: 4 } },
    animations: standardAnimations(["tail", "body", "ears", "head", "ruff"], LEGS, { wag: "tail" }),
  };
}

const pupParts: Record<string, Grid> = {
  body,
  ...legs,
  head: [
    "..ooooo.....",
    ".ohhhhhoo...",
    "ohhbbbbbbo..",
    "ohbbbbbbbbo.",
    "obbbbbewbbo.",
    "obbbbbeebbbo",
    "obbbbcbbbboo",
    ".obbbbbbbco.",
    "..oBBBBBBo..",
    "...oooooo...",
  ],
  // A long feathered ear in the accent colour.
  ear: [".oo.", "ommo", "ommo", "ommo", "oMmo", "oMmo", "oMMo", ".oMo", "..o."],
  tail: [".oo.", "ommo", "omo.", ".omo", "..oo"],
};

export function pupSprite(): SpriteDef {
  const rest: Record<string, Placement> = {
    tail: { part: "tail", x: 1, y: 11 },
    legs: { part: "legsStand", x: 4, y: 21 },
    body: { part: "body", x: 4, y: 14 },
    head: { part: "head", x: 11, y: 5 },
    ear: { part: "ear", x: 12, y: 6 },
  };
  return {
    id: "royal-pup",
    author: "Marshmeadow contributors",
    license: "MIT",
    size: 24,
    parts: pupParts,
    layers: ["tail", "legs", "body", "head", "ear"],
    rest,
    anchors: { head: { layer: "head", x: 5, y: 0 }, neck: { layer: "head", x: 4, y: 9 }, eyes: { layer: "head", x: 6, y: 4 } },
    animations: standardAnimations(["tail", "body", "head", "ear"], LEGS, { wag: "tail" }),
  };
}

export const ROYAL_PALETTES = {
  pearl: { body: { L: 0.97, C: 0.012, h: 90 }, accent: { L: 0.84, C: 0.06, h: 60 }, outlineHue: 40 },
  rose: { body: { L: 0.91, C: 0.05, h: 10 }, accent: { L: 0.76, C: 0.1, h: 5 } },
  lavender: { body: { L: 0.9, C: 0.05, h: 300 }, accent: { L: 0.74, C: 0.1, h: 300 } },
  caramel: { body: { L: 0.88, C: 0.06, h: 70 }, accent: { L: 0.7, C: 0.09, h: 55 } },
} as const;
