/**
 * A thrown star: gravity, air drag, floor friction and bounces with a
 * coefficient of restitution e (v_y <- -e v_y). Free flight is integrated
 * exactly (constant gravity => parabola), with the impact time solved inside
 * the step, so the energy can only go down. Screen coordinates: y grows down.
 */
import type { Vec2 } from "./vec.ts";

export interface StarParams {
  /** Gravity, px/s^2 (positive = down). */
  g: number;
  /** Restitution in [0, 1). */
  e: number;
  /** Air drag rate, 1/s: v <- v exp(-drag dt). */
  drag: number;
  /** Ground friction coefficient: |a_x| = mu g while sliding. */
  mu: number;
  floor: number;
  left: number;
  right: number;
  /** Rest threshold on |v|, px/s. */
  epsilon: number;
}

export interface Star {
  pos: Vec2;
  vel: Vec2;
  resting: boolean;
}

export const DEFAULT_STAR: StarParams = { g: 900, e: 0.6, drag: 0.15, mu: 0.5, floor: 0, left: 0, right: 0, epsilon: 8 };

export const starEnergy = (s: Star, p: StarParams): number => 0.5 * (s.vel.x ** 2 + s.vel.y ** 2) + p.g * (p.floor - s.pos.y);

function stepVertical(s: Star, p: StarParams, dt: number): void {
  let t = dt;
  let { y } = s.pos;
  let vy = s.vel.y;
  for (let bounces = 0; t > 0 && bounces < 16; bounces++) {
    // Solve floor = y + vy tau + g tau^2 / 2 for the first tau > 0.
    const a = 0.5 * p.g;
    const disc = vy * vy - 4 * a * (y - p.floor);
    // Already on the floor and moving down: the impact is now. (Rounding can
    // otherwise give a tiny negative tau and let gravity add energy.)
    const touching = y >= p.floor - 1e-9 && vy >= 0;
    const tau = touching ? 0 : disc >= 0 ? (-vy + Math.sqrt(disc)) / (2 * a) : Infinity;
    if (tau > t || tau < 0) {
      y += vy * t + a * t * t;
      vy += p.g * t;
      t = 0;
    } else {
      y = p.floor;
      vy = -p.e * (vy + p.g * tau);
      t -= tau;
      if (Math.abs(vy) < p.epsilon) {
        vy = 0;
        t = 0;
      }
    }
  }
  s.pos.y = Math.min(y, p.floor);
  s.vel.y = vy;
}

export function stepStar(s: Star, p: StarParams, dt: number): void {
  if (s.resting) return;
  const onFloor = s.pos.y >= p.floor && s.vel.y === 0;

  if (!onFloor) stepVertical(s, p, dt);

  // Horizontal: move, then mirror off the walls with restitution.
  s.pos.x += s.vel.x * dt;
  if (s.pos.x < p.left) {
    s.pos.x = 2 * p.left - s.pos.x;
    s.vel.x = -p.e * s.vel.x;
  } else if (s.pos.x > p.right) {
    s.pos.x = 2 * p.right - s.pos.x;
    s.vel.x = -p.e * s.vel.x;
  }
  s.pos.x = Math.min(Math.max(s.pos.x, p.left), p.right);

  // Losses: air drag always, Coulomb friction while sliding on the floor.
  const k = Math.exp(-p.drag * dt);
  s.vel.x *= k;
  s.vel.y *= k;
  if (s.pos.y >= p.floor && s.vel.y === 0) {
    const dv = p.mu * p.g * dt;
    s.vel.x = Math.abs(s.vel.x) <= dv ? 0 : s.vel.x - Math.sign(s.vel.x) * dv;
  }

  if (s.pos.y >= p.floor && Math.hypot(s.vel.x, s.vel.y) < p.epsilon) {
    s.vel.x = 0;
    s.vel.y = 0;
    s.resting = true;
  }
}

/** Predicted positions every `dt` up to `tMax`, for interception. */
export function predictStar(s: Star, p: StarParams, dt: number, tMax: number): Vec2[] {
  const ghost: Star = { pos: { ...s.pos }, vel: { ...s.vel }, resting: s.resting };
  const out: Vec2[] = [{ ...ghost.pos }];
  for (let t = 0; t < tMax; t += dt) {
    stepStar(ghost, p, dt);
    out.push({ ...ghost.pos });
  }
  return out;
}
