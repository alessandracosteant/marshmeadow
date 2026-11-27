/** Pet records, the export schema and random names. Shared by host and webview. */
import { MAX_ACCESSORIES, accessoriesFor, defaultAccessories } from "../engine/accessories.ts";
import { SPECIES_DEFS, type SpeciesId, speciesDef } from "../engine/pets/registry.ts";
import { createRng, type Rng } from "../engine/rng.ts";

export const SPECIES = SPECIES_DEFS;
export type Species = SpeciesId;

export interface PetRecord {
  id: string;
  name: string;
  species: Species;
  variant: string;
  palette: string;
  /** Seed for this pet's own random stream (behaviour, phase). */
  seed: number;
  /** Dress-up accessory ids, in no particular order. */
  accessories: string[];
}

export const NAME_MAX = 24;
const isObj = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);

/** Returns the record if it is well-formed, otherwise null. */
export function parsePet(x: unknown): PetRecord | null {
  if (!isObj(x)) return null;
  const { id, name, species, variant, palette, seed, accessories = [] } = x;
  if (typeof id !== "string" || !/^[a-z0-9-]{1,40}$/.test(id)) return null;
  if (typeof name !== "string" || name.trim().length === 0 || name.length > NAME_MAX) return null;
  const spec = typeof species === "string" ? speciesDef(species) : undefined;
  if (!spec) return null;
  if (typeof variant !== "string" || !spec.variants.includes(variant)) return null;
  if (typeof palette !== "string" || !Object.hasOwn(spec.palettes, palette)) return null;
  if (typeof seed !== "number" || !Number.isInteger(seed)) return null;
  const allowed = new Set(accessoriesFor(species as string).map((a) => a.id));
  if (!Array.isArray(accessories) || accessories.length > MAX_ACCESSORIES) return null;
  if (!accessories.every((a) => typeof a === "string" && allowed.has(a))) return null;
  const outfit = [...new Set(accessories as string[])];
  return { id, name: name.trim(), species: species as Species, variant, palette, seed: seed | 0, accessories: outfit };
}

// --- export / import ---------------------------------------------------

export const EXPORT_FORMAT = "marshmeadow-pets";
export const EXPORT_VERSION = 1;

export interface PetExport {
  format: typeof EXPORT_FORMAT;
  version: typeof EXPORT_VERSION;
  pets: PetRecord[];
}

export function serializePets(pets: readonly PetRecord[]): string {
  const doc: PetExport = { format: EXPORT_FORMAT, version: EXPORT_VERSION, pets: pets.map((p) => ({ ...p })) };
  return JSON.stringify(doc, null, 2) + "\n";
}

export type ImportResult = { ok: true; pets: PetRecord[]; skipped: number } | { ok: false; error: string };

export function parsePetExport(text: string): ImportResult {
  let doc: unknown;
  try {
    doc = JSON.parse(text);
  } catch {
    return { ok: false, error: "The file is not valid JSON." };
  }
  if (!isObj(doc) || doc["format"] !== EXPORT_FORMAT) return { ok: false, error: "This is not a Marshmeadow pets file." };
  if (doc["version"] !== EXPORT_VERSION) return { ok: false, error: "This file was made by a newer version of Marshmeadow." };
  if (!Array.isArray(doc["pets"])) return { ok: false, error: "The file has no pet list." };
  const pets: PetRecord[] = [];
  let skipped = 0;
  for (const p of doc["pets"]) {
    const pet = parsePet(p);
    if (pet) pets.push(pet);
    else skipped++;
  }
  return { ok: true, pets, skipped };
}

/** Appends imported pets, giving new ids on collisions and stopping at `max`. */
export function mergePets(current: readonly PetRecord[], incoming: readonly PetRecord[], max: number, rng: Rng): PetRecord[] {
  const out = [...current];
  const ids = new Set(out.map((p) => p.id));
  for (const p of incoming) {
    if (out.length >= max) break;
    let id = p.id;
    while (ids.has(id)) id = newPetId(rng);
    ids.add(id);
    out.push({ ...p, id });
  }
  return out;
}

// --- names and ids -----------------------------------------------------

const SYLLABLES = [
  "mo",
  "chi",
  "lu",
  "pi",
  "na",
  "ri",
  "po",
  "mi",
  "su",
  "ka",
  "ni",
  "bel",
  "fi",
  "to",
  "la",
  "ru",
  "me",
  "zu",
  "ko",
  "wi",
];

/** Two or three soft syllables, capitalised: "Mochi", "Lunabel", "Pifi". */
export function randomName(rng: Rng): string {
  const n = rng.int(2, 3);
  const s = Array.from({ length: n }, () => rng.pick(SYLLABLES)).join("");
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function newPetId(rng: Rng): string {
  return `pet-${Math.floor(rng.next() * 2 ** 32).toString(36)}${Math.floor(rng.next() * 2 ** 32).toString(36)}`;
}

/** Seed from the platform's crypto source (Node and web workers both have it). */
export function freshSeed(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0] ?? Date.now();
}

export function makePet(
  species: Species,
  variant: string,
  palette: string,
  name: string | undefined,
  rng: Rng = createRng(freshSeed()),
): PetRecord {
  return {
    id: newPetId(rng),
    name: name?.trim() || randomName(rng),
    species,
    variant,
    palette,
    seed: Math.floor(rng.next() * 2 ** 31),
    accessories: defaultAccessories(species, variant),
  };
}
