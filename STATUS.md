# Status

_Last updated: 2026-11-27_

| Phase | State |
|---|---|
| 0: Research | ✅ approved 2026-11-27 ([report](docs/phase-0-report.md)) |
| 1: Engine (pure TS, TDD) | ✅ approved 2026-11-27, style `soft` |
| 2: Extension MVP | ⏭️ next, not started |
| 3: Content and magic | ⏳ |
| 4: Quality and release | ⏳ |

## Done (Phase 1)
- `src/engine/`: `rng` (mulberry32), `color` (OKLCH, gamut, ramps, night, WCAG), `sprite/` (format, compose, blink/bob/legs/flip, validator, raster), `behavior` (semi-Markov), `physics/` (timestep, flight, star, steering, intercept, particles), `rainbow`.
- Pony `trotter`/`winged`/`horned`, 6 palettes, 24×24, states idle/walk/sit/sleep/hop/happy (+fly).
- `npm test` (102 tests), `npm run behavior-report`, `npm run sprites:preview`, PNG encoder in `src/tools/png.ts`.
- [docs/math.md](docs/math.md), [LEARNING.md](LEARNING.md) (Phase 1 concepts).

## Decisions
- 24×24 frames. In-frame motion is downward only; the jump height comes from physics.
- Steering uses a reaction time τ = 0.1 s (no overshoot when τ ≤ R/(4·v_max)).
- Rainbow C = 0.07: the weakest hue (blue) limits the constant chroma.

- Post-checkpoint polish: 2×3 eyes, 2 px cheeks, accent-coloured hooves, mane glints, warm outline for `peach`; blink now only touches parts with eyes.

## Next: Phase 2
Start with the host/webview skeleton (two esbuild bundles, message union), then render the pony from `src/engine/` on a canvas.

## Open items
- Commits `c0cf67a` and `ce234ae` contain `Co-Authored-By`: rewriting them needs the user's ok before any push.
- The pink and peach anchors are slightly out of gamut (gamut-mapped to C 0.072 and 0.075).
- Phase 3: compare the pink "mochi kitten" with existing sticker characters. GitHub repo name not decided.
