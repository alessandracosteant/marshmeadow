/**
 * Turns the world into a display list: what to draw, where, in which order.
 * Both the webview canvas and the software renderer (GIF, tests) consume it.
 */
import { FX_GRIDS, FX_PALETTES, STAR_GRID, STAR_PALETTE, type FxKind } from "./fx.ts";
import { particleAlpha } from "./physics/particles.ts";
import { type OutlineStyle, seedPalette } from "./pets/palettes.ts";
import { SPECIES_DEFS, speciesDef } from "./pets/registry.ts";
import { placeAccessory, sortAccessories } from "./accessories.ts";
import { compose, flip } from "./sprite/compose.ts";
import type { Palette } from "./sprite/raster.ts";
import type { Frame, Grid } from "./sprite/types.ts";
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

const frameCache = new Map<string, Frame>();
const paletteCache = new Map<string, Palette>();

/**
 * Device pixels per art pixel for a requested CSS scale s: k = round(s * dpr),
 * at least 1. Every art pixel is then a whole number of device pixels (no
 * uneven columns); its CSS size is k / dpr, close to s.
 */
export function deviceScale(s: number, dpr: number): number {
  return Math.max(1, Math.round(s * dpr));
}

/** The framing of the demo GIF: at least this many art pixels across and down. */
export const FIT_WIDTH = 160;
export const FIT_HEIGHT = 56;

/**
 * Device pixels per art pixel that fit the whole scene in the view, like
 * the demo GIF: the largest whole k that still shows FIT_WIDTH × FIT_HEIGHT
 * art pixels (at least 1). Narrow sidebars zoom out, wide panels zoom in.
 */
export function fitScale(widthDevicePx: number, heightDevicePx: number): number {
  return Math.max(1, Math.min(Math.floor(widthDevicePx / FIT_WIDTH), Math.floor(heightDevicePx / FIT_HEIGHT)));
}

/** What the editor's body classes say about the colour theme. */
export interface ThemeClasses {
  highContrast: boolean;
  highContrastLight: boolean;
  dark: boolean;
}

/**
 * Day or night for the worlds. High-contrast themes always win (flat,
 * accessible backgrounds); otherwise the user's choice, or the theme when
 * the choice is `auto`.
 */
export function themeKindFor(t: ThemeClasses, timeOfDay: "day" | "night" | "auto"): ThemeKind {
  if (t.highContrast) return t.highContrastLight ? "hc-light" : "hc-dark";
  if (timeOfDay === "auto") return t.dark ? "night" : "day";
  return timeOfDay;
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
/** The pet and its accessories, in draw order (cape behind, the rest in front). */
export function petItems(pet: PetActor, world: World, theme: ThemeKind, alpha = 1): DrawItem[] {
  const anim = pet.def.animations[pet.anim] ?? pet.def.animations["idle"];
  if (!anim) throw new Error(`${pet.def.id} has no idle animation`);
  const i = frameIndex(anim.fps, anim.frames.length, anim.loop, pet.animTime);
  const flipped = pet.facing < 0;
  const gridKey = `${pet.def.id}/${pet.anim}/${i}/${flipped ? "L" : "R"}`;
  let frame = frameCache.get(gridKey);
  if (!frame) {
    const f = compose(pet.def, anim.frames[i]);
    frame = flipped ? flip(f, pet.def.size) : f;
    frameCache.set(gridKey, frame);
  }
  const style = outlineStyle(theme);
  const x = lerp(pet.prevX, pet.x, alpha) - SPRITE / 2;
  const y = world.groundY - SPRITE - lerp(pet.prevLift, pet.lift, alpha);
  const body: DrawItem = {
    key: `${gridKey}/${pet.spec.palette}/${style}`,
    grid: frame.grid,
    palette: petPalette(pet.spec.species, pet.spec.palette, style),
    x,
    y,
    alpha: 1,
    petId: pet.spec.id,
  };
  const behind: DrawItem[] = [];
  const front: DrawItem[] = [];
  for (const a of sortAccessories(pet.spec.accessories ?? [])) {
    const placed = placeAccessory(a, frame.anchors[a.anchor], flipped);
    const item: DrawItem = {
      key: `acc/${a.id}/${flipped ? "L" : "R"}`,
      grid: placed.grid,
      palette: a.palette,
      x: x + placed.x,
      y: y + placed.y,
      alpha: 1,
      petId: pet.spec.id,
    };
    (a.z < 0 ? behind : front).push(item);
  }
  return [...behind, body, ...front];
}

/** Just the pet's own sprite (no accessories). */
export function petItem(pet: PetActor, world: World, theme: ThemeKind, alpha = 1): DrawItem {
  return petItems(pet, world, theme, alpha).find((i) => !i.key.startsWith("acc/")) as DrawItem;
}

export function buildScene(world: World, theme: ThemeKind, alpha = 1): DrawItem[] {
  // Ground pets first, flyers on top; then the star; particles last.
  const pets = [...world.pets].sort((a, b) => a.altitude - b.altitude);
  const items = pets.flatMap((p) => petItems(p, world, theme, alpha));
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
