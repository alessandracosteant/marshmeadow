/**
 * Pastel pony: bean-shaped body, short legs, cloud-shaped mane and tail.
 * Variants: trotter, winged, horned. No marks on the flank, ever.
 */
import type { BehaviorModel } from "../behavior.ts";
import { bob, blinkAt, legCycle, withAll, zip } from "../sprite/derive.ts";
import type { Animation, FrameOps, Grid, Placement, SpriteDef } from "../sprite/types.ts";

export const PONY_VARIANTS = ["trotter", "winged", "horned"] as const;
export type PonyVariant = (typeof PONY_VARIANTS)[number];

const parts: Record<string, Grid> = {
  head: [
    "...oooooo.....",
    "..ohhhhhbo....",
    ".ohhbbbbbbo...",
    "ohhbbbbbbbbo..",
    "ohbbbbbbbbbo..",
    "obbbbbbbewbo..",
    "obbbbbbbeebboo",
    "obbbbbbbeebbho",
    "obbbbbccbbbbbo",
    ".oBbbbbbbbbbBo",
    "..oBBBBBBBBBo.",
    "...ooooooooo..",
  ],
  ear: [
    "..o.",
    ".oho",
    "ohbo",
    "ohbo",
  ],
  maneBack: [
    "....ooo.ooo.",
    "..oommmommmo",
    ".ommwmmmmmmo",
    "ommmmmmmmmo.",
    "ommmmmmmmMo.",
    ".ommmmmmMo..",
    "ommmmmmMMo..",
    "oMmmmmMMo...",
    "oMMmmMMo....",
    ".oMMMMo.....",
    "..oooo......",
  ],
  fringe: [
    "..oo.o.",
    ".ommomo",
    "omwmmmo",
    "oMmmMo.",
    ".oooo..",
  ],
  tail: [
    "..ooo.",
    ".ommmo",
    "ommmmo",
    "ommmMo",
    ".oMMmo",
    "ommmo.",
    "oMMo..",
    ".oo...",
  ],
  body: [
    "...ooooooo...",
    ".oohhhhhhhoo.",
    "ohhhbbbbbbbbo",
    "ohbbbbbbbbbbo",
    "obbbbbbbbbbbo",
    "obbbbbbbbbbBo",
    ".oBbbbbbbbBo.",
    "..ooooooooo..",
  ],
  legsStand: [
    "..obbo...obbo.",
    "..oMMo...oMMo.",
    "..oooo...oooo.",
  ],
  legsStepA: [
    "..obbo...obbo.",
    ".oMMo.....oMMo",
    ".oooo.....oooo",
  ],
  legsStepB: [
    "..obbo...obbo.",
    "...oMMo.oMMo..",
    "...oooo.oooo..",
  ],
  legsTuck: [
    "..............",
    "..............",
    ".oooo....oooo.",
  ],
  legsSit: [
    ".........obbo.",
    ".........oMMo.",
    "oooooo...oooo.",
  ],
  wingDown: [
    "oo.......",
    "owoo.....",
    "ohhhooo..",
    "ohhhhhhoo",
    "ohhhhhhho",
    ".ohbhbhbo",
    "..oBoBoBo",
    "...o.o.o.",
  ],
  wingUp: [
    "ooooo....",
    "owhhhoooo",
    "ohhhhhhho",
    ".ohhhhhho",
    "..ohbhbho",
    "...oBoBoo",
    "....o.o..",
    ".........",
  ],
  horn: [
    "..o.",
    ".owo",
    ".omo",
    ".oMo",
    "omMo",
    "oMmo",
  ],
};

const BASE_LAYERS = ["tail", "legs", "body", "maneBack", "ear", "head", "fringe"];

const rest: Record<string, Placement> = {
  tail: { part: "tail", x: 0, y: 11 },
  legs: { part: "legsStand", x: 3, y: 21 },
  body: { part: "body", x: 4, y: 13 },
  maneBack: { part: "maneBack", x: 5, y: 2 },
  ear: { part: "ear", x: 16, y: 1 },
  head: { part: "head", x: 10, y: 4 },
  fringe: { part: "fringe", x: 13, y: 3 },
  wing: { part: "wingDown", x: 4, y: 7 },
  horn: { part: "horn", x: 19, y: 0 },
};

function animations(upper: readonly string[], variant: PonyVariant): Record<string, Animation> {
  const breathe = bob(upper, [0, 0, 0, 1, 1, 1, 0, 0]);
  const sitDown: FrameOps = { offset: Object.fromEntries(upper.map((l) => [l, [0, 2] as const])), swap: { legs: "legsSit" } };
  const lieDown: FrameOps = { offset: Object.fromEntries(upper.map((l) => [l, [0, 2] as const])), swap: { legs: "legsTuck" } };
  const tucked: FrameOps = { swap: { legs: "legsTuck" }, offset: { legs: [0, -2] } };
  const squash: FrameOps = { offset: Object.fromEntries(upper.map((l) => [l, [0, 1] as const])) };

  const anims: Record<string, Animation> = {
    idle: { fps: 4, loop: true, frames: blinkAt(breathe, 6) },
    walk: {
      fps: 8,
      loop: true,
      frames: zip(legCycle("legs", ["legsStand", "legsStepA", "legsStand", "legsStepB"]), bob(upper, [0, 1, 0, 1])),
    },
    sit: { fps: 3, loop: true, frames: blinkAt(withAll(bob(["head", "maneBack", "fringe", "horn"], [0, 0, 0, 0, 0, 0]), sitDown), 4) },
    sleep: { fps: 2, loop: true, frames: withAll(bob(upper, [0, 0, -1, -1]), { ...lieDown, blink: true }) },
    hop: {
      fps: 10,
      loop: false,
      // Height comes from physics; the sprite only squashes and tucks.
      frames: [squash, {}, tucked, {}, squash],
    },
    happy: { fps: 8, loop: true, frames: zip(bob(upper, [1, 1, 0, 0]), [{ blink: true }, { blink: true }, {}, {}]) },
  };
  if (variant === "winged") {
    anims["fly"] = {
      fps: 8,
      loop: true,
      frames: zip(legCycle("wing", ["wingDown", "wingUp"]), [tucked]),
    };
  }
  return anims;
}

export function ponySprite(variant: PonyVariant): SpriteDef {
  const layers = [...BASE_LAYERS];
  if (variant === "winged") layers.splice(layers.indexOf("ear"), 0, "wing");
  if (variant === "horned") layers.push("horn");
  const upper = layers.filter((l) => l !== "legs");
  return {
    id: `pony-${variant}`,
    author: "Marshmeadow contributors",
    license: "MIT",
    size: 24,
    parts,
    layers,
    rest: Object.fromEntries(layers.map((l) => [l, rest[l] as Placement])),
    anchors: { head: { layer: "head", x: 5, y: 0 }, neck: { layer: "head", x: 1, y: 10 }, eyes: { layer: "head", x: 6, y: 6 } },
    animations: animations(upper, variant),
  };
}

export const PONY_EVENTS: BehaviorModel["events"] = {
  // A thrown star beats everything; petting beats work reactions.
  chaseStar: { state: "chase", priority: 3, duration: 6 },
  petted: { state: "hop", priority: 2, duration: 0.5 },
  celebrate: { state: "happy", priority: 1, duration: 2 },
  fileSaved: { state: "happy", priority: 1, duration: 1 },
  // Pamper mode.
  brushed: { state: "happy", priority: 2, duration: 1.5 },
  treat: { state: "happy", priority: 2, duration: 2 },
  bath: { state: "happy", priority: 2, duration: 3 },
};

/** Ground ponies trot and hop; the winged one swaps some walking for flying. */
export function ponyBehavior(variant: PonyVariant): BehaviorModel {
  const dwell = {
    idle: { min: 3, max: 8 },
    walk: { min: 4, max: 10 },
    hop: { min: 0.5, max: 0.5 },
    sit: { min: 6, max: 15 },
    sleep: { min: 20, max: 40 },
    fly: { min: 4, max: 9 },
  };
  if (variant === "winged") {
    return {
      //       idle  walk   hop   sit  sleep  fly
      states: ["idle", "walk", "hop", "sit", "sleep", "fly"],
      P: [
        [0, 0.35, 0.1, 0.2, 0.1, 0.25],
        [0.45, 0, 0.2, 0.15, 0, 0.2],
        [0.3, 0.3, 0, 0, 0, 0.4],
        [0.6, 0.2, 0, 0, 0.2, 0],
        [0.7, 0, 0, 0.3, 0, 0],
        [0.5, 0.3, 0.2, 0, 0, 0],
      ],
      dwell,
      events: PONY_EVENTS,
    };
  }
  return {
    //       idle  walk   hop   sit  sleep
    states: ["idle", "walk", "hop", "sit", "sleep"],
    P: [
      [0, 0.5, 0.15, 0.25, 0.1],
      [0.5, 0, 0.3, 0.2, 0],
      [0.4, 0.6, 0, 0, 0],
      [0.6, 0.2, 0, 0, 0.2],
      [0.7, 0, 0, 0.3, 0],
    ],
    dwell,
    events: PONY_EVENTS,
  };
}
