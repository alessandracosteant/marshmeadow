/**
 * Dress-up accessories. Each one hangs from an anchor of the pet's frame
 * (head, neck or eyes) by its own pivot pixel, mirrors with the pet, and
 * has a fixed draw order: negative `z` goes behind the pet (the cape),
 * positive in front, lowest first.
 */
import { oklchToHex } from "./color.ts";
import type { Palette } from "./sprite/raster.ts";
import type { AnchorName, Grid, Point } from "./sprite/types.ts";

export interface AccessoryDef {
  id: string;
  label: string;
  anchor: AnchorName;
  grid: Grid;
  /** The pixel of `grid` that sits on the anchor. */
  pivot: Point;
  z: number;
  palette: Palette;
  /** Species that can wear it (all when omitted). */
  species?: readonly string[];
}

const hex = oklchToHex;
const pal = (o: string, m: string, M: string, h: string, w = "#ffffff"): Palette => ({ o, b: m, B: M, h, m, M, e: o, w, c: m });

export const ACCESSORIES: readonly AccessoryDef[] = [
  {
    id: "cape",
    label: "Little cape",
    anchor: "neck",
    z: 0.5,
    species: ["pony"],
    pivot: { x: 7, y: 0 },
    grid: ["..oooooo", ".ommmmmo", "ommmmmMo", "ommmmMMo", ".oMMMMo.", "..oooo.."],
    palette: pal(hex({ L: 0.45, C: 0.1, h: 300 }), hex({ L: 0.78, C: 0.09, h: 305 }), hex({ L: 0.68, C: 0.1, h: 295 }), "#ffffff"),
  },
  {
    id: "pearls",
    label: "Pearls",
    anchor: "neck",
    z: 1,
    pivot: { x: 3, y: 0 },
    grid: ["w.w.w.w", ".w.w.w."],
    palette: pal("#000000", "#ffffff", "#ffffff", "#ffffff", hex({ L: 0.97, C: 0.015, h: 300 })),
  },
  {
    id: "bow",
    label: "Pink bow",
    anchor: "neck",
    z: 2,
    pivot: { x: 3, y: 2 },
    grid: ["oo...oo", "omoooMo", "ommwMMo", "omoooMo", "oo...oo"],
    palette: pal(hex({ L: 0.5, C: 0.14, h: 0 }), hex({ L: 0.8, C: 0.12, h: 355 }), hex({ L: 0.7, C: 0.14, h: 0 }), "#ffffff"),
  },
  {
    id: "glasses",
    label: "Heart glasses",
    anchor: "eyes",
    z: 3,
    pivot: { x: 5, y: 1 },
    grid: [".o.o...o.o.", "ommmo.ommmo", "ommmooommmo", ".omo...omo.", "..o.....o.."],
    palette: pal(hex({ L: 0.45, C: 0.14, h: 0 }), hex({ L: 0.75, C: 0.14, h: 355 }), hex({ L: 0.65, C: 0.14, h: 0 }), "#ffffff"),
  },
  {
    id: "tiara",
    label: "Tiara",
    anchor: "head",
    z: 4,
    pivot: { x: 3, y: 3 },
    grid: ["...w...", ".o.m.o.", "ohoMoho", "ohhhhho"],
    palette: pal(
      hex({ L: 0.55, C: 0.1, h: 70 }),
      hex({ L: 0.75, C: 0.13, h: 350 }),
      hex({ L: 0.62, C: 0.15, h: 355 }),
      hex({ L: 0.92, C: 0.11, h: 92 }),
    ),
  },
];

export const accessory = (id: string): AccessoryDef | undefined => ACCESSORIES.find((a) => a.id === id);

export const accessoriesFor = (species: string): AccessoryDef[] => ACCESSORIES.filter((a) => !a.species || a.species.includes(species));

/** Default outfit for a new pet: marsh kittens come with their pink bow. */
export const defaultAccessories = (species: string, variant: string): string[] =>
  species === "kawaii" && variant === "marsh" ? ["bow"] : [];

export const MAX_ACCESSORIES = 5;

/** Accessories in draw order. */
export function sortAccessories(ids: readonly string[]): AccessoryDef[] {
  return ids
    .map(accessory)
    .filter((a): a is AccessoryDef => a !== undefined)
    .sort((a, b) => a.z - b.z);
}

/** Top-left of an accessory on a (possibly mirrored) frame of width `size`. */
export function placeAccessory(a: AccessoryDef, anchor: Point, flipped: boolean): { grid: Grid; x: number; y: number } {
  const w = Math.max(...a.grid.map((r) => r.length));
  const rows = a.grid.map((r) => r.padEnd(w, "."));
  const grid = flipped ? rows.map((r) => [...r].reverse().join("")) : rows;
  const px = flipped ? w - 1 - a.pivot.x : a.pivot.x;
  return { grid, x: anchor.x - px, y: anchor.y - a.pivot.y };
}
