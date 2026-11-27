/**
 * strawberry-meadow: a pastel sky in dithered bands, puffy clouds (day) or
 * stars and a moon (night), rolling mint hills, grass, strawberries and
 * flowers. Rendered once per size/theme at 1 art pixel = 1 px.
 */
import { type Oklch, hexToRgb, oklchToHex, toNight } from "../color.ts";
import { createRng } from "../rng.ts";
import type { ThemeKind } from "../scene.ts";

export interface Image { width: number; height: number; data: Uint8ClampedArray }

const DAY = {
  skyTop: { L: 0.9, C: 0.045, h: 230 },
  skyMid: { L: 0.92, C: 0.035, h: 300 },
  skyLow: { L: 0.94, C: 0.03, h: 355 },
  cloud: { L: 0.985, C: 0.008, h: 300 },
  cloudShade: { L: 0.94, C: 0.02, h: 285 },
  hillBack: { L: 0.9, C: 0.05, h: 170 },
  hillFront: { L: 0.86, C: 0.07, h: 160 },
  grassLight: { L: 0.86, C: 0.1, h: 145 },
  grass: { L: 0.8, C: 0.1, h: 150 },
  grassDark: { L: 0.72, C: 0.09, h: 160 },
  berry: { L: 0.68, C: 0.16, h: 20 },
  berryLight: { L: 0.8, C: 0.12, h: 25 },
  leaf: { L: 0.66, C: 0.12, h: 145 },
  seed: { L: 0.95, C: 0.06, h: 95 },
  petalA: { L: 0.97, C: 0.01, h: 300 },
  petalB: { L: 0.85, C: 0.08, h: 350 },
  petalC: { L: 0.93, C: 0.08, h: 95 },
  centre: { L: 0.88, C: 0.1, h: 80 },
} satisfies Record<string, Oklch>;

type Key = keyof typeof DAY;

const STAR_LIGHT = { L: 0.94, C: 0.05, h: 95 };
const MOON = { L: 0.95, C: 0.04, h: 95 };
const MOON_SHADE = { L: 0.82, C: 0.04, h: 90 };

export function renderMeadow(width: number, height: number, groundY: number, theme: ThemeKind, seed = 7): Image {
  const data = new Uint8ClampedArray(width * height * 4);
  const cache = new Map<string, [number, number, number]>();
  const night = theme === "night";
  const rgb = (c: Oklch): [number, number, number] => {
    const hex = oklchToHex(c);
    let v = cache.get(hex);
    if (!v) {
      const { r, g, b } = hexToRgb(hex);
      v = [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
      cache.set(hex, v);
    }
    return v;
  };
  const col = (k: Key): [number, number, number] => rgb(night ? toNight(DAY[k]) : DAY[k]);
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

  // Sky: three bands with a checkerboard row between them.
  const b1 = Math.floor(horizon * 0.4);
  const b2 = Math.floor(horizon * 0.75);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const checker = (x + y) % 2 === 0;
      const k: Key =
        y < b1 ? "skyTop" : y === b1 ? (checker ? "skyTop" : "skyMid") : y < b2 ? "skyMid" : y === b2 ? (checker ? "skyMid" : "skyLow") : "skyLow";
      put(x, y, col(k));
    }
  }

  if (night) {
    for (let i = 0; i < Math.floor((width * horizon) / 90); i++) {
      const x = rng.int(0, width - 1);
      const y = rng.int(0, Math.max(0, horizon - 14));
      put(x, y, rgb(STAR_LIGHT));
      if (rng.next() < 0.2) {
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) put(x + dx, y + dy, rgb(toNight({ ...STAR_LIGHT, L: 0.8 })));
      }
    }
    // Moon: a disc with a soft shaded crescent.
    const mx = width - 18;
    const my = 9;
    for (let y = -5; y <= 5; y++)
      for (let x = -5; x <= 5; x++) {
        if (x * x + y * y > 24) continue;
        put(mx + x, my + y, (x - 2) ** 2 + (y + 1) ** 2 < 12 ? rgb(MOON) : rgb(MOON_SHADE));
      }
  } else {
    // Clouds: a row of overlapping circles with a flat, shaded base.
    const n = Math.max(1, Math.floor(width / 70));
    for (let i = 0; i < n; i++) {
      const cx = Math.floor(((i + 0.5) * width) / n + rng.range(-15, 15));
      const cy = rng.int(6, Math.max(7, Math.floor(horizon * 0.45)));
      const puffs = [[-6, 1, 4], [0, -1, 5], [6, 0, 4], [11, 2, 3]] as const;
      for (let y = -7; y <= 4; y++)
        for (let x = -11; x <= 15; x++) {
          const inside = puffs.some(([px, py, r]) => (x - px) ** 2 + (y - py) ** 2 <= r * r) && y <= 3;
          if (inside) put(cx + x, cy + y, y >= 2 ? col("cloudShade") : col("cloud"));
        }
    }
  }

  // Hills: two layers of summed sines.
  const p1 = rng.range(0, 6.28);
  const p2 = rng.range(0, 6.28);
  for (let x = 0; x < width; x++) {
    const back = Math.round(horizon - 6 - 4 * Math.sin((2 * Math.PI * x) / 90 + p1) - 2 * Math.sin((2 * Math.PI * x) / 37 + p2));
    const front = Math.round(horizon - 1 - 3 * Math.sin((2 * Math.PI * x) / 61 + p2) - 1.5 * Math.sin((2 * Math.PI * x) / 23 + p1));
    for (let y = back; y < height; y++) put(x, y, col("hillBack"));
    for (let y = front; y < height; y++) put(x, y, col("hillFront"));
  }

  // Grass: light top edge with tufts, then body, darker speckles.
  for (let x = 0; x < width; x++) {
    const tuft = rng.next() < 0.18 ? 1 : 0;
    for (let y = groundY - 1 - tuft; y < height; y++) {
      const k: Key = y <= groundY - 1 ? "grassLight" : y === groundY ? "grassLight" : rng.next() < 0.12 ? "grassDark" : "grass";
      put(x, y, col(k));
    }
  }

  // Strawberries and flowers on the front hill, behind the pets.
  const berry = ["..l..", ".lLl.", "oRrRo", ".rsr.", "..r.."];
  const flower = [".p.", "pcp", ".p."];
  const items = Math.floor(width / 18);
  for (let i = 0; i < items; i++) {
    const x0 = rng.int(1, width - 6);
    const y0 = groundY - rng.int(5, 8);
    if (rng.next() < 0.4) {
      berry.forEach((row, dy) =>
        [...row].forEach((ch, dx) => {
          const k: Key | null =
            ch === "l" ? "leaf" : ch === "L" ? "leaf" : ch === "r" || ch === "o" ? "berry" : ch === "R" ? "berryLight" : ch === "s" ? "seed" : null;
          if (k) put(x0 + dx, y0 + dy, col(k));
        }),
      );
    } else {
      const petal: Key = rng.pick(["petalA", "petalB", "petalC"] as const);
      flower.forEach((row, dy) =>
        [...row].forEach((ch, dx) => {
          if (ch !== ".") put(x0 + dx, y0 + 2 + dy, col(ch === "p" ? petal : "centre"));
        }),
      );
      put(x0 + 1, y0 + 5, col("leaf"));
    }
  }
  return { width, height, data };
}
