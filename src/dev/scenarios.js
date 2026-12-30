// Test scenarios: put a run into an exact state without changing normal play.
// Loaded only by tests and by `?scenario=<name>` in the address.
import { titleIndex } from '../core/progress.js'
import { update } from '../core/reducer.js'

// The reference's daily language of 2026-12-30, the one in
// verification/out/*/reference (docs/FIX_LIST.md 24): category left, number word
// after, dashes beside, "one" written with one mark, curved hand, spiral, wave.
// Drinks use the bowl, food the double line; gem and plant never show in the
// captured moments, so their signs are placeholders.
export const REFERENCE_LANGUAGE = {
  seed: 0,
  kind: 'daily',
  hand: 'curved',
  joiner: 'wave',
  categoryPlace: 'left',
  categorySign: { drink: 'bowl', food: 'double', gem: 'bracket', plant: 'peak' },
  quantity: { method: 'marks', sign: 'spiral', numberPlace: 'after', markPlace: 'beside', markStyle: 'dash', oneSilent: false },
  categoryOrder: ['drink', 'food', 'gem', 'plant'],
  itemOrder: ['bottle', 'flask', 'cocktail', 'carrot', 'apple', 'star', 'pearl', 'amethyst', 'aquamarine', 'sunflower', 'cactus', 'bamboo'],
}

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
  // one sale before Cashier: checks the title colours (bar and results)
  cashier: {
    seed: 15,
    shelf: ['carrot', 'apple'],
    customer: 8, lives: 3, combo: 0, score: 70,
    order: { carrot: 1 },
    tray: ['carrot'],
  },
  // The reference language for side-by-side captures. A recorded script
  // (window.__referenceScript, set by verification/capture.mjs) can also fix the
  // item order, and per customer the order, score, combo and look.
  reference: { script: true },
  // a short patience bar, to watch a timeout without waiting 20 s
  timeout: {
    seed: 15,
    shelf: ['carrot', 'apple'],
    customer: 6, lives: 3, combo: 0, score: 50,
    order: { carrot: 1 },
    tray: [],
    patienceMs: 1500,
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
  run.title = titleIndex(run.served)
  run.history = Array(run.served).fill('first')
  run.patience = before.patienceMs ? { total: before.patienceMs, deadline: t + before.patienceMs } : null
  run.phase = 'waiting'
  run.at = null
  return s
}

// The language a scripted scenario starts with.
export function scriptLanguage(script = {}) {
  return { ...REFERENCE_LANGUAGE, itemOrder: script.itemOrder ?? REFERENCE_LANGUAGE.itemOrder }
}

// After each update: when a scripted customer arrives, give it the recorded
// order, score, combo and look. Returns the state unchanged otherwise.
export function applyScript(state, events, script) {
  let s = state
  for (const e of events) {
    const c = script?.customers?.[e.customer]
    if (e.type !== 'customerEnter' || !c || !s.run) continue
    s = structuredClone(s)
    const run = s.run
    if (c.order) {
      run.order = c.order.map((g) => ({ ...g }))
      for (const g of c.order) if (!run.shelf.includes(g.item)) run.shelf.push(g.item)
    }
    if (c.score != null) { run.earned += c.score - run.score; run.score = c.score }
    if (c.combo != null) run.combo = c.combo
    if (c.look) run.look = c.look
  }
  return s
}
