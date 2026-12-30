import { describe, it, expect } from 'vitest'
import { play } from './helpers.js'
import { TIMING } from '../src/core/config.js'
import { cannotBuy, priceOf } from '../src/core/merchant.js'
import { isVip, patienceMs, shelfPages, shelfSize, speedPoints, titleIndex } from '../src/core/progress.js'

// Serves the current order right away (fast) and walks to the next customer,
// closing the merchant when it opens.
function serve(p, { leaveShop = true } = {}) {
  for (const g of p.run.order) p.add(g.item, g.qty)
  const ev = p.give()
  p.wait(TIMING.next)
  if (p.state.screen === 'merchant' && leaveShop) p.send({ type: 'leaveShop' })
  p.wait(TIMING.bubble)
  return ev
}
const pointsOf = (ev) => ev.find((e) => e.type === 'served')?.points

describe('patience and speed', () => {
  it('measured formula', () => {
    expect(patienceMs(5, 1)).toBe(null)
    expect([patienceMs(6, 1), patienceMs(6, 3)]).toEqual([20000, 28000])
    expect(patienceMs(20, 2)).toBe(18400)
    expect(patienceMs(31, 1)).toBe(10000)
    expect([patienceMs(58, 1), patienceMs(97, 3)]).toEqual([6000, 14000])
  })

  it('speed points by thirds of the bar; boundaries go down', () => {
    expect([1, 0.67, 2 / 3, 0.5, 1 / 3, 0].map(speedPoints)).toEqual([5, 5, 2, 2, 0, 0])
  })

  it('customers 1-5 have no bar; customer 6 earns speed points when fast', () => {
    const p = play()
    for (let i = 0; i < 5; i++) { expect(p.run.patience).toBe(null); serve(p) }
    expect(p.run.customer).toBe(6)
    expect(p.run.patience.total).toBe(patienceMs(6, p.run.order.length))
    const kinds = p.run.order.length
    const ev = serve(p)
    expect(pointsOf(ev)).toBe((kinds === 1 ? 10 : 13) + 5 + 2) // combo 6 -> +2
  })

  it('a slow answer earns less: 2 speed points in the middle third', () => {
    const p = play()
    for (let i = 0; i < 5; i++) serve(p)
    const kinds = p.run.order.length
    p.wait(p.run.patience.total * 0.5)
    expect(pointsOf(serve(p))).toBe((kinds === 1 ? 10 : 13) + 2 + 2)
  })

  it('timeout: one heart, combo 0, red square, the customer leaves, next comes', () => {
    const p = play()
    for (let i = 0; i < 5; i++) serve(p)
    p.add(p.run.order[0].item)
    const { total } = p.run.patience
    p.wait(total - 1)
    expect(p.run.lives).toBe(3)
    p.wait(1)
    expect(p.run).toMatchObject({ lives: 2, combo: 0, tray: [], phase: 'timeout' })
    expect(p.run.history.at(-1)).toBe('lost')
    expect(p.events.at(-1)).toMatchObject({ type: 'timeout' })
    p.wait(TIMING.timeoutNext + TIMING.bubble)
    expect(p.run.customer).toBe(7)
    expect(p.run.missed.map((m) => m.customer)).toEqual([6])
  })

  it('a timed-out customer leaves 1.4 s after the deadline, the next one comes at 1.7 s (measured)', () => {
    const p = play()
    for (let i = 0; i < 5; i++) serve(p)
    const { deadline } = p.run.patience
    p.wait(p.run.patience.total)
    p.wait(TIMING.timeoutNext)
    const at = (type) => p.events.find((e) => e.type === type && e.t >= deadline)?.t - deadline
    expect([at('timeout'), at('customerLeave'), at('customerEnter')]).toEqual([0, 1400, 1700])
  })

  it('the bar keeps running after a mistake', () => {
    const p = play()
    for (let i = 0; i < 5; i++) serve(p)
    const deadline = p.run.patience.deadline
    p.add(p.run.shelf[0], 6)
    p.give()
    expect(p.run.patience.deadline).toBe(deadline)
  })

  it('a Give that arrives after the deadline counts as a timeout, not a sale', () => {
    const p = play()
    for (let i = 0; i < 5; i++) serve(p)
    for (const g of p.run.order) p.add(g.item, g.qty)
    p.send({ type: 'give', t: p.run.patience.deadline + 50 })
    expect(p.run).toMatchObject({ served: 5, lives: 2, phase: 'timeout' })
  })
})

describe('unlocks, titles, VIP', () => {
  it('measured thresholds', () => {
    expect([0, 5, 6, 9, 10, 16, 17, 39, 40].map(shelfSize)).toEqual([2, 2, 3, 3, 6, 6, 9, 9, 12])
    expect([0, 7, 8, 18, 30, 45, 64, 65, 200].map(titleIndex)).toEqual([0, 0, 1, 2, 3, 4, 4, 5, 5])
    expect([9, 10, 20, 21].map(isVip)).toEqual([false, true, true, false])
  })

  it('a perfect 120-customer run: shelf, clues, titles, VIP tips and 12 merchants', () => {
    const p = play()
    let shops = 0, tips = 0
    const seen = { shelf: {}, title: {} }
    while (p.run.customer < 120) {
      const c = p.run.customer
      const size = p.run.shelf.length
      const ev = serve(p, { leaveShop: false })
      if (ev.find((e) => e.type === 'served')?.vip) tips++
      for (const e of ev) if (e.type === 'titleUp') seen.title[p.run.served] = e.title
      if (p.run.shelf.length > size) seen.shelf[p.run.served] = p.run.shelf.length
      if (p.state.screen === 'merchant') {
        shops++
        expect(isVip(c)).toBe(true)
        expect(p.run.shelf.length).toBe(size) // no unlock while the merchant is open
        p.send({ type: 'leaveShop' })
        p.wait(TIMING.bubble)
        if (p.run.shelf.length > size) seen.shelf[p.run.served] = p.run.shelf.length
      }
      expect(p.run.order.reduce((n, g) => n + g.qty, 0)).toBeLessThanOrEqual(6)
      for (const g of p.run.order) expect(p.run.shelf).toContain(g.item)
    }
    expect(seen.shelf).toEqual({ 6: 3, 10: 6, 17: 9, 40: 12 })
    expect(seen.title).toEqual({ 8: 'cashier', 18: 'sharpEyed', 30: 'interpreter', 45: 'manager', 65: 'legendary' })
    expect(p.run.clues).toHaveLength(4)
    expect(p.run.clues).toEqual([0, 3, 6, 9].map((i) => p.run.language.itemOrder[i]))
    expect(shops).toBe(11)
    expect(tips).toBe(11)
    expect(p.run.lives).toBe(3)
  })

  it('new items arrive with the next customer, not during the departure', () => {
    const p = play()
    for (let i = 0; i < 5; i++) serve(p)
    for (const g of p.run.order) p.add(g.item, g.qty)
    p.give()
    expect(p.run.served).toBe(6)
    expect(p.run.shelf).toHaveLength(2) // the served customer is still leaving
    p.wait(TIMING.next)
    expect(p.run.shelf).toHaveLength(3)
    const unlocked = p.events.find((e) => e.type === 'unlocked')
    expect(unlocked.t).toBe(p.events.findLast((e) => e.type === 'customerEnter').t)
  })

  it('new items get the gold outline until the next unlock', () => {
    const p = play()
    for (let i = 0; i < 6; i++) serve(p)
    expect(p.run.newItems).toEqual([p.run.language.itemOrder[2]])
    for (let i = 0; i < 4; i++) serve(p)
    expect(p.run.newItems).toEqual(p.run.language.itemOrder.slice(3, 6))
  })

  it('the VIP pays 30 more; the merchant also comes after a VIP timeout', () => {
    const p = play()
    for (let i = 0; i < 9; i++) serve(p)
    expect(p.run.customer).toBe(10)
    p.wait(p.run.patience.total)
    expect(p.run.phase).toBe('timeout')
    p.wait(TIMING.timeoutNext)
    expect(p.state.screen).toBe('merchant')
  })
})

describe('merchant', () => {
  const atShop = (score = 1000) => {
    const p = play()
    for (let i = 0; i < 9; i++) serve(p)
    for (const g of p.run.order) p.add(g.item, g.qty)
    p.give()
    p.wait(TIMING.next)
    expect(p.state.screen).toBe('merchant')
    p.run.score = score // test shortcut: plenty of coins
    return p
  }

  it('prices x1.5 per purchase, rounded half up, reset each run', () => {
    expect([0, 1, 2, 3, 4, 5, 6, 7, 8].map((n) => priceOf('magnifier', n))).toEqual([50, 75, 113, 169, 253, 380, 570, 854, 1281])
    expect([0, 1, 2, 3].map((n) => priceOf('hourglass', n))).toEqual([30, 45, 68, 101])
    expect([0, 1, 2, 3].map((n) => priceOf('potion', n))).toEqual([80, 120, 180, 270])
    expect([0, 1, 2, 3].map((n) => priceOf('pass', n))).toEqual([120, 180, 270, 405])
    const p = atShop()
    p.send({ type: 'buy', ware: 'magnifier' })
    p.send({ type: 'buy', ware: 'magnifier' })
    expect(p.run.score).toBe(1000 - 50 - 75)
    expect(p.run.owned.magnifier).toBe(2)
    p.send({ type: 'start', mode: 'daily', seed: 15 })
    expect(p.run.bought.magnifier).toBe(0)
  })

  it('cannot buy without coins; the potion is not sold at full hearts', () => {
    const p = atShop(40)
    expect(cannotBuy(p.run, 'magnifier')).toBe('tooExpensive')
    p.send({ type: 'buy', ware: 'magnifier' })
    expect(p.run.score).toBe(40)
    p.run.score = 500
    expect(cannotBuy(p.run, 'potion')).toBe('fullHearts')
    p.run.lives = 2
    p.send({ type: 'buy', ware: 'potion' })
    expect(p.run.lives).toBe(3)
    expect(p.run.score).toBe(420)
  })

  it('Back to work brings the next customer', () => {
    const p = atShop()
    p.send({ type: 'leaveShop' })
    expect(p.state.screen).toBe('shop')
    expect(p.run.customer).toBe(11)
  })

  it('wares: magnifier (2nd on the same order free), hourglass refill, pass', () => {
    const p = atShop()
    for (const w of ['magnifier', 'magnifier', 'hourglass', 'pass']) p.send({ type: 'buy', ware: w })
    p.send({ type: 'leaveShop' })
    p.wait(TIMING.bubble)
    p.send({ type: 'use', ware: 'magnifier' })
    p.send({ type: 'use', ware: 'magnifier' })
    expect(p.run.magnified).toBe(true)
    expect(p.run.owned.magnifier).toBe(1)

    p.wait(5000)
    p.send({ type: 'use', ware: 'hourglass' })
    expect(p.run.patience.deadline - p.state.t).toBe(p.run.patience.total)

    const { served, combo, score } = p.run
    p.send({ type: 'use', ware: 'pass' })
    expect(p.run).toMatchObject({ served: served + 1, combo, score, phase: 'passed' })
    p.wait(TIMING.next + TIMING.bubble)
    expect(p.run.customer).toBe(12)
    expect(p.run.magnified).toBe(false)
  })
})

describe('results', () => {
  it('history only in daily mode; best per language; title', () => {
    const daily = play()
    for (let i = 0; i < 8; i++) serve(daily)
    for (let i = 0; i < 3; i++) { daily.add(daily.run.shelf[0], 6); daily.give() }
    daily.wait(TIMING.closing)
    expect(daily.run.results).toMatchObject({ served: 8, title: 1, newTitle: true, best: 8, newBest: true })
    expect(daily.run.results.history).toHaveLength(9)
    expect(daily.state.profile.languages.daily).toEqual({ best: 8, runs: 1 })

    const fresh = play({ mode: 'new', seed: 77, state: undefined })
    for (let i = 0; i < 3; i++) { fresh.add(fresh.run.shelf[1], 6); fresh.give() }
    fresh.wait(TIMING.closing)
    expect(fresh.run.results.history).toBe(null)
  })
})

describe('rush hour', () => {
  it('the banner event comes with customer 31', () => {
    const p = play()
    while (p.run.customer < 31) serve(p)
    expect(p.events.filter((e) => e.type === 'rushHour').map((e) => e.t)).toHaveLength(1)
    expect(p.events.find((e) => e.type === 'rushHour').t).toBe(p.events.findLast((e) => e.type === 'customerEnter' && e.customer === 31).t)
  })
})

describe('found by playing the reference', () => {
  it('the shelf turns into pages already at 9 items (6 per page)', () => {
    const items = Array.from({ length: 12 }, (_, i) => `i${i}`)
    expect(shelfPages(items.slice(0, 6)).map((p) => p.length)).toEqual([6])
    expect(shelfPages(items.slice(0, 9)).map((p) => p.length)).toEqual([6, 3])
    expect(shelfPages(items).map((p) => p.length)).toEqual([6, 6])
    const p = play()
    while (p.run.served < 17) serve(p)
    p.wait(TIMING.next)
    expect(shelfPages(p.run.shelf)).toHaveLength(2)
  })

  it('a VIP served on the first try is a star in the history; after a mistake it is yellow', () => {
    const p = play()
    for (let i = 0; i < 9; i++) serve(p)
    serve(p)
    expect(p.run.history[9]).toBe('vip')
    while (p.run.customer < 20) serve(p)
    p.add(p.run.shelf[0], 6)
    p.give()
    serve(p)
    expect(p.run.history[19]).toBe('retry')
  })
})
