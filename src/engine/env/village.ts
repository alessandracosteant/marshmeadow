/**
 * gingerbread-village: a snowy winter village. Gingerbread houses with
 * icing roofs and golden windows, decorated fir trees with red and gold
 * baubles and a gold star, candy canes in the snow. By day a warm cream
 * sky; at night a deep blue sky with stars, and the windows glow.
 * Falling snow is a parallax layer (see parallax.ts).
 */
import type { Oklch } from "../color.ts";
import { createRng, type Rng } from "../rng.ts";
import type { ThemeKind } from "../scene.ts";
import type { Image } from "./meadow.ts";
import { painter } from "./paint.ts";

const DAY = {
  sky: [
    { L: 0.93, C: 0.025, h: 80 },
    { L: 0.945, C: 0.022, h: 70 },
    { L: 0.955, C: 0.02, h: 60 },
    { L: 0.965, C: 0.018, h: 50 },
  ],
  hill: { L: 0.97, C: 0.008, h: 250 },
  hillShade: { L: 0.92, C: 0.02, h: 250 },
  snow: { L: 0.985, C: 0.006, h: 250 },
  snowShade: { L: 0.91, C: 0.025, h: 250 },
  gingerbread: { L: 0.66, C: 0.09, h: 55 },
  gingerShade: { L: 0.58, C: 0.09, h: 50 },
  outline: { L: 0.42, C: 0.07, h: 45 },
  icing: { L: 0.985, C: 0.008, h: 80 },
  red: { L: 0.56, C: 0.18, h: 25 },
  redLight: { L: 0.68, C: 0.16, h: 25 },
  window: { L: 0.86, C: 0.12, h: 85 },
  windowFrame: { L: 0.6, C: 0.1, h: 70 },
  gold: { L: 0.82, C: 0.14, h: 85 },
  fir: { L: 0.5, C: 0.11, h: 155 },
  firShade: { L: 0.42, C: 0.1, h: 160 },
  trunk: { L: 0.45, C: 0.06, h: 50 },
  green: { L: 0.62, C: 0.14, h: 150 },
};

const NIGHT: typeof DAY = {
  ...DAY,
  sky: [
    { L: 0.26, C: 0.06, h: 265 },
    { L: 0.3, C: 0.065, h: 270 },
    { L: 0.34, C: 0.065, h: 280 },
    { L: 0.38, C: 0.06, h: 290 },
  ],
  hill: { L: 0.62, C: 0.03, h: 255 },
  hillShade: { L: 0.55, C: 0.035, h: 255 },
  snow: { L: 0.8, C: 0.025, h: 250 },
  snowShade: { L: 0.7, C: 0.035, h: 255 },
  gingerbread: { L: 0.48, C: 0.07, h: 50 },
  gingerShade: { L: 0.42, C: 0.07, h: 45 },
  outline: { L: 0.28, C: 0.05, h: 40 },
  icing: { L: 0.85, C: 0.02, h: 250 },
  red: { L: 0.48, C: 0.16, h: 25 },
  redLight: { L: 0.58, C: 0.15, h: 25 },
  // Lit windows and ornaments glow at night.
  window: { L: 0.9, C: 0.15, h: 88 },
  windowFrame: { L: 0.7, C: 0.13, h: 75 },
  gold: { L: 0.9, C: 0.15, h: 88 },
  fir: { L: 0.38, C: 0.08, h: 160 },
  firShade: { L: 0.32, C: 0.07, h: 165 },
  trunk: { L: 0.32, C: 0.05, h: 50 },
  green: { L: 0.52, C: 0.12, h: 150 },
};

type Palette = typeof DAY;

export function renderGingerbreadVillage(width: number, height: number, groundY: number, theme: ThemeKind, seed = 7): Image {
  const p = painter(width, height, false);
  if (theme === "hc-dark" || theme === "hc-light") {
    const bg: [number, number, number] = theme === "hc-dark" ? [0, 0, 0] : [255, 255, 255];
    const fg: [number, number, number] = theme === "hc-dark" ? [255, 255, 255] : [0, 0, 0];
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) p.put(x, y, y === groundY ? fg : bg);
    return p.done();
  }
  const night = theme === "night";
  const c: Palette = night ? NIGHT : DAY;
  const rng = createRng(seed);
  const col = (k: Oklch): [number, number, number] => p.raw(k);
  const horizon = groundY - 8;

  p.bands(night ? c.sky : DAY.sky, horizon);
  if (night) {
    p.stars(rng, Math.floor((width * horizon) / 60), horizon - 10, { L: 0.97, C: 0.04, h: 90 });
    p.moon(width - 16, 9, 6, true);
  }

  // Rolling snowy hills far away.
  const ph = rng.range(0, 6.28);
  for (let x = 0; x < width; x++) {
    const top = Math.round(horizon - 2 - 3 * Math.sin(x / 19 + ph) - 1.5 * Math.sin(x / 7 + ph));
    for (let y = top; y < height; y++) p.put(x, y, col(y === top ? c.hill : y < top + 3 ? c.hill : c.hillShade));
  }

  // A row of small snowy firs on the far hills.
  for (let x = rng.int(2, 8); x < width; x += rng.int(7, 13)) {
    const base = Math.round(horizon - 1 - 3 * Math.sin(x / 19 + ph) - 1.5 * Math.sin(x / 7 + ph));
    const h = rng.int(6, 9);
    for (let y = 0; y < h; y++) {
      const half = Math.floor((y + 1) / 2.6);
      for (let dx = -half; dx <= half; dx++) p.put(x + dx, base - h + y, col(y % 3 === 0 ? c.hill : c.firShade));
    }
  }

  // Village layout: big houses and trees alternate along the ground, behind the pets.
  const slots = Math.max(2, Math.floor(width / 40));
  for (let i = 0; i < slots; i++) {
    const cx = Math.floor(((i + 0.5) * width) / slots + rng.range(-4, 4));
    if (i % 2 === 0) house(cx, groundY - 1, rng.int(24, 28), rng);
    else tree(cx, groundY - 1, rng.int(28, 34), rng);
  }

  // Snowy ground with soft blue shading and a sparkle here and there.
  for (let x = 0; x < width; x++) {
    const bump = Math.round(Math.abs(Math.sin(x / 5.3)) * 1.2);
    for (let y = groundY - 1 - bump; y < height; y++) p.put(x, y, col(y > groundY + 1 && rng.next() < 0.18 ? c.snowShade : c.snow));
  }
  for (let i = 0; i < Math.floor(width / 30); i++) candyCane(rng.int(3, width - 4), groundY - 1);
  return p.done();

  function house(cx: number, base: number, w: number, r: Rng): void {
    const wallH = Math.round(w * 0.55);
    const x0 = cx - Math.floor(w / 2);
    const x1 = x0 + w - 1;
    const top = base - wallH;
    // Walls with an outline and a shaded right side.
    for (let y = top; y <= base; y++)
      for (let x = x0; x <= x1; x++) {
        const edge = x === x0 || x === x1;
        p.put(x, y, col(edge ? c.outline : x > x1 - 3 ? c.gingerShade : c.gingerbread));
      }
    // Icing trim along the eaves.
    for (let x = x0; x <= x1; x++) p.put(x, top, col(c.icing));
    for (let x = x0 + 1; x < x1; x += 2) p.put(x, top + 1, col(c.icing));
    // Roof: a gingerbread triangle under a thick layer of white icing.
    const roofH = Math.round(w * 0.5);
    for (let y = 0; y < roofH; y++) {
      const half = Math.round(((y + 1) / roofH) * (w / 2 + 2));
      for (let x = -half; x <= half; x++) {
        const outer = Math.abs(x) >= half - 1;
        p.put(cx + x, top - roofH + y, col(outer || y < roofH * 0.45 ? c.icing : c.gingerShade));
      }
    }
    // Icing drips under the roof edge.
    for (let x = x0 - 2; x <= x1 + 2; x++) if (r.next() < 0.4) p.put(x, top + 1, col(c.icing));
    // A chimney with snow on top.
    const chx = cx + Math.floor(w / 4);
    for (let y = top - roofH + 1; y < top - Math.floor(roofH / 2); y++) for (let x = chx; x < chx + 3; x++) p.put(x, y, col(c.red));
    for (let x = chx - 1; x < chx + 4; x++) p.put(x, top - roofH, col(c.icing));
    // A red door with an icing arch, and two golden windows with crossbars.
    const dx = cx - 2;
    for (let y = base - 6; y <= base; y++) for (let x = dx; x < dx + 4; x++) p.put(x, y, col(y === base - 6 ? c.icing : c.red));
    p.put(dx + 3, base - 3, col(c.gold));
    for (const wx of [x0 + 2, x1 - 5]) {
      for (let y = top + 3; y < top + 7; y++)
        for (let x = wx; x < wx + 4; x++) {
          const frame = y === top + 3 || y === top + 6 || x === wx || x === wx + 3 || x === wx + 1;
          p.put(x, y, col(frame && !(x === wx + 1 && y > top + 3 && y < top + 6) ? c.windowFrame : c.window));
        }
    }
    // Candy buttons along the corners.
    for (let y = top + 2; y < base - 1; y += 3) {
      p.put(x0 + 1, y, col(y % 2 ? c.red : c.green));
      p.put(x1 - 1, y, col(y % 2 ? c.green : c.red));
    }
  }

  function tree(cx: number, base: number, h: number, r: Rng): void {
    // Trunk.
    for (let y = base - 2; y <= base; y++) for (let x = cx - 1; x <= cx + 1; x++) p.put(x, y, col(c.trunk));
    // Three tiers of branches, each with a snowy rim.
    const tiers = 3;
    const tierH = Math.floor((h - 3) / tiers) + 2;
    for (let t = 0; t < tiers; t++) {
      const bottom = base - 3 - t * (tierH - 2);
      const maxHalf = Math.round(h * 0.38 * (1 - t * 0.25));
      for (let y = 0; y < tierH; y++) {
        const half = Math.round(((y + 1) / tierH) * maxHalf);
        const yy = bottom - tierH + 1 + y;
        for (let x = -half; x <= half; x++) {
          const rim = y === tierH - 1 || (Math.abs(x) === half && y > tierH / 2);
          p.put(cx + x, yy, col(rim ? c.snow : x > 0 ? c.firShade : c.fir));
        }
      }
      // Baubles: red and gold.
      for (let k = 0; k < 2 + t; k++) {
        const yy = bottom - r.int(1, tierH - 2);
        const span = Math.max(1, Math.round(maxHalf * 0.7));
        p.put(cx + r.int(-span, span), yy, col(r.next() < 0.5 ? c.red : c.gold));
      }
    }
    // A gold star on top.
    const sy = base - 3 - tiers * (tierH - 2) - 1;
    for (const [dx, dy] of [
      [0, 0],
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ] as const)
      p.put(cx + dx, sy + dy, col(c.gold));
  }

  function candyCane(x: number, base: number): void {
    for (let y = base - 6; y <= base; y++) p.put(x, y, col((y + x) % 2 ? c.red : c.icing));
    p.put(x + 1, base - 7, col(c.red));
    p.put(x + 2, base - 6, col(c.icing));
    p.put(x + 2, base - 5, col(c.red));
    p.put(x, base - 7, col(c.icing));
  }
}
