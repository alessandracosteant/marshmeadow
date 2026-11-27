/**
 * Fixed-capacity particle pool: no allocation after construction. Opacity
 * fades linearly, alpha(t) = 1 - t / T.
 */
export interface Particle {
  alive: boolean;
  kind: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Acceleration on y (negative floats up, e.g. bubbles). */
  ay: number;
  age: number;
  life: number;
}

export class ParticlePool {
  readonly capacity: number;
  readonly items: readonly Particle[];
  private readonly free: number[];

  constructor(capacity: number) {
    this.capacity = capacity;
    this.items = Array.from({ length: capacity }, () => ({ alive: false, kind: 0, x: 0, y: 0, vx: 0, vy: 0, ay: 0, age: 0, life: 1 }));
    this.free = Array.from({ length: capacity }, (_, i) => capacity - 1 - i);
  }

  get active(): number {
    return this.capacity - this.free.length;
  }

  /** Returns the particle, or null when the pool is full (the spawn is dropped). */
  spawn(kind: number, x: number, y: number, vx: number, vy: number, life: number, ay = 0): Particle | null {
    const i = this.free.pop();
    if (i === undefined) return null;
    const p = this.items[i] as Particle;
    p.alive = true;
    p.kind = kind;
    p.x = x;
    p.y = y;
    p.vx = vx;
    p.vy = vy;
    p.ay = ay;
    p.age = 0;
    p.life = life;
    return p;
  }

  update(dt: number): void {
    this.items.forEach((p, i) => {
      if (!p.alive) return;
      p.age += dt;
      if (p.age >= p.life) {
        p.alive = false;
        this.free.push(i);
        return;
      }
      p.vy += p.ay * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    });
  }

  clear(): void {
    this.items.forEach((p, i) => {
      if (p.alive) {
        p.alive = false;
        this.free.push(i);
      }
    });
  }
}

export const particleAlpha = (p: Particle): number => Math.max(0, 1 - p.age / p.life);
