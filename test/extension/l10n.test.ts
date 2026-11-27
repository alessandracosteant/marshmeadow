import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ACCESSORIES } from "../../src/engine/accessories.ts";
import { SPECIES_DEFS } from "../../src/engine/pets/registry.ts";

const read = (f: string): Record<string, string> => JSON.parse(readFileSync(f, "utf8")) as Record<string, string>;
const it_ = read("l10n/bundle.l10n.it.json");

/** Every t("...") literal in the host. */
function hostStrings(): string[] {
  const out = new Set<string>();
  for (const f of readdirSync("src/extension").filter((n) => n.endsWith(".ts"))) {
    const src = readFileSync(`src/extension/${f}`, "utf8");
    for (const m of src.matchAll(/\bt\(\s*("(?:[^"\\]|\\.)*"|'[^']*')/g))
      out.add(JSON.parse(m[1]!.startsWith("'") ? `"${m[1]!.slice(1, -1).replace(/"/g, '\\"')}"` : m[1]!));
  }
  return [...out];
}

describe("localisation", () => {
  it("translates every host string into Italian, keeping placeholders", () => {
    const missing = hostStrings().filter((s) => !(s in it_));
    expect(missing).toEqual([]);
    for (const [en, tr] of Object.entries(it_)) {
      expect(tr.match(/\{\d\}/g)?.sort() ?? []).toEqual(en.match(/\{\d\}/g)?.sort() ?? []);
    }
  });

  it("translates species, variants, accessories and import errors", () => {
    const labels = [
      ...Object.values(SPECIES_DEFS).flatMap((s) => [s.label, ...Object.values(s.variantInfo)]),
      ...ACCESSORIES.map((a) => a.label),
      "The file is not valid JSON.",
      "This is not a Marshmeadow pets file.",
      "The file has no pet list.",
      "This file was made by a newer version of Marshmeadow.",
    ];
    expect(labels.filter((l) => !(l in it_))).toEqual([]);
  });

  it("has every %key% of package.json in both manifest bundles", () => {
    const keys = [...readFileSync("package.json", "utf8").matchAll(/"%([^%"]+)%"/g)].map((m) => m[1]!);
    expect(keys.length).toBeGreaterThan(20);
    for (const f of ["package.nls.json", "package.nls.it.json"]) {
      const bundle = read(f);
      expect(keys.filter((k) => !(k in bundle))).toEqual([]);
    }
  });
});
