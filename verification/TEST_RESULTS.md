# Test results

[Project README](../README.md) · [Report](REPORT.md) · [Screenshots](SCREENSHOTS.md)

Run on 31 December 2026 on the submitted game code with Node.js 22.24.0 on Linux.

| Check | Command | Result |
| --- | --- | --- |
| Rules, language, scenarios, sound | `npm test` | **89 of 89 passed** |
| Production build | `npm run build` | **passed** |
| Real browser, desktop and touch phone | `npm run e2e` | **58 of 58 checks passed** |

## Automatic tests

```text
 ✓ tests/language.test.js > createLanguage > the same seed gives the same language, other seeds differ
 ✓ tests/language.test.js > createLanguage > 10,000 seeds all give valid languages
 ✓ tests/language.test.js > createLanguage > choices follow the measured odds (±3 points over 10,000 seeds)
 ✓ tests/language.test.js > createLanguage > daily languages always use marks; new ones sometimes use the other methods
 ✓ tests/language.test.js > translate > marks: N marks on the number word, before or after the item
 ✓ tests/language.test.js > translate > marks with a silent one: no number word for a single item
 ✓ tests/language.test.js > translate > position, rotation and repetition each carry the quantity
 ✓ tests/language.test.js > translate > every method reads back to the same order, for thousands of orders
 ✓ tests/language.test.js > translate > a joiner only stands between different items
 ✓ tests/language.test.js > language inside a run > stays the same for the whole run and across Open again
 ✓ tests/language.test.js > language inside a run > A and B are the first two items; the board clue teaches both parts of A
 ✓ tests/language.test.js > language inside a run > a new part is dark until an order with it is served
 ✓ tests/language.test.js > language inside a run > new language runs name the language by number
 ✓ tests/core.test.js > validate > checks composition and counts, not press order
 ✓ tests/core.test.js > validate > colours parts like the reference
 ✓ tests/core.test.js > score > base 10 / 13, +1 per 3 combo up to 5, VIP tip 30
 ✓ tests/core.test.js > orders > teach first: A, B, 2A, A+B, 2B+A
 ✓ tests/core.test.js > orders > later orders: 1-3 of each, at most 6 pieces, distinct items from the shelf
 ✓ tests/core.test.js > orders > never ask for more kinds than the shelf has
 ✓ tests/core.test.js > update > never changes the state it was given
 ✓ tests/core.test.js > update > the same seed gives the same run
 ✓ tests/core.test.js > update > a fast double Give serves once
 ✓ tests/core.test.js > update > a fast double Give after a mistake costs one heart
 ✓ tests/core.test.js > update > a fast double press adds two items; the tray holds 6
 ✓ tests/core.test.js > update > input waits while a customer comes in or leaves
 ✓ tests/core.test.js > update > giving again after a mistake: same order, the retry shows yellow
 ✓ tests/core.test.js > update > success timeline: leave at 1.1 s, next customer at 1.41 s, bubble 0.25 s later
 ✓ tests/core.test.js > update > losing the last heart: results 2.2 s later
 ✓ tests/core.test.js > update > restart: best is kept and only beaten by more served
 ✓ tests/progress.test.js > patience and speed > measured formula
 ✓ tests/progress.test.js > patience and speed > speed points by thirds of the bar; boundaries go down
 ✓ tests/progress.test.js > patience and speed > customers 1-5 have no bar; customer 6 earns speed points when fast
 ✓ tests/progress.test.js > patience and speed > a slow answer earns less: 2 speed points in the middle third
 ✓ tests/progress.test.js > patience and speed > timeout: one heart, combo 0, red square, the customer leaves, next comes
 ✓ tests/progress.test.js > patience and speed > a timed-out customer leaves 1.4 s after the deadline, the next one comes at 1.7 s (measured)
 ✓ tests/progress.test.js > patience and speed > the bar keeps running after a mistake
 ✓ tests/progress.test.js > patience and speed > a Give that arrives after the deadline counts as a timeout, not a sale
 ✓ tests/progress.test.js > unlocks, titles, VIP > measured thresholds
 ✓ tests/progress.test.js > unlocks, titles, VIP > a perfect 120-customer run: shelf, clues, titles, VIP tips and 12 merchants
 ✓ tests/progress.test.js > unlocks, titles, VIP > new items arrive with the next customer, not during the departure
 ✓ tests/progress.test.js > unlocks, titles, VIP > new items get the gold outline until the next unlock
 ✓ tests/progress.test.js > unlocks, titles, VIP > the VIP pays 30 more; the merchant also comes after a VIP timeout
 ✓ tests/progress.test.js > merchant > prices x1.5 per purchase, rounded half up, reset each run
 ✓ tests/progress.test.js > merchant > cannot buy without coins; the potion is not sold at full hearts
 ✓ tests/progress.test.js > merchant > Back to work brings the next customer
 ✓ tests/progress.test.js > merchant > wares: magnifier (2nd on the same order free), hourglass refill, pass
 ✓ tests/progress.test.js > results > history only in daily mode; best per language; title
 ✓ tests/progress.test.js > rush hour > the banner event comes with customer 31
 ✓ tests/progress.test.js > found by playing the reference > the shelf turns into pages already at 9 items (6 per page)
 ✓ tests/progress.test.js > found by playing the reference > a VIP served on the first try is a star in the history; after a mistake it is yellow
 ✓ tests/audio.test.js > sound recipes > item press: triangle 1400 -> 840 Hz in 0.06 s plus a 500 Hz sine
 ✓ tests/audio.test.js > sound recipes > every envelope is exponential from and to 0.0001
 ✓ tests/audio.test.js > sound recipes > success: noise sweep, bells at 0.12 and 0.20 s, C major chord
 ✓ tests/audio.test.js > sound recipes > power-ups: the bells and chord without the noise
 ✓ tests/audio.test.js > sound recipes > voice: one pair per sign (1 kind = 4 notes, 2 kinds = 10 when "one" is written)
 ✓ tests/audio.test.js > sound recipes > voice: pairs every 0.25 s, second note after 0.1 s, at the ratios of the customer's pitch
 ✓ tests/audio.test.js > mute and overlap > master is 2.2; muting during an effect drops it to 0 at once, unmuting restores it
 ✓ tests/audio.test.js > mute and overlap > six fast presses give six overlapping taps; nothing is cut off
 ✓ tests/audio.test.js > mute and overlap > events map to sounds; Clear, menus, language and Share are silent
 ✓ tests/audio.test.js > mute and overlap > a saved "sound off" starts muted; the music still runs underneath
 ✓ tests/audio.test.js > new-item sound > plays 1.1 s after the Give that unlocks items, not when the next customer comes
 ✓ tests/audio.test.js > music > is 30 % quieter than before and its melody uses C D E G A from C5 to G6
 ✓ tests/audio.test.js > music > a chord every 3 s: four triangles and a bass, attack 0.6 s
 ✓ tests/persistence.test.js > profile > survives a reload: best, title, languages, interface language and sound
 ✓ tests/persistence.test.js > profile > broken or blocked storage never stops the game
 ✓ tests/persistence.test.js > profile > best is kept per language and overall; missing customers are counted
 ✓ tests/persistence.test.js > results screen actions > share opens the card and Back returns; the card always has squares
 ✓ tests/persistence.test.js > results screen actions > changing the interface language on the results goes to the start screen
 ✓ tests/persistence.test.js > results screen actions > changing language or sound during play changes nothing in the game
 ✓ tests/persistence.test.js > results screen actions > history squares as text, VIP first try is a star
 ✓ tests/persistence.test.js > English and Korean > every key has English text; placeholders are filled
 ✓ tests/persistence.test.js > English and Korean > Korean keys are a subset of the English ones
 ✓ tests/control.test.js > control run (seed 15) > 1: one carrot is accepted, the next order comes
 ✓ tests/control.test.js > control run (seed 15) > 2: one apple is accepted, the combo goes on
 ✓ tests/control.test.js > control run (seed 15) > 3: two presses put two carrots on the tray
 ✓ tests/control.test.js > control run (seed 15) > 4: Clear keeps the customer and blocks Give; the reverse order counts
 ✓ tests/control.test.js > control run (seed 15) > 5: one of each for 2 apples + 1 carrot is a mistake
 ✓ tests/control.test.js > control run (seed 15) > 6: two more mistakes end the run: 4 served and the missed order
 ✓ tests/control.test.js > control run (seed 15) > 7: opening again in daily mode resets the run, keeps language and best
 ✓ tests/control.test.js > the brief's JSON example (step 5) > matches "expected" field by field
 ✓ tests/glyphs.test.js > alien signs > uses the six category families and six number words seen in the reference
 ✓ tests/glyphs.test.js > alien signs > draws every category sign in every place and hand
 ✓ tests/glyphs.test.js > alien signs > a bracket is two separate halves, one on each side
 ✓ tests/glyphs.test.js > alien signs > a peak is a single plain stroke, and a frame is closed
 ✓ tests/glyphs.test.js > alien signs > the spiral is square when straight and round when curved; the L is plain
 ✓ tests/glyphs.test.js > alien signs > every number word draws in both hands
 ✓ tests/scenario.test.js > reference scenario > starts with the reference language: bottle, then flask
 ✓ tests/scenario.test.js > reference scenario > a recorded customer gets its order, score, combo and look
 ✓ tests/scenario.test.js > reference scenario > normal play has no scripted language
```

## Browser checks

```text
# desktop 480x720
ok   right answer: the whole order turns green (#2f8f4e)
ok   right answer: sold item hidden on the tray, no "Tap items", Give stays bright
ok   wooden edges: tray 3 px, shelf 8 px
ok   Clear keeps the customer and disables Give
ok   still customer 4 after Clear
ok   score 45 after four orders
ok   mistake: two hearts left
ok   mistake: score unchanged
ok   mistake: tray empty, Give disabled
ok   mistake: no shake (the reference shakes only on sales from combo 5)
ok   last heart: results shown
ok   results: 4 customers served
ok   results: one missed order
ok   Open again: score 0, three hearts
ok   Open again: same daily language
ok   two fast taps put two items on the tray
ok   each add drops every tray item in again
ok   bubble parts do not animate, only the bubble
ok   double Give serves once
ok   sound off during play
ok   reload: best result kept (Korean)
ok   reload: sound setting kept
ok   JSON step 5: 2 hearts, 45 points, Give off, a quantity in red
ok   Trainee title is lilac
ok   Cashier title and its bar are teal
ok   results: Cashier title is teal
ok   timeout: one heart lost, the customer and its bubble are still there after 0.7 s
ok   timeout: the customer is leaving at 1.55 s
ok   no page errors 
# phone 375x812 touch
ok   right answer: the whole order turns green (#2f8f4e)
ok   right answer: sold item hidden on the tray, no "Tap items", Give stays bright
ok   wooden edges: tray 3 px, shelf 8 px
ok   Clear keeps the customer and disables Give
ok   still customer 4 after Clear
ok   score 45 after four orders
ok   mistake: two hearts left
ok   mistake: score unchanged
ok   mistake: tray empty, Give disabled
ok   mistake: no shake (the reference shakes only on sales from combo 5)
ok   last heart: results shown
ok   results: 4 customers served
ok   results: one missed order
ok   Open again: score 0, three hearts
ok   Open again: same daily language
ok   two fast taps put two items on the tray
ok   each add drops every tray item in again
ok   bubble parts do not animate, only the bubble
ok   double Give serves once
ok   sound off during play
ok   reload: best result kept (Korean)
ok   reload: sound setting kept
ok   JSON step 5: 2 hearts, 45 points, Give off, a quantity in red
ok   Trainee title is lilac
ok   Cashier title and its bar are teal
ok   results: Cashier title is teal
ok   timeout: one heart lost, the customer and its bubble are still there after 0.7 s
ok   timeout: the customer is leaving at 1.55 s
ok   no page errors 
all checks passed
```
