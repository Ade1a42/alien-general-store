import { describe, it, expect } from 'vitest'
import { play } from './helpers.js'
import { CATEGORIES, ITEMS } from '../src/core/catalog.js'
import { makeOrder } from '../src/core/orders.js'
import { stream } from '../src/core/rng.js'
import { createLanguage } from '../src/language/create.js'
import {
  CATEGORY_PLACE, MARK_STYLE, NUMBER_PLACE, ONE_SILENT, ROTATION_SAFE,
} from '../src/language/options.js'
import { partKeys, read, translate } from '../src/language/translate.js'

const share = (weights, key) => weights[key] / Object.values(weights).reduce((a, b) => a + b, 0)

describe('createLanguage', () => {
  it('the same seed gives the same language, other seeds differ', () => {
    expect(createLanguage(123)).toEqual(createLanguage(123))
    const many = new Set(Array.from({ length: 200 }, (_, s) => JSON.stringify(createLanguage(s))))
    expect(many.size).toBe(200)
  })

  it('10,000 seeds all give valid languages', () => {
    for (let seed = 0; seed < 10000; seed++) {
      const l = createLanguage(seed)
      expect(new Set(Object.values(l.categorySign)).size).toBe(4)
      expect(l.itemOrder).toHaveLength(12)
      expect(new Set(l.itemOrder).size).toBe(12)
      expect(l.categoryOrder.at(-1)).toBe('plant')
      // shelf order = category order, three items each
      l.itemOrder.forEach((id, i) => expect(ITEMS[id].category).toBe(l.categoryOrder[Math.floor(i / 3)]))
      if (l.quantity.method === 'rotation') expect(ROTATION_SAFE).toContain(l.quantity.sign)
    }
  })

  it('choices follow the measured odds (±3 points over 10,000 seeds)', () => {
    const n = 10000
    const count = (fn) => Array.from({ length: n }, (_, s) => fn(createLanguage(s, { kind: 'daily' }))).filter(Boolean).length / n
    expect(count((l) => l.categoryPlace === 'above')).toBeCloseTo(share(CATEGORY_PLACE, 'above'), 1)
    expect(count((l) => l.quantity.numberPlace === 'after')).toBeCloseTo(share(NUMBER_PLACE, 'after'), 1)
    expect(count((l) => l.quantity.markStyle === 'dash')).toBeCloseTo(share(MARK_STYLE, 'dash'), 1)
    expect(count((l) => l.quantity.oneSilent)).toBeCloseTo(share(ONE_SILENT, 'yes'), 1)
  })

  it('daily languages always use marks; new ones sometimes use the other methods', () => {
    for (let s = 0; s < 500; s++) expect(createLanguage(s, { kind: 'daily' }).quantity.method).toBe('marks')
    const methods = new Set(Array.from({ length: 500 }, (_, s) => createLanguage(s).quantity.method))
    expect([...methods].sort()).toEqual(['marks', 'position', 'repetition', 'rotation'])
  })
})

describe('translate', () => {
  const order = [{ item: 'apple', qty: 2 }, { item: 'carrot', qty: 1 }, { item: 'star', qty: 3 }]
  const lang = (quantity, extra = {}) => {
    const l = createLanguage(9, { quantity })
    return { ...l, quantity: { ...l.quantity, ...extra } }
  }

  it('marks: N marks on the number word, before or after the item', () => {
    const after = translate(order, lang('marks', { numberPlace: 'after', oneSilent: false }))
    expect(after.map((t) => t.kind)).toEqual(['word', 'number', 'joiner', 'word', 'number', 'joiner', 'word', 'number'])
    expect(after.filter((t) => t.kind === 'number').map((t) => t.marks)).toEqual([2, 1, 3])
    const before = translate(order, lang('marks', { numberPlace: 'before', oneSilent: false }))
    expect(before.slice(0, 2).map((t) => t.kind)).toEqual(['number', 'word'])
  })

  it('marks with a silent one: no number word for a single item', () => {
    const tokens = translate(order, lang('marks', { oneSilent: true }))
    expect(tokens.filter((t) => t.kind === 'number').map((t) => t.qty)).toEqual([2, 3])
  })

  it('position, rotation and repetition each carry the quantity', () => {
    expect(translate(order, lang('position')).filter((t) => t.kind === 'word').map((t) => t.slot)).toEqual([1, 0, 2])
    expect(translate(order, lang('rotation')).filter((t) => t.kind === 'number').map((t) => t.turn)).toEqual([1, 0, 2])
    expect(translate(order, lang('repetition')).filter((t) => t.kind === 'word').map((t) => t.item))
      .toEqual(['apple', 'apple', 'carrot', 'star', 'star', 'star'])
  })

  it('every method reads back to the same order, for thousands of orders', () => {
    const r = stream(4)
    const shelf = Object.keys(ITEMS)
    for (const method of ['marks', 'position', 'rotation', 'repetition']) {
      for (const oneSilent of [false, true]) {
        const l = lang(method, { oneSilent })
        for (let c = 1; c < 400; c++) {
          const o = makeOrder(c, shelf, r)
          expect(read(translate(o, l))).toEqual(o)
        }
      }
    }
  })

  it('a joiner only stands between different items', () => {
    const tokens = translate([{ item: 'apple', qty: 3 }], lang('repetition'))
    expect(tokens.some((t) => t.kind === 'joiner')).toBe(false)
  })
})

describe('language inside a run', () => {
  it('stays the same for the whole run and across Open again', () => {
    const p = play()
    const lang = structuredClone(p.run.language)
    for (let i = 0; i < 5; i++) {
      for (const g of p.run.order) p.add(g.item, g.qty)
      p.give(); p.nextCustomer()
    }
    expect(p.run.language).toEqual(lang)
    p.send({ type: 'start', mode: 'daily', seed: p.run.seed })
    expect(p.run.language).toEqual(lang)
  })

  it('A and B are the first two items; the board clue teaches both parts of A', () => {
    const p = play()
    expect(p.run.shelf).toEqual(p.run.language.itemOrder.slice(0, 2))
    expect(p.run.clues).toEqual([p.run.shelf[0]])
    expect(p.run.known).toEqual(partKeys(p.run.shelf[0]))
  })

  it('a new part is dark until an order with it is served', () => {
    const p = play()
    const b = p.run.shelf[1]
    p.add(p.run.shelf[0]); p.give(); p.nextCustomer()
    const [, shapeB] = partKeys(b)
    expect(p.run.known).not.toContain(shapeB)
    p.add(b); p.give()
    expect(p.run.known).toContain(shapeB)
  })

  it('new language runs name the language by number', () => {
    const p = play({ mode: 'new', seed: 4321 })
    expect(p.run.languageId).toBe('#4321')
    expect(CATEGORIES).toContain(p.run.language.categoryOrder[0])
  })
})
