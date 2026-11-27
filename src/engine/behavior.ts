/**
 * Pet behaviour as a semi-Markov chain: an embedded Markov chain P picks the
 * next state, and each state lasts a random dwell time T_i (uniform here).
 * Events interrupt the chain in priority order.
 */
import type { Rng } from "./rng.ts";

export interface Dwell {
  min: number;
  max: number;
}

export interface EventDef {
  /** State shown while the event runs. */
  state: string;
  /** Higher wins. An event only interrupts one of lower or equal priority. */
  priority: number;
  /** Seconds. */
  duration: number;
}

export interface BehaviorModel {
  states: readonly string[];
  /** Row-stochastic transition matrix of the embedded chain. */
  P: readonly (readonly number[])[];
  dwell: Readonly<Record<string, Dwell>>;
  events: Readonly<Record<string, EventDef>>;
}

export const ROW_TOLERANCE = 1e-9;

export const meanDwell = (d: Dwell): number => (d.min + d.max) / 2;

export function validateModel(m: BehaviorModel): string[] {
  const errors: string[] = [];
  const n = m.states.length;
  if (m.P.length !== n) errors.push(`P has ${m.P.length} rows for ${n} states`);
  m.P.forEach((row, i) => {
    const name = m.states[i];
    if (row.length !== n) errors.push(`row ${name} has ${row.length} entries`);
    if (row.some((p) => !(p >= 0))) errors.push(`row ${name} has a negative or NaN entry`);
    const sum = row.reduce((a, b) => a + b, 0);
    if (Math.abs(sum - 1) > ROW_TOLERANCE) errors.push(`row ${name} sums to ${sum}`);
  });
  for (const s of m.states) {
    const d = m.dwell[s];
    if (!d) errors.push(`state ${s} has no dwell time`);
    else if (!(d.min > 0 && d.max >= d.min)) errors.push(`state ${s} has dwell [${d.min}, ${d.max}]`);
  }
  for (const [name, e] of Object.entries(m.events)) {
    if (!(e.duration > 0)) errors.push(`event ${name} has duration ${e.duration}`);
  }
  return errors;
}

const edges = (P: readonly (readonly number[])[], i: number): number[] => (P[i] ?? []).flatMap((p, j) => (p > 0 ? [j] : []));

/** Breadth-first levels from state 0 (-1 = unreachable). */
function levels(P: readonly (readonly number[])[]): number[] {
  const lvl = P.map(() => -1);
  lvl[0] = 0;
  const queue = [0];
  for (let q = 0; q < queue.length; q++) {
    const u = queue[q] as number;
    for (const v of edges(P, u)) {
      if (lvl[v] === -1) {
        lvl[v] = (lvl[u] as number) + 1;
        queue.push(v);
      }
    }
  }
  return lvl;
}

/** Every state reaches every other: all reachable from 0, and 0 from all. */
export function isIrreducible(P: readonly (readonly number[])[]): boolean {
  const transpose = P.map((_, i) => P.map((row) => row[i] ?? 0));
  return levels(P).every((l) => l >= 0) && levels(transpose).every((l) => l >= 0);
}

const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));

/**
 * Period of an irreducible chain: gcd over all edges u -> v of
 * level(u) + 1 - level(v). The chain is aperiodic iff the period is 1.
 */
export function period(P: readonly (readonly number[])[]): number {
  const lvl = levels(P);
  let g = 0;
  P.forEach((_, u) => {
    for (const v of edges(P, u)) g = gcd(g, (lvl[u] as number) + 1 - (lvl[v] as number));
  });
  return g;
}

/** Stationary distribution by power iteration: pi <- pi P until it stops moving. */
export function stationary(P: readonly (readonly number[])[], tol = 1e-13, maxIter = 100_000): number[] {
  const n = P.length;
  let pi = Array<number>(n).fill(1 / n);
  for (let k = 0; k < maxIter; k++) {
    const next = Array<number>(n).fill(0);
    pi.forEach((p, i) => (P[i] ?? []).forEach((pij, j) => (next[j] = (next[j] as number) + p * pij)));
    const delta = next.reduce((acc, x, j) => acc + Math.abs(x - (pi[j] as number)), 0);
    pi = next;
    if (delta < tol) return pi;
  }
  throw new Error("Power iteration did not converge (is the chain periodic?)");
}

/** Long-run share of time per state: pi_i E[T_i] / sum_j pi_j E[T_j]. */
export function timeShare(m: BehaviorModel): Record<string, number> {
  const pi = stationary(m.P);
  const w = m.states.map((s, i) => (pi[i] as number) * meanDwell(m.dwell[s] as Dwell));
  const total = w.reduce((a, b) => a + b, 0);
  return Object.fromEntries(m.states.map((s, i) => [s, (w[i] as number) / total]));
}

function sampleRow(row: readonly number[], u: number): number {
  let acc = 0;
  for (let j = 0; j < row.length; j++) {
    acc += row[j] as number;
    if (u < acc) return j;
  }
  return row.length - 1;
}

/** Runs the chain without events for `seconds` and returns the share of time per state. */
export function simulate(m: BehaviorModel, rng: Rng, seconds: number): Record<string, number> {
  const time = m.states.map(() => 0);
  let i = 0;
  let t = 0;
  while (t < seconds) {
    const d = m.dwell[m.states[i] as string] as Dwell;
    const dt = Math.min(rng.range(d.min, d.max), seconds - t);
    time[i] = (time[i] as number) + dt;
    t += dt;
    i = sampleRow(m.P[i] as number[], rng.next());
  }
  return Object.fromEntries(m.states.map((s, k) => [s, (time[k] as number) / seconds]));
}

/** Live state machine used by the webview. */
export class BehaviorMachine {
  readonly model: BehaviorModel;
  private chainIndex = 0;
  private remaining: number;
  private event: { name: string; def: EventDef; remaining: number } | null = null;
  private readonly rng: Rng;

  constructor(model: BehaviorModel, rng: Rng, initial = model.states[0] ?? "idle") {
    const errors = validateModel(model);
    if (errors.length) throw new Error(errors.join("; "));
    this.model = model;
    this.rng = rng;
    this.chainIndex = Math.max(0, model.states.indexOf(initial));
    this.remaining = this.drawDwell();
  }

  get state(): string {
    return this.event?.def.state ?? (this.model.states[this.chainIndex] as string);
  }

  get activeEvent(): string | null {
    return this.event?.name ?? null;
  }

  /** Starts an event if it outranks (or equals) the running one. Returns whether it started. */
  trigger(name: string): boolean {
    const def = this.model.events[name];
    if (!def) return false;
    if (this.event && def.priority < this.event.def.priority) return false;
    this.event = { name, def, remaining: def.duration };
    return true;
  }

  /** Ends the running event early (e.g. the star was caught). */
  endEvent(): void {
    if (this.event) {
      this.event = null;
      this.advance();
    }
  }

  /** Advances time by dt seconds; returns true when the visible state changed. */
  step(dt: number): boolean {
    const before = this.state;
    let left = dt;
    while (left > 0) {
      if (this.event) {
        const used = Math.min(left, this.event.remaining);
        this.event.remaining -= used;
        left -= used;
        if (this.event.remaining <= 0) this.endEvent();
        continue;
      }
      const used = Math.min(left, this.remaining);
      this.remaining -= used;
      left -= used;
      if (this.remaining <= 0) this.advance();
    }
    return this.state !== before;
  }

  private advance(): void {
    this.chainIndex = sampleRow(this.model.P[this.chainIndex] as number[], this.rng.next());
    this.remaining = this.drawDwell();
  }

  private drawDwell(): number {
    const d = this.model.dwell[this.model.states[this.chainIndex] as string] as Dwell;
    return this.rng.range(d.min, d.max);
  }
}
