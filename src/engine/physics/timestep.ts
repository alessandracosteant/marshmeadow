/**
 * Fixed timestep with an accumulator (Fiedler, "Fix Your Timestep!").
 * Physics always advances by exactly `dt`; rendering interpolates between
 * the last two physics states with alpha = accumulator / dt.
 */
export const DT = 1 / 60;
/** Longest frame we try to catch up on; beyond this time is dropped (no spiral of death). */
export const MAX_FRAME = 0.25;

export class FixedTimestep {
  readonly dt: number;
  readonly maxFrame: number;
  private accumulator = 0;

  constructor(dt = DT, maxFrame = MAX_FRAME) {
    this.dt = dt;
    this.maxFrame = maxFrame;
  }

  /**
   * Feeds `frameSeconds` of wall time, calls `step(dt)` as many times as fit,
   * and returns the interpolation factor alpha in [0, 1).
   */
  advance(frameSeconds: number, step: (dt: number) => void): number {
    this.accumulator += Math.min(Math.max(frameSeconds, 0), this.maxFrame);
    while (this.accumulator >= this.dt) {
      step(this.dt);
      this.accumulator -= this.dt;
    }
    return this.accumulator / this.dt;
  }

  /** Drops leftover time, e.g. after the view was hidden. */
  reset(): void {
    this.accumulator = 0;
  }
}
