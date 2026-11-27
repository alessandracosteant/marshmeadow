/**
 * Engine cost per frame with 1, 5 and 10 pets: two physics steps (60 Hz)
 * plus building the display list, as the webview does at 30 FPS.
 * Canvas drawing is not included: measure it in the editor
 * (Help > Open Process Explorer, the webview's process).
 */
import { buildScene } from "../src/engine/scene.ts";
import { World } from "../src/engine/world.ts";

const variants = ["trotter", "winged", "horned"];
const SECONDS = 120;

// The first round warms up the JIT for every code path; only the second is reported.
for (const [round, n] of [
  [0, 1],
  [0, 5],
  [0, 10],
  [1, 1],
  [1, 5],
  [1, 10],
] as const) {
  const world = new World(110, 80, 9); // a typical Explorer view at medium size
  world.sync(
    Array.from({ length: n }, (_, i) => ({
      id: `p${i}`,
      name: `P${i}`,
      species: "pony" as const,
      variant: variants[i % 3]!,
      palette: "mint",
      seed: i + 1,
    })),
  );
  // Warm up the JIT and the frame caches.
  for (let i = 0; i < 600; i++) world.step(1 / 60);
  const frames = SECONDS * 30;
  const t0 = performance.now();
  for (let f = 0; f < frames; f++) {
    if (f % 300 === 0) world.throwStar();
    world.step(1 / 60);
    world.step(1 / 60);
    buildScene(world, "day", 0.5);
  }
  const ms = (performance.now() - t0) / frames;
  if (round)
    console.log(
      `${String(n).padStart(2)} pets: ${(ms * 1000).toFixed(1).padStart(6)} µs/frame  ≈ ${((ms * 30) / 10).toFixed(3)}% of one core at 30 FPS`,
    );
}
