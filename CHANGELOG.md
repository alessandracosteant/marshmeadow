# Changelog

All notable changes to this project are listed here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project
uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.1.5] - 2026-11-30

### Changed

- **Gingerbread village, redrawn.**
  - Beige and white gingerbread houses with cookie roofs piped in icing.
  - Soft sage trees, and a dusty-rose to cream sky.
  - Snowy hills that rise with the height of the view, with small realistic firs (paler in the distance) and distant cottages.
  - A pine garland with red bows and hanging ornaments across the top, a shining Christmas star, and northern lights at night.
  - More sweets: big striped candy canes, lollipops, a candy-cane fence, peppermints and wrapped candies.

## [0.1.4] - 2026-11-30

### Added

- **Gingerbread village.** A new snowy Christmas world: a dusty-rose to cream sky, beige and white gingerbread houses with cookie roofs piped in icing under thick snow, smoking chimneys, wreaths and string lights, full decorated trees with snow on the branch tips, gold tinsel, baubles, tiny hanging candy canes, a glowing star, a red tree skirt and presents, a snowman, big striped candy canes, swirl lollipops, a candy-cane fence, and peppermints and wrapped sweets in the snow. Snowy hills rise behind the village with distant cottages and small realistic firs (paler in the distance), the trees are a soft sage green, a pine garland with red bows and hanging ornaments decorates the top of the sky, and a shining Christmas star hangs in it. Snow falls in three layers. At night the windows, lights and stars glow, under northern lights.
- **Day or night.** A new setting, `marshmeadow.timeOfDay`, and a _Day or Night_ command. It defaults to `day`. The worlds no longer turn dark just because the colour theme is dark; choose `auto` to bring that back. High-contrast themes keep their flat, accessible backgrounds.

## [0.1.3] - 2026-11-28

### Changed

- A calmer README and Marketplace page: the opening image is the scene alone, the cast sheet is set in Jost, and the text is shorter.

## [0.1.2] - 2026-11-28

### Added

- A new `auto` pet size, now the default. It fits the whole scene in the view, like the preview GIF: at least 160 × 56 art pixels, always in whole device pixels. Narrow sidebars zoom out and wide panels zoom in. `small`, `medium` and `large` stay available as fixed sizes.

## [0.1.1] - 2026-11-28

### Changed

- Pets are smaller. At 100% zoom a pet is now 24 px tall when small, 48 px when medium (the default) and 72 px when large. Medium used to be 72 px.

## [0.1.0] - 2026-11-28

The first preview.

### Added

- **Pets.** Pastel ponies (`trotter`, `winged`, `horned`) in six palettes. The marshmallow kitten (`marsh`) and the chibi bunny (`bun`) in vanilla, sakura and matcha.
- **Worlds.** `sugar-castle`, `strawberry-meadow`, `cotton-candy-sky` and `starlight-dream`, each in a day and a night version. Clouds drift in parallax. `auto` follows the colour theme.
- **Play.** Hover a pet for its name, click it for a hop with hearts, throw a star they chase, or call the roll.
- **Dress-up:** a bow, pearls, heart glasses, a tiara, and a little cape for ponies.
- **Pamper mode:** brushing, treats and bubble baths.
- **Work reactions**, each with its own switch. A pet dances when you save, a rainbow appears when errors drop to zero, and an optional break reminder is off by default.
- **Accessibility.** Follows `prefers-reduced-motion` and VS Code's reduced-motion setting. High-contrast themes get flat backgrounds and ink outlines. Names are announced to screen readers.
- **Export and import** of pets as versioned JSON.
- **Languages:** English and Italian.
- **Platforms:** works in VS Code, VSCodium and on the web.
