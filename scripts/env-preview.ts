/**
 * Renders a world for review: a close-up without pets, a wide strip with
 * pets and a tall sidebar framing, by day and by night.
 * Usage: npm run env:preview -- <environment id>
 * Output: preview/env-<id>.png (gitignored).
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { ENVIRONMENT_IDS, type EnvironmentId, renderEnvironment } from "../src/engine/env/index.ts";
import { parallaxItems } from "../src/engine/env/parallax.ts";
import { renderSoftware } from "../src/engine/render/soft.ts";
import { type DrawItem, type ThemeKind, buildScene } from "../src/engine/scene.ts";
import { World } from "../src/engine/world.ts";
import { encodePng } from "../src/tools/png.ts";

const id = (process.argv[2] ?? "gingerbread-village") as EnvironmentId;
if (!ENVIRONMENT_IDS.includes(id)) throw new Error(`Unknown environment "${id}". Try one of: ${ENVIRONMENT_IDS.join(", ")}`);

interface Shot {
  w: number;
  h: number;
  scale: number;
  pets: boolean;
  theme: ThemeKind;
}
const rows: Shot[][] = [
  [
    { w: 120, h: 60, scale: 5, pets: false, theme: "day" },
    { w: 120, h: 60, scale: 5, pets: false, theme: "night" },
  ],
  [
    { w: 245, h: 65, scale: 3, pets: true, theme: "day" },
    { w: 245, h: 65, scale: 3, pets: true, theme: "night" },
  ],
  [
    { w: 160, h: 220, scale: 2, pets: true, theme: "day" },
    { w: 160, h: 220, scale: 2, pets: true, theme: "night" },
  ],
];

function shot(s: Shot): { width: number; height: number; data: Uint8ClampedArray } {
  const world = new World(s.w, s.h, 3);
  if (s.pets) {
    world.sync(
      [
        { id: "a", name: "A", species: "pony", variant: "trotter", palette: "strawberry", seed: 1 },
        { id: "b", name: "B", species: "kawaii", variant: "marsh", palette: "vanilla", seed: 2, accessories: ["bow"] },
        { id: "c", name: "C", species: "kawaii", variant: "bun", palette: "sakura", seed: 3 },
        { id: "d", name: "D", species: "pony", variant: "winged", palette: "mint", seed: 4 },
      ],
      {
        a: { x: s.w * 0.12, facing: 1 },
        b: { x: s.w * 0.38, facing: -1 },
        c: { x: s.w * 0.62, facing: 1 },
        d: { x: s.w * 0.86, facing: -1 },
      },
    );
    world.step(1 / 60);
  }
  const bg = renderEnvironment(id, world.width, world.height, world.groundY, s.theme, 7);
  const items: DrawItem[] = [
    ...parallaxItems(id, s.theme, world.width, world.groundY - 8, 7, false),
    ...(s.pets ? buildScene(world, s.theme) : []),
  ];
  return renderSoftware(bg, items, s.scale);
}

const GAP = 8;
const images = rows.map((r) => r.map(shot));
const W = Math.max(...images.map((r) => r.reduce((a, i) => a + i.width + GAP, 0)));
const H = images.reduce((a, r) => a + Math.max(...r.map((i) => i.height)) + GAP, 0);
const out = new Uint8ClampedArray(W * H * 4);
let oy = 0;
for (const r of images) {
  let ox = 0;
  for (const img of r) {
    for (let y = 0; y < img.height; y++) out.set(img.data.subarray(y * img.width * 4, (y + 1) * img.width * 4), ((oy + y) * W + ox) * 4);
    ox += img.width + GAP;
  }
  oy += Math.max(...r.map((i) => i.height)) + GAP;
}
mkdirSync("preview", { recursive: true });
writeFileSync(`preview/env-${id}.png`, encodePng(W, H, out));
console.log(`preview/env-${id}.png ${W}x${H}`);
