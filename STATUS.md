# Status

_Last updated: 2026-11-27_

| Phase                    | State                                                              |
| ------------------------ | ------------------------------------------------------------------ |
| 0: Research              | ✅ approved 2026-11-27                                             |
| 1: Engine (pure TS, TDD) | ✅ approved 2026-11-27, style `soft`                               |
| 2: Extension MVP         | ✅ ok given 2026-11-27 (the `.vsix` is not yet tried in an editor) |
| 3: Content and magic     | 🛑 Checkpoint 3: waiting for review                                |
| 4: Quality and release   | ⏳                                                                 |

## Done (Phase 3)

- Species: kawaii `marsh` (renamed from mochi: too close to a sticker character) and `bun` (chibi bunny, redrawn on request). `puff` and the royal pets were removed on request. A registry drives the species.
- Dress-up: `cape`, `pearls`, `bow`, `glasses`, `tiara` on head/neck/eyes anchors, z order, mirrored; Dress Up command. Marsh kittens wear the bow at the neck by default.
- Worlds: `sugar-castle`, `strawberry-meadow`, `cotton-candy-sky`, `starlight-dream`; parallax clouds at v/z; `auto` = sugar-castle (light) / starlight-dream (dark).
- Pamper: brushing (EMA of pointer speed over the pet), treat (crumbs), bubble bath (bubbles with ay < 0). Pamper command.
- Work reactions, each with a setting: save → dance, errors → 0 → rainbow overlay, `breakReminderMinutes` (default 0).
- English + Italian (manifest nls, vscode.l10n, webview strings). 197 tests.

## Next

- Phase 4: strict lint/format, fast-check properties, CI, release workflow (not run), docs, CONTRIBUTING, README with GIF, icon.

## Open items

- Not run here: real VS Code/VSCodium, `@vscode/test-web`; canvas CPU to measure in Process Explorer.
- Commits `c0cf67a`, `ce234ae` contain `Co-Authored-By`: rewrite only with the user's ok, before any push.
