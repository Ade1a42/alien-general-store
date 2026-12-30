import { describe, it, expect } from 'vitest'
import { play } from './helpers.js'
import { MAX_TRAY, TIMING } from '../src/core/config.js'
import { ITEMS } from '../src/core/catalog.js'
import { makeOrder } from '../src/core/orders.js'
import { update } from '../src/core/reducer.js'
import { stream } from '../src/core/rng.js'
import { orderPoints } from '../src/core/score.js'
import { initialState, startShelf } from '../src/core/state.js'
import { feedback, matches } from '../src/core/validate.js'

const order = (o) => Object.entries(o).map(([item, qty]) => ({ item, qty }))

describe('validate', () => {
  it('checks composition and counts, not press order', () => {
    expect(matches(order({ apple: 2, carrot: 1 }), ['carrot', 'apple', 'apple'])).toBe(true)
    expect(matches(order({ apple: 2, carrot: 1 }), ['apple', 'carrot'])).toBe(false)
    expect(matches(order({ apple: 1 }), ['apple', 'carrot'])).toBe(false)
  })

  it('colours parts like the reference', () => {
    // star for apple: food is shared (green), shape is not (red)
    expect(feedback(order({ apple: 1 }), ['star'])).toEqual([
      { item: 'apple', quantity: 'red', category: 'green', shape: 'red' },
    ])
    // cocktail + bottle wanted, 2 cocktails given (CAPTURE_NOTES U3)
    expect(feedback(order({ cocktail: 1, bottle: 1 }), ['cocktail', 'cocktail'])).toEqual([
      { item: 'cocktail', quantity: 'red', category: 'green', shape: 'green' },
      { item: 'bottle', quantity: 'red', category: 'green', shape: 'red' },
    ])
    // nothing shared at all
    expect(feedback(order({ pearl: 1 }), ['star'])).toEqual([
      { item: 'pearl', quantity: 'red', category: 'red', shape: 'red' },
    ])
  })
})

describe('score', () => {
  it('base 10 / 13, +1 per 3 combo up to 5, VIP tip 30', () => {
    expect([1, 2, 3].map((combo) => orderPoints({ kinds: 1, combo }))).toEqual([10, 10, 11])
    expect(orderPoints({ kinds: 2, combo: 4 })).toBe(14)
    expect(orderPoints({ kinds: 1, combo: 99 })).toBe(15)
    expect(orderPoints({ kinds: 2, combo: 10, speed: 5, vip: true })).toBe(51)
  })
})

describe('orders', () => {
  it('teach first: A, B, 2A, A+B, 2B+A', () => {
    const r = stream(1)
    expect([1, 2, 3, 4, 5].map((c) => makeOrder(c, ['x', 'y'], r))).toEqual([
      order({ x: 1 }), order({ y: 1 }), order({ x: 2 }), order({ x: 1, y: 1 }), [{ item: 'y', qty: 2 }, { item: 'x', qty: 1 }],
    ])
  })

  it('later orders: 1-3 of each, at most 6 pieces, distinct items from the shelf', () => {
    const r = stream(7)
    const shelf = Object.keys(ITEMS)
    for (let c = 6; c < 3000; c++) {
      const o = makeOrder(c, shelf, r)
      expect(o.reduce((n, g) => n + g.qty, 0)).toBeLessThanOrEqual(MAX_TRAY)
      expect(new Set(o.map((g) => g.item)).size).toBe(o.length)
      for (const g of o) expect([1, 2, 3]).toContain(g.qty)
      if (c > 40) expect(o.length).toBeGreaterThanOrEqual(2)
    }
  })

  it('never ask for more kinds than the shelf has', () => {
    const r = stream(3)
    for (let c = 6; c < 500; c++) expect(makeOrder(c, ['x', 'y'], r).length).toBeLessThanOrEqual(2)
  })

  it('the first two shelf items share a category', () => {
    for (let seed = 0; seed < 200; seed++) {
      const [a, b] = startShelf(seed)
      expect(a).not.toBe(b)
      expect(ITEMS[a].category).toBe(ITEMS[b].category)
    }
  })
})

describe('update', () => {
  it('never changes the state it was given', () => {
    const p = play()
    const before = structuredClone(p.state)
    update(p.state, { type: 'add', item: 'carrot', t: 999 })
    expect(p.state).toEqual(before)
  })

  it('the same seed gives the same run', () => {
    const a = play({ seed: 77 }), b = play({ seed: 77 })
    for (let i = 0; i < 12; i++) {
      expect(a.run.order).toEqual(b.run.order)
      for (const g of a.run.order) { a.add(g.item, g.qty); b.add(g.item, g.qty) }
      a.give(); b.give(); a.nextCustomer(); b.nextCustomer()
    }
  })

  it('a fast double Give serves once', () => {
    const p = play()
    p.add('carrot')
    p.give()
    p.give()
    expect(p.run.served).toBe(1)
    expect(p.events.filter((e) => e.type === 'served')).toHaveLength(1)
  })

  it('a fast double Give after a mistake costs one heart', () => {
    const p = play()
    p.add('apple')
    p.give()
    p.give()
    expect(p.run.lives).toBe(2)
  })

  it('a fast double press adds two items; the tray holds 6', () => {
    const p = play()
    p.add('carrot', 2)
    expect(p.run.tray).toEqual(['carrot', 'carrot'])
    p.add('carrot', 7)
    expect(p.run.tray).toHaveLength(MAX_TRAY)
  })

  it('input waits while a customer comes in or leaves', () => {
    const p = play({ state: initialState() })
    p.send({ type: 'start', mode: 'daily', seed: 4 })
    p.add('carrot')
    expect(p.run.tray).toEqual([])
    p.wait(TIMING.bubble)
    p.add('carrot')
    p.give()
    p.add('carrot')
    expect(p.run.tray).toEqual([])
  })

  it('giving again after a mistake: same order, the retry shows yellow', () => {
    const p = play()
    const wanted = p.run.order
    p.add('apple')
    p.give()
    expect(p.run.order).toEqual(wanted)
    p.add('carrot')
    p.give()
    expect(p.run.history).toEqual(['retry'])
    expect(p.run.missed).toHaveLength(1)
  })

  it('success timeline: leave at 1.1 s, next customer at 1.41 s, bubble 0.25 s later', () => {
    const p = play()
    p.add('carrot')
    p.give()
    const t0 = p.events.at(-1).t
    p.wait(2000)
    const at = (type) => p.events.find((e) => e.type === type && e.t > t0)?.t - t0
    expect(at('customerLeave')).toBe(1100)
    expect(at('customerEnter')).toBe(1410)
    expect(at('orderShown')).toBe(1660)
  })

  it('losing the last heart: results 2.2 s later', () => {
    const p = play()
    for (let i = 0; i < 3; i++) { p.add('apple'); p.give() }
    const t0 = p.events.at(-1).t
    p.wait(2199)
    expect(p.state.screen).toBe('shop')
    p.wait(1)
    expect(p.state.screen).toBe('results')
    expect(p.events.at(-2)).toMatchObject({ type: 'results', t: t0 + 2200 })
  })

  it('restart: best is kept and only beaten by more served', () => {
    const p = play()
    p.add('carrot'); p.give(); p.nextCustomer()
    for (let i = 0; i < 3; i++) { p.add('carrot'); p.give() }
    p.toResults()
    expect(p.run.results).toMatchObject({ served: 1, best: 1, newBest: true })
    p.send({ type: 'start', mode: 'daily', seed: 4 }); p.wait(300)
    for (let i = 0; i < 3; i++) { p.add('apple'); p.give() }
    p.toResults()
    expect(p.run.results).toMatchObject({ served: 0, best: 1, newBest: false, missingForBest: 1 })
  })
})
