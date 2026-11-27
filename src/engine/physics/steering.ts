/** Steering behaviours (Reynolds 1999): seek, arrive, and interception. */
import { type Vec2, dist, len, limit, scale, sub } from "./vec.ts";

export interface Agent {
  pos: Vec2;
  vel: Vec2;
  maxSpeed: number;
  maxForce: number;
  /**
   * Seconds to reach the desired velocity (steer = (desired - v) / reaction).
   * Arrive is overdamped, so it never overshoots, when reaction <= slowRadius / (4 maxSpeed).
   */
  reaction?: number;
}

export const DEFAULT_REACTION = 0.1;

const steer = (a: Agent, desired: Vec2): Vec2 =>
  limit(scale(sub(desired, a.vel), 1 / (a.reaction ?? DEFAULT_REACTION)), a.maxForce);

/** Steering force towards `target` at full speed. */
export function seek(a: Agent, target: Vec2): Vec2 {
  const desired = sub(target, a.pos);
  const d = len(desired);
  return steer(a, d === 0 ? { x: 0, y: 0 } : scale(desired, a.maxSpeed / d));
}

/** Like seek, but the desired speed ramps down linearly inside `slowRadius`. */
export function arrive(a: Agent, target: Vec2, slowRadius: number): Vec2 {
  const desired = sub(target, a.pos);
  const d = len(desired);
  if (d === 0) return steer(a, { x: 0, y: 0 });
  return steer(a, scale(desired, (a.maxSpeed * Math.min(1, d / slowRadius)) / d));
}

/** Semi-implicit Euler: v += F dt (|v| <= maxSpeed), then p += v dt. */
export function integrate(a: Agent, force: Vec2, dt: number): void {
  a.vel = limit({ x: a.vel.x + force.x * dt, y: a.vel.y + force.y * dt }, a.maxSpeed);
  a.pos = { x: a.pos.x + a.vel.x * dt, y: a.pos.y + a.vel.y * dt };
}

/**
 * Earliest t in [0, tMax] with |target(t) - from| <= vMax t: first a coarse
 * scan over `steps` cells, then bisection inside the first cell that works.
 * Returns null when the pet cannot catch the target in time.
 */
export function interceptTime(
  target: (t: number) => Vec2,
  from: Vec2,
  vMax: number,
  tMax: number,
  steps = 64,
  iterations = 40,
): number | null {
  const gap = (t: number): number => dist(target(t), from) - vMax * t;
  if (gap(0) <= 0) return 0;
  let prev = 0;
  for (let i = 1; i <= steps; i++) {
    const t = (tMax * i) / steps;
    if (gap(t) <= 0) {
      let lo = prev;
      let hi = t;
      for (let k = 0; k < iterations; k++) {
        const mid = (lo + hi) / 2;
        if (gap(mid) <= 0) hi = mid;
        else lo = mid;
      }
      return hi;
    }
    prev = t;
  }
  return null;
}

/** Turns sampled positions (every `dt`) into a continuous trajectory by linear interpolation. */
export function sampledTrajectory(samples: readonly Vec2[], dt: number): (t: number) => Vec2 {
  return (t) => {
    const last = samples.length - 1;
    const f = Math.min(Math.max(t / dt, 0), last);
    const i = Math.min(Math.floor(f), last - 1);
    const a = samples[Math.max(i, 0)] as Vec2;
    const b = samples[Math.max(i + 1, 0)] ?? a;
    const u = f - i;
    return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u };
  };
}
