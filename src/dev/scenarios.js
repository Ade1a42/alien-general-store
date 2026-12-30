// Test scenarios: put a run into an exact state without changing normal play.
// Loaded only by tests and by `?scenario=<name>` in the address.
import { update } from '../core/reducer.js'

// The brief's JSON example, step 5 (docs/TEST.md section 2). `order` keeps the
// written order of the words: two apples first, as customer 5 says it.
export const SCENARIOS = {
  step5: {
    seed: 0,
    shelf: ['carrot', 'apple'],
    customer: 5, lives: 3, combo: 4, score: 45,
    order: { apple: 2, carrot: 1 },
    tray: ['apple', 'carrot'],
  },
}

export function applyScenario(state, before, t = 0) {
  const { state: started } = update(state, { type: 'start', mode: 'daily', seed: before.seed ?? 0, t })
  const s = structuredClone(started)
  const run = s.run
  run.shelf = before.shelf ?? [...new Set([...Object.keys(before.order), ...before.tray])]
  run.customer = before.customer
  run.served = before.served ?? before.customer - 1
  run.lives = before.lives
  run.combo = before.combo
  run.score = before.score
  run.earned = before.earned ?? before.score
  run.order = Object.entries(before.order).map(([item, qty]) => ({ item, qty }))
  run.tray = before.tray.slice()
  run.history = Array(run.served).fill('first')
  run.phase = 'waiting'
  run.at = null
  return s
}
