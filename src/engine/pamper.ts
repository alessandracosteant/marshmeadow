/**
 * Pamper mode. Brushing is measured as the pointer's path over a pet's
 * hitbox per second: an exponential moving average of speed (time constant
 * TAU), and the pet enjoys it once the rate stays above THRESHOLD for HOLD
 * seconds. A short cooldown avoids a stream of rewards.
 */
export const BRUSH = { tau: 0.4, threshold: 40, hold: 0.8, cooldown: 2 } as const;

export class BrushMeter {
  /** Smoothed brushing speed, art px per second. */
  rate = 0;
  private above = 0;
  private cool = 0;

  /**
   * Feed `distance` art px of pointer travel over the pet during `dt` seconds
   * (0 when the pointer is elsewhere). Returns true when the pet is brushed.
   */
  add(distance: number, dt: number): boolean {
    if (dt <= 0) return false;
    const k = 1 - Math.exp(-dt / BRUSH.tau);
    this.rate += (distance / dt - this.rate) * k;
    this.cool = Math.max(0, this.cool - dt);
    this.above = this.rate >= BRUSH.threshold ? this.above + dt : 0;
    if (this.above >= BRUSH.hold && this.cool === 0) {
      this.above = 0;
      this.cool = BRUSH.cooldown;
      return true;
    }
    return false;
  }
}
