import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it } from "vitest";
import { activate } from "../../src/extension/extension.ts";
import { Memento, Uri, diag, fake, fakeView } from "./vscode-fake.ts";

const manifest = JSON.parse(readFileSync("package.json", "utf8")) as {
  contributes: { commands: { command: string }[]; views: Record<string, { id: string }[]> };
};

function boot(globalState = new Memento()) {
  const context = { subscriptions: [] as unknown[], globalState, extensionUri: Uri.file("/ext") };
  activate(context as never);
  return { context, globalState };
}

const tick = () => new Promise((r) => setTimeout(r, 0));
const run = async (id: string) => {
  await fake.commands.get(`marshmeadow.${id}`)?.();
  await tick();
};

beforeEach(() => fake.reset());

describe("activation", () => {
  it("registers every command and view declared in package.json", () => {
    boot();
    const declared = manifest.contributes.commands.map((c) => c.command).sort();
    expect([...fake.commands.keys()].sort()).toEqual(declared);
    const views = Object.values(manifest.contributes.views)
      .flat()
      .map((v) => v.id)
      .sort();
    expect([...fake.providers.keys()].sort()).toEqual(views);
  });

  it("welcomes a first-time user with one pony, only once", async () => {
    const { globalState } = boot();
    await tick();
    expect(globalState.get<unknown[]>("marshmeadow.pets.v1")).toHaveLength(1);
    await globalState.update("marshmeadow.pets.v1", []);
    boot(globalState);
    await tick();
    expect(globalState.get<unknown[]>("marshmeadow.pets.v1")).toHaveLength(0);
  });
});

describe("webview", () => {
  it("serves a page with a strict CSP and a nonce-only script", () => {
    boot();
    const view = fakeView();
    fake.providers.get("marshmeadow.explorerView")!.resolveWebviewView(view);
    const html = view.webview.html;
    const csp = /Content-Security-Policy" content="([^"]+)"/.exec(html)?.[1] ?? "";
    expect(csp).toMatch(/^default-src 'none'/);
    expect(csp).not.toMatch(/unsafe|https:|\*/);
    const nonce = /script-src 'nonce-([A-Za-z0-9]+)'/.exec(csp)?.[1];
    expect(nonce?.length).toBeGreaterThanOrEqual(16);
    expect(html).toContain(`<script nonce="${nonce}"`);
    expect(html.match(/<script/g)).toHaveLength(1);
  });

  it("answers ready with init, and queues commands until a view is ready", async () => {
    boot();
    await tick();
    await run("throwStar");
    expect(fake.executed).toContain("marshmeadow.explorerView.focus");
    const view = fakeView();
    fake.providers.get("marshmeadow.explorerView")!.resolveWebviewView(view);
    view.say({ type: "ready" });
    view.say({ type: "bogus" });
    expect(view.posted).toEqual([
      {
        type: "init",
        pets: [expect.objectContaining({ species: "pony" })],
        settings: { environment: "auto", petSize: "auto", particles: "full", timeOfDay: "day" },
        strings: expect.objectContaining({ here: "Here: {0}." }),
      },
      { type: "throwStar" },
    ]);
  });

  it("opens the panel view when position is panel", async () => {
    boot();
    fake.config["position"] = "panel";
    await run("start");
    expect(fake.executed).toContain("marshmeadow.panelView.focus");
  });
});

describe("commands", () => {
  const ready = () => {
    const view = fakeView();
    fake.providers.get("marshmeadow.explorerView")!.resolveWebviewView(view);
    view.say({ type: "ready" });
    return view;
  };

  it("spawns a pet through the four steps and tells the webview", async () => {
    boot();
    await tick();
    const view = ready();
    fake.answers.push("Pastel pony", "winged", "blueberry", "Bun");
    await run("spawnPet");
    const last = view.posted.at(-1) as { type: string; pets: { name: string; variant: string }[] };
    expect(last.type).toBe("pets");
    expect(last.pets.at(-1)).toMatchObject({ name: "Bun", variant: "winged", palette: "blueberry" });
  });

  it("stops at maxPets", async () => {
    boot();
    await tick();
    fake.config["maxPets"] = 1;
    await run("spawnPet");
    expect(fake.messages.at(-1)).toMatch(/most allowed/);
  });

  it("removes all pets only after confirmation", async () => {
    const { globalState } = boot();
    await tick();
    fake.answers.push(undefined);
    await run("removeAllPets");
    expect(globalState.get<unknown[]>("marshmeadow.pets.v1")).toHaveLength(1);
    fake.answers.push("Remove all");
    await run("removeAllPets");
    expect(globalState.get<unknown[]>("marshmeadow.pets.v1")).toHaveLength(0);
  });

  it("exports and imports the same pets", async () => {
    const { globalState } = boot();
    await tick();
    const before = globalState.get<{ id: string }[]>("marshmeadow.pets.v1")!;
    fake.answers.push(Uri.file("/tmp/pets.json"));
    await run("exportPets");
    await globalState.update("marshmeadow.pets.v1", []);
    fake.answers.push([Uri.file("/tmp/pets.json")]);
    await run("importPets");
    expect(globalState.get("marshmeadow.pets.v1")).toEqual(before);
    expect(fake.messages.at(-1)).toBe("Imported 1 pet.");
  });

  it("pushes setting changes to ready views", async () => {
    boot();
    const view = ready();
    fake.answers.push("strawberry-meadow");
    await run("changeEnvironment");
    expect(view.posted.at(-1)).toEqual({ type: "settings", settings: expect.objectContaining({ environment: "strawberry-meadow" }) });
  });

  it("dresses a pet up with the accessories its species can wear", async () => {
    const { globalState } = boot();
    await tick();
    const pony = globalState.get<{ name: string }[]>("marshmeadow.pets.v1")![0]!;
    fake.answers.push(pony.name, ["Tiara", "Little cape"]);
    await run("dressUp");
    expect(globalState.get<{ accessories: string[] }[]>("marshmeadow.pets.v1")![0]!.accessories).toEqual(["cape", "tiara"]);
  });

  it("lets people choose day or night instead of following the theme", async () => {
    boot();
    const view = ready();
    fake.answers.push("Night");
    await run("changeTimeOfDay");
    expect(fake.config["timeOfDay"]).toBe("night");
    expect(view.posted.at(-1)).toEqual({ type: "settings", settings: expect.objectContaining({ timeOfDay: "night" }) });
  });

  it("can spawn a marsh kitten in the white (vanilla) colours", async () => {
    boot();
    await tick();
    const view = ready();
    fake.answers.push("Kawaii friend", "marsh", "vanilla", "Vani");
    await run("spawnPet");
    const last = view.posted.at(-1) as { pets: unknown[] };
    expect(last.pets.at(-1)).toMatchObject({ species: "kawaii", variant: "marsh", palette: "vanilla", name: "Vani" });
  });
});

describe("work reactions", () => {
  const ready = () => {
    const view = fakeView();
    fake.providers.get("marshmeadow.explorerView")!.resolveWebviewView(view);
    view.say({ type: "ready" });
    return view;
  };
  const err = (n: number) => [[Uri.file("/a.ts"), Array.from({ length: n }, () => ({ severity: 0 }))]] as [Uri, { severity: number }[]][];

  it("celebrates when errors go back to zero, counting severities only", () => {
    diag.current = err(2);
    boot();
    const view = ready();
    diag.current = [[Uri.file("/a.ts"), [{ severity: 1 }]]]; // a warning is not an error
    diag.changed.fire(undefined);
    expect(view.posted.at(-1)).toEqual({ type: "reaction", kind: "errorsCleared" });
  });

  it("can be switched off", () => {
    diag.current = err(1);
    fake.config["reactions.onErrorsCleared"] = false;
    boot();
    const view = ready();
    diag.current = [];
    diag.changed.fire(undefined);
    expect(view.posted.some((m) => (m as { type: string }).type === "reaction")).toBe(false);
  });

  it("reacts to saves, at most once every 2 seconds", () => {
    diag.current = [];
    boot();
    const view = ready();
    diag.saved.fire({});
    diag.saved.fire({});
    expect(view.posted.filter((m) => (m as { type: string }).type === "reaction")).toHaveLength(1);
  });

  it("sends the brush and pamper actions to the webview", async () => {
    diag.current = [];
    const { globalState } = boot();
    await tick();
    const view = ready();
    fake.answers.push("Brush");
    await run("pamper");
    expect(view.posted.at(-1)).toEqual({ type: "brush" });
    const pet = globalState.get<{ id: string; name: string }[]>("marshmeadow.pets.v1")![0]!;
    fake.answers.push("Bubble bath", pet.name);
    await run("pamper");
    expect(view.posted.at(-1)).toEqual({ type: "pamper", action: "bath", petId: pet.id });
  });
});
