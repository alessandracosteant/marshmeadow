import { describe, expect, it } from "vitest";
import { hoverY, randomPhase } from "../../src/engine/physics/flight.ts";
import { ParticlePool, particleAlpha } from "../../src/engine/physics/particles.ts";
import { DEFAULT_STAR, type Star, type StarParams, predictStar, starEnergy, stepStar } from "../../src/engine/physics/star.ts";
import { type Agent, arrive, integrate, interceptTime, sampledTrajectory, seek } from "../../src/engine/physics/steering.ts";
import { FixedTimestep } from "../../src/engine/physics/timestep.ts";
import { dist, len } from "../../src/engine/physics/vec.ts";
import { createRng } from "../../src/engine/rng.ts";

describe("fixed timestep", () => {
  it("runs one step per 1/60 s and returns the leftover as alpha", () => {
    const ts = new FixedTimestep();
    let steps = 0;
    const alpha = ts.advance(0.05, () => steps++); // 3 steps = 0.05 s exactly, minus float noise
    expect(steps + alpha).toBeCloseTo(3, 9);
  });

  it("clamps long frames so a 5 s stall runs at most 15 steps (no spiral of death)", () => {
    const ts = new FixedTimestep();
    let steps = 0;
    ts.advance(5, () => steps++);
    expect(steps).toBe(15);
  });

  it("gives the same total for many small frames as for one big one", () => {
    const a = new FixedTimestep();
    const b = new FixedTimestep();
    let sa = 0;
    let sb = 0;
    for (let i = 0; i < 100; i++) a.advance(0.01, () => sa++);
    b.advance(0.2, () => sb++);
    b.advance(0.2, () => sb++);
    b.advance(0.2, () => sb++);
    b.advance(0.2, () => sb++);
    b.advance(0.2, () => sb++);
    expect(Math.abs(sa - sb)).toBeLessThanOrEqual(1);
  });
});

describe("flight", () => {
  it("oscillates around y0 with amplitude A and period 1/f", () => {
    const h = { y0: 50, amplitude: 3, frequency: 0.5, phase: randomPhase(createRng(4)) };
    for (let t = 0; t < 4; t += 0.1) {
      expect(Math.abs(hoverY(h, t) - 50)).toBeLessThanOrEqual(3 + 1e-12);
      expect(hoverY(h, t + 2)).toBeCloseTo(hoverY(h, t), 9);
    }
  });

  it("gives different pets different phases", () => {
    const rng = createRng(1);
    expect(randomPhase(rng)).not.toBe(randomPhase(rng));
  });
});

const box = (over: Partial<StarParams> = {}): StarParams => ({ ...DEFAULT_STAR, floor: 200, left: 0, right: 400, ...over });
const star = (x: number, y: number, vx: number, vy: number): Star => ({ pos: { x, y }, vel: { x: vx, y: vy }, resting: false });

describe("thrown star", () => {
  it("never gains energy, whatever the throw", () => {
    const rng = createRng(11);
    for (let k = 0; k < 50; k++) {
      const p = box({ e: rng.range(0, 0.95), drag: rng.range(0, 0.5), mu: rng.range(0, 1) });
      const s = star(rng.range(0, 400), rng.range(0, 200), rng.range(-800, 800), rng.range(-800, 400));
      let e = starEnergy(s, p);
      for (let i = 0; i < 600; i++) {
        stepStar(s, p, 1 / 60);
        const now = starEnergy(s, p);
        expect(now).toBeLessThanOrEqual(e + 1e-6);
        e = now;
      }
    }
  });

  it("does not gain energy when it starts on the floor moving down (regression)", () => {
    const p = box({ e: 0, drag: 0, mu: 0 });
    const s = star(0, 200, 0, 2.23e-321);
    const before = starEnergy(s, p);
    stepStar(s, p, 1 / 60);
    expect(starEnergy(s, p)).toBeLessThanOrEqual(before + 1e-9);
  });

  it("bounces to h_{n+1} = e^2 h_n", () => {
    const p = box({ e: 0.7, drag: 0, epsilon: 1 });
    const s = star(100, 0, 0, 0);
    const apexes: number[] = [];
    let wasRising = false;
    let top = s.pos.y;
    for (let i = 0; i < 600 * 6; i++) {
      stepStar(s, p, 1 / 600);
      const rising = s.vel.y < 0;
      if (wasRising && !rising) apexes.push(p.floor - top);
      if (rising) top = Math.min(top, s.pos.y);
      else top = s.pos.y;
      wasRising = rising;
    }
    expect(apexes.length).toBeGreaterThan(3);
    const h0 = 200;
    apexes.slice(0, 4).forEach((h, n) => expect(h / (h0 * 0.49 ** (n + 1))).toBeCloseTo(1, 2));
  });

  it("comes to rest after T_tot = t0 (1 + e) / (1 - e)", () => {
    const e = 0.5;
    const p = box({ e, drag: 0, mu: 1, epsilon: 0.5 });
    const s = star(100, 0, 0, 0);
    const dt = 1 / 2000;
    let t = 0;
    while (!s.resting && t < 10) {
      stepStar(s, p, dt);
      t += dt;
    }
    const t0 = Math.sqrt((2 * 200) / p.g);
    expect(s.resting).toBe(true);
    expect(t / ((t0 * (1 + e)) / (1 - e))).toBeCloseTo(1, 2);
  });

  it("stays inside the walls and on or above the floor", () => {
    const p = box();
    const s = star(390, 150, 2000, -300);
    for (let i = 0; i < 600; i++) {
      stepStar(s, p, 1 / 60);
      expect(s.pos.x).toBeGreaterThanOrEqual(0);
      expect(s.pos.x).toBeLessThanOrEqual(400);
      expect(s.pos.y).toBeLessThanOrEqual(200);
    }
    expect(s.resting).toBe(true);
  });
});

describe("steering", () => {
  const agent = (): Agent => ({ pos: { x: 0, y: 0 }, vel: { x: 0, y: 0 }, maxSpeed: 60, maxForce: 200 });

  it("seek never exceeds max force and max speed", () => {
    const a = agent();
    for (let i = 0; i < 300; i++) {
      const f = seek(a, { x: 500, y: 100 });
      expect(len(f)).toBeLessThanOrEqual(200 + 1e-9);
      integrate(a, f, 1 / 60);
      expect(len(a.vel)).toBeLessThanOrEqual(60 + 1e-9);
    }
  });

  it("arrive settles on the target without flying past it", () => {
    const a = agent();
    const target = { x: 120, y: 0 };
    let maxX = 0;
    for (let i = 0; i < 60 * 10; i++) {
      integrate(a, arrive(a, target, 40), 1 / 60);
      maxX = Math.max(maxX, a.pos.x);
    }
    expect(dist(a.pos, target)).toBeLessThan(0.5);
    expect(len(a.vel)).toBeLessThan(0.5);
    expect(maxX).toBeLessThan(121);
  });

  it("overshoots when the reaction time breaks tau <= R / (4 v_max)", () => {
    // R = 40, v_max = 60 -> limit 0.167 s; tau = 1 s is underdamped.
    const a = { ...agent(), reaction: 1 };
    let maxX = 0;
    for (let i = 0; i < 60 * 10; i++) {
      integrate(a, arrive(a, { x: 120, y: 0 }, 40), 1 / 60);
      maxX = Math.max(maxX, a.pos.x);
    }
    expect(maxX).toBeGreaterThan(121);
  });

  it("finds the closed-form intercept time for a target in straight-line motion", () => {
    // |p0 + u t - q| = s t with p0 = (100, 0), u = (0, 30), q = 0, s = 50:
    // 100^2 + 900 t^2 = 2500 t^2  ->  t = 100 / 40 = 2.5
    const t = interceptTime((t) => ({ x: 100, y: 30 * t }), { x: 0, y: 0 }, 50, 10);
    expect(t).toBeCloseTo(2.5, 6);
  });

  it("returns null when the target is out of reach and 0 when already caught", () => {
    expect(interceptTime((t) => ({ x: 100 + 80 * t, y: 0 }), { x: 0, y: 0 }, 50, 10)).toBeNull();
    expect(interceptTime(() => ({ x: 0, y: 0 }), { x: 0, y: 0 }, 50, 10)).toBe(0);
  });

  it("intercepts a predicted star trajectory at a point the pet can reach in time", () => {
    const p = box();
    const s = star(50, 50, 300, -200);
    const dt = 1 / 60;
    const path = sampledTrajectory(predictStar(s, p, dt, 4), dt);
    const pet = { x: 350, y: 120 };
    const t = interceptTime(path, pet, 120, 4);
    expect(t).not.toBeNull();
    expect(dist(path(t as number), pet)).toBeLessThanOrEqual(120 * (t as number) + 1e-6);
  });
});

describe("particle pool", () => {
  it("never holds more than its capacity and reuses dead slots", () => {
    const pool = new ParticlePool(4);
    for (let i = 0; i < 4; i++) expect(pool.spawn(0, 0, 0, 0, 0, 1)).not.toBeNull();
    expect(pool.spawn(0, 0, 0, 0, 0, 1)).toBeNull();
    expect(pool.items).toHaveLength(4);
    pool.update(1.01);
    expect(pool.active).toBe(0);
    const again = pool.spawn(1, 5, 5, 0, 0, 1);
    expect(pool.items).toContain(again);
  });

  it("fades with alpha = 1 - t / T", () => {
    const pool = new ParticlePool(1);
    const p = pool.spawn(0, 0, 0, 10, 0, 2);
    pool.update(0.5);
    expect(particleAlpha(p!)).toBeCloseTo(0.75, 12);
    expect(p!.x).toBeCloseTo(5, 12);
  });

  it("lets bubbles float up with negative ay", () => {
    const pool = new ParticlePool(1);
    const p = pool.spawn(0, 0, 0, 0, 0, 5, -20)!;
    pool.update(1);
    expect(p.y).toBeLessThan(0);
  });
});
