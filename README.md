<h1 align="center">Alien General Store</h1>

<p align="center">
An independent rebuild of the browser game
<a href="https://lemon-paper.itch.io/alien-general-store">Alien General Store</a>:<br>
read the orders of alien customers in their own language and serve them before they lose patience.
</p>

<p align="center">
<a href="#demo-video"><b>Demo video</b></a> ·
<a href="#run-the-game"><b>Run the game</b></a> ·
<a href="verification/SCREENSHOTS.md"><b>All screenshots</b></a> ·
<a href="verification/REPORT.md"><b>Comparison report</b></a> ·
<a href="verification/REPORT.md#known-differences"><b>Known differences</b></a> ·
<a href="verification/TEST_RESULTS.md"><b>Test results</b></a> ·
<a href="ASSETS.md"><b>Assets</b></a>
</p>

<p align="center">
<img src="verification/out/480x720/ours/start.png" width="200" alt="Start screen">
<img src="verification/out/480x720/ours/mixed-order.png" width="200" alt="A mixed order">
<img src="verification/out/480x720/ours/vip.png" width="200" alt="VIP customer">
<img src="verification/out/480x720/ours/merchant.png" width="200" alt="Wandering Merchant">
</p>

Vanilla JavaScript with Vite, SVG drawings and Web Audio sound. No backend. The code, art and sound
are our own and were written with the help of Claude Code.

> **Status: not finished, not a 1:1 match.** Rules, timings, layout and text follow the original closely
> and are tested. The drawings are our own, so the images differ. Every known difference is in the
> [report](verification/REPORT.md#known-differences).

## Demo video

<p align="center">
<a href="https://youtu.be/j7dB8D35mmw"><img src="verification/out/480x720/ours/vip.png" width="220" alt="Watch the demo video"></a><br>
<a href="https://youtu.be/j7dB8D35mmw"><b>▶ Watch the demo on YouTube</b></a>
</p>

One continuous recording of our build with system sound. Click a time to jump there.

| Time | What it shows |
| --- | --- |
| [0:00–0:15](https://youtu.be/j7dB8D35mmw?t=0) | Start command and local address |
| [0:15–0:38](https://youtu.be/j7dB8D35mmw?t=15) | Daily mode: first orders |
| [0:38–0:46](https://youtu.be/j7dB8D35mmw?t=38) | A mistake and a second try |
| [1:14–1:25](https://youtu.be/j7dB8D35mmw?t=74) | VIP customer, with one mistake |
| [1:25–1:47](https://youtu.be/j7dB8D35mmw?t=85) | Wandering Merchant |
| [1:56–2:13](https://youtu.be/j7dB8D35mmw?t=116) | Results and Open again |
| [2:26–2:55](https://youtu.be/j7dB8D35mmw?t=146) | New language mode |
| [4:36–5:09](https://youtu.be/j7dB8D35mmw?t=276) | Narrow mobile screen |

## What you need first

| Tool | Needed for | Check that you have it |
| --- | --- | --- |
| [Git](https://git-scm.com/downloads) | Downloading the project | `git --version` |
| [Node.js](https://nodejs.org/) 22.12 or newer (even-numbered release), npm comes with it | Installing, testing, building, running | `node -v` |
| [Google Chrome](https://www.google.com/chrome/) | Only the optional browser check | |

Nothing else has to be installed by hand: `npm ci` downloads the exact package versions from
`package-lock.json`. This step needs the internet. After it, the game runs offline.

## Run the game

Run these one by one:

```sh
git clone https://github.com/Ade1a42/alien-general-store.git
cd alien-general-store
npm ci
npm run build
npm run preview
```

Open **<http://localhost:4173/>** and press **Open Shop**.
To stop the server, press **Ctrl+C** in the terminal.

To run one exact version, use its commit hash after `cd alien-general-store` and before `npm ci`:

```sh
git checkout COMMIT_HASH
```

## Test

| Command | What it does |
| --- | --- |
| `npm test` | 89 automatic tests of the rules, language, scenarios and sound ([results](verification/TEST_RESULTS.md)) |
| `npm run e2e` | Plays the built game in Google Chrome at 480×720 and on a 375×812 touch screen. Run `npm run build` first |
| `npm run dev` | Development server with hot reload at <http://localhost:5173/> |

## If something goes wrong

| Message | What to do |
| --- | --- |
| `command not found: npm` or `node` | Install Node.js, then open a new terminal |
| `Unsupported engine`, or a syntax error during the build | `node -v` is older than 22.12: update Node.js |
| `npm warn install-scripts ... fsevents` | Harmless, the game works |
| Port 4173 is busy | Vite prints another address: open that one |
| No sound | Click once in the game and check that the button says **Sound on** |

## Versions used

| Tool | Version |
| --- | --- |
| Node.js / npm | 26.14.0 / 11.21.3 on macOS. A fresh clone was also tested with Node.js 22.24.0 on Linux |
| Vite | 8.4.6 |
| Vitest | 5.1.2 |
| Playwright (browser check and screenshots only) | 1.66.1 with Google Chrome 159 |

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

## Control scenarios (section 2 of the brief)

With the server running, add these to the address, for example <http://localhost:4173/?seed=15>.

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

## Original and ours

| | Original | Ours | Difference map |
| --- | :---: | :---: | :---: |
| **First order** | <img src="verification/out/480x720/reference/first-order.png" width="200" alt="First order, original"> | <img src="verification/out/480x720/ours/first-order.png" width="200" alt="First order, ours"> | <img src="verification/out/480x720/diff/first-order.png" width="200" alt="First order, difference map"> |
| **Mistake** | <img src="verification/out/480x720/reference/mistake.png" width="200" alt="Mistake, original"> | <img src="verification/out/480x720/ours/mistake.png" width="200" alt="Mistake, ours"> | <img src="verification/out/480x720/diff/mistake.png" width="200" alt="Mistake, difference map"> |
| **Results** | <img src="verification/out/480x720/reference/results.png" width="200" alt="Results, original"> | <img src="verification/out/480x720/ours/results.png" width="200" alt="Results, ours"> | <img src="verification/out/480x720/diff/results.png" width="200" alt="Results, difference map"> |

**[See all ten moments on desktop and mobile](verification/SCREENSHOTS.md)**

## How the original was studied

It was played by hand and by browser scripts (Playwright, Chrome),
and the **running page was inspected**: screenshots, visible text, element names and classes, element
sizes and positions, computed styles (colours, gradients, animation names and durations), and the
rendered sign shapes, which the capture script compares in memory to read an order and play it
(`verification/lib/reference-reader.js`). The original's script, image and sound files were not
opened, saved or copied; nothing of its markup, art or code is in this repository. Screenshots of
the original are kept in `verification/out/*/reference/` for the comparison the brief asks for.
