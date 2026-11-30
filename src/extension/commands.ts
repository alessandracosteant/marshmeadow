import * as vscode from "vscode";
import { accessoriesFor } from "../engine/accessories.ts";
import { createRng } from "../engine/rng.ts";
import {
  NAME_MAX,
  type PetRecord,
  SPECIES,
  type Species,
  freshSeed,
  makePet,
  mergePets,
  parsePetExport,
  randomName,
  serializePets,
} from "../shared/pets.ts";
import { ENVIRONMENTS, TIMES_OF_DAY, clampMaxPets } from "../shared/settings.ts";
import type { PetStore } from "./store.ts";
import { type PetViews, activeViewId } from "./views.ts";

const t = vscode.l10n.t;
const maxPets = (): number => clampMaxPets(vscode.workspace.getConfiguration("marshmeadow").get("maxPets"));
const describe = (p: PetRecord): string => `${p.variant} · ${p.palette}`;
const count = (n: number): string => (n === 1 ? t("1 pet") : t("{0} pets", n));

async function pickPet(store: PetStore, title: string): Promise<PetRecord | undefined> {
  const pets = store.all();
  if (pets.length === 0) {
    void vscode.window.showInformationMessage(t("There are no pets yet. Use + to add one."));
    return undefined;
  }
  const pick = await vscode.window.showQuickPick(
    pets.map((p) => ({ label: p.name, description: describe(p), id: p.id })),
    { title },
  );
  return pets.find((p) => p.id === pick?.id);
}

export function registerCommands(context: vscode.ExtensionContext, store: PetStore, views: PetViews): void {
  const reg = (id: string, fn: () => unknown): void => {
    context.subscriptions.push(vscode.commands.registerCommand(`marshmeadow.${id}`, fn));
  };

  reg("start", () => vscode.commands.executeCommand(`${activeViewId()}.focus`));

  reg("spawnPet", async () => {
    const pets = store.all();
    if (pets.length >= maxPets()) {
      void vscode.window.showInformationMessage(t('You already have {0}, the most allowed by "marshmeadow.maxPets".', count(pets.length)));
      return;
    }
    const species = await vscode.window.showQuickPick(
      (Object.keys(SPECIES) as Species[]).map((s) => ({ label: t(SPECIES[s].label), id: s })),
      { title: t("Add a pet (1/4): species") },
    );
    if (!species) return;
    const info = SPECIES[species.id].variantInfo as Record<string, string>;
    const variant = await vscode.window.showQuickPick(
      SPECIES[species.id].variants.map((v) => ({ label: v, description: info[v] ? t(info[v]) : "" })),
      { title: t("Add a pet (2/4): variant") },
    );
    if (!variant) return;
    const palette = await vscode.window.showQuickPick(
      Object.keys(SPECIES[species.id].palettes).map((p) => ({ label: p })),
      { title: t("Add a pet (3/4): colours") },
    );
    if (!palette) return;
    const name = await vscode.window.showInputBox({
      title: t("Add a pet (4/4): name"),
      value: randomName(createRng(freshSeed())),
      validateInput: (v) =>
        v.trim().length === 0 ? t("Give your pet a name.") : v.length > NAME_MAX ? t("At most {0} characters.", NAME_MAX) : null,
    });
    if (name === undefined) return;
    await store.set([...store.all(), makePet(species.id, variant.label, palette.label, name)]);
    await vscode.commands.executeCommand(`${activeViewId()}.focus`);
  });

  reg("removePet", async () => {
    const pets = store.all();
    if (pets.length === 0) {
      void vscode.window.showInformationMessage(t("There are no pets to remove."));
      return;
    }
    const all = { label: `$(trash) ${t("Remove all pets")}`, id: "*" };
    const pick = await vscode.window.showQuickPick([...pets.map((p) => ({ label: p.name, description: describe(p), id: p.id })), all], {
      title: t("Remove a pet"),
    });
    if (!pick) return;
    if (pick.id === "*") return vscode.commands.executeCommand("marshmeadow.removeAllPets");
    await store.set(pets.filter((p) => p.id !== pick.id));
  });

  reg("removeAllPets", async () => {
    const n = store.all().length;
    if (n === 0) return;
    const yes = t("Remove all");
    const ok = await vscode.window.showWarningMessage(t("Remove all {0}?", count(n)), { modal: true }, yes);
    if (ok === yes) await store.set([]);
  });

  reg("dressUp", async () => {
    const pet = await pickPet(store, t("Dress up (1/2): who?"));
    if (!pet) return;
    const picked = await vscode.window.showQuickPick(
      accessoriesFor(pet.species).map((a) => ({ label: t(a.label), id: a.id, picked: pet.accessories.includes(a.id) })),
      { title: t("Dress up (2/2): what does {0} wear?", pet.name), canPickMany: true },
    );
    if (!picked) return;
    await store.set(store.all().map((p) => (p.id === pet.id ? { ...p, accessories: picked.map((i) => i.id) } : p)));
  });

  reg("pamper", async () => {
    if (store.all().length === 0) {
      void vscode.window.showInformationMessage(t("There are no pets yet. Use + to add one."));
      return;
    }
    const action = await vscode.window.showQuickPick(
      [
        { label: t("Brush"), description: t("Move the pointer back and forth over a pet"), id: "brush" as const },
        { label: t("Give a treat"), id: "treat" as const },
        { label: t("Bubble bath"), id: "bath" as const },
      ],
      { title: t("Pamper") },
    );
    if (!action) return;
    if (action.id === "brush") return views.send({ type: "brush" });
    const pet = await pickPet(store, t("Who gets it?"));
    if (pet) await views.send({ type: "pamper", action: action.id, petId: pet.id });
  });

  reg("throwStar", () => views.send({ type: "throwStar" }));
  reg("rollCall", () => views.send({ type: "rollCall" }));

  reg("exportPets", async () => {
    const folder = vscode.workspace.workspaceFolders?.[0]?.uri;
    const target = await vscode.window.showSaveDialog({
      title: t("Export pets"),
      filters: { [t("Marshmeadow pets")]: ["json"] },
      ...(folder ? { defaultUri: vscode.Uri.joinPath(folder, "marshmeadow-pets.json") } : {}),
    });
    if (!target) return;
    await vscode.workspace.fs.writeFile(target, new TextEncoder().encode(serializePets(store.all())));
    void vscode.window.showInformationMessage(t("Exported {0}.", count(store.all().length)));
  });

  reg("importPets", async () => {
    const [file] =
      (await vscode.window.showOpenDialog({
        title: t("Import pets"),
        canSelectMany: false,
        filters: { [t("Marshmeadow pets")]: ["json"] },
      })) ?? [];
    if (!file) return;
    // The only file Marshmeadow ever reads: one the user picked, in our own format.
    const result = parsePetExport(new TextDecoder().decode(await vscode.workspace.fs.readFile(file)));
    if (!result.ok) {
      void vscode.window.showErrorMessage(t("Could not import pets: {0}", t(result.error)));
      return;
    }
    const before = store.all();
    const merged = mergePets(before, result.pets, maxPets(), createRng(freshSeed()));
    await store.set(merged);
    const added = merged.length - before.length;
    const skipped = result.pets.length - added + result.skipped;
    void vscode.window.showInformationMessage(
      skipped > 0 ? t("Imported {0} ({1} skipped).", count(added), skipped) : t("Imported {0}.", count(added)),
    );
  });

  reg("changeTimeOfDay", async () => {
    const labels: Record<(typeof TIMES_OF_DAY)[number], string> = { day: t("Day"), night: t("Night"), auto: t("Follow the colour theme") };
    const pick = await vscode.window.showQuickPick(
      TIMES_OF_DAY.map((id) => ({ label: labels[id], id })),
      { title: t("Day or night") },
    );
    if (pick) await vscode.workspace.getConfiguration("marshmeadow").update("timeOfDay", pick.id, vscode.ConfigurationTarget.Global);
  });

  reg("changeEnvironment", async () => {
    const pick = await vscode.window.showQuickPick(
      ENVIRONMENTS.map((e) => ({ label: e, description: e === "auto" ? t("Follow the colour theme") : "" })),
      { title: t("Environment") },
    );
    if (pick) await vscode.workspace.getConfiguration("marshmeadow").update("environment", pick.label, vscode.ConfigurationTarget.Global);
  });
}
