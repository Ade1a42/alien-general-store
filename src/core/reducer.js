import { LIVES, MAX_TRAY, RUSH_HOUR_AT, TIMING, TITLES } from './config.js'
import { cannotBuy, priceOf } from './merchant.js'
import { makeOrder } from './orders.js'
import { isVip, patienceMs, shelfSize, speedPoints, titleIndex } from './progress.js'
import { stream } from './rng.js'
import { orderPoints } from './score.js'
import { createRun, giveEnabled, patienceLeft } from './state.js'
import { feedback, matches } from './validate.js'
import { partKeys } from '../language/translate.js'

// update(state, action) -> { state, events }. Pure: the old state is never changed.
// Every action carries the clock time `t` (ms); due transitions run first, so a
// late press can never beat a deadline that has already passed.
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

    case 'buy': {
      if (run?.phase !== 'merchant' || cannotBuy(run, action.ware)) break
      const price = priceOf(action.ware, run.bought[action.ware])
      run.score -= price
      run.bought[action.ware] += 1
      if (action.ware === 'potion') run.lives = Math.min(LIVES, run.lives + 1)
      else run.owned[action.ware] += 1
      emit('bought', t, { ware: action.ware, price })
      break
    }

    case 'leaveShop':
      if (run?.phase !== 'merchant') break
      s.screen = 'shop'
      emit('shopClosed', t)
      nextCustomer(run, t, emit)
      break

    case 'use':
      if (run?.phase !== 'waiting') break
      useWare(s, action.ware, t, emit)
      break

    // Interface language. On the results screen it goes back to the start screen
    // (the reference does this; the results are gone).
    case 'setLang':
      if (s.profile.uiLang === action.lang) break
      s.profile = { ...s.profile, uiLang: action.lang }
      if (s.screen === 'results' || s.screen === 'share') s.screen = 'start'
      emit('profileChanged', t, { profile: s.profile })
      break

    // Sound only changes volume; the game itself is not affected.
    case 'setSound':
      s.profile = { ...s.profile, sound: action.on }
      emit('sound', t, { on: action.on })
      emit('profileChanged', t, { profile: s.profile })
      break

    case 'share':
      if (s.screen === 'results') s.screen = 'share'
      break

    case 'back':
      if (s.screen === 'share') s.screen = 'results'
      break

    default:
      throw new Error(`unknown action ${action.type}`)
  }
  return { state: s, events }
}

// Runs every timed transition that is due at time `t`, in time order.
function advance(s, t, emit) {
  for (;;) {
    const run = s.run
    if (!run) return
    const deadline = run.phase === 'waiting' && run.patience ? run.patience.deadline : Infinity
    const at = run.at ?? Infinity
    const due = Math.min(at, deadline)
    if (due > t) return
    if (deadline <= at) { timeout(s, deadline, emit); continue }
    run.at = null
    if (run.phase === 'entering') {
      run.phase = 'waiting'
      const total = patienceMs(run.customer, run.order.length)
      run.patience = total ? { total, deadline: at + total } : null
      emit('orderShown', at, { order: run.order, patience: total })
    } else if (['served', 'timeout', 'passed'].includes(run.phase)) {
      run.phase = 'leaving'
      run.at = run.leftAt
      emit('customerLeave', at)
    } else if (run.phase === 'leaving') {
      if (isVip(run.customer)) openShop(s, at, emit)
      else nextCustomer(run, at, emit)
    } else if (run.phase === 'closing') {
      finish(s, at, emit)
    }
  }
}

function nextCustomer(run, t, emit) {
  unlockItems(run, t, emit)
  run.customer += 1
  const r = stream(run.rng.orders)
  run.order = makeOrder(run.customer, run.shelf, r)
  run.rng.orders = r.state
  run.tray = []
  run.feedback = null
  run.retried = false
  run.magnified = false
  run.patience = null
  run.phase = 'entering'
  run.at = t + TIMING.bubble
  emit('customerEnter', t, { customer: run.customer, vip: isVip(run.customer) })
  if (run.customer === RUSH_HOUR_AT) emit('rushHour', t)
}

// The customer leaves after a success, timeout or pass; the next one (or the
// merchant after every 10th customer) follows on the measured schedule.
function depart(run, phase, t) {
  const late = phase === 'timeout'
  run.phase = phase
  run.at = t + (late ? TIMING.timeoutLeave : TIMING.leave)
  run.leftAt = t + (late ? TIMING.timeoutNext : TIMING.next)
}

function openShop(s, t, emit) {
  s.run.phase = 'merchant'
  s.screen = 'merchant'
  emit('shopOpened', t)
}

function succeed(s, tray, t, emit) {
  const run = s.run
  run.combo += 1
  const left = patienceLeft(run, t)
  const points = orderPoints({
    kinds: run.order.length,
    combo: run.combo,
    speed: left === null ? 0 : speedPoints(left),
    vip: isVip(run.customer),
  })
  run.score += points
  run.earned += points
  run.history.push(run.retried ? 'retry' : isVip(run.customer) ? 'vip' : 'first')
  learn(run)
  depart(run, 'served', t)
  emit('served', t, { points, combo: run.combo, tray, vip: isVip(run.customer) })
  countServed(run, t, emit)
}

function fail(s, tray, t, emit) {
  const run = s.run
  run.lives -= 1
  run.combo = 0
  run.feedback = feedback(run.order, tray)
  markMissed(run)
  run.retried = true
  if (run.lives > 0) {
    emit('mistake', t, { tray, feedback: run.feedback, lives: run.lives })
    return
  }
  run.history.push('lost')
  close(run, t)
  emit('gameOver', t, { tray, feedback: run.feedback, cause: 'mistake' })
}

function timeout(s, t, emit) {
  const run = s.run
  run.lives -= 1
  run.combo = 0
  run.tray = []
  run.patience = null
  markMissed(run)
  run.history.push('lost')
  if (run.lives > 0) {
    depart(run, 'timeout', t)
    emit('timeout', t, { lives: run.lives })
    return
  }
  close(run, t)
  emit('gameOver', t, { cause: 'timeout' })
}

function useWare(s, ware, t, emit) {
  const run = s.run
  if (ware === 'magnifier') {
    if (run.magnified) return // a second Magnifier on the same order is not used up
    if (!run.owned.magnifier) return
    run.owned.magnifier -= 1
    run.magnified = true
  } else if (ware === 'hourglass') {
    if (!run.owned.hourglass || !run.patience) return
    run.owned.hourglass -= 1
    run.patience.deadline = t + run.patience.total
  } else if (ware === 'pass') {
    if (!run.owned.pass) return
    run.owned.pass -= 1
    run.tray = []
    run.history.push(run.retried ? 'retry' : 'first')
    learn(run)
    depart(run, 'passed', t)
    emit('used', t, { ware })
    countServed(run, t, emit)
    return
  } else return
  emit('used', t, { ware })
}

// Served customers (and passes) drive unlocks and titles. A title changes at
// once; new shelf items arrive with the next customer, like the reference
// (so a timeout before the next success delays the unlock).
function countServed(run, t, emit) {
  run.served += 1
  const title = titleIndex(run.served)
  if (title > run.title) {
    run.title = title
    emit('titleUp', t, { title: TITLES[title].id })
  }
}

function unlockItems(run, t, emit) {
  const size = shelfSize(run.served)
  if (size <= run.shelf.length) return
  const order = run.language.itemOrder
  const added = order.slice(run.shelf.length, size)
  run.shelf = order.slice(0, size)
  run.newItems = added
  // the board gets the first item of every newly unlocked category
  for (const item of added) {
    const first = order[Math.floor(order.indexOf(item) / 3) * 3]
    if (!run.clues.includes(first)) run.clues.push(first)
  }
  emit('unlocked', t, { items: added })
}

function learn(run) {
  for (const g of run.order) for (const k of partKeys(g.item)) if (!run.known.includes(k)) run.known.push(k)
}

function markMissed(run) {
  if (!run.retried && !run.missed.some((m) => m.customer === run.customer)) {
    run.missed.push({ customer: run.customer, order: structuredClone(run.order) })
  }
}

function close(run, t) {
  run.tray = []
  run.patience = null
  run.phase = 'closing'
  run.at = t + TIMING.closing
}

function finish(s, t, emit) {
  const run = s.run
  const p = structuredClone(s.profile)
  const lang = p.languages[run.languageId] ?? { best: 0, runs: 0 }
  const newBest = run.served > lang.best
  const newTitle = run.title > p.bestTitle
  run.results = {
    served: run.served,
    earned: run.earned,
    title: run.title,
    newTitle,
    best: Math.max(lang.best, run.served),
    previousBest: lang.best,
    newBest, // "New best!" is only shown when an earlier record was beaten (previousBest > 0)
    missingForBest: newBest ? 0 : lang.best - run.served,
    mode: run.mode,
    languageId: run.languageId,
    history: run.mode === 'daily' ? run.history.slice() : null,
    missed: structuredClone(run.missed),
  }
  p.languages[run.languageId] = { best: Math.max(lang.best, run.served), runs: lang.runs + 1 }
  p.best = Math.max(p.best, run.served)
  p.bestTitle = Math.max(p.bestTitle, run.title)
  s.profile = p
  run.phase = 'over'
  s.screen = 'results'
  emit('results', t, { results: run.results })
  emit('profileChanged', t, { profile: p })
}
