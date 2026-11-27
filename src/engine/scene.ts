/**
 * Turns the world into a display list: what to draw, where, in which order.
 * Both the webview canvas and the software renderer (GIF, tests) consume it.
 */
import { FX_GRIDS, FX_PALETTES, STAR_GRID, STAR_PALETTE, type FxKind } from "./fx.ts";
import { particleAlpha } from "./physics/particles.ts";
import { type OutlineStyle, seedPalette } from "./pets/palettes.ts";
import { SPECIES_DEFS, speciesDef } from "./pets/registry.ts";
import { compose, flip } from "./sprite/compose.ts";
import type { Palette } from "./sprite/raster.ts";
import type { Grid } from "./sprite/types.ts";
import { type PetActor, SPRITE, type World } from "./world.ts";

export type ThemeKind = "day" | "night" | "hc-dark" | "hc-light";

export interface DrawItem {
  /** Stable cache key for (grid, palette). */
  key: string;
  grid: Grid;
  palette: Palette;
  /** Top-left, world units. */
  x: number;
  y: number;
  alpha: number;
  /** Set for pets, so hit tests can map back. */
  petId?: string;
}

const frameCache = new Map<string, Grid>();
const paletteCache = new Map<string, Palette>();

/**
 * Device pixels per art pixel for a requested CSS scale s: k = round(s * dpr),
 * at least 1. Every art pixel is then a whole number of device pixels (no
 * uneven columns); its CSS size is k / dpr, close to s.
 */
export function deviceScale(s: number, dpr: number): number {
  return Math.max(1, Math.round(s * dpr));
}

export function outlineStyle(theme: ThemeKind): OutlineStyle {
  return theme === "hc-dark" || theme === "hc-light" ? "ink" : "soft";
}

function petPalette(species: string, name: string, style: OutlineStyle): Palette {
  const key = `${species}/${name}/${style}`;
  let p = paletteCache.get(key);
  if (!p) {
    p = seedPalette(speciesDef(species)?.palettes[name] ?? SPECIES_DEFS.pony.palettes.strawberry, style);
    paletteCache.set(key, p);
  }
  return p;
}

/** Frame index for an animation clock: loops wrap, one-shots hold the last frame. */
export function frameIndex(fps: number, frames: number, loop: boolean, t: number): number {
  const i = Math.floor(t * fps);
  return loop ? i % frames : Math.min(i, frames - 1);
}

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** `alpha` interpolates between the previous and the current physics step. */
export function petItem(pet: PetActor, world: World, theme: ThemeKind, alpha = 1): DrawItem {
  const anim = pet.def.animations[pet.anim] ?? pet.def.animations["idle"];
  if (!anim) throw new Error(`${pet.def.id} has no idle animation`);
  const i = frameIndex(anim.fps, anim.frames.length, anim.loop, pet.animTime);
  const flipped = pet.facing < 0;
  const gridKey = `${pet.def.id}/${pet.anim}/${i}/${flipped ? "L" : "R"}`;
  let grid = frameCache.get(gridKey);
  if (!grid) {
    const f = compose(pet.def, anim.frames[i]);
    grid = flipped ? flip(f, pet.def.size).grid : f.grid;
    frameCache.set(gridKey, grid);
  }
  const style = outlineStyle(theme);
  return {
    key: `${gridKey}/${pet.spec.palette}/${style}`,
    grid,
    palette: petPalette(pet.spec.species, pet.spec.palette, style),
    x: lerp(pet.prevX, pet.x, alpha) - SPRITE / 2,
    y: world.groundY - SPRITE - lerp(pet.prevLift, pet.lift, alpha),
    alpha: 1,
    petId: pet.spec.id,
  };
}

export function buildScene(world: World, theme: ThemeKind, alpha = 1): DrawItem[] {
  // Ground pets first, flyers on top; then the star; particles last.
  const pets = [...world.pets].sort((a, b) => a.altitude - b.altitude);
  const items = pets.map((p) => petItem(p, world, theme, alpha));
  if (world.star) {
    const x = lerp(world.starPrev.x, world.star.pos.x, alpha);
    const y = lerp(world.starPrev.y, world.star.pos.y, alpha);
    items.push({ key: "star", grid: STAR_GRID, palette: STAR_PALETTE, x: x - 3, y: y - 3, alpha: 1 });
  }
  for (const p of world.fx.items) {
    if (!p.alive) continue;
    const grid = FX_GRIDS[p.kind as FxKind];
    items.push({ key: `fx${p.kind}`, grid, palette: FX_PALETTES[p.kind as FxKind], x: p.x - 2, y: p.y - 2, alpha: particleAlpha(p) });
  }
  return items;
}

/** Topmost pet whose sprite has an opaque pixel at (x, y) world units. */
export function hitTest(items: readonly DrawItem[], x: number, y: number): string | null {
  for (let i = items.length - 1; i >= 0; i--) {
    const it = items[i];
    if (!it?.petId) continue;
    const lx = Math.floor(x - it.x);
    const ly = Math.floor(y - it.y);
    const c = it.grid[ly]?.[lx];
    if (c !== undefined && c !== ".") return it.petId;
  }
  return null;
}
