# Status

_Last updated: 2026-11-28_

| Phase                    | State                                                               |
| ------------------------ | ------------------------------------------------------------------- |
| 0: Research              | ✅ approved 2026-11-27                                              |
| 1: Engine (pure TS, TDD) | ✅ approved 2026-11-27, style `soft`                                |
| 2: Extension MVP         | ✅ ok given 2026-11-27                                              |
| 3: Content and magic     | ✅ ok given 2026-11-28 (puff and royal pets dropped, bunny redrawn) |
| 4: Quality and release   | 🛑 Final checkpoint: waiting for review                             |

## Done (Phase 4)

- Prettier, ESLint (typescript-eslint strict; purity rules for engine and host), fast-check properties (colour, sprites, chains, energy, import/export, parsers).
- `sprites:validate` (sprites, author, allowed licenses, accessories); integration tests in a real VS Code (4 passing).
- CI workflow (lint, format, types, tests, sprites, behaviour report, integration under xvfb, `.vsix` artifact); release workflow with `vsce publish --oidc` + Open VSX, prepared and never run.
- LICENSE, CHANGELOG (0.1.0, unreleased), CODE_OF_CONDUCT, SECURITY, CONTRIBUTING ("add a pet in one file"), issue templates, `good first pet` label definition, README with GIF, icon generated at build time.
- `npm run package` → `marshmeadow-0.1.0.vsix` (48 KiB).
- README and Marketplace look: banner and cast sheet drawn by the engine with Dancing Script / Quicksand lettering (OFL), pink gallery banner; icon = winged pony under a rainbow arc.

## Next (user)

- Create the public GitHub repo, then add `repository`/`bugs`/`homepage` to package.json (enables README images on the Marketplace), create the labels, push. Claude could not check git credentials here (permission denied).
- First release by hand: upload the `.vsix` on the Marketplace publisher page; Open VSX namespace and token.

## Open items

- Commits `c0cf67a`, `ce234ae` contain `Co-Authored-By`: rewrite only with the user's ok, before any push.
- Not run: `@vscode/test-web`; visual check of the webview in an editor; canvas CPU in Process Explorer.
- `npm audit`: advisories in mocha's dev-only dependencies, no fix available.
