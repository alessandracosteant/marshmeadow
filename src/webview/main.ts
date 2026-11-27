/**
 * Webview: draws the world on a canvas. The animation loop lives here
 * (requestAnimationFrame + fixed timestep), capped at 30 FPS, paused while
 * hidden. The extension host only sends pets, settings and commands.
 */
import { renderEnvironment, resolveEnvironment } from "../engine/env/index.ts";
import { parallaxItems } from "../engine/env/parallax.ts";
import { FixedTimestep } from "../engine/physics/timestep.ts";
import { type DrawItem, type ThemeKind, buildScene, deviceScale, hitTest } from "../engine/scene.ts";
import { rasterize } from "../engine/sprite/raster.ts";
import { SPRITE, World } from "../engine/world.ts";
import { parseHostMessage, type WebviewMessage } from "../shared/messages.ts";
import type { PetRecord } from "../shared/pets.ts";
import { DEFAULT_SETTINGS, PET_SIZES, type ViewSettings, parseSettings } from "../shared/settings.ts";

interface VsCodeApi {
  postMessage(msg: WebviewMessage): void;
  getState(): unknown;
  setState(state: unknown): void;
}
declare function acquireVsCodeApi(): VsCodeApi;

interface SavedState {
  pets: PetRecord[];
  settings: ViewSettings;
  positions: Record<string, { x: number; facing: 1 | -1 }>;
}

const vscode = acquireVsCodeApi();
const canvas = document.getElementById("stage") as HTMLCanvasElement;
const bubble = document.getElementById("bubble") as HTMLDivElement;
const empty = document.getElementById("empty") as HTMLParagraphElement;
const live = document.getElementById("live") as HTMLDivElement;
const ctx = canvas.getContext("2d", { alpha: false }) as CanvasRenderingContext2D;

const FRAME_MS = 1000 / 30;
const SAVE_EVERY_MS = 2000;
const SPRITE_CACHE_MAX = 800;

let settings: ViewSettings = DEFAULT_SETTINGS;
let pets: PetRecord[] = [];
const world = new World(160, 60, Date.now() | 0);
const timestep = new FixedTimestep();
let k = 3; // device pixels per art pixel
let dpr = 1;
let theme: ThemeKind = "day";
let background: HTMLCanvasElement | null = null;
const sprites = new Map<string, HTMLCanvasElement>();
let items: DrawItem[] = [];
let bubbleFor: string | null = null;
let bubbleUntil = 0;

// --- fast restore from webview state -----------------------------------

const saved = readSaved(vscode.getState());
if (saved) {
  settings = saved.settings;
  pets = saved.pets;
}

function readSaved(x: unknown): SavedState | null {
  if (typeof x !== "object" || x === null) return null;
  const s = x as Partial<SavedState>;
  return Array.isArray(s.pets) ? { pets: s.pets, settings: parseSettings(s.settings), positions: s.positions ?? {} } : null;
}

function save(): void {
  const state: SavedState = { pets, settings, positions: world.positions() };
  vscode.setState(state);
}

// --- theme and motion --------------------------------------------------

function readTheme(): ThemeKind {
  const c = document.body.classList;
  if (c.contains("vscode-high-contrast")) return c.contains("vscode-high-contrast-light") ? "hc-light" : "hc-dark";
  return c.contains("vscode-dark") ? "night" : "day";
}

const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
function readReducedMotion(): boolean {
  return motionQuery.matches || document.body.classList.contains("vscode-reduce-motion");
}

function applyEnvironment(): void {
  theme = readTheme();
  world.reducedMotion = readReducedMotion();
  world.particles = settings.particles;
  background = null;
  sprites.clear();
}

new MutationObserver(applyEnvironment).observe(document.body, { attributes: true, attributeFilter: ["class"] });
motionQuery.addEventListener("change", applyEnvironment);

// --- layout: k = round(s * dpr), so every art pixel is a whole number of device pixels

function layout(): void {
  dpr = window.devicePixelRatio || 1;
  const nextK = deviceScale(PET_SIZES[settings.petSize], dpr);
  if (nextK !== k) sprites.clear();
  k = nextK;
  const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
  const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;
  world.resize(Math.ceil(w / k), Math.ceil(h / k));
  background = null;
}

new ResizeObserver(layout).observe(canvas);
window.addEventListener("resize", layout);

// --- drawing -----------------------------------------------------------

function toCanvas(img: { width: number; height: number; data: Uint8ClampedArray }): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = img.width;
  c.height = img.height;
  const cctx = c.getContext("2d") as CanvasRenderingContext2D;
  const data = cctx.createImageData(img.width, img.height);
  data.data.set(img.data);
  cctx.putImageData(data, 0, 0);
  return c;
}

function sprite(item: DrawItem): HTMLCanvasElement {
  const key = `${item.key}@${k}`;
  let c = sprites.get(key);
  if (!c) {
    if (sprites.size > SPRITE_CACHE_MAX) sprites.clear();
    c = toCanvas(rasterize(item.grid, item.palette, k));
    sprites.set(key, c);
  }
  return c;
}

function draw(alpha: number): void {
  ctx.imageSmoothingEnabled = false;
  const env = resolveEnvironment(settings.environment, theme);
  if (!background) background = toCanvas(renderEnvironment(env, world.width, world.height, world.groundY, theme, 7));
  ctx.drawImage(background, 0, 0, world.width * k, world.height * k);
  items = buildScene(world, theme, alpha);
  const backdrop = parallaxItems(env, theme, world.width, world.groundY - 8, world.time, world.reducedMotion);
  for (const it of [...backdrop, ...items]) {
    ctx.globalAlpha = it.alpha;
    ctx.drawImage(sprite(it), Math.round(it.x * k), Math.round(it.y * k));
  }
  ctx.globalAlpha = 1;
  placeBubble();
}

// --- bubble (DOM, so screen readers and theme colours work) -------------

function showBubble(id: string, text: string, ms: number): void {
  bubbleFor = id;
  bubbleUntil = ms > 0 ? performance.now() + ms : Infinity;
  bubble.textContent = text;
  bubble.hidden = false;
  placeBubble();
}

function hideBubble(): void {
  bubbleFor = null;
  bubble.hidden = true;
}

function placeBubble(): void {
  if (!bubbleFor) return;
  if (performance.now() > bubbleUntil) return hideBubble();
  const it = items.find((i) => i.petId === bubbleFor);
  if (!it) return hideBubble();
  bubble.style.left = `${((it.x + SPRITE / 2) * k) / dpr}px`;
  bubble.style.top = `${((it.y + 2) * k) / dpr}px`;
}

// --- input -------------------------------------------------------------

function petAt(e: PointerEvent | MouseEvent): string | null {
  return hitTest(items, (e.offsetX * dpr) / k, (e.offsetY * dpr) / k);
}

canvas.addEventListener("pointermove", (e) => {
  const id = petAt(e);
  canvas.classList.toggle("pointing", id !== null);
  if (id && id !== bubbleFor) {
    const pet = pets.find((p) => p.id === id);
    if (pet) showBubble(id, pet.name, 0);
  } else if (!id && bubbleUntil === Infinity) hideBubble();
});
canvas.addEventListener("pointerleave", () => {
  canvas.classList.remove("pointing");
  if (bubbleUntil === Infinity) hideBubble();
});
canvas.addEventListener("click", (e) => {
  const id = petAt(e);
  world.pets.find((p) => p.spec.id === id)?.poke(world);
});

function rollCall(): void {
  live.textContent = pets.length ? `Here: ${pets.map((p) => p.name).join(", ")}.` : "No pets yet.";
  pets.forEach((p, i) => setTimeout(() => showBubble(p.id, `${p.name}!`, 1400), i * 1200));
}

// --- loop: fixed timestep, 30 FPS cap, paused while hidden ---------------

let raf = 0;
let last = 0;
let lastDraw = 0;
let lastSave = 0;

function frame(now: number): void {
  raf = requestAnimationFrame(frame);
  const alpha = timestep.advance((now - last) / 1000, (dt) => world.step(dt));
  last = now;
  if (now - lastDraw < FRAME_MS - 1) return;
  lastDraw = now;
  draw(alpha);
  if (now - lastSave > SAVE_EVERY_MS) {
    lastSave = now;
    save();
  }
}

function start(): void {
  if (raf) return;
  last = performance.now();
  timestep.reset();
  raf = requestAnimationFrame(frame);
}

function stop(): void {
  cancelAnimationFrame(raf);
  raf = 0;
  save();
}

document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));

// --- messages from the host ---------------------------------------------

function setPets(next: PetRecord[]): void {
  pets = next;
  world.sync(pets, saved?.positions);
  empty.hidden = pets.length > 0;
}

window.addEventListener("message", (e: MessageEvent<unknown>) => {
  const msg = parseHostMessage(e.data);
  if (!msg) return;
  switch (msg.type) {
    case "init":
      settings = msg.settings;
      applyEnvironment();
      layout();
      setPets(msg.pets);
      break;
    case "pets":
      setPets(msg.pets);
      break;
    case "settings":
      settings = msg.settings;
      applyEnvironment();
      layout();
      break;
    case "throwStar":
      if (pets.length) world.throwStar();
      break;
    case "rollCall":
      rollCall();
      break;
  }
  save();
});

applyEnvironment();
layout();
setPets(pets);
if (!document.hidden) start();
vscode.postMessage({ type: "ready" });
