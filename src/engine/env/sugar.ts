/**
 * sugar-castle: a pink sky with a pastel rainbow (primary and a faint
 * secondary bow), cotton-candy clouds, a sugar castle with candy-striped
 * roofs, frosting hills with drips, lollipops, gumdrops and a sprinkled
 * icing ground. Night keeps the same hues (toNight), adds stars and a moon,
 * and the rainbow becomes a soft moonbow. Draw order: sky, rainbow, moon and
 * stars, clouds, castle, hills, ground, sweets.
 */
import { type Oklch, hexToRgb, oklchToHex, toNight } from "../color.ts";
import { rainbow } from "../rainbow.ts";
import { createRng } from "../rng.ts";
import type { ThemeKind } from "../scene.ts";
import type { Image } from "./meadow.ts";

const DAY = {
  skyTop: { L: 0.9, C: 0.05, h: 330 },
  skyMid: { L: 0.92, C: 0.05, h: 355 },
  skyLow: { L: 0.94, C: 0.04, h: 40 },
  cloud: { L: 0.98, C: 0.015, h: 350 },
  cloudShade: { L: 0.91, C: 0.05, h: 340 },
  wall: { L: 0.9, C: 0.05, h: 310 },
  wallShade: { L: 0.83, C: 0.06, h: 300 },
  window: { L: 0.62, C: 0.09, h: 300 },
  roof: { L: 0.75, C: 0.13, h: 355 },
  roofStripe: { L: 0.97, C: 0.02, h: 355 },
  flag: { L: 0.9, C: 0.11, h: 95 },
  frosting: { L: 0.86, C: 0.08, h: 0 },
  frostingBack: { L: 0.89, C: 0.06, h: 330 },
  icing: { L: 0.98, C: 0.012, h: 350 },
  ground: { L: 0.84, C: 0.09, h: 355 },
  groundTop: { L: 0.93, C: 0.04, h: 355 },
  stick: { L: 0.97, C: 0.01, h: 90 },
  candyA: { L: 0.74, C: 0.13, h: 355 },
  candyB: { L: 0.84, C: 0.1, h: 165 },
  candyC: { L: 0.88, C: 0.1, h: 95 },
  candyD: { L: 0.8, C: 0.09, h: 300 },
  candyE: { L: 0.84, C: 0.08, h: 230 },
} satisfies Record<string, Oklch>;
type Key = keyof typeof DAY;

export function renderSugarCastle(width: number, height: number, groundY: number, theme: ThemeKind, seed = 7): Image {
  const data = new Uint8ClampedArray(width * height * 4);
  const night = theme === "night";
  const cache = new Map<string, [number, number, number]>();
  const rgb = (c: Oklch): [number, number, number] => {
    const hex = oklchToHex(night ? toNight(c) : c);
    let v = cache.get(hex);
    if (!v) {
      const { r, g, b } = hexToRgb(hex);
      v = [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
      cache.set(hex, v);
    }
    return v;
  };
  const col = (k: Key): [number, number, number] => rgb(DAY[k]);
  const put = (x: number, y: number, c: [number, number, number]): void => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    data.set([c[0], c[1], c[2], 255], (y * width + x) * 4);
  };

  if (theme === "hc-dark" || theme === "hc-light") {
    const bg: [number, number, number] = theme === "hc-dark" ? [0, 0, 0] : [255, 255, 255];
    const fg: [number, number, number] = theme === "hc-dark" ? [255, 255, 255] : [0, 0, 0];
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) put(x, y, y === groundY ? fg : bg);
    return { width, height, data };
  }

  const rng = createRng(seed);
  const horizon = groundY - 8;

  // Sky in three dithered bands.
  const b1 = Math.floor(horizon * 0.35);
  const b2 = Math.floor(horizon * 0.7);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const ck = (x + y) % 2 === 0;
      const k: Key = y < b1 ? "skyTop" : y === b1 ? (ck ? "skyTop" : "skyMid") : y < b2 ? "skyMid" : y === b2 ? (ck ? "skyMid" : "skyLow") : "skyLow";
      put(x, y, col(k));
    }

  // Rainbow, centred over the scene and set behind the hills.
  const R = Math.max(10, Math.min(Math.floor(width * 0.42), horizon + 4));
  const w = Math.max(2, Math.round(R / 11));
  const bow = rainbow({ radius: R, width: w, secondaryGap: w, secondaryAlpha: 0.4 });
  const cx = Math.floor(width * 0.5);
  const cy = horizon + 4;
  for (let y = 0; y < cy; y++)
    for (let x = 0; x < width; x++) {
      const d = Math.hypot(x - cx, y - cy);
      for (const band of [...bow.primary, ...bow.secondary]) {
        if (d <= band.inner || d > band.outer) continue;
        // The secondary bow is a paler tint of the same hue: soft, and no dither noise.
        put(x, y, rgb(band.alpha < 1 ? { L: 0.93, C: band.color.C * 0.45, h: band.color.h } : band.color));
        break;
      }
    }

  if (night) {
    for (let i = 0; i < Math.floor((width * horizon) / 80); i++) {
      put(rng.int(0, width - 1), rng.int(0, Math.max(0, horizon - 12)), rgb({ L: 0.97, C: 0.04, h: 95 }));
    }
    const mx = 14;
    const my = 9;
    for (let y = -5; y <= 5; y++)
      for (let x = -5; x <= 5; x++) {
        if (x * x + y * y > 24) continue;
        const lit = (x + 2) ** 2 + (y + 1) ** 2 < 12;
        const c = { L: lit ? 0.97 : 0.86, C: 0.04, h: 95 };
        data.set([...((): [number, number, number] => {
          const { r, g, b } = hexToRgb(oklchToHex(c));
          return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
        })(), 255], ((my + y) * width + mx + x) * 4);
      }
  }

  // Cotton-candy clouds (by day), drawn over the rainbow's feet.
  if (!night) {
    const n = Math.max(2, Math.floor(width / 60));
    for (let i = 0; i < n; i++) {
      const ccx = Math.floor(((i + 0.5) * width) / n + rng.range(-10, 10));
      const ccy = rng.int(5, Math.max(6, Math.floor(horizon * 0.4)));
      const puffs = [[-5, 1, 3], [0, -1, 4], [5, 0, 3], [9, 2, 2]] as const;
      for (let y = -6; y <= 4; y++)
        for (let x = -9; x <= 12; x++) {
          if (y > 3 || !puffs.some(([px, py, r]) => (x - px) ** 2 + (y - py) ** 2 <= r * r)) continue;
          put(ccx + x, ccy + y, col(y >= 2 ? "cloudShade" : "cloud"));
        }
    }
  }

  // Sugar castle on the right.
  const castleW = 34;
  const cx0 = width - castleW - Math.max(4, Math.floor(width * 0.06));
  const base = horizon + 2;
  const rect = (x0: number, y0: number, x1: number, y1: number, k: Key): void => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) put(x, y, col(k));
  };
  const roof = (x0: number, w0: number, top: number, h: number): void => {
    for (let y = 0; y < h; y++) {
      const half = Math.round(((y + 1) / h) * (w0 / 2));
      for (let x = -half; x <= half; x++) put(x0 + x, top + y, col((x + y) % 4 < 2 ? "roof" : "roofStripe"));
    }
  };
  const tower = (x0: number, tw: number, top: number): void => {
    rect(x0, top, x0 + tw - 1, base, "wall");
    rect(x0 + tw - 2, top, x0 + tw - 1, base, "wallShade");
    rect(x0 + Math.floor(tw / 2) - 1, top + 4, x0 + Math.floor(tw / 2), top + 6, "window");
    roof(x0 + Math.floor(tw / 2), tw + 3, top - Math.floor(tw * 1.1), Math.floor(tw * 1.1));
  };
  rect(cx0, base - 9, cx0 + castleW - 1, base, "wall");
  for (let x = cx0; x < cx0 + castleW; x += 4) rect(x, base - 11, x + 1, base - 10, "wall");
  rect(cx0 + castleW - 3, base - 9, cx0 + castleW - 1, base, "wallShade");
  // Arched door.
  rect(cx0 + castleW / 2 - 2, base - 5, cx0 + castleW / 2 + 1, base, "window");
  put(cx0 + castleW / 2 - 2, base - 5, col("wall"));
  put(cx0 + castleW / 2 + 1, base - 5, col("wall"));
  tower(cx0 - 2, 7, base - 18);
  tower(cx0 + castleW - 5, 7, base - 18);
  tower(cx0 + castleW / 2 - 4, 8, base - 24);
  // Pennant on the keep.
  const fx = cx0 + castleW / 2;
  const fy = base - 24 - Math.floor(8 * 1.1) - 4;
  for (let y = 0; y < 4; y++) put(fx, fy + y, col("stick"));
  for (let y = 0; y < 2; y++) for (let x = 1; x <= 3 - y; x++) put(fx + x, fy + y, col("flag"));

  // Frosting hills with icing drips: a back layer and a front layer.
  const p1 = rng.range(0, 6.28);
  const p2 = rng.range(0, 6.28);
  for (let x = 0; x < width; x++) {
    const back = Math.round(horizon - 3 - 3 * Math.sin((2 * Math.PI * x) / 70 + p1));
    const front = Math.round(horizon + 2 - 2 * Math.sin((2 * Math.PI * x) / 45 + p2));
    if (x < cx0 - 4 || x > cx0 + castleW + 2) {
      for (let y = back; y < height; y++) put(x, y, col("frostingBack"));
      put(x, back, col("icing"));
    }
    for (let y = front; y < height; y++) put(x, y, col("frosting"));
    const drip = rng.next() < 0.35 ? rng.int(1, 3) : 0;
    for (let y = front; y <= front + 1 + drip; y++) put(x, y, col("icing"));
  }

  // Icing ground with sprinkles.
  const sprinkles: Key[] = ["candyA", "candyB", "candyC", "candyD", "candyE", "icing"];
  for (let x = 0; x < width; x++) {
    for (let y = groundY - 1; y < height; y++) put(x, y, col(y === groundY - 1 ? "groundTop" : "ground"));
  }
  for (let i = 0; i < Math.floor(width * (height - groundY) * 0.12); i++) {
    put(rng.int(0, width - 1), rng.int(groundY, height - 1), col(rng.pick(sprinkles)));
  }

  // Lollipops and gumdrops along the frosting, behind the pets.
  const items = Math.max(2, Math.floor(width / 22));
  for (let i = 0; i < items; i++) {
    const x0 = rng.int(3, width - 4);
    if (x0 > cx0 - 6 && x0 < cx0 + castleW + 4) continue;
    if (rng.next() < 0.5) {
      const swirl: Key = rng.pick(["candyA", "candyB", "candyD"] as const);
      const top = groundY - 13;
      for (let y = top + 5; y < groundY - 1; y++) put(x0, y, col("stick"));
      for (let y = -3; y <= 3; y++)
        for (let x = -3; x <= 3; x++) {
          if (x * x + y * y > 10) continue;
          const a = Math.atan2(y, x) + Math.hypot(x, y) * 0.9;
          put(x0 + x, top + 2 + y, col(Math.sin(a * 2) > 0 ? swirl : "roofStripe"));
        }
    } else {
      const c: Key = rng.pick(["candyB", "candyC", "candyD", "candyE"] as const);
      const gy = groundY - 4;
      for (let y = 0; y < 3; y++) for (let x = -2 + (y === 0 ? 1 : 0); x <= 2 - (y === 0 ? 1 : 0); x++) put(x0 + x, gy + y, col(c));
      put(x0 - 1, gy, col("icing"));
    }
  }
  return { width, height, data };
}
