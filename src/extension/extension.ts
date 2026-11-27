/** Marshmeadow Pets: extension host entry (desktop and web). */
import * as vscode from "vscode";
import { makePet } from "../shared/pets.ts";
import { registerCommands } from "./commands.ts";
import { registerReactions } from "./reactions.ts";
import { PetStore } from "./store.ts";
import { PetViews, VIEW_IDS, readSettings } from "./views.ts";

const WELCOMED = "marshmeadow.welcomed";

export function activate(context: vscode.ExtensionContext): void {
  const store = new PetStore(context.globalState);
  const views = new PetViews(context.extensionUri, store);

  // First run: one pony to say hello. Never again, even if all pets are removed.
  if (!context.globalState.get<boolean>(WELCOMED) && store.all().length === 0) {
    void store.set([makePet("pony", "trotter", "strawberry", undefined)]);
    void context.globalState.update(WELCOMED, true);
  }

  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider(VIEW_IDS.explorer, views),
    vscode.window.registerWebviewViewProvider(VIEW_IDS.panel, views),
    store.onDidChange((pets) => views.broadcast({ type: "pets", pets })),
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration("marshmeadow")) views.broadcast({ type: "settings", settings: readSettings() });
    }),
  );
  registerCommands(context, store, views);
  registerReactions(context, views);
}

export function deactivate(): void {}
