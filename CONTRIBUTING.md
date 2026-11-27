# Contributing

Thank you for wanting to make Marshmeadow cuter! Bug reports, ideas, code and new pets are all welcome.

## Ground rules

- **Original only.** No characters, names, logos or designs from existing franchises, games, shows or brands, not even "inspired by" ones. If a design starts to look like a known character, we change it.
- **Your own work.** Contribute only art and code that you made, or that you have the right to share under one of the accepted licenses.
- **No network, no telemetry, no reading users' files.** Work reactions may only use events and counts.
- **No guilt mechanics.** Pets never get sick, sad or run away.

## Setup

```sh
fnm use            # Node 26, from .node-version
npm ci
npm test           # unit + property tests (vitest, fast-check)
npm run typecheck  # engine, webview, host, integration tests
npm run lint && npm run format:check
npm run sprites:validate
npm run behavior-report
npm run test:integration   # starts a real VS Code with the extension
npm run package            # builds marshmeadow-x.y.z.vsix
```

Tooling such as `npm run sprites:preview` and `npm run demo:gif` writes PNGs and GIFs into `preview/`.

The README images in `docs/media/` are made by the engine too:

- `npm run demo:gif -- --readme` makes `demo.gif`.
- `node scripts/readme-art.ts` draws the art layers.
- `python scripts/readme-art.py DancingScript.ttf Quicksand.ttf` adds the lettering and writes `banner.png` and `cast.png`. It needs Pillow and the two OFL fonts from Google Fonts.

## Add a pet in one file

A pet is a single TypeScript file in `src/engine/pets/`. Its sprite is written as code: a grid of characters, where each character is a palette slot.

| Slot        | Meaning                           |
| ----------- | --------------------------------- |
| `.`         | transparent                       |
| `o`         | outline                           |
| `b` `B` `h` | body, body shadow, body highlight |
| `m` `M`     | accent, accent shadow             |
| `e` `w`     | eye, eye glint                    |
| `c`         | cheek                             |

1. **Copy a pet.** `src/engine/pets/kawaii.ts` (the bunny) is a good starting point.
2. **Draw its parts.** Draw the head, body, ears, tail and legs as small grids, then place each part in the 24×24 frame with `rest`.
3. **Set the credits.** Fill in `author` with your name or handle, and `license` with one of `MIT`, `CC0-1.0`, `CC-BY-4.0` or `Apache-2.0`. CI rejects anything else.
4. **Animate it.** Build the animations with `standardAnimations(...)`. Idle, walk, sit, sleep, hop and happy are derived for you: bob, blink, leg cycle and mirroring.
5. **Set the anchors.** Give it `head`, `neck` and `eyes` anchors, so the dress-up accessories fit.
6. **Register it.** Add one entry to `src/engine/pets/registry.ts`. Use a new species, or a new variant of an existing one.
7. **Check it.** Run `npm run sprites:validate` and `npm run sprites:preview`, then look at your pet in `preview/`.

Colours come from palettes defined in OKLCH, never hard-coded in the grid. A palette is two colours, `body` and `accent`; shadows, highlights and the outline are derived from them with hue shifting. The tests check that the outline stands out from the body by at least 3:1 in every palette.

Behaviour is a semi-Markov chain: a transition matrix and dwell times. `npm run behavior-report` checks that the chain is irreducible and aperiodic, and prints how much time your pet spends in each state.

## Pull requests

- Keep commits small and focused.
- CI runs lint, formatting, type checks, tests, sprite validation, the behaviour report, the integration tests and a `.vsix` build.
- For new art, include a screenshot from `preview/`.
- Issues labelled **good first pet** are a great place to start.

The maths behind the engine (colour, behaviour, physics, rainbows, parallax) is explained in [docs/math.md](docs/math.md).
