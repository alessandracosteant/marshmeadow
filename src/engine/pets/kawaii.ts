/**
 * Kawaii friends beyond the marsh kitten:
 * - `bun`: a round bunny with lop ears and a heart-shaped tail;
 * - `puff`: a cloud-wool lamb that floats, legs dangling.
 * Original designs.
 */
import type { Grid, Placement, SpriteDef } from "../sprite/types.ts";
import { standardAnimations } from "./common.ts";

const LEGS = { layer: "legs", stand: "legsStand", stepA: "legsStepA", stepB: "legsStepB", tuck: "legsTuck" };

const bunParts: Record<string, Grid> = {
  body: [
    "...oooooooo...",
    ".oohhhhhhhhoo.",
    "ohhhbbbbbbbbbo",
    "ohbbbbbbbbbbbo",
    "obbbbbbbbbbbbo",
    "obbbbbbbbbbbBo",
    "obbbbbbbbbbBBo",
    ".oBBBBBBBBBBo.",
    "..oooooooooo..",
  ],
  head: [
    "...ooooo...",
    ".oohhhhhoo.",
    "ohhbbbbbbbo",
    "ohbbbbbbbbo",
    "obbbbbbewbo",
    "obbbbbbeebo",
    "obbbbbcbbco",
    ".obbbbbbbo.",
    "..oBBBBBo..",
    "...ooooo...",
  ],
  // The near lop ear hangs over the side of the head; the far one peeks above it.
  ear: [".oo..", "ohhoo", "ohbbo", ".obbo", ".obbo", ".obmo", ".obmo", ".ommo", "..omo", "..oo."],
  earBack: [".oo.", "ohho", "ohbo"],
  tail: [".o.o.", "omomo", "ommmo", ".omo.", "..o.."],
  legsStand: ["..obo....obo..", "..obbo...obbo.", "..oooo...oooo."],
  legsStepA: ["..obo....obo..", ".obbo.....obbo", ".oooo.....oooo"],
  legsStepB: ["..obo....obo..", "...obbo.obbo..", "...oooo.oooo.."],
  legsTuck: ["..............", "..............", "..oooo...oooo."],
};

export function bunSprite(): SpriteDef {
  const rest: Record<string, Placement> = {
    tail: { part: "tail", x: 1, y: 14 },
    legs: { part: "legsStand", x: 4, y: 21 },
    body: { part: "body", x: 4, y: 13 },
    earBack: { part: "earBack", x: 15, y: 2 },
    head: { part: "head", x: 10, y: 4 },
    ear: { part: "ear", x: 10, y: 3 },
  };
  return {
    id: "kawaii-bun",
    author: "Marshmeadow contributors",
    license: "MIT",
    size: 24,
    parts: bunParts,
    layers: ["tail", "legs", "body", "earBack", "head", "ear"],
    rest,
    anchors: { head: { layer: "head", x: 6, y: 0 }, neck: { layer: "head", x: 5, y: 9 }, eyes: { layer: "head", x: 6, y: 4 } },
    animations: standardAnimations(["tail", "body", "earBack", "head", "ear"], LEGS, { wag: "tail" }),
  };
}

const puffParts: Record<string, Grid> = {
  body: [
    "..ooo.ooo.ooo...",
    ".ohhhohhhohhho..",
    "ohhhhhhhhhhhhho.",
    "ohhbbbbbbbbbbbo.",
    ".obbbbbbbbbbbbbo",
    "obbbbbbbbbbbbbo.",
    ".obbbbbbbbbbbbbo",
    "obbbbbbbbbbbbBo.",
    ".oBbbBBbbBBbBBo.",
    "..oo.ooo.ooo.o..",
  ],
  face: [".oooo.", "ommmmo", "ommemo", "omcmmo", ".ommo.", "..oo.."],
  ear: ["ooo", "oMo", ".o."],
  tail: [".oo", "ohho", ".oo."].map((r) => r.padEnd(4, ".")),
  legsStand: ["..oMo...oMo.", "..oMo...oMo.", "..ooo...ooo."],
  legsStepA: ["..oMo...oMo.", ".oMo.....oMo", ".ooo.....ooo"],
  legsStepB: ["..oMo...oMo.", "...oMo.oMo..", "...ooo.ooo.."],
  legsTuck: ["............", "............", "..ooo...ooo."],
};

export function puffSprite(): SpriteDef {
  const rest: Record<string, Placement> = {
    tail: { part: "tail", x: 1, y: 11 },
    legs: { part: "legsStand", x: 4, y: 21 },
    body: { part: "body", x: 3, y: 9 },
    face: { part: "face", x: 15, y: 10 },
    ear: { part: "ear", x: 14, y: 9 },
  };
  return {
    id: "kawaii-puff",
    author: "Marshmeadow contributors",
    license: "MIT",
    size: 24,
    parts: puffParts,
    layers: ["tail", "legs", "body", "face", "ear"],
    rest,
    anchors: { head: { layer: "face", x: 3, y: 0 }, neck: { layer: "face", x: 3, y: 5 }, eyes: { layer: "face", x: 3, y: 2 } },
    animations: standardAnimations(["tail", "body", "face", "ear"], LEGS, { wag: "tail", float: true }),
  };
}
