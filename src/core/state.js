import { LIVES } from './config.js'
import { CATEGORIES, SHAPES, itemOf } from './catalog.js'
import { split, stream } from './rng.js'

export function initialState(profile = { best: 0 }) {
  return { t: 0, screen: 'start', profile, run: null }
}

// The first two shelf items come from one category. (Stage 2: the language decides.)
export function startShelf(seed) {
  const r = stream(split(seed, 'shelf'))
  const category = r.pick(CATEGORIES)
  return r.shuffle(SHAPES).slice(0, 2).map((shape) => itemOf(category, shape))
}

export function createRun({ mode, seed }) {
  return {
    mode, // 'daily' | 'new'
    seed: seed >>> 0,
    shelf: startShelf(seed),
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
