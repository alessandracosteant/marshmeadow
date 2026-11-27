/**
 * Marsh kitten (species `kawaii`, variant `marsh`): a marshmallow-shaped cat,
 * a soft cylinder taller than wide, with a curl of cream on its head, a
 * candy-striped tail, a smiling mouth and blushing cheeks. Seen three
 * quarters. Its default accessory is a bow at the neck (never on an ear).
 */
import type { BehaviorModel } from "../behavior.ts";
import { bob, blinkAt, legCycle, withAll, zip } from "../sprite/derive.ts";
import type { Animation, FrameOps, Grid, Placement, SpriteDef } from "../sprite/types.ts";

export const KAWAII_VARIANTS = ["marsh"] as const;
export type KawaiiVariant = (typeof KAWAII_VARIANTS)[number];

const parts: Record<string, Grid> = {
  body: [
    "..oooooooooo..",
    ".ohhhhhhhhhbo.",
    "ohhbbbbbbbbbbo",
    "ohbbbbbbbbbbbo",
    "obbbbewbbbewbo",
    "obbbbeebbbeebo",
    "obbccbbobobcco",
    "obbbbbbbobbbbo",
    "obbbbbbbbbbbbo",
    "obbbbbbbbbbbbo",
    "obbbbbbbbbbbBo",
    "obbbbbbbbbbBBo",
    ".oBBBBBBBBBBo.",
    "..oooooooooo..",
  ],
  // Pointed ears at the outer corners, clearly apart: cat ears, never a bow.
  ears: [
    ".o..........o.",
    ".omo......omo.",
    "ommmo....ommmo",
  ],
  // A curl of cream on top of the head.
  tuft: [
    "..oo",
    ".omo",
    "omo.",
  ],
  // Candy stripes.
  tail: [
    ".oo...",
    "ommo..",
    "obo...",
    "omo...",
    "obbo..",
    ".ombo.",
    "..obbb",
    "...ooo",
  ],
  pawsStand: [
    "..obo....obo..",
    "..omo....omo..",
    "..ooo....ooo..",
  ],
  pawsStepA: [
    "..obo....obo..",
    ".omo......omo.",
    ".ooo......ooo.",
  ],
  pawsStepB: [
    "..obo....obo..",
    "...omo..omo...",
    "...ooo..ooo...",
  ],
  pawsTuck: [
    "..............",
    "..............",
    "..ooo....ooo..",
  ],
};

const LAYERS = ["tail", "paws", "body", "ears", "tuft"];

const rest: Record<string, Placement> = {
  tail: { part: "tail", x: 1, y: 10 },
  paws: { part: "pawsStand", x: 5, y: 21 },
  body: { part: "body", x: 5, y: 8 },
  ears: { part: "ears", x: 5, y: 6 },
  tuft: { part: "tuft", x: 10, y: 5 },
};

function animations(): Record<string, Animation> {
  const upper = ["tail", "body", "ears", "tuft"];
  const down = (dy: number): FrameOps => ({ offset: Object.fromEntries(upper.map((l) => [l, [0, dy] as const])) });
  const tucked: FrameOps = { swap: { paws: "pawsTuck" }, offset: { paws: [0, -1] } };
  const wag = (dx: number): FrameOps => ({ offset: { tail: [dx, 0] } });
  return {
    idle: { fps: 4, loop: true, frames: blinkAt(zip(bob(upper, [0, 0, 0, 1, 1, 1, 0, 0]), [wag(0), wag(0), wag(-1), wag(-1)]), 6) },
    walk: { fps: 8, loop: true, frames: zip(legCycle("paws", ["pawsStand", "pawsStepA", "pawsStand", "pawsStepB"]), bob(upper, [0, 1, 0, 1])) },
    sit: { fps: 3, loop: true, frames: blinkAt(withAll(zip(bob(["ears", "tuft"], [0, 0, 0, 0, 0, 0]), [wag(0), wag(-1)]), { ...down(1), ...tucked }), 4) },
    sleep: { fps: 2, loop: true, frames: withAll(bob(upper, [1, 1, 2, 2]), { ...tucked, blink: true }) },
    hop: { fps: 10, loop: false, frames: [down(1), {}, tucked, {}, down(1)] },
    happy: { fps: 8, loop: true, frames: zip(bob(upper, [1, 1, 0, 0]), [{ blink: true }, { blink: true }, wag(-1), wag(0)]) },
  };
}

export function marshSprite(): SpriteDef {
  return {
    id: "kawaii-marsh",
    author: "Marshmeadow contributors",
    license: "MIT",
    size: 24,
    parts,
    layers: LAYERS,
    rest,
    anchors: {
      head: { layer: "body", x: 7, y: 0 },
      neck: { layer: "body", x: 7, y: 10 },
      eyes: { layer: "body", x: 8, y: 5 },
    },
    animations: animations(),
  };
}

/** Cats nap a lot and sit often; short hops when happy. */
export function marshBehavior(events: BehaviorModel["events"]): BehaviorModel {
  return {
    states: ["idle", "walk", "hop", "sit", "sleep"],
    P: [
      [0, 0.4, 0.1, 0.3, 0.2],
      [0.5, 0, 0.2, 0.3, 0],
      [0.5, 0.5, 0, 0, 0],
      [0.5, 0.1, 0, 0, 0.4],
      [0.6, 0, 0, 0.4, 0],
    ],
    dwell: {
      idle: { min: 3, max: 8 },
      walk: { min: 3, max: 7 },
      hop: { min: 0.5, max: 0.5 },
      sit: { min: 8, max: 18 },
      sleep: { min: 25, max: 50 },
    },
    events,
  };
}

export const MARSH_PALETTES = {
  vanilla: { body: { L: 0.975, C: 0.012, h: 85 }, accent: { L: 0.84, C: 0.07, h: 20 }, outlineHue: 30 },
  sakura: { body: { L: 0.92, C: 0.045, h: 355 }, accent: { L: 0.78, C: 0.11, h: 0 } },
  matcha: { body: { L: 0.9, C: 0.07, h: 135 }, accent: { L: 0.74, C: 0.09, h: 140 } },
} as const;
