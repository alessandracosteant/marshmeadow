<p align="center">
  <img src="docs/media/hero.png" alt="Pastel ponies, a marshmallow kitten and a chibi bunny standing under a rainbow beside a sugar castle" width="100%">
</p>

# Marshmeadow Pets

Small pastel pixel pets that live in a side panel of your editor. They wander, nap, hop when you click them and chase the stars you throw. Every pet and every world here was drawn for this project.

<p align="center">
  <img src="docs/media/demo.gif" alt="A star is thrown and the pets run and fly to catch it" width="88%">
</p>

## Install

Search for **Marshmeadow Pets** in the Extensions view of VS Code, or in VSCodium and other editors that use Open VSX. You can also install a downloaded `.vsix` with _Extensions → … → Install from VSIX_. It works on the web too.

## Using it

The pets appear in the **Marshmeadow** view in the Explorer. Set `marshmeadow.position` to `panel` to move them to the bottom panel.

- **Title bar.** The view's buttons add a pet, throw a star and remove a pet.
- **More actions.** The `…` menu holds _Dress Up_, _Pamper_, _Roll Call_ and _Change Environment_.
- **Names and hops.** Hover a pet to read its name. Click it and it hops.
- **Pamper.** Brush a pet by moving the pointer back and forth over it, give it a treat, or run a bubble bath.

## The pets

<p align="center">
  <img src="docs/media/cast.png" alt="Trotter pony, winged pony, horned pony, marsh kitten and chibi bunny" width="100%">
</p>

| Pet    | Variants                                              | Colours                                           |
| ------ | ----------------------------------------------------- | ------------------------------------------------- |
| Pony   | `trotter`, `winged` (flies), `horned` (sparkles)      | strawberry, mint, lemon, blueberry, peach, cotton |
| Kawaii | `marsh` (a marshmallow kitten), `bun` (a chibi bunny) | vanilla, sakura, matcha                           |

Accessories for _Dress Up_: a bow, pearls, heart glasses, a tiara, and a cape for ponies.

There are five worlds: `sugar-castle`, `strawberry-meadow`, `cotton-candy-sky`, `starlight-dream` and the snowy `gingerbread-village`. Each has a day and a night version. You choose which one with `marshmeadow.timeOfDay`, or let it follow your colour theme.

## Settings

| Setting                                 | Values                                                    | Default                    |
| --------------------------------------- | --------------------------------------------------------- | -------------------------- |
| `marshmeadow.environment`               | `auto`, or one of the five worlds                         | `auto` (follows the theme) |
| `marshmeadow.timeOfDay`                 | `day`, `night`, `auto` (follows the theme)                | `day`                      |
| `marshmeadow.petSize`                   | `auto` (fits the whole scene), `small`, `medium`, `large` | `auto`                     |
| `marshmeadow.position`                  | `explorer`, `panel`                                       | `explorer`                 |
| `marshmeadow.particles`                 | `full`, `reduced`, `off`                                  | `full`                     |
| `marshmeadow.maxPets`                   | 1–30                                                      | 10                         |
| `marshmeadow.reactions.onSave`          | a pet dances when you save                                | `true`                     |
| `marshmeadow.reactions.onErrorsCleared` | a rainbow when errors reach zero                          | `true`                     |
| `marshmeadow.breakReminderMinutes`      | a gentle stretch reminder, 0 is off                       | `0`                        |

## How it is made

- **Sprites.** Each pet is a single TypeScript file. Its sprites are grids of characters, one per palette slot, so a new colourway is a palette swap.
- **Colour.** Palettes are defined in OKLCH, with hue-shifted shading and a night version of every colour.
- **Behaviour.** A small semi-Markov chain drives each pet. The animation runs on a fixed timestep, and thrown stars bounce with a coefficient of restitution.
- **Maths.** The details, with sources, are in [docs/math.md](docs/math.md).

## Privacy and comfort

- **No data leaves your machine.** No network requests and no telemetry.
- **Your files stay unread.** Work reactions only count events, such as a save or the number of errors.
- **Gentle on motion.** The view pauses when hidden, is capped at 30 frames per second, and follows reduced-motion settings. High-contrast themes get flat backgrounds.
- **No guilt.** Pets never get sick, sad or lost.

## Contributing

New pets are welcome. The guide in [CONTRIBUTING.md](CONTRIBUTING.md) shows how to add one in a single file.

## License

[MIT](LICENSE). The labels in the README images are set in Jost (SIL Open Font License).
