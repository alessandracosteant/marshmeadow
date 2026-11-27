/**
 * CI gate for art: every sprite of every species passes the validator, every
 * pet declares an author and a license from the allowed list, and every
 * accessory has valid slots and a pivot inside its grid.
 * Exits with code 1 and lists the problems otherwise.
 */
import { ACCESSORIES } from "../src/engine/accessories.ts";
import { SPECIES_DEFS } from "../src/engine/pets/registry.ts";
import { SLOTS } from "../src/engine/sprite/types.ts";
import { validateSprite } from "../src/engine/sprite/validate.ts";

/** SPDX ids accepted for contributed art. */
export const ALLOWED_LICENSES = ["MIT", "CC0-1.0", "CC-BY-4.0", "Apache-2.0"];

const problems: string[] = [];
let sprites = 0;
for (const [species, def] of Object.entries(SPECIES_DEFS)) {
  for (const variant of def.variants) {
    const sprite = def.sprite(variant);
    sprites++;
    problems.push(...validateSprite(sprite));
    if (!ALLOWED_LICENSES.includes(sprite.license)) {
      problems.push(`${species}/${variant}: license "${sprite.license}" is not one of ${ALLOWED_LICENSES.join(", ")}`);
    }
    if (/claude|anonymous|unknown/i.test(sprite.author))
      problems.push(`${species}/${variant}: author "${sprite.author}" is not a real credit`);
  }
}
for (const a of ACCESSORIES) {
  a.grid.forEach((row, y) =>
    [...row].forEach((c, x) => c in SLOTS || problems.push(`accessory ${a.id}: unknown slot "${c}" at (${x}, ${y})`)),
  );
  if (a.grid[a.pivot.y]?.[a.pivot.x] === undefined) problems.push(`accessory ${a.id}: pivot outside its grid`);
}

if (problems.length) {
  console.error(problems.map((p) => `✗ ${p}`).join("\n"));
  process.exit(1);
}
console.log(`✓ ${sprites} sprites and ${ACCESSORIES.length} accessories are valid.`);
