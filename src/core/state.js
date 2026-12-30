import { LIVES } from './config.js'
import { split } from './rng.js'
import { createLanguage } from '../language/create.js'
import { partKeys } from '../language/translate.js'

// What survives between runs (saved by src/adapters/storage.js in stage 4).
export function createProfile() {
  return { best: 0, bestTitle: 0, languages: {}, uiLang: 'en', sound: true }
}

export function initialState(profile = createProfile()) {
  return { t: 0, screen: 'start', profile, run: null }
}

// `languageId` names the language for records: 'daily' or '#<number>'.
// `language` is for test scenarios only: it replaces the generated language.
export function createRun({ mode, seed, quantity, languageId, language: given }) {
  const language = given ?? createLanguage(seed, { kind: mode === 'daily' ? 'daily' : 'new', quantity })
  const clue = language.itemOrder[0]
  return {
    mode, // 'daily' | 'new'
    seed: seed >>> 0,
    languageId: languageId ?? (mode === 'daily' ? 'daily' : `#${seed}`),
    language,
    shelf: language.itemOrder.slice(0, 2), // A and B: the first two items of the language
    newItems: [], // the last unlocked items (gold outline)
    clues: [clue], // one board clue per unlocked category: its first item
    known: partKeys(clue), // parts shown teal; the rest of a word is dark until served
    rng: { orders: split(seed, 'orders') },
    customer: 0, // arrivals so far (the one at the counter)
    served: 0, // successes and passes: drives shelf and title
    title: 0,
    lives: LIVES,
    combo: 0,
    score: 0, // spendable at the merchant
    earned: 0, // gross points, shown on the results
    // entering | waiting | served | timeout | passed | leaving | merchant | closing | over
    phase: 'entering',
    at: null, // time of the next automatic transition
    leftAt: null, // when a departing customer is gone and the next one comes
    patience: null, // { total, deadline } in ms, from customer 6
    order: [],
    tray: [],
    feedback: null,
    retried: false,
    magnified: false, // the Magnifier is showing this order as pictures
    bought: { magnifier: 0, hourglass: 0, pass: 0, potion: 0 },
    owned: { magnifier: 0, hourglass: 0, pass: 0 },
    history: [], // per customer: 'first' | 'vip' (VIP, first try) | 'retry' | 'lost'
    missed: [], // customers failed at least once: { customer, order }
    results: null,
  }
}

export const giveEnabled = (state) =>
  state.run?.phase === 'waiting' && state.run.tray.length > 0

// Share of the patience bar still full (1 = full), or null without a bar.
export function patienceLeft(run, t) {
  if (!run?.patience) return null
  return Math.max(0, Math.min(1, (run.patience.deadline - t) / run.patience.total))
}
