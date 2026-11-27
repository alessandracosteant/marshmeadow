/** Runs inside a real VS Code (via @vscode/test-electron and mocha). */
import * as assert from "node:assert/strict";
import * as vscode from "vscode";

const ID = "alessandracosteant.marshmeadow";

suite("Marshmeadow in VS Code", () => {
  suiteSetup(async () => {
    const ext = vscode.extensions.getExtension(ID);
    assert.ok(ext, `extension ${ID} is installed`);
    await ext.activate();
  });

  test("registers every command from the manifest", async () => {
    const declared = (
      vscode.extensions.getExtension(ID)!.packageJSON as { contributes: { commands: { command: string }[] } }
    ).contributes.commands.map((c) => c.command);
    const all = new Set(await vscode.commands.getCommands(true));
    for (const id of declared) assert.ok(all.has(id), `${id} is registered`);
  });

  test("ships sensible defaults: auto world, no break reminder, reactions on", () => {
    const c = vscode.workspace.getConfiguration("marshmeadow");
    assert.equal(c.get("environment"), "auto");
    assert.equal(c.get("breakReminderMinutes"), 0);
    assert.equal(c.get("reactions.onSave"), true);
    assert.equal(c.get("position"), "explorer");
  });

  test("opens the pets view and sends it a star without errors", async () => {
    await vscode.commands.executeCommand("marshmeadow.start");
    await vscode.commands.executeCommand("marshmeadow.throwStar");
    await vscode.commands.executeCommand("marshmeadow.rollCall");
  });

  test("moves the view to the panel when position changes", async () => {
    const c = vscode.workspace.getConfiguration("marshmeadow");
    await c.update("position", "panel", vscode.ConfigurationTarget.Global);
    try {
      await vscode.commands.executeCommand("marshmeadow.start");
    } finally {
      await c.update("position", undefined, vscode.ConfigurationTarget.Global);
    }
  });
});
