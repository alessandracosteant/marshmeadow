/**
 * Demo GIF from the real engine: the same World, parallax and display list
 * the webview uses, drawn by the software renderer. A star is thrown at
 * 1.5 s and a pet is clicked at 5 s.
 * Output: preview/demo-{day,night}.gif, and docs/media/demo.gif (day, for
 * the README) with --readme.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { renderEnvironment } from "../src/engine/env/index.ts";
import { parallaxItems } from "../src/engine/env/parallax.ts";
import { renderSoftware } from "../src/engine/render/soft.ts";
import { type ThemeKind, buildScene } from "../src/engine/scene.ts";
import { World } from "../src/engine/world.ts";
import { encodeGif, type GifFrame } from "../src/tools/gif.ts";

const FPS = 15;
const SECONDS = 8;
const SCALE = 3;
const readme = process.argv.includes("--readme");

function render(theme: ThemeKind): { gif: Uint8Array; w: number; h: number; frames: number } {
  const world = new World(160, 56, 11);
  world.sync(
    [
      { id: "a", name: "Pip", species: "pony", variant: "trotter", palette: "strawberry", seed: 21 },
      { id: "b", name: "Luna", species: "pony", variant: "winged", palette: "mint", seed: 22, accessories: ["tiara"] },
      { id: "c", name: "Vani", species: "kawaii", variant: "marsh", palette: "vanilla", seed: 24, accessories: ["bow"] },
      { id: "d", name: "Bibi", species: "kawaii", variant: "bun", palette: "sakura", seed: 25 },
      { id: "e", name: "Saku", species: "kawaii", variant: "marsh", palette: "sakura", seed: 26, accessories: ["bow"] },
    ],
    { a: { x: 18, facing: 1 }, b: { x: 52, facing: -1 }, c: { x: 84, facing: 1 }, d: { x: 112, facing: -1 }, e: { x: 140, facing: -1 } },
  );
  const bg = renderEnvironment("sugar-castle", world.width, world.height, world.groundY, theme, 7);
  const frames: GifFrame[] = [];
  for (let f = 0; f < SECONDS * FPS; f++) {
    const t = f / FPS;
    if (Math.abs(t - 1.5) < 1e-9) world.throwStar();
    if (Math.abs(t - 5) < 1e-9) world.pets[3]?.poke(world);
    for (let s = 0; s < 60 / FPS; s++) world.step(1 / 60);
    const items = [...parallaxItems("sugar-castle", theme, world.width, world.groundY - 8, world.time, false), ...buildScene(world, theme)];
    frames.push({ data: renderSoftware(bg, items, SCALE).data, delayCs: Math.round(100 / FPS) });
  }
  const w = world.width * SCALE;
  const h = world.height * SCALE;
  return { gif: encodeGif(w, h, frames), w, h, frames: frames.length };
}

mkdirSync("preview", { recursive: true });
for (const theme of ["day", "night"] as ThemeKind[]) {
  const { gif, w, h, frames } = render(theme);
  const files = [`preview/demo-${theme}.gif`];
  if (readme && theme === "day") {
    mkdirSync("docs/media", { recursive: true });
    files.push("docs/media/demo.gif");
  }
  for (const file of files) writeFileSync(file, gif);
  console.log(`${files.join(", ")} ${w}x${h}, ${frames} frames, ${(gif.length / 1024).toFixed(0)} KiB`);
}
