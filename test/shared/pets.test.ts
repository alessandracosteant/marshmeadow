import { describe, expect, it } from "vitest";
import { createRng } from "../../src/engine/rng.ts";
import { DEFAULT_STRINGS, type HostMessage, parseHostMessage, parseWebviewMessage } from "../../src/shared/messages.ts";
import { type PetRecord, makePet, mergePets, parsePet, parsePetExport, randomName, serializePets } from "../../src/shared/pets.ts";
import { DEFAULT_SETTINGS, PET_SIZES, clampMaxPets, parseSettings } from "../../src/shared/settings.ts";

const rng = () => createRng(42);
const pet = (over: Partial<PetRecord> = {}): PetRecord => ({
  id: "pet-1",
  name: "Pipa",
  species: "pony",
  variant: "winged",
  palette: "mint",
  seed: 7,
  accessories: [],
  ...over,
});

describe("pet records", () => {
  it("accepts a valid record and rejects bad fields", () => {
    expect(parsePet(pet())).toEqual(pet());
    expect(parsePet(pet({ variant: "earth" }))).toBeNull();
    expect(parsePet(pet({ palette: "neon" }))).toBeNull();
    expect(parsePet(pet({ name: "   " }))).toBeNull();
    expect(parsePet(pet({ name: "x".repeat(25) }))).toBeNull();
    expect(parsePet(pet({ id: "../etc" }))).toBeNull();
    expect(parsePet({ ...pet(), species: "dragon" })).toBeNull();
    expect(parsePet(pet({ species: "kawaii", variant: "marsh", palette: "vanilla" }))).not.toBeNull();
    expect(parsePet(pet({ species: "kawaii", variant: "marsh", palette: "mint" }))).toBeNull();
    expect(parsePet(pet({ palette: "toString" }))).toBeNull();
    expect(parsePet(pet({ accessories: ["crown-of-thorns"] }))).toBeNull();
    expect(parsePet({ ...pet(), accessories: undefined })).toEqual(pet()); // records saved before dress-up
    expect(parsePet(pet({ species: "kawaii", variant: "marsh", palette: "sakura", accessories: ["cape"] }))).toBeNull(); // capes are pony-only
    expect(parsePet(pet({ accessories: ["bow", "bow"] }))?.accessories).toEqual(["bow"]);
    expect(parsePet("pony")).toBeNull();
  });

  it("gives new marsh kittens their pink bow, at the neck", () => {
    const k = makePet("kawaii", "marsh", "vanilla", "Vani", rng());
    expect(k.accessories).toEqual(["bow"]);
    expect(makePet("pony", "trotter", "mint", "Pip", rng()).accessories).toEqual([]);
  });

  it("makes random soft names and unique ids", () => {
    const r = rng();
    for (let i = 0; i < 50; i++) expect(randomName(r)).toMatch(/^[A-Z][a-z]{3,9}$/);
    const a = makePet("pony", "trotter", "lemon", undefined, r);
    const b = makePet("pony", "trotter", "lemon", "  Bun  ", r);
    expect(a.id).not.toBe(b.id);
    expect(b.name).toBe("Bun");
    expect(parsePet(a)).toEqual(a);
  });
});

describe("export / import", () => {
  it("import(export(x)) = x", () => {
    const r = rng();
    const pets = Array.from({ length: 6 }, (_, i) => makePet("pony", ["trotter", "winged", "horned"][i % 3]!, "cotton", undefined, r));
    const back = parsePetExport(serializePets(pets));
    expect(back).toEqual({ ok: true, pets, skipped: 0 });
  });

  it("explains what is wrong with a bad file", () => {
    expect(parsePetExport("{")).toMatchObject({ ok: false, error: expect.stringMatching(/JSON/) });
    expect(parsePetExport('{"format":"other"}')).toMatchObject({ ok: false });
    expect(parsePetExport('{"format":"marshmeadow-pets","version":2,"pets":[]}')).toMatchObject({
      ok: false,
      error: expect.stringMatching(/newer version/),
    });
  });

  it("skips broken pets but keeps the good ones", () => {
    const text = JSON.stringify({ format: "marshmeadow-pets", version: 1, pets: [pet(), { name: "?" }] });
    expect(parsePetExport(text)).toEqual({ ok: true, pets: [pet()], skipped: 1 });
  });

  it("merges with fresh ids on collisions and stops at the maximum", () => {
    const merged = mergePets([pet()], [pet(), pet({ id: "pet-2" }), pet({ id: "pet-3" })], 3, rng());
    expect(merged).toHaveLength(3);
    expect(new Set(merged.map((p) => p.id)).size).toBe(3);
    expect(merged[1]?.id).not.toBe("pet-1");
  });
});

describe("messages", () => {
  it("accepts well-formed host messages", () => {
    const init: HostMessage = {
      type: "init",
      pets: [pet()],
      settings: DEFAULT_SETTINGS,
      strings: { ...DEFAULT_STRINGS, here: "Qui: {0}." },
    };
    expect(parseHostMessage(init)).toEqual(init);
    expect(parseHostMessage({ type: "throwStar", extra: 1 })).toEqual({ type: "throwStar" });
    expect(parseHostMessage({ type: "reaction", kind: "errorsCleared" })).toEqual({ type: "reaction", kind: "errorsCleared" });
    expect(parseHostMessage({ type: "pamper", action: "bath", petId: "pet-1" })).toEqual({
      type: "pamper",
      action: "bath",
      petId: "pet-1",
    });
    expect(parseHostMessage({ type: "init", pets: [], settings: {}, strings: { here: 42 } })).toMatchObject({ strings: DEFAULT_STRINGS });
  });

  it("rejects unknown types and bad payloads", () => {
    expect(parseHostMessage({ type: "eval", code: "1" })).toBeNull();
    expect(parseHostMessage({ type: "reaction", kind: "explode" })).toBeNull();
    expect(parseHostMessage({ type: "pamper", action: "scold", petId: "pet-1" })).toBeNull();
    expect(parseHostMessage({ type: "pets", pets: [{ id: 1 }] })).toBeNull();
    expect(parseHostMessage(null)).toBeNull();
    expect(parseWebviewMessage({ type: "ready" })).toEqual({ type: "ready" });
    expect(parseWebviewMessage({ type: "readFile" })).toBeNull();
  });

  it("falls back to defaults for invalid settings", () => {
    expect(parseSettings({ petSize: "huge", particles: "off" })).toEqual({ ...DEFAULT_SETTINGS, particles: "off" });
    expect(parseSettings({ timeOfDay: "night" }).timeOfDay).toBe("night");
    expect(parseSettings({ timeOfDay: "dusk" }).timeOfDay).toBe("day");
    expect(clampMaxPets(500)).toBe(30);
    expect(clampMaxPets(0)).toBe(1);
    expect(clampMaxPets("x")).toBe(10);
  });
});

describe("pet sizes", () => {
  it("draws a 24-px sprite 24, 48 or 72 CSS px tall at 100% zoom", () => {
    expect(Object.values(PET_SIZES).map((s) => s * 24)).toEqual([24, 48, 72]);
    expect(DEFAULT_SETTINGS.petSize).toBe("auto");
  });
});
