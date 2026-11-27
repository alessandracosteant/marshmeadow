/**
 * Behaviour report: for every species variant, checks the chain (stochastic
 * rows, irreducible, aperiodic), prints the stationary distribution pi, the
 * long-run share of time per state, and a seeded Monte Carlo comparison.
 * Exits with code 1 when any check fails.
 */
import { isIrreducible, meanDwell, period, simulate, stationary, timeShare, validateModel } from "../src/engine/behavior.ts";
import { SPECIES_DEFS } from "../src/engine/pets/registry.ts";
import { createRng } from "../src/engine/rng.ts";

const SECONDS = 2_000_000;
const SEED = 2026;
const pct = (x: number): string => `${(x * 100).toFixed(2).padStart(6)}%`;
let failed = false;

for (const [species, def] of Object.entries(SPECIES_DEFS))
  for (const variant of def.variants) {
    const m = def.behavior(variant);
    console.log(`\n${species}/${variant}`);
    const errors = validateModel(m);
    const irreducible = isIrreducible(m.P);
    const per = period(m.P);
    console.log(`  rows stochastic: ${errors.length ? "NO" : "yes"}  irreducible: ${irreducible ? "yes" : "NO"}  period: ${per}`);
    errors.forEach((e) => console.log(`  ! ${e}`));
    if (errors.length || !irreducible || per !== 1) {
      failed = true;
      continue;
    }
    const pi = stationary(m.P);
    const share = timeShare(m);
    const sim = simulate(m, createRng(SEED), SECONDS);
    console.log("  state      pi      E[T]    time    Monte Carlo   diff");
    m.states.forEach((s, i) => {
      const diff = Math.abs((sim[s] ?? 0) - (share[s] ?? 0));
      if (diff >= 0.01) failed = true;
      console.log(
        `  ${s.padEnd(8)} ${(pi[i] ?? 0).toFixed(4)}  ${meanDwell(m.dwell[s] ?? { min: 0, max: 0 })
          .toFixed(2)
          .padStart(6)}s ${pct(share[s] ?? 0)}  ${pct(sim[s] ?? 0)}   ${(diff * 100).toFixed(2)}pp${diff >= 0.01 ? " !" : ""}`,
      );
    });
  }
console.log(`\nMonte Carlo: seed ${SEED}, ${SECONDS.toLocaleString("en")} simulated seconds, tolerance 1pp.`);
if (failed) {
  console.error("behaviour report: FAILED");
  process.exit(1);
}
