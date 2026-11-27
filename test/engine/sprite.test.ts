import { describe, expect, it } from "vitest";
import { blink, compose, flip } from "../../src/engine/sprite/compose.ts";
import { bob, legCycle, zip } from "../../src/engine/sprite/derive.ts";
import { rasterize } from "../../src/engine/sprite/raster.ts";
import type { SpriteDef } from "../../src/engine/sprite/types.ts";
import { validateSprite } from "../../src/engine/sprite/validate.ts";

const anim = { fps: 4, loop: true, frames: [{}] };
const tiny: SpriteDef = {
  id: "tiny",
  author: "test",
  license: "MIT",
  size: 24,
  parts: { body: ["obbo", "oBBo"], head: ["ooo", "oew", "ooo"], legsA: ["o.o"], legsB: [".o."] },
  layers: ["legs", "body", "head"],
  rest: { body: { part: "body", x: 2, y: 20 }, head: { part: "head", x: 5, y: 18 }, legs: { part: "legsA", x: 2, y: 22 } },
  anchors: { head: { layer: "head", x: 1, y: 0 }, neck: { layer: "body", x: 3, y: 0 }, eyes: { layer: "head", x: 1, y: 1 } },
  animations: { idle: anim, walk: anim, sit: anim, sleep: anim, hop: anim, happy: anim },
};

describe("compose", () => {
  it("draws layers back to front at their rest positions", () => {
    const f = compose(tiny);
    expect(f.grid).toHaveLength(24);
    expect(f.grid[20]).toBe("..obbooo................");
    expect(f.grid[19]?.slice(5, 8)).toBe("oew");
    expect(f.anchors).toEqual({ head: { x: 6, y: 18 }, neck: { x: 5, y: 20 }, eyes: { x: 6, y: 19 } });
  });

  it("moves anchors with their layer's offset", () => {
    const f = compose(tiny, { offset: { head: [0, -1] } });
    expect(f.anchors.head).toEqual({ x: 6, y: 17 });
  });

  it("refuses pixels outside the frame", () => {
    expect(() => compose(tiny, { offset: { body: [0, 3] } })).toThrow(/outside/);
  });
});

describe("derived frames", () => {
  it("blink turns the lowest eye pixel of each column into a lid line", () => {
    expect(blink(["ewo", "ebo"])).toEqual(["boo", "obo"]);
  });

  it("blink leaves parts without eyes alone (glints on manes and wings survive)", () => {
    const def = { ...tiny, parts: { ...tiny.parts, body: ["owwo", "oBBo"] } };
    const f = compose(def, { blink: true });
    expect(f.grid[20]?.slice(2, 6)).toBe("owwo");
    expect(f.grid[19]?.slice(5, 8)).toBe("ooo");
  });

  it("flip mirrors pixels and anchors with x' = w - 1 - x", () => {
    const f = flip(compose(tiny), 24);
    expect(f.grid[20]).toBe("................ooobbo..");
    expect(f.anchors.head).toEqual({ x: 17, y: 18 });
    expect(flip(f, 24)).toEqual(compose(tiny));
  });

  it("zip combines a bob with a leg cycle, repeating the shorter one", () => {
    const seq = zip(bob(["head"], [0, -1]), legCycle("legs", ["legsA", "legsB", "legsA", "legsB"]));
    expect(seq).toHaveLength(4);
    expect(seq[1]).toEqual({ offset: { head: [0, -1] }, swap: { legs: "legsB" } });
    expect(compose(tiny, seq[1]).grid[22]).toBe("...o....................");
  });
});

describe("validateSprite", () => {
  it("accepts a valid sprite", () => {
    expect(validateSprite(tiny)).toEqual([]);
  });

  it("reports bad rows, unknown slots, missing states and bad anchors", () => {
    const bad: SpriteDef = {
      ...tiny,
      author: "",
      parts: { ...tiny.parts, body: ["obbo", "oBx"] },
      anchors: { ...tiny.anchors, head: { layer: "head", x: 30, y: 0 } },
      animations: { idle: anim },
    };
    const errors = validateSprite(bad).join("\n");
    expect(errors).toMatch(/missing author/);
    expect(errors).toMatch(/row 1 has length 3/);
    expect(errors).toMatch(/unknown slot "x"/);
    expect(errors).toMatch(/missing required state "walk"/);
    expect(errors).toMatch(/anchor "head" .* outside the frame/);
  });
});

describe("rasterize", () => {
  it("scales pixels and leaves `.` transparent", () => {
    const pal = {
      o: "#000000",
      b: "#ff0000",
      B: "#00ff00",
      h: "#0000ff",
      m: "#111111",
      M: "#222222",
      e: "#333333",
      w: "#ffffff",
      c: "#444444",
    };
    const img = rasterize([".b"], pal, 2);
    expect(img.width).toBe(4);
    expect(img.height).toBe(2);
    expect([...img.data.slice(0, 4)]).toEqual([0, 0, 0, 0]);
    expect([...img.data.slice(8, 12)]).toEqual([255, 0, 0, 255]);
    expect([...img.data.slice(28, 32)]).toEqual([255, 0, 0, 255]);
  });
});
