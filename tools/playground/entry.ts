/** In-browser playground: the real engine, drawn on a canvas, with controls. */
import { accessoriesFor } from "../../src/engine/accessories.ts";
import { type EnvironmentId, renderEnvironment } from "../../src/engine/env/index.ts";
import { parallaxItems } from "../../src/engine/env/parallax.ts";
import { BrushMeter } from "../../src/engine/pamper.ts";
import { SPECIES_DEFS, speciesDef } from "../../src/engine/pets/registry.ts";
import { FixedTimestep } from "../../src/engine/physics/timestep.ts";
import { RAINBOW_SECONDS, rainbowAlpha, rainbowOverlay } from "../../src/engine/rainbow-overlay.ts";
import { createRng } from "../../src/engine/rng.ts";
import { type DrawItem, type ThemeKind, buildScene, deviceScale, fitScale, hitTest, themeKindFor } from "../../src/engine/scene.ts";
import { rasterize } from "../../src/engine/sprite/raster.ts";
import { type ParticleMode, SPRITE, World } from "../../src/engine/world.ts";
import { type PetRecord, freshSeed, makePet, randomName } from "../../src/shared/pets.ts";

const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
const canvas = $<HTMLCanvasElement>("stage");
const ctx = canvas.getContext("2d", { alpha: false }) as CanvasRenderingContext2D;
const bubble = $<HTMLDivElement>("bubble");
const roster = $<HTMLUListElement>("roster");
const scaleOut = $<HTMLElement>("scale-readout");
const live = $<HTMLElement>("live");
const hint = $<HTMLElement>("stage-hint");

const SIZES = { small: 1, medium: 2, large: 3 } as const;
let size: keyof typeof SIZES | "auto" = "auto";
let timeOfDay: "day" | "night" | "auto" = "day";
let place: EnvironmentId = "gingerbread-village";
const world = new World(160, 60, 2026);
const timestep = new FixedTimestep();
let pets: PetRecord[] = [
  { id: "p1", name: "Pip", species: "pony", variant: "trotter", palette: "strawberry", seed: 21, accessories: [] },
  { id: "p2", name: "Luna", species: "pony", variant: "winged", palette: "mint", seed: 22, accessories: ["tiara"] },
  { id: "p3", name: "Vani", species: "kawaii", variant: "marsh", palette: "vanilla", seed: 24, accessories: ["bow"] },
  { id: "p4", name: "Saku", species: "kawaii", variant: "marsh", palette: "sakura", seed: 25, accessories: ["bow"] },
  { id: "p5", name: "Bibi", species: "kawaii", variant: "bun", palette: "sakura", seed: 26, accessories: [] },
];
let selected = "p3";
let k = 3;
let dpr = 1;
let theme: ThemeKind = "day";
let background: HTMLCanvasElement | null = null;
const sprites = new Map<string, HTMLCanvasElement>();
let items: DrawItem[] = [];
let bubbleFor: string | null = null;
let bubbleUntil = 0;

const darkQuery = matchMedia("(prefers-color-scheme: dark)");
const motionQuery = matchMedia("(prefers-reduced-motion: reduce)");
const pageIsDark = (): boolean => {
  const t = document.documentElement.getAttribute("data-theme");
  return t ? t === "dark" : darkQuery.matches;
};
function applyTheme(): void {
  const next = themeKindFor({ highContrast: false, highContrastLight: false, dark: pageIsDark() }, timeOfDay);
  if (next !== theme) {
    theme = next;
    background = null;
    sprites.clear();
  }
  world.reducedMotion = motionQuery.matches;
}
new MutationObserver(applyTheme).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
darkQuery.addEventListener("change", applyTheme);
motionQuery.addEventListener("change", applyTheme);

function layout(): void {
  dpr = window.devicePixelRatio || 1;
  const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
  const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
  const nk = size === "auto" ? fitScale(w, h) : deviceScale(SIZES[size], dpr);
  if (nk !== k) sprites.clear();
  k = nk;
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;
  world.resize(Math.ceil(w / k), Math.ceil(h / k));
  background = null;
  scaleOut.textContent =
    size === "auto"
      ? `fit · dpr ${+dpr.toFixed(2)} · k = min(⌊W/160⌋, ⌊H/56⌋) = ${k} · world ${world.width}×${world.height} art px`
      : `s = ${SIZES[size]} · dpr ${+dpr.toFixed(2)} · k = round(s·dpr) = ${k} · world ${world.width}×${world.height} art px`;
}
new ResizeObserver(layout).observe(canvas);

function toCanvas(img: { width: number; height: number; data: Uint8ClampedArray }): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = img.width;
  c.height = img.height;
  const cc = c.getContext("2d") as CanvasRenderingContext2D;
  const d = cc.createImageData(img.width, img.height);
  d.data.set(img.data);
  cc.putImageData(d, 0, 0);
  return c;
}
function sprite(it: DrawItem): HTMLCanvasElement {
  const key = `${it.key}@${k}`;
  let c = sprites.get(key);
  if (!c) {
    if (sprites.size > 1200) sprites.clear();
    c = toCanvas(rasterize(it.grid, it.palette, k));
    sprites.set(key, c);
  }
  return c;
}

function draw(alpha: number): void {
  ctx.imageSmoothingEnabled = false;
  if (!background) background = toCanvas(renderEnvironment(place, world.width, world.height, world.groundY, theme, 7));
  ctx.drawImage(background, 0, 0, world.width * k, world.height * k);
  for (const it of parallaxItems(place, theme, world.width, world.groundY - 8, world.time, world.reducedMotion)) {
    ctx.drawImage(sprite(it), Math.round(it.x * k), Math.round(it.y * k));
  }
  if (world.rainbowLeft > 0) {
    const t = RAINBOW_SECONDS - world.rainbowLeft;
    ctx.globalAlpha = 0.85 * rainbowAlpha(t);
    ctx.drawImage(toCanvas(rainbowOverlay(world.width, world.groundY, t, world.reducedMotion)), 0, 0, world.width * k, world.groundY * k);
  }
  items = buildScene(world, theme, alpha);
  for (const it of items) {
    ctx.globalAlpha = it.alpha;
    ctx.drawImage(sprite(it), Math.round(it.x * k), Math.round(it.y * k));
  }
  ctx.globalAlpha = 1;
  placeBubble();
}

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
  const it = items.find((i) => i.petId === bubbleFor && !i.key.startsWith("acc/"));
  if (!it) return hideBubble();
  bubble.style.left = `${canvas.offsetLeft + canvas.clientLeft + ((it.x + SPRITE / 2) * k) / dpr}px`;
  bubble.style.top = `${canvas.offsetTop + canvas.clientTop + ((it.y + 2) * k) / dpr}px`;
}

let brushUntil = 0;
let lastPointer: { x: number; y: number; t: number } | null = null;
const meters = new Map<string, BrushMeter>();
function setBrushing(on: boolean): void {
  brushUntil = on ? performance.now() + 20_000 : 0;
  meters.clear();
  canvas.classList.toggle("brushing", on);
  hint.hidden = !on;
  $<HTMLButtonElement>("brush").setAttribute("aria-pressed", String(on));
}

const petAt = (e: MouseEvent): string | null => hitTest(items, (e.offsetX * dpr) / k, (e.offsetY * dpr) / k);
canvas.addEventListener("pointermove", (e) => {
  const id = petAt(e);
  const now = performance.now();
  if (brushUntil && now > brushUntil) setBrushing(false);
  if (brushUntil) {
    const p = { x: (e.offsetX * dpr) / k, y: (e.offsetY * dpr) / k, t: now };
    if (lastPointer && p.t > lastPointer.t) {
      const d = Math.hypot(p.x - lastPointer.x, p.y - lastPointer.y);
      const dt = (p.t - lastPointer.t) / 1000;
      if (id && !meters.has(id)) meters.set(id, new BrushMeter());
      for (const [petId, meter] of meters) if (meter.add(petId === id ? d : 0, dt)) world.pamper(petId, "brushed");
    }
    lastPointer = p;
  }
  canvas.classList.toggle("pointing", id !== null);
  if (id && id !== bubbleFor) {
    const pet = pets.find((x) => x.id === id);
    if (pet) showBubble(id, pet.name, 0);
  } else if (!id && bubbleUntil === Infinity) hideBubble();
});
canvas.addEventListener("pointerleave", () => {
  canvas.classList.remove("pointing");
  if (bubbleUntil === Infinity) hideBubble();
});
canvas.addEventListener("click", (e) => {
  const id = petAt(e);
  if (!id) return;
  world.pet(id)?.poke(world);
  select(id);
});

const kindName = (p: PetRecord): string =>
  p.species === "pony" ? `${p.variant} pony` : p.variant === "bun" ? "chibi bunny" : "marsh kitten";
const swatch = (p: PetRecord): string => {
  const s = speciesDef(p.species)?.palettes[p.palette] ?? SPECIES_DEFS.pony.palettes.strawberry;
  const c = (o: { L: number; C: number; h: number }): string => `oklch(${o.L} ${o.C} ${o.h})`;
  return `linear-gradient(135deg, ${c(s.body)} 50%, ${c(s.accent)} 50%)`;
};

function select(id: string): void {
  selected = id;
  for (const li of roster.children) (li as HTMLElement).setAttribute("aria-current", String((li as HTMLElement).dataset["id"] === id));
  renderWardrobe();
}

function renderRoster(): void {
  roster.replaceChildren(
    ...pets.map((p) => {
      const li = document.createElement("li");
      li.className = "pet";
      li.dataset["id"] = p.id;
      li.setAttribute("aria-current", String(p.id === selected));
      const pick = document.createElement("button");
      pick.type = "button";
      pick.className = "pick";
      pick.addEventListener("click", () => select(p.id));
      const sw = document.createElement("span");
      sw.className = "swatch";
      sw.style.background = swatch(p);
      const text = document.createElement("span");
      text.className = "pet-text";
      const name = document.createElement("strong");
      name.textContent = p.name;
      const meta = document.createElement("span");
      meta.className = "pet-meta";
      meta.textContent = `${kindName(p)} · ${p.palette}`;
      text.append(name, meta);
      pick.append(sw, text);
      const state = document.createElement("span");
      state.className = "state";
      state.dataset["state"] = "idle";
      state.textContent = "idle";
      const rm = document.createElement("button");
      rm.className = "remove";
      rm.type = "button";
      rm.setAttribute("aria-label", `Remove ${p.name}`);
      rm.textContent = "×";
      rm.addEventListener("click", () => {
        pets = pets.filter((x) => x.id !== p.id);
        if (selected === p.id) selected = pets[0]?.id ?? "";
        world.sync(pets);
        renderRoster();
      });
      li.append(pick, state, rm);
      return li;
    }),
  );
  $<HTMLElement>("count").textContent = `${pets.length} / 10`;
  $<HTMLButtonElement>("add").disabled = pets.length >= 10;
  $<HTMLParagraphElement>("empty").hidden = pets.length > 0;
  renderWardrobe();
}

function renderWardrobe(): void {
  const pet = pets.find((p) => p.id === selected);
  $<HTMLElement>("wardrobe-who").textContent = pet ? pet.name : "";
  $<HTMLElement>("wardrobe").replaceChildren(
    ...(pet
      ? accessoriesFor(pet.species).map((a) => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "chip";
          b.textContent = a.label;
          b.setAttribute("aria-pressed", String(pet.accessories.includes(a.id)));
          b.addEventListener("click", () => {
            const on = pet.accessories.includes(a.id);
            pet.accessories = on ? pet.accessories.filter((x) => x !== a.id) : [...pet.accessories, a.id];
            world.sync(pets);
            renderWardrobe();
          });
          return b;
        })
      : []),
  );
  for (const id of ["treat", "bath"]) $<HTMLButtonElement>(id).disabled = !pet;
}

function refreshStates(): void {
  for (const li of roster.children) {
    const id = (li as HTMLElement).dataset["id"];
    const actor = id ? world.pet(id) : undefined;
    const el = li.querySelector(".state") as HTMLElement | null;
    if (actor && el && el.textContent !== actor.machine.state) {
      el.textContent = actor.machine.state;
      el.dataset["state"] = actor.machine.state;
    }
  }
}

const nameInput = $<HTMLInputElement>("pet-name");
const nameRng = createRng(freshSeed());
nameInput.value = randomName(nameRng);
const variantSelect = $<HTMLSelectElement>("pet-variant");
const paletteSelect = $<HTMLSelectElement>("pet-palette");
function fillPalettes(): void {
  const species = variantSelect.value.split("/")[0] ?? "pony";
  const names = Object.keys(speciesDef(species)?.palettes ?? {});
  paletteSelect.replaceChildren(...names.map((n) => Object.assign(document.createElement("option"), { value: n, textContent: n })));
}
variantSelect.addEventListener("change", fillPalettes);
fillPalettes();

$<HTMLFormElement>("add-form").addEventListener("submit", (e) => {
  e.preventDefault();
  if (pets.length >= 10) return;
  const [species, variant] = variantSelect.value.split("/") as ["pony" | "kawaii", string];
  const pet = makePet(species, variant, paletteSelect.value, nameInput.value.slice(0, 24) || undefined);
  pets = [...pets, pet];
  world.sync(pets);
  selected = pet.id;
  renderRoster();
  nameInput.value = randomName(nameRng);
  live.textContent = `${pet.name} joined.`;
});
$<HTMLButtonElement>("reroll").addEventListener("click", () => (nameInput.value = randomName(nameRng)));
$<HTMLButtonElement>("star").addEventListener("click", () => pets.length && world.throwStar());
$<HTMLButtonElement>("rollcall").addEventListener("click", () => {
  live.textContent = pets.length ? `Here: ${pets.map((p) => p.name).join(", ")}.` : "No pets yet.";
  pets.forEach((p, i) => setTimeout(() => showBubble(p.id, `${p.name}!`, 1400), i * 1200));
});
$<HTMLButtonElement>("brush").addEventListener("click", () => setBrushing(!brushUntil));
$<HTMLButtonElement>("treat").addEventListener("click", () => world.pamper(selected, "treat"));
$<HTMLButtonElement>("bath").addEventListener("click", () => world.pamper(selected, "bath"));
$<HTMLButtonElement>("saved").addEventListener("click", () => world.fileSaved());
$<HTMLButtonElement>("cleared").addEventListener("click", () => world.errorsCleared(RAINBOW_SECONDS));

function bindSegment(group: string, apply: (v: string) => void): void {
  const buttons = document.querySelectorAll<HTMLButtonElement>(`[data-group="${group}"] button`);
  for (const b of buttons) {
    b.addEventListener("click", () => {
      for (const o of buttons) o.setAttribute("aria-pressed", String(o === b));
      apply(b.value);
    });
  }
}
bindSegment("place", (v) => {
  place = v as EnvironmentId;
  background = null;
});
bindSegment("time", (v) => {
  timeOfDay = v as typeof timeOfDay;
  applyTheme();
});
bindSegment("size", (v) => {
  size = v as typeof size;
  layout();
});
bindSegment("particles", (v) => (world.particles = v as ParticleMode));

let raf = 0;
let last = 0;
let lastDraw = 0;
let lastRoster = 0;
function frame(now: number): void {
  raf = requestAnimationFrame(frame);
  const alpha = timestep.advance((now - last) / 1000, (dt) => world.step(dt));
  last = now;
  if (now - lastDraw < 1000 / 30 - 1) return;
  lastDraw = now;
  draw(alpha);
  if (now - lastRoster > 250) {
    lastRoster = now;
    refreshStates();
  }
}
function start(): void {
  if (raf) return;
  last = performance.now();
  timestep.reset();
  raf = requestAnimationFrame(frame);
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    cancelAnimationFrame(raf);
    raf = 0;
  } else start();
});

applyTheme();
layout();
world.sync(pets, {
  p1: { x: 18, facing: 1 },
  p2: { x: 50, facing: -1 },
  p3: { x: 82, facing: 1 },
  p4: { x: 114, facing: -1 },
  p5: { x: 144, facing: -1 },
});
renderRoster();
start();
