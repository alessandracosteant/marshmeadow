/**
 * Messages between the extension host and the webview, as discriminated
 * unions. Both sides validate everything they receive.
 */
import { type PetRecord, parsePet } from "./pets.ts";
import { type ViewSettings, parseSettings } from "./settings.ts";

export type HostMessage =
  | { type: "init"; pets: PetRecord[]; settings: ViewSettings }
  | { type: "pets"; pets: PetRecord[] }
  | { type: "settings"; settings: ViewSettings }
  | { type: "throwStar" }
  | { type: "rollCall" };

export type WebviewMessage = { type: "ready" };

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null;

function parsePets(x: unknown): PetRecord[] | null {
  if (!Array.isArray(x) || x.length > 100) return null;
  const pets = x.map(parsePet);
  return pets.every((p): p is PetRecord => p !== null) ? pets : null;
}

export function parseHostMessage(x: unknown): HostMessage | null {
  if (!isObj(x)) return null;
  switch (x["type"]) {
    case "init": {
      const pets = parsePets(x["pets"]);
      return pets ? { type: "init", pets, settings: parseSettings(x["settings"]) } : null;
    }
    case "pets": {
      const pets = parsePets(x["pets"]);
      return pets ? { type: "pets", pets } : null;
    }
    case "settings":
      return { type: "settings", settings: parseSettings(x["settings"]) };
    case "throwStar":
    case "rollCall":
      return { type: x["type"] };
    default:
      return null;
  }
}

export function parseWebviewMessage(x: unknown): WebviewMessage | null {
  if (!isObj(x)) return null;
  switch (x["type"]) {
    case "ready":
      return { type: "ready" };
    default:
      return null;
  }
}
