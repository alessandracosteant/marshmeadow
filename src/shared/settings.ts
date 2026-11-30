/** `marshmeadow.*` settings as the webview sees them. */
export const ENVIRONMENTS = [
  "auto",
  "sugar-castle",
  "strawberry-meadow",
  "cotton-candy-sky",
  "starlight-dream",
  "gingerbread-village",
] as const;
export type Environment = (typeof ENVIRONMENTS)[number];
/** CSS pixels per art pixel: a 24-px sprite is 24, 48 or 72 px tall at 100% zoom. */
export const PET_SIZES = { small: 1, medium: 2, large: 3 } as const;
/** `auto` frames the scene like the demo GIF (see fitScale); the others are fixed sizes. */
export type PetSize = "auto" | keyof typeof PET_SIZES;
export const PET_SIZE_NAMES: readonly PetSize[] = ["auto", "small", "medium", "large"];
export const PARTICLE_MODES = ["full", "reduced", "off"] as const;
export type ParticleMode = (typeof PARTICLE_MODES)[number];
export const POSITIONS = ["explorer", "panel"] as const;

/** Day or night for the worlds; `auto` follows the colour theme. */
export const TIMES_OF_DAY = ["day", "night", "auto"] as const;
export type TimeOfDay = (typeof TIMES_OF_DAY)[number];

export interface ViewSettings {
  environment: Environment;
  petSize: PetSize;
  particles: ParticleMode;
  timeOfDay: TimeOfDay;
}

export const DEFAULT_SETTINGS: ViewSettings = { environment: "auto", petSize: "auto", particles: "full", timeOfDay: "day" };
export const DEFAULT_MAX_PETS = 10;
export const MAX_PETS_LIMIT = 30;

const oneOf = <T extends string>(xs: readonly T[], x: unknown, fallback: T): T =>
  typeof x === "string" && (xs as readonly string[]).includes(x) ? (x as T) : fallback;

export function parseSettings(x: unknown): ViewSettings {
  const o = typeof x === "object" && x !== null ? (x as Record<string, unknown>) : {};
  return {
    environment: oneOf(ENVIRONMENTS, o["environment"], DEFAULT_SETTINGS.environment),
    petSize: oneOf(PET_SIZE_NAMES, o["petSize"], DEFAULT_SETTINGS.petSize),
    particles: oneOf(PARTICLE_MODES, o["particles"], DEFAULT_SETTINGS.particles),
    timeOfDay: oneOf(TIMES_OF_DAY, o["timeOfDay"], DEFAULT_SETTINGS.timeOfDay),
  };
}

export function clampMaxPets(x: unknown): number {
  return typeof x === "number" && Number.isFinite(x) ? Math.min(MAX_PETS_LIMIT, Math.max(1, Math.floor(x))) : DEFAULT_MAX_PETS;
}
