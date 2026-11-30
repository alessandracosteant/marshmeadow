import * as vscode from "vscode";
import { type HostMessage, type WebviewStrings, parseWebviewMessage } from "../shared/messages.ts";
import { type ViewSettings, parseSettings } from "../shared/settings.ts";
import { webviewHtml } from "./html.ts";
import type { PetStore } from "./store.ts";

export const VIEW_IDS = { explorer: "marshmeadow.explorerView", panel: "marshmeadow.panelView" } as const;

export function readSettings(): ViewSettings {
  const c = vscode.workspace.getConfiguration("marshmeadow");
  return parseSettings({
    environment: c.get("environment"),
    petSize: c.get("petSize"),
    particles: c.get("particles"),
    timeOfDay: c.get("timeOfDay"),
  });
}

export function webviewStrings(): WebviewStrings {
  const t = vscode.l10n.t;
  return {
    // Keep "{0}" for the webview to fill with the names: pass it through as the argument.
    here: t("Here: {0}.", "{0}"),
    noPets: t("No pets yet."),
    brushHint: t("Brush a pet: move the pointer back and forth over it."),
    breakTime: t("Time for a little stretch?"),
  };
}

export function activeViewId(): string {
  return vscode.workspace.getConfiguration("marshmeadow").get("position") === "panel" ? VIEW_IDS.panel : VIEW_IDS.explorer;
}

/** Serves both views and keeps every live webview in sync. */
export class PetViews implements vscode.WebviewViewProvider {
  private readonly ready = new Set<vscode.WebviewView>();
  private pending: HostMessage[] = [];
  private readonly extensionUri: vscode.Uri;
  private readonly store: PetStore;

  constructor(extensionUri: vscode.Uri, store: PetStore) {
    this.extensionUri = extensionUri;
    this.store = store;
  }

  resolveWebviewView(view: vscode.WebviewView): void {
    const dist = vscode.Uri.joinPath(this.extensionUri, "dist");
    const media = vscode.Uri.joinPath(this.extensionUri, "media");
    view.webview.options = { enableScripts: true, localResourceRoots: [dist, media] };
    view.webview.html = webviewHtml(
      view.webview,
      view.webview.asWebviewUri(vscode.Uri.joinPath(dist, "webview.js")),
      view.webview.asWebviewUri(vscode.Uri.joinPath(media, "webview.css")),
      { stage: vscode.l10n.t("Your Marshmeadow pets"), empty: vscode.l10n.t("There are no pets yet. Use + to add one.") },
    );
    view.webview.onDidReceiveMessage((raw: unknown) => {
      const msg = parseWebviewMessage(raw);
      if (msg?.type !== "ready") return;
      this.ready.add(view);
      void view.webview.postMessage({
        type: "init",
        pets: this.store.all(),
        settings: readSettings(),
        strings: webviewStrings(),
      } satisfies HostMessage);
      for (const m of this.pending) void view.webview.postMessage(m);
      this.pending = [];
    });
    // Without retainContextWhenHidden the page is torn down when hidden; it says "ready" again on return.
    view.onDidChangeVisibility(() => {
      if (!view.visible) this.ready.delete(view);
    });
    view.onDidDispose(() => this.ready.delete(view));
  }

  /** Sends to every ready view; when none is ready, queues it and opens the view. */
  async send(msg: HostMessage, openIfNeeded = true): Promise<void> {
    if (this.ready.size === 0) {
      if (!openIfNeeded) return;
      this.pending.push(msg);
      await vscode.commands.executeCommand(`${activeViewId()}.focus`);
      return;
    }
    for (const v of this.ready) void v.webview.postMessage(msg);
  }

  broadcast(msg: HostMessage): void {
    void this.send(msg, false);
  }
}
