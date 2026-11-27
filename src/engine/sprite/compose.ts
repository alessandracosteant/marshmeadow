import { ANCHOR_NAMES, type AnchorName, type Frame, type FrameOps, type Grid, type Point, type SpriteDef } from "./types.ts";

const at = (grid: Grid, x: number, y: number): string => grid[y]?.[x] ?? ".";

/** Draws parts back to front; `.` never overwrites. Pixels outside the frame throw. */
export function compose(def: SpriteDef, ops: FrameOps = {}): Frame {
  const n = def.size;
  const cells: string[][] = Array.from({ length: n }, () => Array<string>(n).fill("."));
  const origin: Record<string, Point> = {};

  for (const layer of def.layers) {
    const place = def.rest[layer];
    if (!place || ops.hide?.includes(layer)) continue;
    const partName = ops.swap?.[layer] ?? place.part;
    const part = def.parts[partName];
    if (!part) throw new Error(`${def.id}: layer "${layer}" uses unknown part "${partName}"`);
    let grid = part;
    if (ops.blink && grid.some((r) => r.includes("e"))) grid = blink(grid);
    const [dx, dy] = ops.offset?.[layer] ?? [0, 0];
    const ox = place.x + dx;
    const oy = place.y + dy;
    origin[layer] = { x: ox, y: oy };
    grid.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const c = row[x];
        if (c === undefined || c === ".") continue;
        const fx = ox + x;
        const fy = oy + y;
        const target = cells[fy];
        if (!target || fx < 0 || fx >= n) {
          throw new RangeError(`${def.id}: part "${partName}" pixel (${fx}, ${fy}) is outside the frame`);
        }
        target[fx] = c;
      }
    });
  }

  const anchor = (key: AnchorName): Point => {
    const a = def.anchors[key];
    const o = origin[a.layer] ?? def.rest[a.layer] ?? { x: 0, y: 0 };
    return { x: o.x + a.x, y: o.y + a.y };
  };
  const anchors = Object.fromEntries(ANCHOR_NAMES.map((k) => [k, anchor(k)])) as Record<AnchorName, Point>;
  return { grid: cells.map((r) => r.join("")), anchors };
}

/**
 * Closes the eyes: in each column the lowest eye pixel becomes the lid line
 * (`o`), the other eye pixels become body (`b`). `compose` only applies it to
 * parts that have eyes (`e`), so glints elsewhere (mane, wings) survive.
 */
export function blink(grid: Grid): Grid {
  const rows = grid.map((r) => r.split(""));
  const width = Math.max(0, ...grid.map((r) => r.length));
  for (let x = 0; x < width; x++) {
    let lowest = -1;
    rows.forEach((r, y) => {
      if (r[x] === "e" || r[x] === "w") lowest = y;
    });
    rows.forEach((r, y) => {
      if (r[x] === "e" || r[x] === "w") r[x] = y === lowest ? "o" : "b";
    });
  }
  return rows.map((r) => r.join(""));
}

/** Mirrors a frame horizontally: x' = w - 1 - x. */
export function flip(frame: Frame, size: number): Frame {
  const fx = (p: Point): Point => ({ x: size - 1 - p.x, y: p.y });
  return {
    grid: frame.grid.map((r) => [...r].reverse().join("")),
    anchors: Object.fromEntries(ANCHOR_NAMES.map((k) => [k, fx(frame.anchors[k])])) as Record<AnchorName, Point>,
  };
}

/** Composes every frame of every animation. */
export function composeAll(def: SpriteDef): Record<string, Frame[]> {
  const out: Record<string, Frame[]> = {};
  for (const [state, anim] of Object.entries(def.animations)) {
    out[state] = anim.frames.map((f) => compose(def, f));
  }
  return out;
}
