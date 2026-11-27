import * as vscode from "vscode";
import { type PetRecord, parsePet } from "../shared/pets.ts";

const KEY = "marshmeadow.pets.v1";

/** globalState is the source of truth for the pet list. */
export class PetStore {
  private readonly memento: vscode.Memento;
  private readonly changed = new vscode.EventEmitter<PetRecord[]>();
  readonly onDidChange = this.changed.event;

  constructor(memento: vscode.Memento) {
    this.memento = memento;
  }

  all(): PetRecord[] {
    const raw = this.memento.get<unknown[]>(KEY, []);
    return Array.isArray(raw) ? raw.map(parsePet).filter((p): p is PetRecord => p !== null) : [];
  }

  async set(pets: PetRecord[]): Promise<void> {
    await this.memento.update(KEY, pets);
    this.changed.fire(pets);
  }
}
