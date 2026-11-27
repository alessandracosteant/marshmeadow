import { compose } from "./compose.ts";
import { SLOTS, type SpriteDef } from "./types.ts";

export const REQUIRED_STATES = ["idle", "walk", "sit", "sleep", "hop", "happy"] as const;

/** Returns a list of human-readable problems; empty means valid. */
export function validateSprite(def: SpriteDef, required: readonly string[] = REQUIRED_STATES): string[] {
  const errors: string[] = [];
  const err = (msg: string): void => void errors.push(`${def.id}: ${msg}`);

  if (!def.author.trim()) err("missing author");
  if (!def.license.trim()) err("missing license");
  if (def.size !== 24 && def.size !== 32) err(`size ${def.size} is not 24 or 32`);

  for (const [name, grid] of Object.entries(def.parts)) {
    if (grid.length === 0) err(`part "${name}" is empty`);
    const w = grid[0]?.length ?? 0;
    grid.forEach((row, y) => {
      if (row.length !== w) err(`part "${name}" row ${y} has length ${row.length}, expected ${w}`);
      for (const c of row) if (!(c in SLOTS)) err(`part "${name}" row ${y} has unknown slot "${c}"`);
    });
  }

  for (const layer of def.layers) {
    const p = def.rest[layer];
    if (!p) err(`layer "${layer}" has no rest placement`);
    else if (!def.parts[p.part]) err(`layer "${layer}" uses unknown part "${p.part}"`);
  }
  for (const [k, a] of Object.entries(def.anchors)) {
    if (!def.layers.includes(a.layer)) err(`anchor "${k}" refers to unknown layer "${a.layer}"`);
  }

  for (const state of required) if (!def.animations[state]) err(`missing required state "${state}"`);

  for (const [state, anim] of Object.entries(def.animations)) {
    if (!(anim.fps > 0)) err(`state "${state}" has fps ${anim.fps}`);
    if (anim.frames.length === 0) err(`state "${state}" has no frames`);
    anim.frames.forEach((ops, i) => {
      for (const [layer, part] of Object.entries(ops.swap ?? {})) {
        if (!def.parts[part]) err(`state "${state}" frame ${i} swaps "${layer}" to unknown part "${part}"`);
      }
      try {
        const f = compose(def, ops);
        if (f.grid.length !== def.size || f.grid.some((r) => r.length !== def.size)) {
          err(`state "${state}" frame ${i} is not ${def.size}x${def.size}`);
        }
        for (const [k, p] of Object.entries(f.anchors)) {
          if (p.x < 0 || p.y < 0 || p.x >= def.size || p.y >= def.size) {
            err(`state "${state}" frame ${i} anchor "${k}" (${p.x}, ${p.y}) is outside the frame`);
          }
        }
      } catch (e) {
        err(`state "${state}" frame ${i}: ${(e as Error).message}`);
      }
    });
  }
  return errors;
}
