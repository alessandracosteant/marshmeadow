import type { Rng } from "../rng.ts";

export interface Hover {
  y0: number;
  amplitude: number;
  frequency: number;
  phase: number;
}

/** y = y0 + A sin(2 pi f t + phi). */
export const hoverY = (h: Hover, t: number): number => h.y0 + h.amplitude * Math.sin(2 * Math.PI * h.frequency * t + h.phase);

/** Random phase per pet, so that winged pets never bob in sync. */
export const randomPhase = (rng: Rng): number => rng.range(0, 2 * Math.PI);
