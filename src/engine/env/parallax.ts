/**
 * Parallax: drifting clouds (and wisps) in layers at depth z. A layer at
 * depth z moves at v/z, so far layers crawl and near ones glide; each item
 * wraps around the view. Static when reduced motion is on.
 */
import { type Oklch, oklchToHex, toNight } from "../color.ts";
import { createRng } from "../rng.ts";
import type { DrawItem, ThemeKind } from "../scene.ts";
import type { Palette } from "../sprite/raster.ts";
import type { Grid } from "../sprite/types.ts";

export const DRIFT_SPEED = 6; // art px per second at depth z = 1

const CLOUD_BIG: Grid = [
  "....oooo.......",
  "..oohhhhoo.oo..",
  ".ohhhhhhhhohho.",
  "ohhhhhhhhhhhhho",
  "obbbbbbbbbbbbbo",
  ".ooooooooooooo.",
];
const CLOUD_SMALL: Grid = ["..ooo...", ".ohhhoo.", "ohhhhhho", "obbbbbbo", ".oooooo."];

export interface DriftLayer { z: number; count: number; grid: Grid; band: [number, number] }

export const LAYERS: Record<string, readonly DriftLayer[]> = {
  "sugar-castle": [
    { z: 6, count: 2, grid: CLOUD_SMALL, band: [0.05, 0.3] },
    { z: 3, count: 2, grid: CLOUD_BIG, band: [0.1, 0.4] },
  ],
  "strawberry-meadow": [
    { z: 6, count: 2, grid: CLOUD_SMALL, band: [0.05, 0.35] },
    { z: 3, count: 2, grid: CLOUD_BIG, band: [0.1, 0.45] },
  ],
  "cotton-candy-sky": [
    { z: 8, count: 3, grid: CLOUD_SMALL, band: [0.05, 0.3] },
    { z: 4, count: 2, grid: CLOUD_BIG, band: [0.15, 0.45] },
    { z: 2, count: 2, grid: CLOUD_BIG, band: [0.4, 0.6] },
  ],
  "starlight-dream": [{ z: 5, count: 3, grid: CLOUD_SMALL, band: [0.1, 0.5] }],
};

function cloudPalette(env: string, theme: ThemeKind): Palette {
  const dream = env === "starlight-dream";
  const t = (c: Oklch): string => oklchToHex(theme === "night" && !dream ? toNight(c) : c);
  const h: Oklch = dream ? { L: 0.7, C: 0.06, h: 300 } : { L: 0.985, C: 0.012, h: 345 };
  const b: Oklch = dream ? { L: 0.62, C: 0.07, h: 295 } : { L: 0.93, C: 0.04, h: 340 };
  const o: Oklch = dream ? { L: 0.55, C: 0.07, h: 295 } : { L: 0.9, C: 0.035, h: 330 };
  const hex = { o: t(o), h: t(h), b: t(b) };
  return { o: hex.o, b: hex.b, B: hex.b, h: hex.h, m: hex.h, M: hex.b, e: hex.o, w: hex.h, c: hex.b };
}

/** x of an item at time t: x0 + (v/z)·t, wrapped to [-w, width). */
export function driftX(x0: number, z: number, t: number, width: number, w: number): number {
  const span = width + w;
  return ((((x0 + (DRIFT_SPEED / z) * t + w) % span) + span) % span) - w;
}

export function parallaxItems(env: string, theme: ThemeKind, width: number, horizon: number, t: number, still: boolean): DrawItem[] {
  if (theme === "hc-dark" || theme === "hc-light") return [];
  const layers = LAYERS[env] ?? [];
  const palette = cloudPalette(env, theme);
  const rng = createRng(17);
  const items: DrawItem[] = [];
  // Far layers (large z) first.
  for (const layer of [...layers].sort((a, b) => b.z - a.z)) {
    const w = layer.grid[0]?.length ?? 0;
    for (let i = 0; i < layer.count; i++) {
      const x0 = ((i + rng.next() * 0.6) * (width + w)) / layer.count;
      const y = Math.round(horizon * (layer.band[0] + rng.next() * (layer.band[1] - layer.band[0])));
      items.push({
        key: `cloud/${env}/${theme}/${w}`,
        grid: layer.grid,
        palette,
        x: still ? x0 - w / 2 : driftX(x0, layer.z, t, width, w),
        y,
        alpha: 1,
      });
    }
  }
  return items;
}
