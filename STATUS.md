# Status

_Last updated: 2026-11-27_

| Phase | State |
|---|---|
| 0: Research | ✅ approved 2026-11-27 |
| 1: Engine (pure TS, TDD) | ✅ approved 2026-11-27, style `soft` |
| 2: Extension MVP | 🛑 Checkpoint 2: `.vsix` + GIF, waiting for review |
| 3: Content and magic | ⏳ |
| 4: Quality and release | ⏳ |

## Done (Phase 2)
- Host (`src/extension/`): two webview views (Explorer/Panel via `position`), strict CSP + nonce, `globalState` store, 9 commands, 3 title buttons, first-run pony.
- Webview (`src/webview/`): canvas, k = round(s·dpr), rAF + fixed timestep, 30 FPS cap, pause when hidden, live theme/reduced motion, pixel hit test, DOM bubble, roll call with aria-live.
- Engine: `world.ts` (behaviour, walk/hop/fly, star chase with interception), `scene.ts` (display list), `env/meadow.ts` (day/night/HC), software renderer, GIF encoder.
- 139 tests (host against a fake `vscode`); `npm run package` → `marshmeadow-0.0.0.vsix` (25 KiB).
- Engine CPU at 30 FPS: 1/5/10 pets = 5/19/27 µs per frame (<0.1% of a core). Canvas cost not measured yet.

## Next
- User: install the `.vsix` in VS Code and VSCodium, check the list in the checkpoint report.
- Then Phase 3 (kawaii and royal species, 3 environments, dress-up, pamper, work reactions, l10n).

## Open items
- Not run here: real VS Code/VSCodium, `@vscode/test-web` (needs downloads). Canvas CPU to measure in Process Explorer.
- `environment: auto` = strawberry-meadow until Phase 3 adds more environments.
- Commits `c0cf67a`, `ce234ae` contain `Co-Authored-By`: rewrite only with the user's ok, before any push.
