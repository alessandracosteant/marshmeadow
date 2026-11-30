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
  // A soft winter sky in the village palette: dusty rose above, cream and ivory at the horizon.
  sky: [
    { L: 0.86, C: 0.045, h: 22 },
    { L: 0.89, C: 0.04, h: 38 },
    { L: 0.92, C: 0.032, h: 60 },
    { L: 0.945, C: 0.025, h: 75 },
    { L: 0.965, C: 0.018, h: 85 },
  ],
  cloud: { L: 0.975, C: 0.01, h: 70 },
  cloudShade: { L: 0.92, C: 0.025, h: 40 },
  hill: { L: 0.96, C: 0.012, h: 250 },
  hillShade: { L: 0.9, C: 0.025, h: 250 },
  snow: { L: 0.99, C: 0.005, h: 250 },
  snowShade: { L: 0.9, C: 0.03, h: 250 },
  snowDeep: { L: 0.84, C: 0.04, h: 255 },
  // Gingerbread houses in beige and white.
  ginger: { L: 0.8, C: 0.055, h: 72 },
  gingerLight: { L: 0.86, C: 0.045, h: 78 },
  gingerShade: { L: 0.72, C: 0.06, h: 66 },
  outline: { L: 0.52, C: 0.06, h: 58 },
  roof: { L: 0.76, C: 0.065, h: 66 },
  roofLight: { L: 0.83, C: 0.055, h: 72 },
  roofDark: { L: 0.64, C: 0.07, h: 60 },
  door: { L: 0.6, C: 0.07, h: 55 },
  icing: { L: 0.99, C: 0.006, h: 80 },
  red: { L: 0.55, C: 0.17, h: 25 },
  redLight: { L: 0.66, C: 0.16, h: 25 },
  redDark: { L: 0.44, C: 0.14, h: 22 },
  window: { L: 0.88, C: 0.12, h: 88 },
  windowDeep: { L: 0.78, C: 0.14, h: 75 },
  gold: { L: 0.83, C: 0.15, h: 85 },
  goldDark: { L: 0.68, C: 0.13, h: 75 },
  // A soft sage pine green that sits with the beige, red and gold.
  green: { L: 0.56, C: 0.065, h: 165 },
  greenLight: { L: 0.66, C: 0.06, h: 155 },
  greenDark: { L: 0.44, C: 0.055, h: 178 },
  pineFar: { L: 0.74, C: 0.035, h: 185 },
  pineFarDark: { L: 0.66, C: 0.04, h: 195 },
  pink: { L: 0.8, C: 0.1, h: 0 },
  trunk: { L: 0.45, C: 0.05, h: 50 },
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
    { L: 0.33, C: 0.07, h: 340 },
    { L: 0.37, C: 0.075, h: 10 },
  ],
  cloud: { L: 0.42, C: 0.04, h: 290 },
  cloudShade: { L: 0.36, C: 0.04, h: 285 },
  hill: { L: 0.66, C: 0.03, h: 255 },
  hillShade: { L: 0.58, C: 0.035, h: 255 },
  snow: { L: 0.84, C: 0.025, h: 250 },
  snowShade: { L: 0.74, C: 0.035, h: 255 },
  snowDeep: { L: 0.66, C: 0.04, h: 260 },
  ginger: { L: 0.6, C: 0.045, h: 68 },
  gingerLight: { L: 0.66, C: 0.04, h: 72 },
  gingerShade: { L: 0.52, C: 0.05, h: 62 },
  outline: { L: 0.36, C: 0.05, h: 50 },
  roof: { L: 0.56, C: 0.055, h: 62 },
  roofLight: { L: 0.62, C: 0.05, h: 68 },
  roofDark: { L: 0.46, C: 0.06, h: 56 },
  door: { L: 0.42, C: 0.06, h: 50 },
  icing: { L: 0.88, C: 0.02, h: 250 },
  red: { L: 0.47, C: 0.15, h: 25 },
  redLight: { L: 0.56, C: 0.15, h: 25 },
  redDark: { L: 0.37, C: 0.12, h: 22 },
  // Windows, lights and ornaments glow at night.
  window: { L: 0.92, C: 0.15, h: 90 },
  windowDeep: { L: 0.85, C: 0.16, h: 78 },
  gold: { L: 0.9, C: 0.16, h: 88 },
  goldDark: { L: 0.75, C: 0.14, h: 78 },
  green: { L: 0.42, C: 0.055, h: 170 },
  greenLight: { L: 0.5, C: 0.055, h: 160 },
  greenDark: { L: 0.33, C: 0.045, h: 185 },
  pineFar: { L: 0.55, C: 0.035, h: 200 },
  pineFarDark: { L: 0.48, C: 0.035, h: 210 },
  pink: { L: 0.72, C: 0.12, h: 0 },
  trunk: { L: 0.33, C: 0.045, h: 50 },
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

  // How much the snowy land rises behind the village: more in tall views, so
  // the sky never takes over.
  const rise = Math.max(4, Math.round(groundY * 0.4));
  const farLine = horizon - rise;
  const garlandH = Math.min(14, Math.max(8, Math.round(groundY * 0.1)));

  // --- sky ----------------------------------------------------------------
  p.bands(pal.sky, farLine + 4);
  if (night) {
    // Northern lights: soft green and pink ribbons, dithered into the sky.
    for (const [k, base, amp, phase] of [
      ["green", 0.42, 5, 0.3],
      ["pink", 0.55, 4, 2.1],
    ] as const) {
      for (let x = 0; x < width; x++) {
        const yc = Math.round(farLine * base + amp * Math.sin(x / 17 + phase) + 2 * Math.sin(x / 6 + phase));
        for (let dy = -3; dy <= 3; dy++) {
          const y = yc + dy;
          if (y <= garlandH + 2 || y >= farLine - 2) continue;
          const keep = Math.abs(dy) <= 1 ? (x + y) % 2 === 0 : (x + y) % 4 === 0;
          if (keep) dot(x, y, k === "green" ? "greenLight" : "pink");
        }
      }
    }
    p.stars(rng, Math.floor((width * farLine) / 45), farLine - 6, pal.star);
    p.moon(width - 18, garlandH + 8, 6, true);
  } else {
    // Soft snow clouds, below the garland.
    const clouds = Math.max(2, Math.floor((width * farLine) / 2600));
    for (let i = 0; i < clouds; i++) {
      const cx = Math.floor(((i + 0.5) * width) / clouds + rng.range(-12, 12)) % width;
      const cy = rng.int(garlandH + 10, Math.max(garlandH + 11, farLine - 14));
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

  // A shining Christmas star with long rays, and small gold sparkles.
  {
    const sx = Math.round(width * 0.28);
    const sy = Math.max(garlandH + 12, Math.round(farLine * 0.42));
    const ray = Math.max(5, Math.min(12, Math.round(farLine * 0.12)));
    for (let i = 1; i <= ray; i++) {
      const k: Key = i > ray * 0.6 ? "goldDark" : "gold";
      dot(sx + i, sy, k);
      dot(sx - i, sy, k);
      dot(sx, sy + i + Math.round(ray * 0.4), k);
      dot(sx, sy - i, k);
      if (i <= ray / 2.5)
        for (const [dx, dy] of [
          [i, i],
          [-i, i],
          [i, -i],
          [-i, -i],
        ] as const)
          dot(sx + dx, sy + dy, "goldDark");
    }
    disk(sx, sy, 1, "gold");
    dot(sx, sy, "star");
    for (let i = 0; i < Math.floor((width * farLine) / 900); i++) {
      const x = rng.int(2, width - 3);
      const y = rng.int(garlandH + 6, Math.max(garlandH + 7, farLine - 8));
      dot(x, y, "gold");
      if (rng.next() < 0.4)
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ] as const)
          dot(x + dx, y + dy, "goldDark");
    }
  }

  // --- snowy hills in two layers, rising behind the village ------------------
  const ph = rng.range(0, 6.28);
  const farTop = (x: number): number => Math.round(farLine - 3 * Math.sin(x / 23 + ph) - 1.5 * Math.sin(x / 8 + ph));
  const nearTop = (x: number): number =>
    Math.round(horizon - Math.round(rise * 0.45) - 2.5 * Math.sin(x / 15 + ph * 2) - Math.sin(x / 5 + ph));
  for (let x = 0; x < width; x++) for (let y = farTop(x); y < height; y++) dot(x, y, y < farTop(x) + 2 ? "hill" : "hillShade");
  // Far hills: snowy firs and tiny cottages with a lit window.
  for (let x = rng.int(1, 6); x < width; x += rng.int(5, 10)) {
    const base = farTop(x) + 1;
    if (rng.next() < 0.22) {
      rect(x - 2, base - 3, x + 2, base, "gingerShade");
      for (let i = 0; i < 3; i++) rect(x - 3 + i, base - 4 - i, x + 3 - i, base - 4 - i, i === 2 ? "snow" : "roof");
      dot(x - 3, base - 4, "snow");
      dot(x + 3, base - 4, "snow");
      dot(x, base - 2, "window");
      continue;
    }
    pine(x, base, rng.int(7, 11), true, rng);
  }
  // Near hills, brighter, with a few bigger cottages and firs.
  for (let x = 0; x < width; x++)
    for (let y = nearTop(x); y < height; y++) dot(x, y, y < nearTop(x) + 2 ? "snow" : rng.next() < 0.06 ? "snowShade" : "hill");
  for (let x = rng.int(4, 12); x < width - 4; x += rng.int(14, 24)) {
    const base = nearTop(x) + 2;
    if (rng.next() < 0.5) {
      rect(x - 4, base - 5, x + 4, base, "ginger");
      rect(x + 3, base - 5, x + 4, base, "gingerShade");
      for (let i = 0; i < 4; i++) rect(x - 5 + i, base - 6 - i, x + 5 - i, base - 6 - i, i === 3 ? "snow" : i === 0 ? "snow" : "roof");
      dot(x - 2, base - 3, "window");
      dot(x + 2, base - 3, "window");
      rect(x - 1, base - 2, x, base, "door");
    } else {
      pine(x, base, rng.int(12, 16), false, rng);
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
  // Between the houses and trees: giant canes, lollipops and a candy-cane fence.
  for (let i = 0; i + 1 < slots; i++) {
    const mid = Math.floor(((i + 1) * width) / slots);
    if (i % 3 === 0) {
      // Two canes with their hooks turned outwards.
      candyCane(mid - 3, groundY - 1, 14, true);
      candyCane(mid + 2, groundY - 1, 12);
    } else if (i % 3 === 1) lollipop(mid, groundY - 1, rng.pick(["red", "pink", "green"] as const));
    else caneFence(mid - 5, mid + 5, groundY - 1);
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
  garland();

  // Sweets in the snow: peppermints and wrapped candies.
  for (let i = 0; i < Math.floor(width / 14); i++) {
    const x = rng.int(2, width - 3);
    const y = groundY + rng.int(0, Math.max(0, Math.min(3, height - groundY - 2)));
    if (rng.next() < 0.55) peppermint(x, y, 1);
    else wrappedCandy(x, y, rng.pick(["red", "green", "gold", "pink"] as const));
  }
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
    for (let y = top + 2; y <= base; y++) for (const x of [x0 + 1, x1 - 1]) dot(x, y, y % 2 === 0 ? "icing" : "gingerShade");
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
        if (!arch) dot(x, y, x === dx0 || x === dx1 || y === base - 8 ? "icing" : x === cx ? "roofDark" : "door");
      }
    dot(dx1 - 1, base - 4, "gold");
    // Candy canes flanking the door and a green garland with red beads above it.
    candyCane(dx0 - 3, base, 9);
    candyCane(dx1 + 3, base, 9, true);
    for (let x = dx0 - 2; x <= dx1 + 2; x++) {
      const y = base - 9 - Math.round(1.2 * Math.sin((Math.PI * (x - dx0 + 2)) / (dx1 - dx0 + 4)));
      dot(x, y, "green");
      if ((x - dx0) % 2 === 0) dot(x, y + 1, "red");
    }
    // Peppermints on the walls.
    peppermint(x0 + 4, base - 3, 2);
    peppermint(x1 - 4, base - 3, 2);
    // Two lit windows with icing mullions, red shutters and a snowy sill.
    for (const wx of [x0 + 5, x1 - 9]) {
      const wy = top + 4;
      for (let y = wy; y <= wy + 5; y++)
        for (let x = wx; x <= wx + 4; x++) {
          const frame = y === wy || y === wy + 5 || x === wx || x === wx + 4 || x === wx + 2 || y === wy + 2;
          dot(x, y, frame ? "icing" : y > wy + 2 ? "windowDeep" : "window");
        }
      rect(wx - 2, wy + 1, wx - 1, wy + 4, "icing");
      rect(wx + 5, wy + 1, wx + 6, wy + 4, "icing");
      dot(wx - 2, wy + 2, "gingerShade");
      dot(wx + 6, wy + 2, "gingerShade");
      dot(wx - 2, wy + 3, "gingerShade");
      dot(wx + 6, wy + 3, "gingerShade");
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
        if (y % 6 === 5 && arc && Math.abs(x) < half) {
          dot(cx + x - 0.5, top - roofH + y, "icing");
          continue;
        }
        const tile: Key =
          Math.abs(x) === half || arc ? "roofDark" : y % 3 === 0 && (x + Math.floor(y / 3) * 2) % 4 === 2 ? "roofLight" : "roof";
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
      for (let x = chx; x <= chx + 3; x++) dot(x, y, y % 2 === 0 && x % 2 === 0 ? "icing" : "roofDark");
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
    // A red tree skirt with a white trim.
    for (let x = -12; x <= 12; x++) {
      const y = base - Math.round(1.5 * Math.cos((x / 12) * (Math.PI / 2)));
      for (let yy = y; yy <= base; yy++) dot(cx + x, yy, yy === y ? "icing" : "red");
    }
    rect(cx - 1, base - 6, cx + 1, base - 2, "trunk");

    // Tiers, drawn into a mask first so the whole tree gets one clean outline.
    const tiers = 5;
    const tierH = Math.round((h - 8) / tiers) + 4;
    const maxHalf = Math.round(h * 0.5);
    const tierOf = new Map<string, number>();
    const at = (x: number, y: number): number | undefined => tierOf.get(`${x},${y}`);
    let top = base;
    const tierBottoms: number[] = [];
    for (let t = 0; t < tiers; t++) {
      const bottom = base - 6 - t * (tierH - 4);
      tierBottoms.push(bottom);
      const halfW = maxHalf * (1 - t * 0.19);
      const apex = bottom - tierH;
      top = Math.min(top, apex);
      for (let y = apex; y <= bottom; y++) {
        const half = Math.round(halfW * Math.pow((y - apex) / tierH, 0.85));
        for (let x = -half; x <= half; x++) {
          // The bottom edge curls up at the tips, with a small droop every few pixels.
          const u = half ? Math.abs(x) / half : 0;
          const edge = bottom - Math.round(u * u * 2) + (Math.abs(x) % 4 === 1 ? 1 : 0);
          if (y > edge) continue;
          tierOf.set(`${x},${y}`, t);
        }
      }
    }
    for (const [key, t] of tierOf) {
      const [x, y] = key.split(",").map(Number) as [number, number];
      const outline = at(x - 1, y) === undefined || at(x + 1, y) === undefined || at(x, y - 1) === undefined;
      const underBranch = at(x, y + 1) !== t || at(x, y + 2) !== t; // last rows of a tier: shadow
      let k: Key = "green";
      if (outline) k = "greenDark";
      else if (underBranch && at(x, y + 1) !== undefined) k = "greenDark";
      else if (x < -1) k = (x + y) % 5 === 0 ? "green" : "greenLight";
      else if (x > 2) k = (x + y) % 4 === 0 ? "green" : "greenDark";
      dot(cx + x, y, k);
    }
    // Snow on the branch tips and along the lit side.
    tierBottoms.forEach((bottom, t) => {
      const halfW = Math.round(maxHalf * (1 - t * 0.19));
      for (const sgn of [-1, 1]) {
        for (let i = 0; i < 4; i++) {
          const x = sgn * (halfW - i);
          const y = bottom - 2 - Math.round((1 - i / 4) * 0) - (i > 1 ? 1 : 0);
          if (at(x, y) !== undefined) dot(cx + x, y - 1, i === 0 ? "snowShade" : "snow");
        }
      }
      for (let y = bottom - tierH + 3; y < bottom - 1; y += 2) {
        let edge = 0;
        while (at(-(edge + 1), y) !== undefined) edge++;
        if (edge > 1) dot(cx - edge, y, "snow");
      }
      // A gold tinsel diagonal across the tier.
      for (let i = 0; i <= halfW * 1.6; i++) {
        const x = Math.round(-halfW * 0.8 + i);
        const y = bottom - Math.round(tierH * 0.65) + Math.round(i * 0.45);
        if (at(x, y) !== undefined && at(x, y + 1) !== undefined) dot(cx + x, y, (i & 1) === 0 ? "gold" : "goldDark");
      }
    });
    // Ornaments on a jittered grid, never touching the outline.
    for (let y = top + 5; y < base - 8; y += 4)
      for (let x = -maxHalf; x <= maxHalf; x += 4) {
        const ox = x + ((y >> 2) % 2) * 2 + r.int(-1, 1);
        const inside = [0, 1].every((dy) => [-1, 0, 1, 2].every((dx) => at(ox + dx, y + dy) !== undefined));
        if (!inside) continue;
        const kind = r.next();
        if (kind < 0.55) {
          const [c, d] = r.pick([
            ["red", "redDark"],
            ["gold", "goldDark"],
            ["red", "redDark"],
            ["icing", "snowShade"],
          ] as const);
          dot(cx + ox, y, c);
          dot(cx + ox + 1, y, c);
          dot(cx + ox, y + 1, c);
          dot(cx + ox + 1, y + 1, d);
          dot(cx + ox, y, "icing");
        } else if (kind < 0.7) {
          // A tiny hanging candy cane.
          dot(cx + ox, y, "icing");
          dot(cx + ox + 1, y - 1, "red");
          dot(cx + ox + 2, y, "icing");
          dot(cx + ox, y + 1, "red");
          dot(cx + ox, y + 2, "icing");
        } else dot(cx + ox, y, r.pick(["gold", "red", "pink", "icing"] as const));
      }

    // The star: outlined, five points, a bright centre and a halo at night.
    const sy = top - 2;
    const star: [number, number, Key][] = [
      [0, -3, "goldDark"],
      [0, -2, "gold"],
      [-1, -1, "gold"],
      [0, -1, "star"],
      [1, -1, "gold"],
      [-3, 0, "goldDark"],
      [-2, 0, "gold"],
      [-1, 0, "gold"],
      [0, 0, "star"],
      [1, 0, "gold"],
      [2, 0, "gold"],
      [3, 0, "goldDark"],
      [-1, 1, "gold"],
      [0, 1, "gold"],
      [1, 1, "gold"],
      [-2, 2, "gold"],
      [2, 2, "gold"],
      [-2, 3, "goldDark"],
      [2, 3, "goldDark"],
    ];
    if (night)
      for (const [hx, hy] of [
        [0, -5],
        [-5, 0],
        [5, 0],
        [-4, -3],
        [4, -3],
        [-3, 4],
        [3, 4],
      ] as const)
        dot(cx + hx, sy + hy, "goldDark");
    for (const [dx, dy, k] of star) dot(cx + dx, sy + dy, k);

    // Presents around the trunk, each with a ribbon and a bow.
    const gifts: [number, number, number, Key, Key][] = [
      [-9, 6, 5, "red", "gold"],
      [-3, 5, 4, "icing", "red"],
      [4, 6, 6, "green", "red"],
      [10, 5, 4, "gold", "redDark"],
    ];
    for (const [gx, gw, gh, box, ribbon] of gifts) {
      const x0 = cx + gx - Math.floor(gw / 2);
      rect(x0, base - gh, x0 + gw - 1, base, box);
      rect(cx + gx, base - gh, cx + gx, base, ribbon);
      rect(x0, base - Math.floor(gh / 2), x0 + gw - 1, base - Math.floor(gh / 2), ribbon);
      for (const bx of [-1, 0, 1]) dot(cx + gx + bx, base - gh - 1, ribbon);
    }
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

  /**
   * A small realistic fir for the background: a trunk and three or four
   * tiers of drooping branches, lit on the left, shaded on the right, with
   * snow resting on top of every tier. Far firs are paler and bluer.
   */
  function pine(x: number, base: number, h: number, far: boolean, r: Rng): void {
    const mid: Key = far ? "pineFar" : "green";
    const dark: Key = far ? "pineFarDark" : "greenDark";
    const light: Key = far ? "hill" : "greenLight";
    dot(x, base, "trunk");
    dot(x, base - 1, "trunk");
    const tiers = h > 10 ? 4 : 3;
    const tierH = Math.max(3, Math.round((h - 1) / tiers) + 1);
    for (let t = 0; t < tiers; t++) {
      const bottom = base - 2 - t * (tierH - 1);
      const half = Math.max(1, Math.round(h * 0.34 * (1 - t * 0.24)));
      for (let y = 0; y < tierH; y++) {
        const w = Math.round((half * (y + 1)) / tierH);
        const yy = bottom - tierH + 1 + y;
        for (let dx = -w; dx <= w; dx++) {
          // Ragged tips: the outermost pixel of a row sometimes droops one lower.
          if (Math.abs(dx) === w && y === tierH - 1 && r.next() < 0.5) dot(x + dx, yy + 1, dark);
          dot(x + dx, yy, dx < -w / 3 ? light : dx > w / 3 ? dark : mid);
        }
      }
      // Snow on top of the tier's branches, heavier on the left.
      const top = bottom - tierH + 1;
      for (let dx = -half; dx <= half; dx++) {
        const yy = top + Math.round((tierH - 1) * (Math.abs(dx) / Math.max(1, half)));
        if (dx <= 0 || r.next() < 0.5) dot(x + dx, yy, "snow");
      }
    }
    dot(x, base - 2 - (tiers - 1) * (tierH - 1) - tierH, "snow");
  }

  /**
   * A pine garland swagged across the top of the view, with a red bow at
   * every hook and ornaments hanging on gold threads of different lengths.
   */
  function garland(): void {
    const swag = 36;
    const sag = Math.max(3, Math.round(garlandH * 0.45));
    const hooks: number[] = [];
    for (let x0 = -swag / 2; x0 < width + swag; x0 += swag) hooks.push(Math.round(x0));
    const yAt = (x: number): number => {
      const i = Math.floor((x + swag / 2) / swag);
      const u = (x - hooks[0]! - i * swag) / swag;
      return 1 + Math.round(sag * Math.sin(Math.PI * Math.min(1, Math.max(0, u))));
    };
    // Hanging ornaments first, so the garland covers the threads' tops.
    for (let x = hooks[0]! + 6; x < width; x += rng.int(5, 8)) {
      const y0 = yAt(x) + 2;
      const len = rng.int(2, Math.max(3, garlandH - 2));
      for (let y = y0; y < y0 + len; y++) dot(x, y, "goldDark");
      const y = y0 + len;
      const kind = rng.next();
      if (kind < 0.45) {
        const [c, d] = rng.pick([
          ["red", "redDark"],
          ["gold", "goldDark"],
          ["red", "redDark"],
          ["icing", "snowShade"],
        ] as const);
        disk(x, y + 1, 1, c);
        dot(x + 1, y + 2, d);
        dot(x, y + 2, d);
        dot(x - 1, y, "icing");
        dot(x, y - 0, "goldDark");
      } else if (kind < 0.75) {
        // A little gold star.
        for (const [dx, dy] of [
          [0, 0],
          [0, 1],
          [-1, 1],
          [1, 1],
          [0, 2],
          [-1, 3],
          [1, 3],
        ] as const)
          dot(x + dx, y + dy, dy === 1 && dx === 0 ? "star" : "gold");
      } else {
        // A hanging candy cane.
        dot(x, y, "icing");
        dot(x + 1, y - 1, "red");
        dot(x + 2, y, "icing");
        for (let dy = 1; dy <= 4; dy++) dot(x, y + dy, dy % 2 ? "red" : "icing");
      }
    }
    // The pine garland itself: a thick, shaded rope of needles.
    for (let x = 0; x < width; x++) {
      const y = yAt(x);
      for (let dy = -1; dy <= 1; dy++) dot(x, y + dy, dy === -1 ? "greenLight" : dy === 1 ? "greenDark" : "green");
      if ((x * 7) % 5 === 0) dot(x, y + 2, "greenDark");
      if ((x * 3) % 7 === 0) dot(x, y - 2, "green");
      if (x % 6 === 3) dot(x, y, (["red", "gold", "icing"] as const)[((x / 6) % 3) | 0]!);
    }
    // A red bow at every hook.
    for (const hx of hooks) {
      if (hx < -4 || hx > width + 4) continue;
      for (const [dx, dy, k] of [
        [-3, 0, "red"],
        [-2, -1, "red"],
        [-2, 0, "redLight"],
        [-2, 1, "red"],
        [-1, 0, "red"],
        [0, 0, "redDark"],
        [1, 0, "red"],
        [2, -1, "red"],
        [2, 0, "redLight"],
        [2, 1, "red"],
        [3, 0, "red"],
        [-1, 2, "red"],
        [-1, 3, "redDark"],
        [1, 2, "red"],
        [1, 3, "redDark"],
      ] as [number, number, Key][])
        dot(hx + dx, 1 + dy, k);
    }
  }

  /** A big candy cane with a hook and diagonal red and white stripes. */
  function candyCane(x: number, base: number, h = 11, flip = false): void {
    const s = flip ? -1 : 1;
    const stripe = (xx: number, yy: number): Key => (((xx * s + yy) & 3) < 2 ? "red" : "icing");
    for (let y = base - h + 3; y <= base; y++) for (let dx = 0; dx < 2; dx++) dot(x + dx * s, y, stripe(x + dx * s, y));
    // The hook: a half ring two pixels thick, ending in a short tail.
    const hx = x + 2 * s;
    const hy = base - h + 3;
    for (let a = 0; a <= 14; a++) {
      const t = Math.PI - (a / 14) * Math.PI;
      for (const rr of [1.5, 2.5]) {
        const px = Math.round(hx + s * (Math.cos(t) * rr) - 0.5 * s);
        const py = Math.round(hy - Math.sin(t) * rr);
        dot(px, py, stripe(px, py));
      }
    }
    dot(x + 4 * s, hy + 1, "red");
  }

  /** A round peppermint: a red and white swirl with a thin rim. */
  function peppermint(cx: number, cy: number, rad: number): void {
    for (let y = -rad; y <= rad; y++)
      for (let x = -rad; x <= rad; x++) {
        const d = Math.hypot(x, y);
        if (d > rad + 0.3) continue;
        const swirl = Math.floor(((Math.atan2(y, x) + d * 0.7 + Math.PI) / (Math.PI / 3)) % 2);
        dot(cx + x, cy + y, d > rad - 0.6 && rad > 1 ? "redDark" : swirl ? "red" : "icing");
      }
    dot(cx, cy, "icing");
  }

  /** A wrapped sweet with twisted ends. */
  function wrappedCandy(cx: number, cy: number, k: Key): void {
    rect(cx - 1, cy - 1, cx + 1, cy + 1, k);
    dot(cx - 1, cy - 1, "icing");
    for (const s of [-1, 1]) {
      dot(cx + 2 * s, cy, k);
      dot(cx + 3 * s, cy - 1, k);
      dot(cx + 3 * s, cy + 1, k);
    }
  }

  /** A giant swirl lollipop on a white stick. */
  function lollipop(x: number, base: number, k: Key): void {
    for (let y = base - 8; y <= base; y++) dot(x, y, "icing");
    for (let y = -4; y <= 4; y++)
      for (let dx = -4; dx <= 4; dx++) {
        const d = Math.hypot(dx, y);
        if (d > 4.3) continue;
        const swirl = Math.floor((Math.atan2(y, dx) + d * 0.9 + 10) / 1.05) % 2;
        dot(x + dx, base - 12 + y, d > 3.6 ? "redDark" : swirl ? k : "icing");
      }
    dot(x - 2, base - 14, "icing");
  }

  /** A short fence of candy canes tied with a red ribbon. */
  function caneFence(x0: number, x1: number, base: number): void {
    for (let x = x0; x <= x1; x += 3) {
      for (let y = base - 5; y <= base; y++) dot(x, y, ((x + y) & 1) === 0 ? "red" : "icing");
      dot(x + 1, base - 6, "red");
      dot(x, base - 6, "icing");
    }
    for (let x = x0; x <= x1 + 1; x++) dot(x, base - 3, "red");
  }
}
