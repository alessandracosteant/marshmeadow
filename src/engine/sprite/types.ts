/**
 * Sprites as code: every frame is a grid of characters, every character is a
 * palette slot. Colour variants are palette swaps; a pet lives in one file.
 */

/** Palette slots. `.` is transparent. */
export const SLOTS = {
  ".": "transparent",
  o: "outline",
  b: "body",
  B: "body shadow",
  h: "body highlight",
  m: "accent",
  M: "accent shadow",
  e: "eye",
  w: "eye glint",
  c: "cheek",
} as const;

export type Slot = keyof typeof SLOTS;
export type PaintSlot = Exclude<Slot, ".">;

export const FRAME_SIZE = 24;

/** Rows of slot characters. All rows have the same length. */
export type Grid = readonly string[];

export interface Point {
  x: number;
  y: number;
}

/** Where a layer's part sits in the rest pose (top-left corner, frame coords). */
export interface Placement {
  part: string;
  x: number;
  y: number;
}

/** Per-frame changes to the rest pose. */
export interface FrameOps {
  /** Extra offset per layer. */
  offset?: Readonly<Record<string, readonly [number, number]>>;
  /** Replace a layer's part (e.g. legs in another step of the walk cycle). */
  swap?: Readonly<Record<string, string>>;
  hide?: readonly string[];
  /** Close the eyes (derived from the `e`/`w` pixels). */
  blink?: boolean;
}

export interface Animation {
  fps: number;
  loop: boolean;
  frames: readonly FrameOps[];
}

/** An accessory anchor, given relative to the top-left of a layer's part. */
export interface AnchorDef {
  layer: string;
  x: number;
  y: number;
}

export interface SpriteDef {
  id: string;
  author: string;
  license: string;
  size: number;
  parts: Readonly<Record<string, Grid>>;
  /** Layer names in draw order, back to front. */
  layers: readonly string[];
  rest: Readonly<Record<string, Placement>>;
  anchors: Readonly<Record<AnchorName, AnchorDef>>;
  animations: Readonly<Record<string, Animation>>;
}

/** Where accessories attach: top of the head, the neck, between the eyes. */
export const ANCHOR_NAMES = ["head", "neck", "eyes"] as const;
export type AnchorName = (typeof ANCHOR_NAMES)[number];

export interface Frame {
  grid: Grid;
  anchors: Record<AnchorName, Point>;
}
