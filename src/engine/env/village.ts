/**
 * gingerbread-village: a snowy Christmas village, mostly in red, white,
 * beige, gold and green.
 *
 * - Sky: rose-red to peach by day with snow clouds; deep blue to burgundy at
 *   night with stars and a moon.
 * - Houses: gingerbread walls piped with icing, red scalloped roofs under a
 *   thick layer of dripping snow, brick chimneys with smoke, candy-cane
 *   corner posts, an arched door with a wreath, lit windows with red
 *   shutters, a peppermint window in the gable, gumdrops and string lights.
 * - Trees: jagged tiers with snow on every branch, a spiral gold garland,
 *   baubles with highlights, small lights, a big gold star and presents.
 * - Snow banks, a snowman with a red scarf, and lights strung between the
 *   houses. Falling snow is a parallax layer (see parallax.ts).
 */
import type { Oklch } from "../color.ts";
import { createRng, type Rng } from "../rng.ts";
import type { ThemeKind } from "../scene.ts";
import type { Image } from "./meadow.ts";
import { painter } from "./paint.ts";

const DAY = {
  sky: [
    { L: 0.8, C: 0.09, h: 15 },
    { L: 0.84, C: 0.08, h: 20 },
    { L: 0.88, C: 0.065, h: 30 },
    { L: 0.92, C: 0.05, h: 45 },
    { L: 0.95, C: 0.035, h: 60 },
  ],
  cloud: { L: 0.96, C: 0.015, h: 20 },
  cloudShade: { L: 0.9, C: 0.035, h: 15 },
  hill: { L: 0.96, C: 0.012, h: 250 },
  hillShade: { L: 0.9, C: 0.025, h: 250 },
  snow: { L: 0.99, C: 0.005, h: 250 },
  snowShade: { L: 0.9, C: 0.03, h: 250 },
  snowDeep: { L: 0.84, C: 0.04, h: 255 },
  ginger: { L: 0.67, C: 0.1, h: 58 },
  gingerLight: { L: 0.74, C: 0.09, h: 65 },
  gingerShade: { L: 0.57, C: 0.1, h: 50 },
  outline: { L: 0.38, C: 0.07, h: 40 },
  icing: { L: 0.99, C: 0.006, h: 80 },
  red: { L: 0.55, C: 0.19, h: 25 },
  redLight: { L: 0.66, C: 0.18, h: 25 },
  redDark: { L: 0.44, C: 0.15, h: 22 },
  window: { L: 0.88, C: 0.12, h: 88 },
  windowDeep: { L: 0.78, C: 0.14, h: 75 },
  gold: { L: 0.83, C: 0.15, h: 85 },
  goldDark: { L: 0.68, C: 0.13, h: 75 },
  green: { L: 0.55, C: 0.13, h: 150 },
  greenLight: { L: 0.64, C: 0.13, h: 145 },
  greenDark: { L: 0.43, C: 0.1, h: 160 },
  pink: { L: 0.8, C: 0.1, h: 0 },
  trunk: { L: 0.45, C: 0.06, h: 50 },
  smoke: { L: 0.93, C: 0.01, h: 30 },
  carrot: { L: 0.7, C: 0.16, h: 50 },
  coal: { L: 0.3, C: 0.02, h: 280 },
  star: { L: 0.97, C: 0.04, h: 95 },
};

const NIGHT: typeof DAY = {
  ...DAY,
  sky: [
    { L: 0.22, C: 0.06, h: 265 },
    { L: 0.26, C: 0.065, h: 275 },
    { L: 0.3, C: 0.07, h: 300 },
    { L: 0.33, C: 0.08, h: 340 },
    { L: 0.37, C: 0.09, h: 10 },
  ],
  cloud: { L: 0.42, C: 0.04, h: 290 },
  cloudShade: { L: 0.36, C: 0.04, h: 285 },
  hill: { L: 0.66, C: 0.03, h: 255 },
  hillShade: { L: 0.58, C: 0.035, h: 255 },
  snow: { L: 0.84, C: 0.025, h: 250 },
  snowShade: { L: 0.74, C: 0.035, h: 255 },
  snowDeep: { L: 0.66, C: 0.04, h: 260 },
  ginger: { L: 0.5, C: 0.08, h: 52 },
  gingerLight: { L: 0.56, C: 0.08, h: 58 },
  gingerShade: { L: 0.43, C: 0.08, h: 45 },
  outline: { L: 0.26, C: 0.05, h: 40 },
  icing: { L: 0.88, C: 0.02, h: 250 },
  red: { L: 0.47, C: 0.16, h: 25 },
  redLight: { L: 0.56, C: 0.16, h: 25 },
  redDark: { L: 0.37, C: 0.12, h: 22 },
  // Windows, lights and ornaments glow at night.
  window: { L: 0.92, C: 0.15, h: 90 },
  windowDeep: { L: 0.85, C: 0.16, h: 78 },
  gold: { L: 0.9, C: 0.16, h: 88 },
  goldDark: { L: 0.75, C: 0.14, h: 78 },
  green: { L: 0.42, C: 0.1, h: 155 },
  greenLight: { L: 0.5, C: 0.11, h: 150 },
  greenDark: { L: 0.33, C: 0.08, h: 165 },
  pink: { L: 0.72, C: 0.12, h: 0 },
  trunk: { L: 0.33, C: 0.05, h: 50 },
  smoke: { L: 0.6, C: 0.02, h: 280 },
  carrot: { L: 0.62, C: 0.15, h: 50 },
  coal: { L: 0.2, C: 0.02, h: 280 },
  star: { L: 0.98, C: 0.05, h: 95 },
};

type Palette = typeof DAY;
type Key = Exclude<keyof Palette, "sky">;

export function renderGingerbreadVillage(width: number, height: number, groundY: number, theme: ThemeKind, seed = 7): Image {
  const p = painter(width, height, false);
  if (theme === "hc-dark" || theme === "hc-light") {
    const bg: [number, number, number] = theme === "hc-dark" ? [0, 0, 0] : [255, 255, 255];
    const fg: [number, number, number] = theme === "hc-dark" ? [255, 255, 255] : [0, 0, 0];
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) p.put(x, y, y === groundY ? fg : bg);
    return p.done();
  }
  const night = theme === "night";
  const pal: Palette = night ? NIGHT : DAY;
  const rng = createRng(seed);
  const dot = (x: number, y: number, k: Key): void => p.put(Math.round(x), Math.round(y), p.raw(pal[k] as Oklch));
  const rect = (x0: number, y0: number, x1: number, y1: number, k: Key): void => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) dot(x, y, k);
  };
  const disk = (cx: number, cy: number, r: number, k: Key): void => {
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * 0.6) dot(cx + x, cy + y, k);
  };
  const horizon = groundY - 9;

  // --- sky ----------------------------------------------------------------
  p.bands(pal.sky, horizon + 4);
  if (night) {
    p.stars(rng, Math.floor((width * horizon) / 45), horizon - 12, pal.star);
    p.moon(width - 18, 10, 6, true);
  } else {
    // Soft snow clouds: rows of overlapping puffs with a shaded base.
    for (let i = 0; i < Math.max(2, Math.floor(width / 55)); i++) {
      const cx = Math.floor(((i + 0.5) * width) / Math.max(2, Math.floor(width / 55)) + rng.range(-12, 12));
      const cy = rng.int(5, Math.max(6, Math.floor(horizon * 0.3)));
      for (const [dx, dy, r] of [
        [-9, 2, 4],
        [-3, 0, 6],
        [4, -1, 5],
        [10, 2, 4],
      ] as const)
        disk(cx + dx, cy + dy, r, "cloud");
      for (let x = cx - 13; x <= cx + 14; x++) for (let y = cy + 3; y <= cy + 5; y++) dot(x, y, y === cy + 5 ? "cloudShade" : "cloud");
    }
  }

  // --- distant hills with snowy firs and tiny lit cottages ----------------
  const ph = rng.range(0, 6.28);
  const hillTop = (x: number): number => Math.round(horizon - 3 - 3 * Math.sin(x / 21 + ph) - 1.5 * Math.sin(x / 8 + ph));
  for (let x = 0; x < width; x++) for (let y = hillTop(x); y < height; y++) dot(x, y, y < hillTop(x) + 2 ? "hill" : "hillShade");
  for (let x = rng.int(1, 6); x < width; x += rng.int(5, 10)) {
    const base = hillTop(x) + 1;
    if (rng.next() < 0.2) {
      // A tiny cottage far away: red roof under snow, one lit window.
      rect(x - 2, base - 3, x + 2, base, "gingerShade");
      for (let i = 0; i < 3; i++) rect(x - 3 + i, base - 4 - i, x + 3 - i, base - 4 - i, i === 2 ? "snow" : "red");
      dot(x - 3, base - 4, "snow");
      dot(x + 3, base - 4, "snow");
      dot(x, base - 2, "window");
      continue;
    }
    const h = rng.int(6, 10);
    for (let y = 0; y < h; y++) {
      const half = Math.floor((y + 1) / 2.4);
      for (let dx = -half; dx <= half; dx++) dot(x + dx, base - h + y, y % 3 === 0 || Math.abs(dx) === half ? "hill" : "greenDark");
    }
  }

  // --- the village, behind the pets -----------------------------------------
  const slots = Math.max(2, Math.floor(width / 42));
  const roofline: [number, number][] = [];
  for (let i = 0; i < slots; i++) {
    const cx = Math.floor(((i + 0.5) * width) / slots + rng.range(-3, 3));
    if (i % 2 === 0) roofline.push(house(cx, groundY - 1, rng));
    else tree(cx, groundY - 1, rng.int(30, 36), rng);
  }
  // String lights between neighbouring houses: a sagging wire with bulbs.
  for (let i = 0; i + 1 < roofline.length; i++) {
    const [ax, ay] = roofline[i]!;
    const [bx, by] = roofline[i + 1]!;
    for (let x = ax; x <= bx; x++) {
      const u = (x - ax) / Math.max(1, bx - ax);
      const y = ay + (by - ay) * u + 6 * u * (1 - u) * 4 * 0.5;
      dot(x, y, "outline");
      if ((x - ax) % 4 === 2) dot(x, y + 1, (["red", "gold", "green", "pink"] as const)[((x - ax) >> 2) % 4]!);
    }
  }
  // A snowman beside the first house, in front of its corner.
  const first = Math.floor((0.5 * width) / slots);
  if (first - 20 > 4) snowman(first - 20, groundY - 1);
  else if (slots > 2) snowman(first + 21, groundY - 1);

  // --- deep snow on the ground, with drifts and sparkles --------------------
  for (let x = 0; x < width; x++) {
    const drift = Math.round(2 * Math.max(0, Math.sin(x / 9 + ph)) + Math.abs(Math.sin(x / 3.3)));
    for (let y = groundY - 1 - drift; y < height; y++) {
      const k: Key = y === groundY - 1 - drift ? "snow" : y > groundY + 1 && (x + y * 3) % 7 === 0 ? "snowShade" : "snow";
      dot(x, y, k);
    }
    if (rng.next() < 0.05) dot(x, groundY + rng.int(0, Math.max(0, height - groundY - 1)), night ? "gold" : "snowDeep");
  }
  for (let i = 0; i < Math.floor(width / 26); i++) candyCane(rng.int(3, width - 4), groundY - 1);
  return p.done();

  /** Draws a house centred on cx, standing on `base`. Returns the eave point for the string lights. */
  function house(cx: number, base: number, r: Rng): [number, number] {
    const w = 30;
    const wallH = 14;
    const x0 = cx - w / 2;
    const x1 = cx + w / 2 - 1;
    const top = base - wallH;
    // Walls: gingerbread with crumb texture, outline and right-side shade.
    for (let y = top; y <= base; y++)
      for (let x = x0; x <= x1; x++) {
        const k: Key =
          x === x0 || x === x1 ? "outline" : x >= x1 - 3 ? "gingerShade" : (x * 7 + y * 3) % 11 === 0 ? "gingerLight" : "ginger";
        dot(x, y, k);
      }
    // Icing: a zigzag under the eaves and scallops along the bottom.
    for (let x = x0 + 1; x < x1; x++) {
      dot(x, top + 1 + ((x - x0) % 2), "icing");
      if ((x - x0) % 3 !== 0) dot(x, base - 1, "icing");
    }
    // Slim candy-cane corner posts and icing hearts between the windows.
    for (let y = top + 2; y <= base; y++) for (const x of [x0 + 1, x1 - 1]) dot(x, y, y % 2 === 0 ? "icing" : "red");
    for (const [hx, hy] of [
      [-1, 0],
      [1, 0],
      [-1, 1],
      [0, 1],
      [1, 1],
      [0, 2],
    ] as const)
      dot(cx - 0.5 + hx, top + 3 + hy, "pink");
    // Arched red door with icing trim, a gold knob and a wreath above.
    const dx0 = cx - 3;
    const dx1 = cx + 2;
    for (let y = base - 8; y <= base; y++)
      for (let x = dx0; x <= dx1; x++) {
        const arch = y === base - 8 && (x === dx0 || x === dx1);
        if (!arch) dot(x, y, x === dx0 || x === dx1 || y === base - 8 ? "icing" : x === cx ? "redDark" : "red");
      }
    dot(dx1 - 1, base - 4, "gold");
    for (const [wx, wy] of [
      [0, -2],
      [1, -2],
      [-1, -1],
      [2, -1],
      [-1, 0],
      [2, 0],
      [0, 1],
      [1, 1],
    ] as const)
      dot(cx - 1 + wx, base - 12 + wy, "green");
    dot(cx - 1, base - 12, "red");
    dot(cx, base - 12, "red");
    dot(cx - 1, base - 10, "red");
    // Two lit windows with icing mullions, red shutters and a snowy sill.
    for (const wx of [x0 + 5, x1 - 9]) {
      const wy = top + 4;
      for (let y = wy; y <= wy + 5; y++)
        for (let x = wx; x <= wx + 4; x++) {
          const frame = y === wy || y === wy + 5 || x === wx || x === wx + 4 || x === wx + 2 || y === wy + 2;
          dot(x, y, frame ? "icing" : y > wy + 2 ? "windowDeep" : "window");
        }
      rect(wx - 2, wy + 1, wx - 1, wy + 4, "red");
      rect(wx + 5, wy + 1, wx + 6, wy + 4, "red");
      dot(wx - 2, wy + 2, "redDark");
      dot(wx + 6, wy + 2, "redDark");
      rect(wx - 1, wy + 6, wx + 5, wy + 6, "snow");
    }
    // Roof: red scalloped tiles in a steep triangle that overhangs the walls.
    const roofH = 15;
    const over = 2;
    const rowsOf = (y: number): number => Math.round(((y + 1) / roofH) * (w / 2 + over));
    for (let y = 0; y < roofH; y++) {
      const half = rowsOf(y);
      for (let x = -half; x <= half; x++) {
        // Scalloped tiles: every third row draws the lower edge of a row of arcs.
        const arc = y % 3 === 2 && (x + (Math.floor(y / 3) % 2) * 2) % 4 !== 0;
        const tile: Key =
          Math.abs(x) === half || arc ? "redDark" : y % 3 === 0 && (x + Math.floor(y / 3) * 2) % 4 === 2 ? "redLight" : "red";
        dot(cx + x - 0.5, top - roofH + y, tile);
      }
    }
    // A round lit window in the gable, framed in icing.
    const gy = top - 6;
    disk(cx - 0.5, gy, 2, "icing");
    disk(cx - 0.5, gy, 1, "window");
    dot(cx - 0.5, gy, "windowDeep");
    // Thick snow on the slopes, dripping at the eaves.
    for (let y = 0; y < roofH; y++) {
      const half = rowsOf(y);
      for (const s of [-1, 1]) for (let d = 0; d < 3; d++) dot(cx - 0.5 + s * (half - d), top - roofH + y, d === 2 ? "snowShade" : "snow");
    }
    for (let x = -1; x <= 1; x++) dot(cx - 0.5 + x, top - roofH - 1, "snow");
    for (let x = x0 - over; x <= x1 + over; x++) {
      dot(x, top, "snow");
      const drip = r.next() < 0.45 ? r.int(1, 3) : 0;
      for (let d = 1; d <= drip; d++) dot(x, top + d, d === drip ? "snowShade" : "snow");
    }
    // Gumdrops along the eaves and string lights just under them.
    for (let x = x0 - 2; x <= x1 + 2; x += 3) dot(x, top - 1, (["green", "gold", "pink", "red"] as const)[(x - x0 + 8) % 4]!);
    // A brick chimney with a snow cap and a curl of smoke.
    const chx = cx + 6;
    for (let y = top - roofH + 2; y <= top - 6; y++)
      for (let x = chx; x <= chx + 3; x++) dot(x, y, y % 2 === 0 && x % 2 === 0 ? "icing" : "redDark");
    rect(chx - 1, top - roofH + 1, chx + 4, top - roofH + 1, "snow");
    for (const [sx, sy, rr] of [
      [1, -3, 1],
      [3, -6, 2],
      [1, -10, 2],
    ] as const)
      disk(chx + sx, top - roofH + 1 + sy, rr, "smoke");
    return [x1 + over, top];
  }

  function tree(cx: number, base: number, h: number, r: Rng): void {
    // Presents under the tree.
    const gifts: [number, number, Key, Key][] = [
      [-8, 5, "red", "gold"],
      [-3, 4, "icing", "red"],
      [3, 5, "green", "red"],
      [8, 4, "gold", "redDark"],
    ];
    for (const [gx, gw, box, ribbon] of gifts) {
      const gh = gw - 1;
      rect(cx + gx - Math.floor(gw / 2), base - gh, cx + gx + Math.ceil(gw / 2) - 1, base, box);
      rect(cx + gx, base - gh, cx + gx, base, ribbon);
      rect(cx + gx - Math.floor(gw / 2), base - Math.floor(gh / 2), cx + gx + Math.ceil(gw / 2) - 1, base - Math.floor(gh / 2), ribbon);
      dot(cx + gx - 1, base - gh - 1, ribbon);
      dot(cx + gx + 1, base - gh - 1, ribbon);
    }
    rect(cx - 1, base - 4, cx + 1, base - 2, "trunk");
    // Four jagged tiers, wider at the bottom, overlapping.
    const tiers = 4;
    const tierH = Math.floor((h - 6) / tiers) + 3;
    const maxW = Math.round(h * 0.5);
    const halfAt: number[] = [];
    for (let t = 0; t < tiers; t++) {
      const bottom = base - 4 - t * (tierH - 3);
      const tierHalf = Math.round(maxW * (1 - t * 0.22));
      for (let y = 0; y < tierH; y++) {
        const yy = bottom - tierH + 1 + y;
        // Each tier starts at 40% of its width (except the top one), so the tree is full, with jagged branch tips.
        const start = t === tiers - 1 ? 0.1 : 0.4;
        const f = start + (1 - start) * ((y + 1) / tierH);
        const half = Math.max(1, Math.round(f * tierHalf) - ((y + t) % 2 === 0 && y > 1 ? 1 : 0));
        halfAt[yy] = half;
        for (let x = -half; x <= half; x++) {
          const edge = Math.abs(x) === half;
          const k: Key = edge ? "greenDark" : x < -half / 3 ? "greenLight" : x > half / 3 ? "greenDark" : "green";
          dot(cx + x, yy, k);
        }
      }
      // Snow resting on the branch tips of this tier.
      const lowest = bottom;
      for (let x = -tierHalf; x <= tierHalf; x++) if ((x + t) % 3 !== 0) dot(cx + x, lowest - (Math.abs(x) > tierHalf - 2 ? 0 : 1), "snow");
      dot(cx - tierHalf, lowest + 1, "snowShade");
      dot(cx + tierHalf, lowest + 1, "snowShade");
    }
    const top = base - 4 - (tiers - 1) * (tierH - 3) - tierH + 1;
    // A gold garland spiralling down.
    for (let yy = top + 3; yy < base - 5; yy++) {
      const half = halfAt[yy] ?? 0;
      if (half < 2) continue;
      const u = Math.sin((yy - top) / 2.6);
      dot(cx + Math.round(u * (half - 1)), yy, (yy & 1) === 0 ? "gold" : "goldDark");
    }
    // Baubles with a highlight, and small lights.
    for (let i = 0; i < Math.round(h * 0.7); i++) {
      const yy = r.int(top + 4, base - 6);
      const half = halfAt[yy] ?? 0;
      if (half < 2) continue;
      const x = cx + r.int(-half + 1, half - 1);
      const k = r.pick(["red", "red", "gold", "icing", "pink"] as const);
      if (r.next() < 0.35) {
        dot(x, yy, k);
        dot(x + 1, yy, k);
        dot(x, yy + 1, k);
        dot(x + 1, yy + 1, k);
        dot(x, yy, "icing");
      } else dot(x, yy, r.pick(["gold", "red", "icing", "pink"] as const));
    }
    // The star: five points with a bright centre.
    const sy = top - 2;
    for (const [dx, dy] of [
      [0, -2],
      [0, -1],
      [-2, 0],
      [-1, 0],
      [0, 0],
      [1, 0],
      [2, 0],
      [-1, 1],
      [1, 1],
      [-2, 2],
      [2, 2],
      [0, 1],
    ] as const)
      dot(cx + dx, sy + dy, "gold");
    dot(cx, sy, "star");
    dot(cx - 1, sy - 1, "goldDark");
    dot(cx + 1, sy - 1, "goldDark");
  }

  function snowman(x: number, base: number): void {
    disk(x, base - 4, 4, "snow");
    disk(x, base - 11, 3, "snow");
    for (let yy = base - 8; yy <= base; yy++) dot(x + 4, yy, "snowShade");
    // Red scarf with a hanging end, coal eyes and buttons, a carrot nose.
    rect(x - 3, base - 8, x + 3, base - 8, "red");
    rect(x + 2, base - 7, x + 2, base - 5, "red");
    dot(x + 2, base - 7, "redDark");
    dot(x - 1, base - 12, "coal");
    dot(x + 1, base - 12, "coal");
    dot(x + 2, base - 11, "carrot");
    dot(x + 3, base - 11, "carrot");
    dot(x, base - 5, "coal");
    dot(x, base - 3, "coal");
    // Stick arms.
    for (let i = 1; i <= 4; i++) {
      dot(x - 3 - i, base - 6 - Math.floor(i / 2), "trunk");
      dot(x + 3 + i, base - 6 - Math.floor(i / 2), "trunk");
    }
    // A red bobble hat.
    rect(x - 2, base - 15, x + 2, base - 14, "red");
    rect(x - 3, base - 14, x + 3, base - 14, "icing");
    dot(x, base - 16, "icing");
  }

  function candyCane(x: number, base: number): void {
    for (let y = base - 7; y <= base; y++) dot(x, y, (y + x) % 2 ? "red" : "icing");
    dot(x + 1, base - 8, "red");
    dot(x + 2, base - 8, "icing");
    dot(x + 3, base - 7, "red");
    dot(x + 3, base - 6, "icing");
    dot(x, base - 8, "icing");
  }
}
