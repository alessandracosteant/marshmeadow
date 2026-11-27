import type { FrameOps } from "./types.ts";

/** Helpers that build frame sequences by transformation instead of by hand. */

type Offsets = Record<string, readonly [number, number]>;

const merge = (a: FrameOps, b: FrameOps): FrameOps => {
  const offset: Offsets = { ...a.offset };
  for (const [k, [dx, dy]] of Object.entries(b.offset ?? {})) {
    const [ax, ay] = offset[k] ?? [0, 0];
    offset[k] = [ax + dx, ay + dy];
  }
  const out: FrameOps = { offset, swap: { ...a.swap, ...b.swap } };
  const hide = [...(a.hide ?? []), ...(b.hide ?? [])];
  if (hide.length) out.hide = hide;
  if (a.blink || b.blink) out.blink = true;
  return out;
};

/** Combines two sequences frame by frame; the shorter one repeats. */
export function zip(a: readonly FrameOps[], b: readonly FrameOps[]): FrameOps[] {
  const n = Math.max(a.length, b.length);
  return Array.from({ length: n }, (_, i) => merge(a[i % a.length] ?? {}, b[i % b.length] ?? {}));
}

/** Vertical bob: the given layers move by each dy in turn (e.g. [0, -1]). */
export function bob(layers: readonly string[], dys: readonly number[]): FrameOps[] {
  return dys.map((dy) => ({ offset: Object.fromEntries(layers.map((l) => [l, [0, dy] as const])) }));
}

/** Leg cycle: the legs layer swaps through the given parts. */
export function legCycle(layer: string, parts: readonly string[]): FrameOps[] {
  return parts.map((p) => ({ swap: { [layer]: p } }));
}

/** Applies `ops` to every frame of a sequence. */
export function withAll(seq: readonly FrameOps[], ops: FrameOps): FrameOps[] {
  return seq.map((f) => merge(f, ops));
}

/** Marks frame i of the sequence as a blink. */
export function blinkAt(seq: readonly FrameOps[], ...indices: number[]): FrameOps[] {
  return seq.map((f, i) => (indices.includes(i) ? merge(f, { blink: true }) : f));
}
