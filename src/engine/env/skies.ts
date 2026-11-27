/**
 * Two more worlds:
 * - cotton-candy-sky: pets stand on a fluffy cloud floor among pastel cloud
 *   banks and a soft sun;
 * - starlight-dream: a lavender dreamscape with a crescent moon,
 *   constellations, glowing moon-dust hills and tiny glowing mushrooms.
 *   By day it is a twilight; at night it deepens.
 */
import { createRng } from "../rng.ts";
import type { ThemeKind } from "../scene.ts";
import type { Image } from "./meadow.ts";
import { painter } from "./paint.ts";

function highContrast(width: number, height: number, groundY: number, theme: ThemeKind): Image | null {
  if (theme !== "hc-dark" && theme !== "hc-light") return null;
  const p = painter(width, height, false);
  const bg: [number, number, number] = theme === "hc-dark" ? [0, 0, 0] : [255, 255, 255];
  const fg: [number, number, number] = theme === "hc-dark" ? [255, 255, 255] : [0, 0, 0];
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) p.put(x, y, y === groundY ? fg : bg);
  return p.done();
}

export function renderCottonCandySky(width: number, height: number, groundY: number, theme: ThemeKind, seed = 7): Image {
  const hc = highContrast(width, height, groundY, theme);
  if (hc) return hc;
  const night = theme === "night";
  const p = painter(width, height, night);
  const rng = createRng(seed);
  const horizon = groundY - 6;
  p.bands(
    [
      { L: 0.88, C: 0.05, h: 300 },
      { L: 0.9, C: 0.05, h: 330 },
      { L: 0.92, C: 0.05, h: 355 },
      { L: 0.94, C: 0.05, h: 40 },
    ],
    horizon,
  );
  if (night) {
    p.stars(rng, Math.floor((width * horizon) / 70), horizon - 10, { L: 0.96, C: 0.04, h: 95 });
    p.moon(width - 16, 10, 6, false);
  } else {
    // A soft pastel sun with a halo ring.
    const sx = Math.floor(width * 0.78);
    const sy = Math.floor(horizon * 0.35);
    for (let y = -9; y <= 9; y++)
      for (let x = -9; x <= 9; x++) {
        const d = x * x + y * y;
        if (d <= 25) p.put(sx + x, sy + y, p.col({ L: 0.97, C: 0.06, h: 90 }));
        else if (d <= 49 && (x + y) % 2 === 0) p.put(sx + x, sy + y, p.col({ L: 0.95, C: 0.05, h: 70 }));
      }
  }
  // Distant cloud banks, two layers.
  for (const [base, amp, L, h] of [
    [horizon - 10, 4, 0.93, 320],
    [horizon - 4, 3, 0.96, 345],
  ] as const) {
    const ph = rng.range(0, 6.28);
    for (let x = 0; x < width; x++) {
      const top = Math.round(base - amp * Math.abs(Math.sin(x / 9 + ph)) - 1.5 * Math.sin(x / 23 + ph));
      for (let y = top; y < height; y++) p.put(x, y, p.col({ L, C: 0.035, h }));
    }
  }
  // The cloud floor: bumpy white top, pink-shaded body.
  for (let x = 0; x < width; x++) {
    const bump = Math.round(1.5 * Math.abs(Math.sin(x / 3.2)));
    for (let y = groundY - 1 - bump; y < height; y++) {
      const shade = y >= groundY + 2 ? { L: 0.9, C: 0.04, h: 340 } : { L: 0.985, C: 0.01, h: 340 };
      p.put(x, y, p.col(shade));
    }
  }
  return p.done();
}

export function renderStarlightDream(width: number, height: number, groundY: number, theme: ThemeKind, seed = 7): Image {
  const hc = highContrast(width, height, groundY, theme);
  if (hc) return hc;
  const deep = theme === "night";
  // Already a dream at dusk by day; deeper at night. No toNight here: the world is dark by design.
  const p = painter(width, height, false);
  const rng = createRng(seed);
  const horizon = groundY - 7;
  const k = deep ? 0.75 : 1;
  const sky = [
    { L: 0.36 * k + 0.1, C: 0.08, h: 285 },
    { L: 0.42 * k + 0.1, C: 0.09, h: 300 },
    { L: 0.5 * k + 0.1, C: 0.09, h: 320 },
    { L: 0.58 * k + 0.1, C: 0.08, h: 345 },
  ];
  p.bands(sky, horizon);
  p.stars(rng, Math.floor((width * horizon) / (deep ? 45 : 90)), horizon - 6, { L: 0.97, C: 0.05, h: 95 });
  // A constellation: a little heart of stars joined by faint lines.
  const cx = Math.floor(width * 0.3);
  const cy = Math.floor(horizon * 0.35);
  const heart = [
    [0, 2],
    [-3, -1],
    [-5, 1],
    [-3, 4],
    [0, 7],
    [3, 4],
    [5, 1],
    [3, -1],
  ] as const;
  heart.forEach(([x, y], i) => {
    const [nx, ny] = heart[(i + 1) % heart.length]!;
    const steps = Math.max(Math.abs(nx - x), Math.abs(ny - y));
    for (let s = 1; s < steps; s++)
      p.put(cx + Math.round(x + ((nx - x) * s) / steps), cy + Math.round(y + ((ny - y) * s) / steps), p.raw({ L: 0.7, C: 0.06, h: 300 }));
  });
  heart.forEach(([x, y]) => p.put(cx + x, cy + y, p.raw({ L: 0.98, C: 0.04, h: 95 })));
  p.moon(width - 18, 10, 7, true);
  // Moon-dust hills with a glowing rim.
  const ph = rng.range(0, 6.28);
  for (let x = 0; x < width; x++) {
    const top = Math.round(horizon + 2 - 3 * Math.sin(x / 14 + ph) - 1.5 * Math.sin(x / 5 + ph));
    for (let y = top; y < height; y++)
      p.put(x, y, p.raw(y === top ? { L: 0.82, C: 0.08, h: 310 } : { L: 0.45 * k + 0.08, C: 0.08, h: 295 }));
  }
  for (let x = 0; x < width; x++)
    for (let y = groundY - 1; y < height; y++)
      p.put(x, y, p.raw(y === groundY - 1 ? { L: 0.75, C: 0.07, h: 300 } : { L: 0.38 * k + 0.08, C: 0.07, h: 290 }));
  // Glowing mushrooms.
  for (let i = 0; i < Math.floor(width / 26); i++) {
    const x0 = rng.int(2, width - 4);
    const cap = rng.pick([
      { L: 0.85, C: 0.1, h: 165 },
      { L: 0.85, C: 0.1, h: 330 },
      { L: 0.88, C: 0.1, h: 95 },
    ]);
    const y0 = groundY - 4;
    for (const [dx, dy] of [
      [-1, 0],
      [0, 0],
      [1, 0],
      [0, -1],
    ] as const)
      p.put(x0 + dx, y0 + dy, p.raw(cap));
    p.put(x0, y0 + 1, p.raw({ L: 0.9, C: 0.02, h: 300 }));
    p.put(x0, y0 + 2, p.raw({ L: 0.9, C: 0.02, h: 300 }));
  }
  return p.done();
}
