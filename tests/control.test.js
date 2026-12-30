import { describe, it, expect } from 'vitest'
import { asObject, play } from './helpers.js'
import { update } from '../src/core/reducer.js'
import { giveEnabled, initialState } from '../src/core/state.js'
import { SCENARIOS, applyScenario } from '../src/dev/scenarios.js'

// docs/TEST.md section 2, "Контрольное прохождение", step by step.
describe('control run (seed 15)', () => {
  const p = play()

  it('1: one carrot is accepted, the next order comes', () => {
    expect(p.run.order).toEqual([{ item: 'carrot', qty: 1 }])
    p.add('carrot')
    p.give()
    expect(p.run.served).toBe(1)
    expect(p.run.score).toBe(10)
    p.nextCustomer()
    expect(p.run.customer).toBe(2)
    expect(p.run.phase).toBe('waiting')
  })

  it('2: one apple is accepted, the combo goes on', () => {
    expect(asObject(p.run.order)).toEqual({ apple: 1 })
    p.add('apple')
    p.give()
    expect(p.run.combo).toBe(2)
    expect(p.run.score).toBe(20)
    p.nextCustomer()
  })

  it('3: two presses put two carrots on the tray', () => {
    expect(asObject(p.run.order)).toEqual({ carrot: 2 })
    p.add('carrot', 2)
    expect(p.run.tray).toEqual(['carrot', 'carrot'])
    p.give()
    expect(p.run.score).toBe(31)
    p.nextCustomer()
  })

  it('4: Clear keeps the customer and blocks Give; the reverse order counts', () => {
    expect(asObject(p.run.order)).toEqual({ carrot: 1, apple: 1 })
    p.add('apple')
    p.add('carrot')
    p.clear()
    expect(p.run.tray).toEqual([])
    expect(p.run.customer).toBe(4)
    expect(giveEnabled(p.state)).toBe(false)
    expect(p.give()).toEqual([])
    expect(p.run.lives).toBe(3)
    p.add('apple')
    p.add('carrot')
    p.give()
    expect(p.run.served).toBe(4)
    expect(p.run.score).toBe(45)
    expect(p.run.combo).toBe(4)
    p.nextCustomer()
  })

  it('5: one of each for 2 apples + 1 carrot is a mistake', () => {
    expect(p.run.customer).toBe(5)
    expect(p.run.order).toEqual([{ item: 'apple', qty: 2 }, { item: 'carrot', qty: 1 }])
    p.add('apple')
    p.add('carrot')
    p.give()
    expect(p.run.feedback).toEqual([
      { item: 'apple', quantity: 'red', category: 'green', shape: 'green' },
      { item: 'carrot', quantity: 'green', category: 'green', shape: 'green' },
    ])
    expect(p.run).toMatchObject({ score: 45, combo: 0, lives: 2, tray: [], customer: 5 })
    expect(giveEnabled(p.state)).toBe(false)
    expect(asObject(p.run.order)).toEqual({ apple: 2, carrot: 1 })
  })

  it('6: two more mistakes end the run: 4 served and the missed order', () => {
    p.add('apple'); p.add('carrot'); p.give()
    expect(p.run.lives).toBe(1)
    p.add('apple'); p.add('carrot'); p.give()
    expect(p.run.lives).toBe(0)
    expect(p.run.phase).toBe('closing')
    p.add('apple')
    expect(p.run.tray).toEqual([])
    p.toResults()
    expect(p.state.screen).toBe('results')
    expect(p.run.results).toMatchObject({ served: 4, earned: 45, best: 4, newBest: true })
    expect(p.run.results.history).toEqual(['first', 'first', 'first', 'first', 'lost'])
    expect(p.run.results.missed).toEqual([
      { customer: 5, order: [{ item: 'apple', qty: 2 }, { item: 'carrot', qty: 1 }] },
    ])
  })

  it('7: opening again in daily mode resets the run, keeps language and best', () => {
    const seed = p.run.seed
    p.send({ type: 'start', mode: 'daily', seed })
    p.wait(300)
    expect(p.run).toMatchObject({ score: 0, lives: 3, tray: [], customer: 1, seed })
    expect(p.run.shelf).toEqual(['carrot', 'apple'])
    expect(p.state.profile.best).toBe(4)
  })
})

describe("the brief's JSON example (step 5)", () => {
  it('matches "expected" field by field', () => {
    const before = applyScenario(initialState(), SCENARIOS.step5)
    const { state } = update(before, { type: 'give', t: 1 })
    const run = state.run
    const colour = (item) => run.feedback.find((g) => g.item === item).quantity
    expect({
      customer: run.customer, lives: run.lives, combo: run.combo, score: run.score,
      order: asObject(run.order), tray: run.tray, giveEnabled: giveEnabled(state),
      feedback: { appleQuantity: colour('apple'), carrotQuantity: colour('carrot') },
    }).toEqual({
      customer: 5, lives: 2, combo: 0, score: 45,
      order: { apple: 2, carrot: 1 },
      tray: [], giveEnabled: false,
      feedback: { appleQuantity: 'red', carrotQuantity: 'green' },
    })
  })
})
