/**
 * Images for the README and the Marketplace page, drawn by the engine:
 * - docs/media/hero.png: the sugar-castle world with the cast, no lettering;
 * - preview/art/pet-<id>.png: each featured pet with its accessories, 8×,
 *   which scripts/readme-art.py lays out with labels into docs/media/cast.png.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { renderEnvironment } from "../src/engine/env/index.ts";
import { parallaxItems } from "../src/engine/env/parallax.ts";
import { renderSoftware } from "../src/engine/render/soft.ts";
import { buildScene } from "../src/engine/scene.ts";
import { type PetSpec, World } from "../src/engine/world.ts";
import { encodePng } from "../src/tools/png.ts";

export const FEATURED: (PetSpec & { label: string; blurb: string })[] = [
  {
    id: "pip",
    name: "Pip",
    species: "pony",
    variant: "trotter",
    palette: "strawberry",
    seed: 1,
    label: "Trotter pony",
    blurb: "trots and hops",
  },
  {
    id: "luna",
    name: "Luna",
    species: "pony",
    variant: "winged",
    palette: "mint",
    seed: 2,
    label: "Winged pony",
    blurb: "flies, trails little stars",
  },
  {
    id: "stella",
    name: "Stella",
    species: "pony",
    variant: "horned",
    palette: "lemon",
    seed: 3,
    label: "Horned pony",
    blurb: "sparkles when happy",
  },
  {
    id: "vani",
    name: "Vani",
    species: "kawaii",
    variant: "marsh",
    palette: "vanilla",
    seed: 4,
    accessories: ["bow"],
    label: "Marsh kitten",
    blurb: "pink bow, loves naps",
  },
  {
    id: "bibi",
    name: "Bibi",
    species: "kawaii",
    variant: "bun",
    palette: "sakura",
    seed: 5,
    label: "Chibi bunny",
    blurb: "heart-shaped tail",
  },
];

mkdirSync("preview/art", { recursive: true });

// Banner background: a wide sugar-castle day with the cast standing in a row.
{
  const world = new World(320, 96, 3);
  world.sync(FEATURED, Object.fromEntries(FEATURED.map((p, i) => [p.id, { x: 60 + i * 50, facing: i < 2 ? 1 : -1 }] as const)));
  world.step(1 / 60);
  const bg = renderEnvironment("sugar-castle", world.width, world.height, world.groundY, "day", 11);
  const items = [...parallaxItems("sugar-castle", "day", world.width, world.groundY - 8, 3, true), ...buildScene(world, "day")];
  const img = renderSoftware(bg, items, 4);
  mkdirSync("docs/media", { recursive: true });
  writeFileSync("docs/media/hero.png", encodePng(img.width, img.height, img.data));
}

// Each pet alone on a transparent background.
for (const pet of FEATURED) {
  const world = new World(40, 34, 1);
  world.sync([pet], { [pet.id]: { x: 20, facing: 1 } });
  const items = buildScene(world, "day");
  const scale = 8;
  const W = world.width * scale;
  const H = world.height * scale;
  const transparent = { width: world.width, height: world.height, data: new Uint8ClampedArray(world.width * world.height * 4) };
  const img = renderSoftware(transparent, items, scale);
  writeFileSync(`preview/art/pet-${pet.id}.png`, encodePng(W, H, img.data));
}
writeFileSync(
  "preview/art/featured.json",
  JSON.stringify(
    FEATURED.map(({ id, label, blurb }) => ({ id, label, blurb })),
    null,
    2,
  ),
);
console.log("docs/media/hero.png; preview/art: pet-*.png, featured.json");
