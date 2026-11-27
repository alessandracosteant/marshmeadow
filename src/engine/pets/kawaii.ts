/**
 * `bun`: a chibi bunny seen three quarters (the face sits towards where it looks). A big round head with glossy
 * eyes, pink cheeks and a pink nose; long ears with pink insides, the front
 * one folded at the tip; a small chubby body and a heart-shaped tail.
 * Original design.
 */
import type { Grid, Placement, SpriteDef } from "../sprite/types.ts";
import { standardAnimations } from "./common.ts";

const LEGS = { layer: "feet", stand: "feetStand", stepA: "feetStepA", stepB: "feetStepB", tuck: "feetTuck" };

const bunParts: Record<string, Grid> = {
  ears: [
    "..oo.....ooo..",
    ".ohho...ohhmo.",
    ".ohmo..ohmooo.",
    ".ohmo..ohmo...",
    ".ohmo..ohmo...",
    ".obmo..obmo...",
    ".obmo..obmo...",
  ],
  head: [
    "...oooooooo...",
    ".oohhhhhhhhoo.",
    "ohhhbbbbbbbbbo",
    "ohhbbbbbbbbbbo",
    "obbbbwebbbwebo",
    "obbbbeebbbeebo",
    "obbbbeebbbeebo",
    "obbccbbbcbbbco",
    "obbbbbbobobbbo",
    ".obbbbbbbbbBo.",
    "..oBBBBBBBBo..",
    "...oooooooo...",
  ],
  body: [
    ".oooooooooo.",
    "ohhbbbbbbbbo",
    "obbbbbbbbbbo",
    "obbbbbbbbbBo",
    ".oBBBBBBBBo.",
    "..oooooooo..",
  ],
  tail: [".o.o.", "omomo", "ommmo", ".omo.", "..o.."],
  feetStand: ["..obo....obo..", "..omo....omo..", "..ooo....ooo.."],
  feetStepA: ["..obo....obo..", ".omo......omo.", ".ooo......ooo."],
  feetStepB: ["..obo....obo..", "...omo..omo...", "...ooo..ooo..."],
  feetTuck: ["..............", "..............", "..ooo....ooo.."],
};

export function bunSprite(): SpriteDef {
  const rest: Record<string, Placement> = {
    tail: { part: "tail", x: 2, y: 15 },
    feet: { part: "feetStand", x: 5, y: 21 },
    body: { part: "body", x: 6, y: 16 },
    ears: { part: "ears", x: 5, y: 0 },
    head: { part: "head", x: 5, y: 6 },
  };
  return {
    id: "kawaii-bun",
    author: "Marshmeadow contributors",
    license: "MIT",
    size: 24,
    parts: bunParts,
    layers: ["tail", "feet", "body", "ears", "head"],
    rest,
    anchors: { head: { layer: "head", x: 7, y: 0 }, neck: { layer: "head", x: 7, y: 11 }, eyes: { layer: "head", x: 8, y: 5 } },
    animations: standardAnimations(["tail", "body", "ears", "head"], LEGS, { wag: "tail" }),
  };
}
