/**
 * Work reactions, all optional. Only events and counts are used: a save
 * happened; the number of error diagnostics went back to zero; a break timer.
 * Marshmeadow never reads the contents of a file.
 */
import * as vscode from "vscode";
import type { PetViews } from "./views.ts";

const SAVE_THROTTLE_MS = 2000;
const cfg = () => vscode.workspace.getConfiguration("marshmeadow");

export function countErrors(): number {
  let n = 0;
  for (const [, diagnostics] of vscode.languages.getDiagnostics()) {
    for (const d of diagnostics) if (d.severity === vscode.DiagnosticSeverity.Error) n++;
  }
  return n;
}

export function registerReactions(context: vscode.ExtensionContext, views: PetViews): void {
  let lastSave = 0;
  let errors = countErrors();
  let timer: ReturnType<typeof setInterval> | undefined;

  const armBreakTimer = (): void => {
    if (timer) clearInterval(timer);
    timer = undefined;
    const minutes = cfg().get<number>("breakReminderMinutes", 0);
    if (typeof minutes === "number" && minutes > 0) {
      timer = setInterval(() => views.broadcast({ type: "reaction", kind: "breakTime" }), minutes * 60_000);
    }
  };
  armBreakTimer();

  context.subscriptions.push(
    vscode.workspace.onDidSaveTextDocument(() => {
      if (!cfg().get<boolean>("reactions.onSave", true)) return;
      const now = Date.now();
      if (now - lastSave < SAVE_THROTTLE_MS) return;
      lastSave = now;
      views.broadcast({ type: "reaction", kind: "saved" });
    }),
    vscode.languages.onDidChangeDiagnostics(() => {
      const now = countErrors();
      if (errors > 0 && now === 0 && cfg().get<boolean>("reactions.onErrorsCleared", true)) {
        views.broadcast({ type: "reaction", kind: "errorsCleared" });
      }
      errors = now;
    }),
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration("marshmeadow.breakReminderMinutes")) armBreakTimer();
    }),
    { dispose: () => timer && clearInterval(timer) },
  );
}
