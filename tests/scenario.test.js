import { describe, expect, it } from 'vitest'
import { TIMING } from '../src/core/config.js'
import { REFERENCE_LANGUAGE, applyScript, scriptLanguage } from '../src/dev/scenarios.js'
import { play } from './helpers.js'

// docs/FIX_LIST.md 24-25: the reference's language and recorded customers, test only.
describe('reference scenario', () => {
  const script = {
    customers: {
      2: { order: [{ item: 'cocktail', qty: 2 }], score: 12, combo: 1, look: { eyes: 3, pupil: '#7df0d6' } },
    },
  }
  const start = () => {
    const p = play({ state: undefined })
    p.send({ type: 'start', mode: 'daily', seed: 0, language: scriptLanguage(script) })
    return p
  }

  it('starts with the reference language: bottle, then flask', () => {
    const p = start()
    expect(p.run.language).toEqual(REFERENCE_LANGUAGE)
    expect(p.run.shelf).toEqual(['bottle', 'flask'])
    expect(p.run.order).toEqual([{ item: 'bottle', qty: 1 }])
  })

  it('a recorded customer gets its order, score, combo and look', () => {
    const p = start()
    p.wait(TIMING.bubble)
    p.add('bottle'); p.give()
    const before = p.events.length
    p.wait(TIMING.next)
    const s = applyScript(p.state, p.events.slice(before), script)
    expect(s.run).toMatchObject({ customer: 2, order: [{ item: 'cocktail', qty: 2 }], score: 12, combo: 1, look: { eyes: 3 } })
    expect(s.run.shelf).toContain('cocktail') // a recorded item missing from the shelf is put on it
  })

  it('normal play has no scripted language', () => {
    expect(play().run.language).not.toEqual(REFERENCE_LANGUAGE)
  })
})
