import { describe, expect, it } from "vitest";
import {
  BehaviorMachine,
  type BehaviorModel,
  isIrreducible,
  period,
  simulate,
  stationary,
  timeShare,
  validateModel,
} from "../../src/engine/behavior.ts";
import { PONY_VARIANTS, ponyBehavior, ponySprite } from "../../src/engine/pets/pony.ts";
import { createRng } from "../../src/engine/rng.ts";

const twoState: BehaviorModel = {
  states: ["a", "b"],
  P: [
    [0.5, 0.5],
    [0.25, 0.75],
  ],
  dwell: { a: { min: 1, max: 1 }, b: { min: 2, max: 4 } },
  events: { poke: { state: "x", priority: 2, duration: 1 }, nudge: { state: "y", priority: 1, duration: 1 } },
};

describe("chain analysis", () => {
  it("finds the stationary distribution of a 2-state chain (pi = [1/3, 2/3])", () => {
    const [a, b] = stationary(twoState.P);
    expect(a).toBeCloseTo(1 / 3, 10);
    expect(b).toBeCloseTo(2 / 3, 10);
  });

  it("weights pi by mean dwell time: shares 1/7 and 6/7", () => {
    // pi = [1/3, 2/3], E[T] = [1, 3] -> weights [1/3, 2] -> [1/7, 6/7]
    const s = timeShare(twoState);
    expect(s["a"]).toBeCloseTo(1 / 7, 10);
    expect(s["b"]).toBeCloseTo(6 / 7, 10);
  });

  it("detects reducible and periodic chains", () => {
    expect(
      isIrreducible([
        [1, 0],
        [0.5, 0.5],
      ]),
    ).toBe(false);
    expect(isIrreducible(twoState.P)).toBe(true);
    expect(
      period([
        [0, 1],
        [1, 0],
      ]),
    ).toBe(2);
    expect(
      period([
        [0, 1, 0],
        [0, 0, 1],
        [1, 0, 0],
      ]),
    ).toBe(3);
    expect(period(twoState.P)).toBe(1);
  });

  it("rejects rows that do not sum to 1 within 1e-9", () => {
    expect(
      validateModel({
        ...twoState,
        P: [
          [0.5, 0.5 + 2e-9],
          [0.25, 0.75],
        ],
      }),
    ).toHaveLength(1);
    expect(
      validateModel({
        ...twoState,
        P: [
          [0.5, 0.5 + 5e-10],
          [0.25, 0.75],
        ],
      }),
    ).toEqual([]);
  });
});

describe.each(PONY_VARIANTS)("pony %s behaviour", (variant) => {
  const model = ponyBehavior(variant);

  it("is a valid, irreducible, aperiodic chain", () => {
    expect(validateModel(model)).toEqual([]);
    expect(isIrreducible(model.P)).toBe(true);
    expect(period(model.P)).toBe(1);
  });

  it("matches a seeded Monte Carlo run within 1 percentage point", () => {
    const exact = timeShare(model);
    const sim = simulate(model, createRng(2026), 2_000_000);
    for (const s of model.states) expect(Math.abs((sim[s] ?? 0) - (exact[s] ?? 0))).toBeLessThan(0.01);
  });

  it("only uses states the sprite can draw (chase maps to walk or fly)", () => {
    const anims = ponySprite(variant).animations;
    const shown = [...model.states, ...Object.values(model.events).map((e) => e.state)].filter((s) => s !== "chase");
    for (const s of shown) expect(anims).toHaveProperty(s);
  });
});

describe("BehaviorMachine", () => {
  it("changes state when the dwell time runs out", () => {
    const m = new BehaviorMachine(twoState, createRng(1), "a");
    expect(m.state).toBe("a");
    expect(m.step(0.5)).toBe(false);
    m.step(0.6); // dwell of a is exactly 1 s
    expect(m.state === "a" || m.state === "b").toBe(true);
  });

  it("lets events interrupt in priority order and resumes the chain afterwards", () => {
    const m = new BehaviorMachine(twoState, createRng(1), "b");
    expect(m.trigger("nudge")).toBe(true);
    expect(m.state).toBe("y");
    expect(m.trigger("poke")).toBe(true);
    expect(m.state).toBe("x");
    expect(m.trigger("nudge")).toBe(false);
    expect(m.state).toBe("x");
    m.step(1.01);
    expect(["a", "b"]).toContain(m.state);
    expect(m.activeEvent).toBeNull();
  });

  it("ignores unknown events", () => {
    expect(new BehaviorMachine(twoState, createRng(1)).trigger("nope")).toBe(false);
  });
});
