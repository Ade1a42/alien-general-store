# Alien General Store — independent rebuild

An independent implementation of the browser game
[Alien General Store](https://lemon-paper.itch.io/alien-general-store): read the orders of alien
customers in their own language, fill the tray and serve them before their patience runs out.

Written from scratch in vanilla JavaScript with Vite. All code, SVG art and sound are our own.

How the original was studied: it was played by hand and by browser scripts (Playwright, Chrome),
and the **running page was inspected**: screenshots, visible text, element names and classes, element
sizes and positions, computed styles (colours, gradients, animation names and durations), and the
rendered sign shapes, which the capture script compares in memory to read an order and play it
(`verification/lib/reference-reader.js`). The original's script, image and sound files were not
opened, saved or copied; nothing of its markup, art or code is in this repository. Screenshots of
the original are kept in `verification/out/*/reference/` for the comparison the brief asks for.

**Status: not finished.** The rules, flow, timings, layout and text follow the original, but the
images are not identical (own art) and some details are estimates. Every known difference is listed
in [`verification/REPORT.md`](verification/REPORT.md).

## Tool versions (checked)

| Tool | Version |
| --- | --- |
| Node.js | 26.14.0 |
| npm | 11.21.3 |
| Vite | 8.4.6 |
| Vitest | 5.1.2 |
| Playwright (dev only, for e2e and screenshots) | 1.66.1, driving installed Google Chrome 159 |

## Install, test, build, run

```sh
git clone https://github.com/Ade1a42/alien-general-store.git
cd alien-general-store
PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm ci   # Playwright uses the installed Chrome, no download
npm test                                    # 86 unit and scenario tests (Vitest)
npm run build                               # production build into dist/
npm run preview                             # serves dist/ at http://localhost:4173/
```

For development with hot reload: `npm run dev` → <http://localhost:5173/>.
Stop either server with **Ctrl+C** in its terminal.

After install the game needs no network: no backend, no CDN, no web fonts (system font stack).

End-to-end check in a real browser (desktop 480×720 and a 375×812 touch phone):

```sh
npm run build && npm run e2e
```

## How to play

- **Open Shop** starts the daily language (the same for everyone on the same local day).
  **New language** starts a random language (shown as "Language #NNNN").
- The board ("Word of the day") pairs a word with a picture. A word is a **category part** and a
  **shape part**; the number word next to it carries the quantity. Tap items (they react on press),
  then **Give**. **Clear** empties the tray. The order of items on the tray does not matter.
- Three hearts. A wrong answer colours each part green or red, costs a heart and resets the combo;
  the same customer repeats the order. From customer 6 a patience bar runs; faster answers score more.
- Every 10th customer is a VIP (+30); after every 10th customer — also when the VIP ran out of
  time — the Wandering Merchant sells a Magnifier, Hourglass, Pass and Heart Potion (prices ×1.5
  per purchase).
- At customer 31 a "⚡ RUSH HOUR ⚡" banner appears and patience keeps shrinking more slowly.
- The shelf grows with customers served and turns into pages of 6 (arrows and dots) from 9 items.
- The results show the history as emoji squares: 🟩 first try, 🌟 VIP on the first try,
  🟨 after a mistake, 🟥 lost (daily mode).
- English / Korean interface (top right), sound on/off. Best result, titles, results per language,
  interface language and the sound setting are saved in the browser.

## Control scenarios (docs/TEST.md, section 2)

| Address | What it does |
| --- | --- |
| `/?seed=15` then **Open Shop** | Daily-mode run whose language starts with carrot and apple: replays the brief's 7-step control run (45 points after four orders, 2 apples + 1 carrot for customer 5). |
| `/?scenario=step5` | Loads the brief's JSON "before" state (customer 5, 3 hearts, combo 4, 45 points, tray apple + carrot); press **Give** to see the "expected" state. |
| `/?scenario=reference` then **Open Shop** | The reference's daily language of 2026-12-30, for side-by-side screenshots; `verification/capture.mjs` also feeds it the recorded customers. |
| `/?quantity=position` (or `rotation`, `repetition`, `marks`) | Forces how quantities are written, to inspect the four methods. |

Normal play uses none of these: orders and languages are generated from the date or a random seed.
The same steps run automatically in `tests/control.test.js` and `e2e/run.mjs`.

## Project layout

```
src/core/       game rules, pure functions: update(state, action) -> { state, events }
src/language/   language generator (seed -> rules), translation of orders into signs
src/view/       DOM/SVG screen, own art (art/), animations (effects.js), signs (glyphs.js)
src/audio/      Web Audio sound effects, customer voices and music
src/adapters/   browser glue: date, localStorage, share image
src/i18n/       English and Korean text
src/dev/        test scenarios (only loaded with ?scenario=)
tests/          Vitest suites
e2e/            browser play-through
verification/   reference vs ours screenshots, difference maps, timing, REPORT.md
```

The core never touches the DOM, audio, storage, the clock or `Math.random`; every action carries
the time, so all rules are tested without a browser.

## Verification

See [`verification/REPORT.md`](verification/REPORT.md): paired screenshots of the original and this
build in the same states, pixel difference maps, measured timings and the list of known
differences. Dependencies and asset origins: [`ASSETS.md`](ASSETS.md).
