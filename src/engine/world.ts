/**
 * The pet world, with no DOM: pets driven by their behaviour chains, walking,
 * hopping and flying, a thrown star they chase, and effect particles.
 * Units are art pixels (one sprite pixel); y grows downwards.
 */
import { BehaviorMachine } from "./behavior.ts";
import { FX, type FxKind } from "./fx.ts";
import { type Hover, hoverY, randomPhase } from "./physics/flight.ts";
import { ParticlePool } from "./physics/particles.ts";
import { DEFAULT_STAR, type Star, type StarParams, predictStar, stepStar } from "./physics/star.ts";
import { type Agent, arrive, integrate, interceptTime, sampledTrajectory } from "./physics/steering.ts";
import { speciesDef } from "./pets/registry.ts";
import { createRng, type Rng } from "./rng.ts";
import type { SpriteDef } from "./sprite/types.ts";

export interface PetSpec {
  id: string;
  name: string;
  species: string;
  variant: string;
  palette: string;
  seed: number;
  accessories?: readonly string[];
}
export type ParticleMode = "full" | "reduced" | "off";

export const SPRITE = 24;
export const GROUND_MARGIN = 4;
const WALK_SPEED = 14;
const CHASE_SPEED = 34;
const FLY_SPEED = 18;
const FLY_ALTITUDE = 16;
const HOP = { duration: 0.5, height: 7 };
const STAR_RADIUS = 3;
const STAR_LINGER = 4;
const CATCH_DISTANCE = 7;

export class PetActor {
  readonly spec: PetSpec;
  readonly def: SpriteDef;
  readonly machine: BehaviorMachine;
  readonly rng: Rng;
  readonly winged: boolean;
  readonly sparkles: boolean;
  x: number;
  facing: 1 | -1;
  altitude = 0;
  /** State at the start of the last step, for render interpolation. */
  prevX: number;
  prevLift = 0;
  hopT = -1;
  animTime = 0;
  /** Sprite animation currently shown. */
  anim = "idle";
  private lastState: string;
  private fxTimer = 0;
  private hover: Hover;
  private agent: Agent | null = null;
  private replanIn = 0;
  private aim: { x: number; y: number } | null = null;

  constructor(spec: PetSpec, x: number, facing: 1 | -1) {
    this.spec = spec;
    this.rng = createRng(spec.seed);
    const species = speciesDef(spec.species);
    if (!species) throw new Error(`Unknown species "${spec.species}"`);
    this.def = species.sprite(spec.variant);
    this.machine = new BehaviorMachine(species.behavior(spec.variant), this.rng);
    this.winged = species.winged(spec.variant);
    this.sparkles = species.sparkles(spec.variant);
    this.x = x;
    this.prevX = x;
    this.facing = facing;
    this.lastState = this.machine.state;
    this.hover = { y0: 0, amplitude: 1.5, frequency: 0.5, phase: randomPhase(this.rng) };
  }

  get hopOffset(): number {
    if (this.hopT < 0) return 0;
    const u = this.hopT / HOP.duration;
    return 4 * HOP.height * u * (1 - u);
  }

  /** Centre of the sprite, in world units. */
  centre(world: World): { x: number; y: number } {
    return { x: this.x, y: world.groundY - SPRITE / 2 - this.altitude - this.hopOffset };
  }

  /** Altitude plus hop: how far the sprite floats above the ground. */
  get lift(): number {
    return this.altitude + this.hopOffset;
  }

  step(world: World, dt: number): void {
    this.prevX = this.x;
    this.prevLift = this.lift;
    const m = this.machine;
    m.step(dt);
    if (m.state === "chase" && !world.star) m.endEvent();
    const state = m.state;
    if (state !== this.lastState) this.enter(state);
    this.lastState = state;
    this.animTime += dt * (world.reducedMotion ? 0.5 : 1);

    const half = SPRITE / 2;
    const speedK = world.reducedMotion ? 0.6 : 1;
    let targetAlt = 0;

    switch (state) {
      case "walk":
        this.x += this.facing * WALK_SPEED * speedK * dt;
        break;
      case "fly":
        if (this.winged) {
          targetAlt = FLY_ALTITUDE + (world.reducedMotion ? 0 : hoverY(this.hover, world.time));
          this.x += this.facing * FLY_SPEED * speedK * dt;
        }
        break;
      case "hop":
        if (this.hopT < 0) this.hopT = 0;
        this.x += this.facing * 8 * dt;
        break;
      case "chase":
        targetAlt = this.chase(world, dt);
        break;
      case "happy": {
        const why = m.activeEvent;
        if (why === "bath") this.emitEvery(world, dt, 0.12, FX.bubble, 0, -4);
        else if (why === "treat") this.emitEvery(world, dt, 0.25, FX.crumb, this.facing * 8, -6);
        else this.emitEvery(world, dt, 0.35, this.sparkles || why === "brushed" ? FX.sparkle : FX.heart);
        break;
      }
      case "sleep":
        this.emitEvery(world, dt, 1.6, FX.zzz);
        break;
    }

    if (this.hopT >= 0) {
      this.hopT += dt;
      if (this.hopT >= HOP.duration) this.hopT = -1;
    }
    if (state !== "chase" || !this.winged) {
      this.altitude += (targetAlt - this.altitude) * Math.min(1, dt * 2.5);
      if (this.altitude < 0.05) this.altitude = 0;
    }
    if (this.winged && this.altitude > 4 && world.particles !== "off" && !world.reducedMotion) {
      this.emitEvery(world, dt, world.particles === "full" ? 0.12 : 0.36, FX.trail, -this.facing * 10, 2);
    }

    // Turn around at the edges.
    if (this.x < half) {
      this.x = half;
      this.facing = 1;
    } else if (this.x > world.width - half) {
      this.x = world.width - half;
      this.facing = -1;
    }

    const flying = this.winged && this.altitude > 2;
    this.anim =
      state === "chase" ? (flying ? "fly" : "walk")
      : state === "happy" || state === "hop" ? state
      : flying ? "fly"
      : state;
  }

  /** Click: a hop with hearts. Works even when an event outranks the hop. */
  poke(world: World): void {
    this.machine.trigger("petted");
    world.burst(this.centre(world), FX.heart, 3);
  }

  private enter(state: string): void {
    this.animTime = 0;
    this.fxTimer = 0;
    if (state === "walk" || state === "fly") this.facing = this.rng.next() < 0.5 ? -1 : 1;
    if (state === "hop") this.hopT = 0;
    if (state === "chase") {
      this.agent = null;
      this.replanIn = 0;
    }
  }

  private emitEvery(world: World, dt: number, every: number, kind: FxKind, dx = 0, dy = -SPRITE / 2): void {
    this.fxTimer += dt;
    if (this.fxTimer < every) return;
    this.fxTimer -= every;
    const c = this.centre(world);
    world.emit(kind, c.x + dx + this.rng.range(-4, 4), c.y + dy);
  }

  /** Moves towards the star; returns the target altitude. */
  private chase(world: World, dt: number): number {
    const star = world.star;
    if (!star) return 0;
    const c = this.centre(world);
    if (Math.hypot(star.pos.x - c.x, star.pos.y - c.y) < CATCH_DISTANCE + (this.winged ? 2 : 0)) {
      world.catchStar(this);
      return this.altitude;
    }
    if (!this.winged) {
      const dx = star.pos.x - this.x;
      this.facing = dx >= 0 ? 1 : -1;
      this.x += Math.sign(dx) * Math.min(Math.abs(dx), CHASE_SPEED * dt);
      // Ground pets catch the star once it is low enough to reach.
      if (Math.abs(dx) < CATCH_DISTANCE && star.pos.y > world.groundY - SPRITE) world.catchStar(this);
      return 0;
    }
    // Winged: aim where the star will be (interception), steer there with arrive.
    this.agent ??= { pos: c, vel: { x: 0, y: 0 }, maxSpeed: 45, maxForce: 400 };
    this.agent.pos = c;
    this.replanIn -= dt;
    if (this.replanIn <= 0 || !this.aim) {
      this.replanIn = 0.25;
      const sdt = 1 / 30;
      const path = sampledTrajectory(predictStar(star, world.starParams, sdt, 3), sdt);
      const t = interceptTime(path, c, this.agent.maxSpeed, 3);
      this.aim = path(t ?? 3);
    }
    integrate(this.agent, arrive(this.agent, this.aim, 12), dt);
    this.x = this.agent.pos.x;
    this.facing = this.agent.vel.x >= 0 ? 1 : -1;
    this.altitude = Math.min(Math.max(0, world.groundY - SPRITE / 2 - this.agent.pos.y), world.groundY - SPRITE);
    return this.altitude;
  }
}

export class World {
  width: number;
  height: number;
  reducedMotion = false;
  particles: ParticleMode = "full";
  time = 0;
  star: Star | null = null;
  starPrev = { x: 0, y: 0 };
  starParams: StarParams;
  readonly fx = new ParticlePool(64);
  readonly rng: Rng;
  pets: PetActor[] = [];
  /** Seconds left of the celebration rainbow (0 = none). */
  rainbowLeft = 0;
  private starRest = 0;
  private fxSkip = 0;

  constructor(width: number, height: number, seed = 1) {
    this.width = width;
    this.height = height;
    this.rng = createRng(seed);
    this.starParams = { ...DEFAULT_STAR, g: 260, epsilon: 4, floor: 0, right: width };
    this.resize(width, height);
  }

  get groundY(): number {
    return this.height - GROUND_MARGIN;
  }

  resize(width: number, height: number): void {
    this.width = Math.max(SPRITE, width);
    this.height = Math.max(SPRITE + GROUND_MARGIN, height);
    this.starParams = { ...this.starParams, floor: this.groundY - STAR_RADIUS, left: STAR_RADIUS, right: this.width - STAR_RADIUS };
    for (const p of this.pets) p.x = Math.min(Math.max(p.x, SPRITE / 2), this.width - SPRITE / 2);
  }

  /** Adds new pets, drops removed ones, keeps the rest where they are. */
  sync(specs: readonly PetSpec[], positions: Readonly<Record<string, { x: number; facing: 1 | -1 }>> = {}): void {
    const old = new Map(this.pets.map((p) => [p.spec.id, p]));
    this.pets = specs.map((s) => {
      const existing = old.get(s.id);
      if (existing && existing.spec.species === s.species && existing.spec.variant === s.variant) {
        Object.assign(existing.spec, { name: s.name, palette: s.palette, accessories: s.accessories ?? [] });
        return existing;
      }
      const pos = positions[s.id];
      const x = pos?.x ?? this.rng.range(SPRITE / 2, this.width - SPRITE / 2);
      return new PetActor({ ...s }, x, pos?.facing ?? (this.rng.next() < 0.5 ? -1 : 1));
    });
  }

  positions(): Record<string, { x: number; facing: 1 | -1 }> {
    return Object.fromEntries(this.pets.map((p) => [p.spec.id, { x: Math.round(p.x * 10) / 10, facing: p.facing }]));
  }

  step(dt: number): void {
    this.time += dt;
    if (this.star) {
      this.starPrev = { ...this.star.pos };
      stepStar(this.star, this.starParams, dt);
      if (this.star.resting) {
        this.starRest += dt;
        if (this.starRest > STAR_LINGER) this.star = null;
      }
    }
    for (const p of this.pets) p.step(this, dt);
    this.fx.update(dt);
    this.rainbowLeft = Math.max(0, this.rainbowLeft - dt);
  }

  pet(id: string): PetActor | undefined {
    return this.pets.find((p) => p.spec.id === id);
  }

  /** Work reaction: a file was saved. One pet does a happy little dance. */
  fileSaved(): void {
    const p = this.pets.length ? this.rng.pick(this.pets) : undefined;
    if (p?.machine.trigger("fileSaved")) this.burst(p.centre(this), FX.heart, 2);
  }

  /** Work reaction: errors back to zero. A rainbow and everyone celebrates. */
  errorsCleared(seconds: number): void {
    this.rainbowLeft = seconds;
    for (const p of this.pets) p.machine.trigger("celebrate");
  }

  /** Pamper mode: "brushed", "treat" or "bath". */
  pamper(id: string, action: "brushed" | "treat" | "bath"): boolean {
    const p = this.pet(id);
    return p ? p.machine.trigger(action) : false;
  }

  throwStar(): void {
    const fromLeft = this.rng.next() < 0.5;
    const x = fromLeft ? STAR_RADIUS + 2 : this.width - STAR_RADIUS - 2;
    const y = Math.max(STAR_RADIUS, this.groundY - SPRITE - 10);
    const vx = (fromLeft ? 1 : -1) * this.rng.range(50, 90) * Math.min(1, this.width / 160);
    this.star = { pos: { x, y }, vel: { x: vx, y: -this.rng.range(70, 110) }, resting: false };
    this.starPrev = { x, y };
    this.starRest = 0;
    for (const p of this.pets) p.machine.trigger("chaseStar");
  }

  catchStar(by: PetActor): void {
    if (!this.star) return;
    const at = { ...this.star.pos };
    this.star = null;
    for (const p of this.pets) if (p.machine.state === "chase") p.machine.endEvent();
    by.machine.trigger("celebrate");
    this.burst(at, by.sparkles ? FX.sparkle : FX.heart, 4);
  }

  emit(kind: FxKind, x: number, y: number): void {
    if (this.particles === "off") return;
    if (this.particles === "reduced" || this.reducedMotion) {
      this.fxSkip = (this.fxSkip + 1) % 3;
      if (this.fxSkip !== 0) return;
    }
    // Bubbles get an upward push (negative ay) and live longer; crumbs fall.
    if (kind === FX.bubble) this.fx.spawn(kind, x, y, this.rng.range(-6, 6), -4, 2, -18);
    else if (kind === FX.crumb) this.fx.spawn(kind, x, y, this.rng.range(-8, 8), -10, 0.7, 60);
    else this.fx.spawn(kind, x, y, this.rng.range(-4, 4), kind === FX.trail ? 0 : -14, kind === FX.trail ? 0.6 : 1.2);
  }

  burst(at: { x: number; y: number }, kind: FxKind, n: number): void {
    for (let i = 0; i < n; i++) this.emit(kind, at.x + this.rng.range(-6, 6), at.y - 8 + this.rng.range(-3, 3));
  }
}
