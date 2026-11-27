# Marshmeadow Pets: notes for Claude

Original pastel pixel-pets extension for VS Code/VSCodium. Name `marshmeadow`, display "Marshmeadow Pets", publisher `alessandracosteant` (ID `alessandracosteant.marshmeadow`), settings `marshmeadow.*`, command category "Marshmeadow".
Brief: [.claude/brief.md](.claude/brief.md) (Italian, written as `sugarcloud`; this file wins). Progress: [STATUS.md](STATUS.md). Research: [docs/phase-0-report.md](docs/phase-0-report.md).

## Workflow

- Phases 0–4, one per session. Stop at each checkpoint for an explicit ok. Plan 5–10 lines before coding. Update STATUS.md (≤30 lines) at the end.
- Small commits. End of phase: 3 check questions in Italian. Talk to the user in Italian.
- Code, README, `docs/` in English. `LEARNING.md` in Italian: intuition → formula → example with our values → test (≤15 lines each).
- No subagents. Read with grep, edit with Edit, tests with the `dot` reporter, logs through `tail`.

## Golden rules (non-negotiable)

1. **No Claude attribution**: no `Co-Authored-By: Claude…` in commits, no "Generated with Claude Code" in PRs (`.claude/settings.local.json`, gitignored). Before any push: `git log --format=%B | grep -i co-authored` must be empty.
2. **Original only**: never name a franchise or brand (code, README, `package.json`, topics, commits). Lookalike design → change it and tell the user. Never reuse vscode-pets assets; reused MIT code keeps its notice in `NOTICE`.
3. **Privacy and wellbeing**: no network, no telemetry, never read file contents (events and counts only). No guilt mechanics.
4. Nothing outside scope without asking. Never publish, never create accounts or tokens.

## Decisions

- Pony variants `trotter`/`winged`/`horned` (never "earth"); no flank symbols; bean body, short legs, cloud mane.
- Cast: pony (trotter/winged/horned) and kawaii (`marsh` kitten, renamed from "mochi" after a sticker-character check; `bun` chibi bunny). `puff` and the royal pets were dropped on request. Requests for third-party characters are declined; offer an original instead.
- Sprites 24×24, `soft` outline style (tinted from the mane; `ink` kept for high-contrast themes). In-frame motion only downward; jump height comes from physics.
- npm (not pnpm); Node 26 via fnm (`.node-version` + `engines.node`); TypeScript 6.0.x (typescript-eslint needs <6.1); `engines.vscode ^1.90.0`; zero runtime deps (own PNG encoder on `node:zlib`).
- Web in scope: `browser` webworker bundle, tested with `@vscode/test-web`.
- Webview: rAF + fixed timestep inside the webview (host never ticks); no `retainContextWhenHidden`; `globalState` is truth, `getState`/`setState` for fast restore.
- CSP: `default-src 'none'`, nonce scripts, `img-src ${webview.cspSource} data: blob:`; no `https:`, no `eval`.
- Body classes `vscode-light|dark|high-contrast`; HC light has both, target `.vscode-high-contrast.vscode-high-contrast-light` (specificity, not order). `MutationObserver` on body classes for live palette swap. Honour `vscode-reduce-motion` and `prefers-reduced-motion`.
- Publishing (user, by hand): first `.vsix` uploaded manually, then Trusted Publishing `vsce publish --oidc` (`id-token: write`). Azure DevOps global PATs retire 2027-01-27 (VS Code docs still say 2026-12-01). Open VSX: `npx ovsx`, namespace `alessandracosteant`, verification requested separately.

## Environment and commands

- Node via fnm on the host: `export PATH=~/.local/share/fnm:$PATH; eval "$(fnm env)"; fnm use`. Claude Code runs outside the VSCodium Flatpak.
- `npm test` (vitest + fast-check, dot reporter) · `npm run typecheck` · `npm run lint` · `npm run format:check` · `npm run sprites:validate` · `npm run behavior-report` · `npm run test:integration` (real VS Code via @vscode/test-cli; may open a window).
- `npm run sprites:preview` / `npm run demo:gif [-- --readme]` (into `preview/`, README GIF into `docs/media/`) · `npm run bench` · `npm run build` · `npm run package` (icon + production build + `.vsix`; never publishes).
- Layout: `src/engine/` pure TS (no DOM) · `src/shared/` messages, settings, export schema · `src/webview/` canvas · `src/extension/` host (no Node APIs: must also run on the web). Tests use a fake `vscode` (`test/extension/vscode-fake.ts`).
- Scripts run as `.ts` directly on Node 26 (`erasableSyntaxOnly`: no enums, no parameter properties). ESLint enforces engine purity (no DOM/Node/network) and a Node-free host.
