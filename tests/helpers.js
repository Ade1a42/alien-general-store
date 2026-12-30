import { TIMING } from '../src/core/config.js'
import { update } from '../src/core/reducer.js'
import { initialState } from '../src/core/state.js'

// Daily seed 15: the language starts with carrot then apple, the brief's control run (docs/TEST.md 2).
export const CONTROL_SEED = 15

// Drives the pure core with a fake clock and keeps every event.
export function play({ seed = CONTROL_SEED, mode = 'daily', state } = {}) {
  let t = 0
  let s = state ?? initialState()
  const events = []
  const send = (action) => {
    const out = update(s, { t, ...action })
    s = out.state
    events.push(...out.events)
    return out.events
  }
  const p = {
    get state() { return s },
    get run() { return s.run },
    events,
    send,
    wait(ms) { t += ms; send({ type: 'tick' }) },
    start() { send({ type: 'start', mode, seed }); p.wait(TIMING.bubble) },
    add(item, times = 1) { for (let i = 0; i < times; i++) send({ type: 'add', item }) },
    clear: () => send({ type: 'clear' }),
    give: () => send({ type: 'give' }),
    nextCustomer() { p.wait(TIMING.next + TIMING.bubble) },
    toResults() { p.wait(TIMING.closing) },
  }
  if (!state) p.start()
  return p
}

// Order as { item: qty } for short assertions.
export const asObject = (order) => Object.fromEntries(order.map((g) => [g.item, g.qty]))
