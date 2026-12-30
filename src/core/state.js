import { LIVES } from './config.js'
import { split } from './rng.js'
import { createLanguage } from '../language/create.js'
import { partKeys } from '../language/translate.js'

export function initialState(profile = { best: 0 }) {
  return { t: 0, screen: 'start', profile, run: null }
}

// `languageId` names the language for records: 'daily' or '#<number>'.
export function createRun({ mode, seed, quantity, languageId }) {
  const language = createLanguage(seed, { kind: mode === 'daily' ? 'daily' : 'new', quantity })
  const clue = language.itemOrder[0]
  return {
    mode, // 'daily' | 'new'
    seed: seed >>> 0,
    languageId: languageId ?? (mode === 'daily' ? 'daily' : `#${seed}`),
    language,
    shelf: language.itemOrder.slice(0, 2), // A and B: the first two items of the language
    clues: [clue], // one board clue per unlocked category: its first item
    known: partKeys(clue), // parts shown teal; the rest of a word is dark until served
    rng: { orders: split(seed, 'orders') },
    customer: 0, // arrivals so far (the one at the counter)
    served: 0,
    lives: LIVES,
    combo: 0,
    score: 0, // spendable (merchant comes in stage 3)
    earned: 0, // gross points, shown on the results
    phase: 'entering', // entering | waiting | served | leaving | closing | over
    at: null, // time of the next automatic transition
    leftAt: null, // when a served customer is gone and the next one comes
    order: [],
    tray: [],
    feedback: null,
    retried: false,
    history: [], // per customer: 'first' | 'retry' | 'lost'
    missed: [], // customers failed at least once: { customer, order }
    results: null,
  }
}

export const giveEnabled = (state) =>
  state.run?.phase === 'waiting' && state.run.tray.length > 0
