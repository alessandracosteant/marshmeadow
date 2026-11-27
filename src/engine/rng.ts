/**
 * Deterministic pseudo-random numbers. Every random choice in the engine
 * goes through an Rng so that simulations and tests are reproducible.
 */

/** Advances a mulberry32 state by one step. Returns [nextState, value in [0, 1)]. */
function step(state: number): [number, number] {
  const s = (state + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return [s, ((t ^ (t >>> 14)) >>> 0) / 4294967296];
}

/** Classic mulberry32: a 32-bit generator returning floats in [0, 1). */
export function mulberry32(seed: number): () => number {
  let state = seed | 0;
  return () => {
    const [next, value] = step(state);
    state = next;
    return value;
  };
}

export interface Rng {
  /** Float in [0, 1). */
  next(): number;
  /** Float in [lo, hi). */
  range(lo: number, hi: number): number;
  /** Integer in [lo, hi], both inclusive. */
  int(lo: number, hi: number): number;
  pick<T>(items: readonly T[]): T;
  /** Current internal state; `createRng(rng.state)` resumes the same stream. */
  readonly state: number;
}

export function createRng(seed: number): Rng {
  let state = seed | 0;
  const next = (): number => {
    const [s, value] = step(state);
    state = s;
    return value;
  };
  return {
    next,
    range: (lo, hi) => lo + (hi - lo) * next(),
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    pick<T>(items: readonly T[]): T {
      if (items.length === 0) throw new RangeError("pick() from an empty array");
      return items[Math.floor(next() * items.length)] as T;
    },
    get state() {
      return state;
    },
  };
}
