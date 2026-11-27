# Status

_Last updated: 2026-11-27_

| Phase | State |
|---|---|
| 0: Research | ✅ approved on 2026-11-27 ([report](docs/phase-0-report.md)) |
| 1: Engine (pure TS, TDD) | ⏭️ next, not started |
| 2: Extension MVP | ⏳ |
| 3: Content and magic | ⏳ |
| 4: Quality and release | ⏳ |

## Done
- Phase 0 report: covers vscode-pets and its derivatives, prior art, the VS Code APIs, publishing, the name and licenses.
- Decisions recorded in [CLAUDE.md](CLAUDE.md):
  - name `marshmeadow`, publisher `alessandracosteant`;
  - pony variants `trotter`/`winged`/`horned`, no symbols on the flank;
  - npm, Node 26, `engines.vscode ^1.90.0`, web support;
  - high-contrast light selector and a `MutationObserver` for theme changes.
- Git repository initialised; `.claude/settings.local.json` is ignored.
- Minimal `package.json` (metadata and engines only) and `.node-version`.

## Next: Phase 1
Start with 1.1, the deterministic RNG (`mulberry32`). Then, in TDD order:
1. sprite format and validator;
2. OKLCH palettes;
3. semi-Markov chain and behavior report;
4. physics;
5. rainbow;
6. `sprites:preview`.

Checkpoint 1 is the gallery plus 2 style directions. Stop there.

## Open items
- Sprite size, 24 or 32 px: propose one with reasons during Phase 1.
- Phase 3: compare the pink "mochi kitten" with existing sticker characters.
- The GitHub repo name has not been decided. The local folder is still called `sugarcloud-pets`.
