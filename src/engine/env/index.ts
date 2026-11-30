import type { ThemeKind } from "../scene.ts";
import { type Image, renderMeadow } from "./meadow.ts";
import { renderCottonCandySky, renderStarlightDream } from "./skies.ts";
import { renderSugarCastle } from "./sugar.ts";
import { renderGingerbreadVillage } from "./village.ts";

export const ENVIRONMENT_IDS = ["sugar-castle", "strawberry-meadow", "cotton-candy-sky", "starlight-dream", "gingerbread-village"] as const;
export type EnvironmentId = (typeof ENVIRONMENT_IDS)[number];

/** `auto` follows the theme: the sugar castle on light themes, the starlight dream on dark ones. */
export function resolveEnvironment(setting: string, theme: ThemeKind = "day"): EnvironmentId {
  if ((ENVIRONMENT_IDS as readonly string[]).includes(setting)) return setting as EnvironmentId;
  return theme === "night" || theme === "hc-dark" ? "starlight-dream" : "sugar-castle";
}

export function renderEnvironment(id: EnvironmentId, width: number, height: number, groundY: number, theme: ThemeKind, seed = 7): Image {
  switch (id) {
    case "strawberry-meadow":
      return renderMeadow(width, height, groundY, theme, seed);
    case "cotton-candy-sky":
      return renderCottonCandySky(width, height, groundY, theme, seed);
    case "starlight-dream":
      return renderStarlightDream(width, height, groundY, theme, seed);
    case "gingerbread-village":
      return renderGingerbreadVillage(width, height, groundY, theme, seed);
    default:
      return renderSugarCastle(width, height, groundY, theme, seed);
  }
}
