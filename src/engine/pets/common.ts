/** Shared animation recipe for small ground pets (and floaters). */
import { bob, blinkAt, legCycle, withAll, zip } from "../sprite/derive.ts";
import type { Animation, FrameOps } from "../sprite/types.ts";

export interface LegParts {
  layer: string;
  stand: string;
  stepA: string;
  stepB: string;
  tuck: string;
}

export function standardAnimations(
  upper: readonly string[],
  legs: LegParts,
  opts: { wag?: string; float?: boolean } = {},
): Record<string, Animation> {
  const down = (dy: number): FrameOps => ({ offset: Object.fromEntries(upper.map((l) => [l, [0, dy] as const])) });
  const tucked: FrameOps = { swap: { [legs.layer]: legs.tuck }, offset: { [legs.layer]: [0, -1] } };
  const wag = (dx: number): FrameOps => (opts.wag ? { offset: { [opts.wag]: [dx, 0] } } : {});
  const anims: Record<string, Animation> = {
    idle: { fps: 4, loop: true, frames: blinkAt(zip(bob(upper, [0, 0, 0, 1, 1, 1, 0, 0]), [wag(0), wag(0), wag(-1), wag(-1)]), 6) },
    walk: {
      fps: 8,
      loop: true,
      frames: zip(legCycle(legs.layer, [legs.stand, legs.stepA, legs.stand, legs.stepB]), bob(upper, [0, 1, 0, 1])),
    },
    sit: { fps: 3, loop: true, frames: blinkAt(withAll(zip([{}, {}, {}, {}, {}, {}], [wag(0), wag(-1)]), { ...down(1), ...tucked }), 4) },
    sleep: { fps: 2, loop: true, frames: withAll(bob(upper, [1, 1, 2, 2]), { ...tucked, blink: true }) },
    hop: { fps: 10, loop: false, frames: [down(1), {}, tucked, {}, down(1)] },
    happy: { fps: 8, loop: true, frames: zip(bob(upper, [1, 1, 0, 0]), [{ blink: true }, { blink: true }, wag(-1), wag(0)]) },
  };
  if (opts.float) {
    // Floating: legs dangle (stepped slowly), a gentle in-frame bob.
    anims["fly"] = {
      fps: 4,
      loop: true,
      frames: zip(legCycle(legs.layer, [legs.stand, legs.stand, legs.stepB, legs.stepB]), bob(upper, [0, 0, 1, 1])),
    };
  }
  return anims;
}
