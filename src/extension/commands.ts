import * as vscode from "vscode";
import { PONY_PALETTES } from "../engine/pets/palettes.ts";
import { createRng } from "../engine/rng.ts";
import { NAME_MAX, type PetRecord, SPECIES, type Species, freshSeed, makePet, mergePets, parsePetExport, randomName, serializePets } from "../shared/pets.ts";
import { ENVIRONMENTS, clampMaxPets } from "../shared/settings.ts";
import type { PetStore } from "./store.ts";
import { type PetViews, activeViewId } from "./views.ts";

const VARIANT_INFO: Record<string, string> = {
  trotter: "Trots and hops",
  winged: "Flies and leaves a trail of little stars",
  horned: "Sparkles when happy",
};
const SPECIES_INFO: Record<Species, string> = { pony: "Pastel pony" };

const maxPets = (): number => clampMaxPets(vscode.workspace.getConfiguration("marshmeadow").get("maxPets"));
const describe = (p: PetRecord): string => `${p.variant} · ${p.palette}`;
const pets_ = (n: number): string => `${n} ${n === 1 ? "pet" : "pets"}`;

export function registerCommands(context: vscode.ExtensionContext, store: PetStore, views: PetViews): void {
  const reg = (id: string, fn: () => unknown): void => {
    context.subscriptions.push(vscode.commands.registerCommand(`marshmeadow.${id}`, fn));
  };

  reg("start", () => vscode.commands.executeCommand(`${activeViewId()}.focus`));

  reg("spawnPet", async () => {
    const pets = store.all();
    if (pets.length >= maxPets()) {
      void vscode.window.showInformationMessage(`You already have ${pets_(pets.length)}, the most allowed by "marshmeadow.maxPets".`);
      return;
    }
    const species = await vscode.window.showQuickPick(
      (Object.keys(SPECIES) as Species[]).map((s) => ({ label: SPECIES_INFO[s], id: s })),
      { title: "Add a pet (1/4): species" },
    );
    if (!species) return;
    const variant = await vscode.window.showQuickPick(
      SPECIES[species.id].variants.map((v) => ({ label: v, description: VARIANT_INFO[v] ?? "" })),
      { title: "Add a pet (2/4): variant" },
    );
    if (!variant) return;
    const palette = await vscode.window.showQuickPick(
      Object.keys(PONY_PALETTES).map((p) => ({ label: p })),
      { title: "Add a pet (3/4): colours" },
    );
    if (!palette) return;
    const suggestion = randomName(createRng(freshSeed()));
    const name = await vscode.window.showInputBox({
      title: "Add a pet (4/4): name",
      value: suggestion,
      validateInput: (v) => (v.trim().length === 0 ? "Give your pet a name." : v.length > NAME_MAX ? `At most ${NAME_MAX} characters.` : null),
    });
    if (name === undefined) return;
    await store.set([...store.all(), makePet(species.id, variant.label, palette.label, name)]);
    await vscode.commands.executeCommand(`${activeViewId()}.focus`);
  });

  reg("removePet", async () => {
    const pets = store.all();
    if (pets.length === 0) {
      void vscode.window.showInformationMessage("There are no pets to remove.");
      return;
    }
    const all = { label: "$(trash) Remove all pets", id: "*" };
    const pick = await vscode.window.showQuickPick(
      [...pets.map((p) => ({ label: p.name, description: describe(p), id: p.id })), all],
      { title: "Remove a pet" },
    );
    if (!pick) return;
    if (pick.id === "*") return vscode.commands.executeCommand("marshmeadow.removeAllPets");
    await store.set(pets.filter((p) => p.id !== pick.id));
  });

  reg("removeAllPets", async () => {
    const n = store.all().length;
    if (n === 0) return;
    const ok = await vscode.window.showWarningMessage(`Remove all ${pets_(n)}?`, { modal: true }, "Remove all");
    if (ok === "Remove all") await store.set([]);
  });

  reg("throwStar", () => views.send({ type: "throwStar" }));
  reg("rollCall", () => views.send({ type: "rollCall" }));

  reg("exportPets", async () => {
    const folder = vscode.workspace.workspaceFolders?.[0]?.uri;
    const target = await vscode.window.showSaveDialog({
      title: "Export pets",
      filters: { "Marshmeadow pets": ["json"] },
      ...(folder ? { defaultUri: vscode.Uri.joinPath(folder, "marshmeadow-pets.json") } : {}),
    });
    if (!target) return;
    await vscode.workspace.fs.writeFile(target, new TextEncoder().encode(serializePets(store.all())));
    void vscode.window.showInformationMessage(`Exported ${pets_(store.all().length)}.`);
  });

  reg("importPets", async () => {
    const [file] = (await vscode.window.showOpenDialog({ title: "Import pets", canSelectMany: false, filters: { "Marshmeadow pets": ["json"] } })) ?? [];
    if (!file) return;
    // The only file Marshmeadow ever reads: one the user picked, in our own format.
    const result = parsePetExport(new TextDecoder().decode(await vscode.workspace.fs.readFile(file)));
    if (!result.ok) {
      void vscode.window.showErrorMessage(`Could not import pets: ${result.error}`);
      return;
    }
    const before = store.all();
    const merged = mergePets(before, result.pets, maxPets(), createRng(freshSeed()));
    await store.set(merged);
    const added = merged.length - before.length;
    const left = result.pets.length - added;
    const notes = [left > 0 ? `${left} over the limit` : "", result.skipped > 0 ? `${result.skipped} invalid` : ""].filter(Boolean);
    void vscode.window.showInformationMessage(`Imported ${pets_(added)}${notes.length ? ` (${notes.join(", ")} skipped)` : ""}.`);
  });

  reg("changeEnvironment", async () => {
    const pick = await vscode.window.showQuickPick(
      ENVIRONMENTS.map((e) => ({ label: e, description: e === "auto" ? "Follow the colour theme" : "" })),
      { title: "Environment" },
    );
    if (pick) await vscode.workspace.getConfiguration("marshmeadow").update("environment", pick.label, vscode.ConfigurationTarget.Global);
  });
}
