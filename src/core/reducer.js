import { MAX_TRAY, TIMING } from './config.js'
import { makeOrder } from './orders.js'
import { stream } from './rng.js'
import { orderPoints } from './score.js'
import { createRun, giveEnabled } from './state.js'
import { partKeys } from '../language/translate.js'
import { feedback, matches } from './validate.js'

// update(state, action) -> { state, events }. Pure: the old state is never changed.
// Every action carries the clock time `t` (ms); due transitions run first, so a
// late press can never beat a transition that should already have happened.
export function update(state, action) {
  const s = structuredClone(state)
  const events = []
  const emit = (type, t, data = {}) => events.push({ type, t, ...data })
  const t = action.t ?? s.t
  advance(s, t, emit)
  s.t = Math.max(s.t, t)
  const run = s.run

  switch (action.type) {
    case 'tick':
      break

    case 'start':
      s.run = createRun(action)
      s.screen = 'shop'
      emit('runStart', t, { mode: action.mode, seed: s.run.seed })
      nextCustomer(s.run, t, emit)
      break

    case 'add':
      if (run?.phase !== 'waiting' || !run.shelf.includes(action.item)) break
      if (run.tray.length >= MAX_TRAY) { emit('trayFull', t); break }
      run.tray.push(action.item)
      emit('added', t, { item: action.item })
      break

    case 'clear':
      if (run?.phase !== 'waiting' || run.tray.length === 0) break
      run.tray = []
      emit('cleared', t)
      break

    case 'give': {
      if (!giveEnabled(s)) break
      const tray = run.tray
      run.tray = []
      if (matches(run.order, tray)) succeed(s, tray, t, emit)
      else fail(s, tray, t, emit)
      break
    }

    default:
      throw new Error(`unknown action ${action.type}`)
  }
  return { state: s, events }
}

// Runs every timed transition that is due at time `t`.
function advance(s, t, emit) {
  while (s.run && s.run.at !== null && s.run.at <= t) {
    const run = s.run
    const at = run.at
    run.at = null
    if (run.phase === 'entering') {
      run.phase = 'waiting'
      emit('orderShown', at, { order: run.order })
    } else if (run.phase === 'served') {
      run.phase = 'leaving'
      run.at = run.leftAt
      emit('customerLeave', at)
    } else if (run.phase === 'leaving') {
      nextCustomer(run, at, emit)
    } else if (run.phase === 'closing') {
      finish(s, at, emit)
    }
  }
}

function nextCustomer(run, t, emit) {
  run.customer += 1
  const r = stream(run.rng.orders)
  run.order = makeOrder(run.customer, run.shelf, r)
  run.rng.orders = r.state
  run.tray = []
  run.feedback = null
  run.retried = false
  run.phase = 'entering'
  run.at = t + TIMING.bubble
  emit('customerEnter', t, { customer: run.customer })
}

function succeed(s, tray, t, emit) {
  const run = s.run
  run.combo += 1
  const points = orderPoints({ kinds: run.order.length, combo: run.combo })
  run.score += points
  run.earned += points
  run.served += 1
  run.feedback = null
  run.history.push(run.retried ? 'retry' : 'first')
  for (const g of run.order) for (const k of partKeys(g.item)) if (!run.known.includes(k)) run.known.push(k)
  run.phase = 'served'
  run.at = t + TIMING.leave
  run.leftAt = t + TIMING.next
  emit('served', t, { points, combo: run.combo, tray, served: run.served })
}

function fail(s, tray, t, emit) {
  const run = s.run
  run.lives -= 1
  run.combo = 0
  run.feedback = feedback(run.order, tray)
  if (!run.retried) run.missed.push({ customer: run.customer, order: structuredClone(run.order) })
  run.retried = true
  if (run.lives > 0) {
    emit('mistake', t, { tray, feedback: run.feedback, lives: run.lives })
    return
  }
  run.history.push('lost')
  run.phase = 'closing'
  run.at = t + TIMING.closing
  emit('gameOver', t, { tray, feedback: run.feedback })
}

function finish(s, t, emit) {
  const run = s.run
  const previousBest = s.profile.best || 0
  const newBest = run.served > previousBest
  s.profile = { ...s.profile, best: Math.max(previousBest, run.served) }
  run.results = {
    served: run.served,
    earned: run.earned,
    best: s.profile.best,
    newBest,
    missingForBest: newBest ? 0 : previousBest - run.served,
    history: run.history.slice(),
    missed: structuredClone(run.missed),
  }
  run.phase = 'over'
  s.screen = 'results'
  emit('results', t, { results: run.results })
  emit('profileChanged', t, { profile: s.profile })
}
