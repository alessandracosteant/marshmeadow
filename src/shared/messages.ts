/**
 * Messages between the extension host and the webview, as discriminated
 * unions. Both sides validate everything they receive.
 */
import { type PetRecord, parsePet } from "./pets.ts";
import { type ViewSettings, parseSettings } from "./settings.ts";

/** Webview texts, translated by the host (vscode.l10n) and sent with init. */
export interface WebviewStrings {
  /** "{0}" is replaced by the list of names. */
  here: string;
  noPets: string;
  brushHint: string;
  breakTime: string;
}

export const DEFAULT_STRINGS: WebviewStrings = {
  here: "Here: {0}.",
  noPets: "No pets yet.",
  brushHint: "Brush a pet: move the pointer back and forth over it.",
  breakTime: "Time for a little stretch?",
};

export type ReactionKind = "saved" | "errorsCleared" | "breakTime";
export type PamperAction = "treat" | "bath";

export type HostMessage =
  | { type: "init"; pets: PetRecord[]; settings: ViewSettings; strings: WebviewStrings }
  | { type: "pets"; pets: PetRecord[] }
  | { type: "settings"; settings: ViewSettings }
  | { type: "throwStar" }
  | { type: "rollCall" }
  | { type: "reaction"; kind: ReactionKind }
  | { type: "brush" }
  | { type: "pamper"; action: PamperAction; petId: string };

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
      return pets ? { type: "init", pets, settings: parseSettings(x["settings"]), strings: parseStrings(x["strings"]) } : null;
    }
    case "reaction":
      return x["kind"] === "saved" || x["kind"] === "errorsCleared" || x["kind"] === "breakTime"
        ? { type: "reaction", kind: x["kind"] }
        : null;
    case "brush":
      return { type: "brush" };
    case "pamper":
      return (x["action"] === "treat" || x["action"] === "bath") && typeof x["petId"] === "string" && x["petId"].length <= 40
        ? { type: "pamper", action: x["action"], petId: x["petId"] }
        : null;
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

function parseStrings(x: unknown): WebviewStrings {
  const o = isObj(x) ? x : {};
  const pick = (k: keyof WebviewStrings): string => {
    const v = o[k];
    return typeof v === "string" && v.length > 0 && v.length <= 200 ? v : DEFAULT_STRINGS[k];
  };
  return { here: pick("here"), noPets: pick("noPets"), brushHint: pick("brushHint"), breakTime: pick("breakTime") };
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
