import type { ThemeKind } from "../scene.ts";
import { type Image, renderMeadow } from "./meadow.ts";
import { renderSugarCastle } from "./sugar.ts";

export const ENVIRONMENT_IDS = ["sugar-castle", "strawberry-meadow"] as const;
export type EnvironmentId = (typeof ENVIRONMENT_IDS)[number];

/** `auto` resolves to the default world until theme-based choice arrives in Phase 3. */
export const resolveEnvironment = (setting: string): EnvironmentId =>
  (ENVIRONMENT_IDS as readonly string[]).includes(setting) ? (setting as EnvironmentId) : "sugar-castle";

export function renderEnvironment(id: EnvironmentId, width: number, height: number, groundY: number, theme: ThemeKind, seed = 7): Image {
  return id === "strawberry-meadow" ? renderMeadow(width, height, groundY, theme, seed) : renderSugarCastle(width, height, groundY, theme, seed);
}
