# Marshmeadow Pets: notes for Claude

An original pastel pixel-pets extension for VS Code and VSCodium.

| Field | Value |
|---|---|
| Name | `marshmeadow` |
| Display name | "Marshmeadow Pets" |
| Publisher | `alessandracosteant` |
| Extension ID | `alessandracosteant.marshmeadow` |
| Settings prefix | `marshmeadow.*` |
| Command category | "Marshmeadow" |

- **Full brief**: [.claude/brief.md](.claude/brief.md), in Italian. It was written while the project was still called `sugarcloud`. Where they disagree, the decisions below win.
- **Progress**: [STATUS.md](STATUS.md). Keep it updated at the end of every work session.
- **Research**: [docs/phase-0-report.md](docs/phase-0-report.md).

## Workflow
- Work in phases 0–4. Stop at every checkpoint and wait for an explicit ok before continuing.
- Make small, clear commits.
- At the end of each phase, ask 3 questions in Italian to check understanding.
- Talk to the user in Italian.
- Code, README and `docs/` are in English. `LEARNING.md` is in Italian, with one paragraph per concept: intuition → formula → numeric example with our values → the test that verifies it.

## Golden rules (non-negotiable)
- All characters, environments, names and icons are original. Never name a franchise or brand anywhere: code, README, `package.json` (keywords included), GitHub topics, commit messages. If a design looks like a known character, change it and tell the user.
- Never reuse vscode-pets assets. Every pixel is made in this repo, or comes from a contributor who states its license.
- No network calls, no telemetry, and no reading the contents of the user's files (events and counts only).
- No guilt mechanics: pets never get sick, run away or get sad.
- No features outside the scope without asking. Never publish anything, and never create accounts or tokens.

## Decisions taken
**Cast**
- The pony variants are `trotter`, `winged` and `horned`. Never use the name "earth".
- No symbols on the pony's flank.
- Distinct silhouette: bean-shaped body, short legs, cloud-shaped mane.

**Tooling**
- npm, not pnpm.
- Node 26 LTS, installed on the host with fnm: `.node-version` plus `engines.node`.
- TypeScript stays on 6.0.x, because typescript-eslint needs a version below 6.1.
- `engines.vscode ^1.90.0`.
- Web support is in scope: a `browser` entry with a webworker bundle, tested with `@vscode/test-web`.
- Zero runtime dependencies. The PNG encoder is our own, built on `node:zlib`.

**Webview runtime**
- The animation loop runs inside the webview: `requestAnimationFrame` plus a fixed timestep. The extension host never sends ticks, because hidden webviews can't receive messages.
- No `retainContextWhenHidden`. `globalState` is the source of truth, and the webview's `getState`/`setState` give it a fast restore.
- CSP: `default-src 'none'`, scripts allowed only with a nonce, `img-src ${webview.cspSource} data: blob:`. No `https:` and no `eval`.

**Themes and accessibility**
- Body classes are `vscode-light`, `vscode-dark` and `vscode-high-contrast`. With a high-contrast light theme the body gets **both** `vscode-high-contrast` and `vscode-high-contrast-light`.
- Target high-contrast light with the selector `.vscode-high-contrast.vscode-high-contrast-light`, so specificity decides, never rule order.
- In the webview, watch the body classes with a `MutationObserver` and switch palette live when the theme changes.
- Honour both the `vscode-reduce-motion` body class and `prefers-reduced-motion`.

**Publishing (the user does it, by hand)**
- First release: the user uploads the `.vsix` manually from the Marketplace publisher page.
- The release workflow then uses Trusted Publishing: `vsce publish --oidc` with `id-token: write`.
- Azure DevOps global PATs retire on **2027-01-27**. The date was moved from 2026-12-01 in the Azure DevOps blog update of 23 Oct; the VS Code "Publishing Extensions" page still shows the old date.
- Open VSX: `npx ovsx` under the namespace `alessandracosteant`. Namespace verification has to be requested separately.

## Environment
- Node is managed with fnm on the host. Claude Code runs outside the VSCodium Flatpak sandbox.
- Scripts (`npm test`, `npm run behavior-report`, `npm run sprites:preview`, …) arrive with Phase 1.
