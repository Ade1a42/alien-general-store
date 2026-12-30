# Dependencies and assets

## Dependencies

| Package | Version | Licence | Used for |
| --- | --- | --- | --- |
| vite | 8.4.6 | MIT | dev server and build (dev dependency) |
| vitest | 5.1.2 | MIT | unit and scenario tests (dev dependency) |
| playwright | 1.66.1 | Apache-2.0 | e2e checks and verification screenshots (dev dependency; uses the installed Chrome) |

The built game has **no runtime dependencies**.

## Assets

| Asset | Origin |
| --- | --- |
| Item pictures (12), customers, lantern, shelves, coin, badges, ware icons | Hand-written SVG in `src/view/art/`, made for this project |
| Alien signs (category, shape, number words, marks, joiners) | Generated SVG strokes in `src/view/glyphs.js`, made for this project |
| Sounds and music | Synthesised at run time with Web Audio (`src/audio/`); no audio files |
| Fonts | System font stack (`system-ui`, Apple SD Gothic Neo, Malgun Gothic); no font files |
| Text (English, Korean) | Interface wording matches the original game's visible text, for comparison (`src/i18n/`) |
| Favicon | Hand-written SVG lantern (`public/favicon.svg`), made for this project |

## The original game

Measurements were taken by playing the original at https://lemon-paper.itch.io/alien-general-store
in Chrome and inspecting the running page: element names, sizes and positions, computed styles
(colours, gradients, animation names and durations), timings, rules, visible text, and the rendered
sign shapes (compared in memory by the capture script to play the game). Its script, image and sound
files were not opened, saved or copied. Screenshots of the original in `verification/out/*/reference/`
are captures made for the comparison the brief asks for (docs/TEST.md, section 5).
