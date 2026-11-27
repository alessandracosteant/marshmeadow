/**
 * Demo GIF from the real engine: the same World and display list the webview
 * uses, drawn by the software renderer. A star is thrown at 1.5 s and a pony
 * is clicked at 6 s. Output: preview/demo-{day,night}.gif (gitignored).
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { renderEnvironment } from "../src/engine/env/index.ts";
import { renderSoftware } from "../src/engine/render/soft.ts";
import { type ThemeKind, buildScene } from "../src/engine/scene.ts";
import { World } from "../src/engine/world.ts";
import { encodeGif, type GifFrame } from "../src/tools/gif.ts";

const FPS = 20;
const SECONDS = 9;
const SCALE = 3;

mkdirSync("preview", { recursive: true });
for (const theme of ["day", "night"] as ThemeKind[]) {
  const world = new World(180, 64, 11);
  world.sync(
    [
      { id: "a", name: "Mochi", species: "pony", variant: "trotter", palette: "strawberry", seed: 21 },
      { id: "b", name: "Luna", species: "pony", variant: "winged", palette: "mint", seed: 22 },
      { id: "c", name: "Pifi", species: "pony", variant: "horned", palette: "lemon", seed: 23 },
      { id: "d", name: "Vani", species: "kawaii", variant: "mochi", palette: "vanilla", seed: 24 },
      { id: "e", name: "Saku", species: "kawaii", variant: "mochi", palette: "sakura", seed: 25 },
    ],
    { a: { x: 20, facing: 1 }, b: { x: 60, facing: -1 }, c: { x: 140, facing: -1 }, d: { x: 95, facing: 1 }, e: { x: 118, facing: -1 } },
  );
  const bg = renderEnvironment("sugar-castle", world.width, world.height, world.groundY, theme, 7);
  const frames: GifFrame[] = [];
  const stepsPerFrame = 60 / FPS;
  for (let f = 0; f < SECONDS * FPS; f++) {
    const t = f / FPS;
    if (Math.abs(t - 1.5) < 1e-9) world.throwStar();
    if (Math.abs(t - 6) < 1e-9) world.pets[0]?.poke(world);
    for (let s = 0; s < stepsPerFrame; s++) world.step(1 / 60);
    const img = renderSoftware(bg, buildScene(world, theme), SCALE);
    frames.push({ data: img.data, delayCs: 100 / FPS });
  }
  const file = `preview/demo-${theme}.gif`;
  const gif = encodeGif(world.width * SCALE, world.height * SCALE, frames);
  writeFileSync(file, gif);
  console.log(`${file} ${world.width * SCALE}x${world.height * SCALE}, ${frames.length} frames, ${(gif.length / 1024).toFixed(0)} KiB`);
}
