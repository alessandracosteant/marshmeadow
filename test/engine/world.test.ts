import { describe, expect, it } from "vitest";
import { ENVIRONMENT_IDS, renderEnvironment, resolveEnvironment } from "../../src/engine/env/index.ts";
import { DRIFT_SPEED, driftX, fallY, parallaxItems } from "../../src/engine/env/parallax.ts";
import { renderMeadow } from "../../src/engine/env/meadow.ts";
import { BrushMeter } from "../../src/engine/pamper.ts";
import { rainbowAlpha, rainbowOverlay } from "../../src/engine/rainbow-overlay.ts";
import { renderSoftware } from "../../src/engine/render/soft.ts";
import { FIT_HEIGHT, FIT_WIDTH, buildScene, deviceScale, fitScale, frameIndex, hitTest, themeKindFor } from "../../src/engine/scene.ts";
import { type PetSpec, SPRITE, World } from "../../src/engine/world.ts";

const specs: PetSpec[] = [
  { id: "a", name: "Mochi", species: "pony", variant: "trotter", palette: "strawberry", seed: 1 },
  { id: "b", name: "Luna", species: "pony", variant: "winged", palette: "mint", seed: 2 },
  { id: "c", name: "Pifi", species: "pony", variant: "horned", palette: "lemon", seed: 3 },
  { id: "k", name: "Saku", species: "kawaii", variant: "marsh", palette: "sakura", seed: 4 },
];

const world = (): World => {
  const w = new World(160, 60, 5);
  w.sync(specs, { a: { x: 30, facing: 1 }, b: { x: 80, facing: -1 }, c: { x: 130, facing: 1 }, k: { x: 100, facing: -1 } });
  return w;
};

describe("world", () => {
  it("keeps pets inside the view and on or above the ground for 10 minutes", () => {
    const w = world();
    for (let i = 0; i < 60 * 600; i++) {
      w.step(1 / 60);
      if (i % 600 === 0) w.throwStar();
      for (const p of w.pets) {
        expect(p.x).toBeGreaterThanOrEqual(SPRITE / 2);
        expect(p.x).toBeLessThanOrEqual(w.width - SPRITE / 2);
        expect(p.altitude).toBeGreaterThanOrEqual(0);
        expect(w.groundY - SPRITE - p.altitude - p.hopOffset).toBeGreaterThanOrEqual(-1e-9);
      }
    }
  });

  it("chases a thrown star until someone catches it or it fades", () => {
    const w = world();
    w.throwStar();
    expect(w.pets.every((p) => p.machine.state === "chase")).toBe(true);
    let t = 0;
    while (w.star && t < 15) {
      w.step(1 / 60);
      t += 1 / 60;
    }
    expect(w.star).toBeNull();
    w.step(1 / 60);
    expect(w.pets.some((p) => p.machine.state === "chase")).toBe(false);
  });

  it("keeps existing pets (and their positions) when syncing", () => {
    const w = world();
    const luna = w.pets[1];
    w.sync([specs[1]!]);
    expect(w.pets).toEqual([luna]);
    w.sync([...specs, { ...specs[0]!, id: "d" }]);
    expect(w.pets).toHaveLength(5);
    expect(w.pets[1]).toBe(luna);
  });

  it("hops with hearts when poked", () => {
    const w = world();
    w.pets[0]!.poke(w);
    w.step(1 / 60);
    expect(w.pets[0]!.machine.state).toBe("hop");
    expect(w.fx.active).toBeGreaterThan(0);
  });

  it("spawns no particles when particles are off", () => {
    const w = world();
    w.particles = "off";
    w.pets[0]!.poke(w);
    w.throwStar();
    for (let i = 0; i < 600; i++) w.step(1 / 60);
    expect(w.fx.active).toBe(0);
  });
});

describe("scene", () => {
  it("uses the chosen time of day, the theme only when auto, and always honours high contrast", () => {
    const dark = { highContrast: false, highContrastLight: false, dark: true };
    const light = { ...dark, dark: false };
    expect(themeKindFor(dark, "day")).toBe("day");
    expect(themeKindFor(light, "night")).toBe("night");
    expect(themeKindFor(dark, "auto")).toBe("night");
    expect(themeKindFor(light, "auto")).toBe("day");
    expect(themeKindFor({ highContrast: true, highContrastLight: false, dark: true }, "day")).toBe("hc-dark");
    expect(themeKindFor({ highContrast: true, highContrastLight: true, dark: false }, "night")).toBe("hc-light");
  });

  it("auto size frames at least 160 × 56 art pixels, like the demo GIF", () => {
    // A 300-px sidebar at 100%: k = 1, 300 art px across (pets 24 px tall).
    expect(fitScale(300, 600)).toBe(1);
    // The same sidebar on a 2× display: 600 device px -> k = 3, 200 art px across.
    expect(fitScale(600, 1200)).toBe(3);
    // A wide, short panel: the height limits it (250 / 56 -> 4).
    expect(fitScale(1600, 250)).toBe(4);
    for (const [w, h] of [
      [300, 600],
      [600, 1200],
      [1600, 250],
      [980, 260],
      [100, 40],
    ] as const) {
      const k = fitScale(w, h);
      expect(Number.isInteger(k)).toBe(true);
      if (k > 1) expect(Math.floor(w / k) >= FIT_WIDTH && Math.floor(h / k) >= FIT_HEIGHT).toBe(true);
    }
  });

  it("rounds the device scale so art pixels are whole device pixels", () => {
    // medium (s = 3) at 125 %: 3.75 -> 4 device px = 3.2 CSS px per art pixel
    expect(deviceScale(3, 1.25)).toBe(4);
    expect(4 / 1.25).toBeCloseTo(3.2, 12);
    expect(deviceScale(2, 1.5)).toBe(3);
    expect(deviceScale(3, 2)).toBe(6);
    expect(deviceScale(2, 0.25)).toBe(1);
  });

  it("loops or holds animation frames", () => {
    expect(frameIndex(4, 8, true, 2.3)).toBe(1);
    expect(frameIndex(10, 5, false, 3)).toBe(4);
  });

  it("hit-tests opaque pixels only, and honours flipping", () => {
    const w = world();
    const items = buildScene(w, "day");
    const a = items.find((i) => i.petId === "a")!;
    const row = a.grid.findIndex((r) => r.includes("b"));
    const col = a.grid[row]!.indexOf("b");
    expect(hitTest(items, a.x + col + 0.5, a.y + row + 0.5)).toBe("a");
    expect(hitTest(items, a.x + 0.5, a.y + 0.5)).toBeNull(); // top-left corner is transparent
    const b = items.find((i) => i.petId === "b")!;
    expect(b.grid).not.toEqual(a.grid); // facing left: mirrored frame
  });

  it("interpolates pet positions between physics steps", () => {
    const w = world();
    const p = w.pets[0]!;
    p.prevX = 30;
    p.x = 32;
    const at = (alpha: number): number => buildScene(w, "day", alpha).find((i) => i.petId === "a")!.x + SPRITE / 2;
    expect(at(0)).toBe(30);
    expect(at(0.5)).toBe(31);
    expect(at(1)).toBe(32);
  });

  it("draws flyers above ground pets and particles last", () => {
    const w = world();
    w.pets[0]!.poke(w);
    w.pets[1]!.altitude = 10;
    const items = buildScene(w, "day");
    expect(items.findIndex((i) => i.petId === "b")).toBe(w.pets.length - 1);
    expect(items.at(-1)?.key.startsWith("fx")).toBe(true);
  });
});

describe("meadow and software renderer", () => {
  it("renders deterministic, fully opaque backgrounds, different by day and night", () => {
    const day = renderMeadow(100, 50, 46, "day", 3);
    expect(renderMeadow(100, 50, 46, "day", 3).data).toEqual(day.data);
    expect(day.data.every((v, i) => i % 4 !== 3 || v === 255)).toBe(true);
    expect(renderMeadow(100, 50, 46, "night", 3).data).not.toEqual(day.data);
  });

  it.each(ENVIRONMENT_IDS)("%s: deterministic, opaque, and different by day and night", (id) => {
    const day = renderEnvironment(id, 120, 60, 56, "day", 3);
    expect(renderEnvironment(id, 120, 60, 56, "day", 3).data).toEqual(day.data);
    expect(day.data.every((v, i) => i % 4 !== 3 || v === 255)).toBe(true);
    expect(renderEnvironment(id, 120, 60, 56, "night", 3).data).not.toEqual(day.data);
  });

  it("resolves auto by theme: sugar castle when light, starlight dream when dark", () => {
    expect(resolveEnvironment("auto", "day")).toBe("sugar-castle");
    expect(resolveEnvironment("auto", "night")).toBe("starlight-dream");
    expect(resolveEnvironment("auto", "hc-dark")).toBe("starlight-dream");
    expect(resolveEnvironment("strawberry-meadow", "night")).toBe("strawberry-meadow");
  });

  it("drifts parallax layers at v/z and wraps them around the view", () => {
    // Depth 3 moves twice as fast as depth 6.
    const a = driftX(10, 3, 1, 200, 15) - driftX(10, 3, 0, 200, 15);
    const b = driftX(10, 6, 1, 200, 15) - driftX(10, 6, 0, 200, 15);
    expect(a).toBeCloseTo(DRIFT_SPEED / 3, 9);
    expect(b).toBeCloseTo(DRIFT_SPEED / 6, 9);
    for (let t = 0; t < 500; t += 7) {
      const x = driftX(10, 2, t, 200, 15);
      expect(x).toBeGreaterThanOrEqual(-15);
      expect(x).toBeLessThan(200);
    }
  });

  it("lets snow fall at 3v/z, wrap from the ground back to the top, and stop under reduced motion", () => {
    expect(fallY(0, 2, 1, 100, 3) - fallY(0, 2, 0, 100, 3)).toBeCloseTo((DRIFT_SPEED * 3) / 2, 9);
    for (let t = 0; t < 300; t += 3.7) {
      const y = fallY(10, 4, t, 60, 1);
      expect(y).toBeGreaterThanOrEqual(-1);
      expect(y).toBeLessThan(60);
    }
    const snow = (t: number, still: boolean) => parallaxItems("gingerbread-village", "day", 160, 50, t, still).map((i) => i.y);
    expect(snow(0, true)).toEqual(snow(20, true));
    expect(snow(0, false)).not.toEqual(snow(2, false));
  });

  it("keeps parallax still under reduced motion, and draws far layers first", () => {
    const at = (t: number) => parallaxItems("cotton-candy-sky", "day", 160, 50, t, true).map((i) => i.x);
    expect(at(0)).toEqual(at(30));
    expect(parallaxItems("cotton-candy-sky", "hc-dark", 160, 50, 0, false)).toEqual([]);
  });

  it.each(ENVIRONMENT_IDS)("%s uses only two colours in high contrast", (id) => {
    const hc = renderEnvironment(id, 40, 20, 16, "hc-dark");
    const colours = new Set<number>();
    for (let i = 0; i < hc.data.length; i += 4) colours.add((hc.data[i]! << 16) | (hc.data[i + 1]! << 8) | hc.data[i + 2]!);
    expect(colours).toEqual(new Set([0x000000, 0xffffff]));
  });

  it("dithers transparency instead of inventing new colours", () => {
    const w = world();
    w.pets[0]!.poke(w);
    w.step(0.5);
    const bg = renderMeadow(w.width, w.height, w.groundY, "day");
    const items = buildScene(w, "day");
    const allowed = new Set<string>();
    const hex = (r: number, g: number, b: number): string => `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
    for (let i = 0; i < bg.data.length; i += 4) allowed.add(hex(bg.data[i]!, bg.data[i + 1]!, bg.data[i + 2]!));
    for (const it of items) Object.values(it.palette).forEach((c) => allowed.add(c));
    const img = renderSoftware(bg, items, 2);
    for (let i = 0; i < img.data.length; i += 4) expect(allowed.has(hex(img.data[i]!, img.data[i + 1]!, img.data[i + 2]!))).toBe(true);
  });
});

describe("pamper and reactions", () => {
  it("brushing counts only steady strokes over the pet", () => {
    const m = new BrushMeter();
    let fired = false;
    // 60 updates per second, 1 px each = 60 px/s, above the 40 px/s threshold.
    // r(t) = 60(1 - e^(-t/0.4)) passes 40 at t = 0.4 ln 3 = 0.44 s, then must hold 0.8 s.
    for (let i = 0; i < 90 && !fired; i++) fired = m.add(1, 1 / 60);
    expect(fired).toBe(true);
    const slow = new BrushMeter();
    let any = false;
    for (let i = 0; i < 600; i++) any ||= slow.add(0.3, 1 / 60); // 18 px/s: a gentle hover, not a brush
    expect(any).toBe(false);
  });

  it("brushing reaches its smoothed rate: r(t) = v (1 - e^(-t/tau))", () => {
    const m = new BrushMeter();
    for (let i = 0; i < 24; i++) m.add(1, 1 / 60); // t = 0.4 s = tau
    expect(m.rate).toBeCloseTo(60 * (1 - Math.exp(-1)), 6);
  });

  it("bath bubbles float up; treats drop crumbs", () => {
    const w = world();
    w.pamper("a", "bath");
    for (let i = 0; i < 60; i++) w.step(1 / 60);
    const bubbles = w.fx.items.filter((p) => p.alive && p.kind === 5);
    expect(bubbles.length).toBeGreaterThan(0);
    expect(bubbles.every((b) => b.ay < 0)).toBe(true);
  });

  it("errors cleared: a rainbow for a few seconds and everyone celebrates", () => {
    const w = world();
    w.errorsCleared(4);
    w.step(1 / 60);
    expect(w.rainbowLeft).toBeGreaterThan(3.9);
    expect(w.pets.every((p) => p.machine.state === "happy")).toBe(true);
    expect(rainbowAlpha(0.25)).toBeCloseTo(0.5, 9);
    expect(rainbowAlpha(2)).toBe(1);
    expect(rainbowAlpha(3.5)).toBeCloseTo(0.5, 9);
    const img = rainbowOverlay(100, 50, 1, false);
    expect(img.data.some((v, i) => i % 4 === 3 && v === 255)).toBe(true);
  });
});
