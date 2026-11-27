import { describe, expect, it } from "vitest";
import { createRng, mulberry32 } from "../../src/engine/rng.ts";

describe("mulberry32", () => {
  it("is deterministic for a given seed", () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    for (let i = 0; i < 100; i++) expect(a()).toBe(b());
  });

  it("gives different streams for different seeds", () => {
    expect(mulberry32(1)()).not.toBe(mulberry32(2)());
  });

  it("stays in [0, 1) with a mean close to 1/2", () => {
    const r = mulberry32(7);
    let sum = 0;
    const n = 100_000;
    for (let i = 0; i < n; i++) {
      const x = r();
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
      sum += x;
    }
    // Standard error of the mean of U(0,1) is sqrt(1/12/n) ≈ 0.0009; allow 5σ.
    expect(Math.abs(sum / n - 0.5)).toBeLessThan(0.005);
  });

  it("matches the reference output (regression)", () => {
    const r = mulberry32(12345);
    expect([r(), r(), r()].map((x) => Math.round(x * 4294967296))).toMatchSnapshot();
  });
});

describe("createRng", () => {
  it("draws integers in the inclusive range", () => {
    const rng = createRng(3);
    const seen = new Set<number>();
    for (let i = 0; i < 1000; i++) seen.add(rng.int(2, 5));
    expect([...seen].sort()).toEqual([2, 3, 4, 5]);
  });

  it("can save and resume its state", () => {
    const a = createRng(99);
    a.next();
    a.next();
    const b = createRng(a.state);
    expect(b.next()).toBe(a.next());
  });

  it("picks from an array and rejects empty arrays", () => {
    const rng = createRng(5);
    expect(["x", "y"]).toContain(rng.pick(["x", "y"]));
    expect(() => rng.pick([])).toThrow();
  });
});
