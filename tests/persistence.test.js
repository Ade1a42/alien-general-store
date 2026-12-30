import { describe, it, expect } from 'vitest'
import { play } from './helpers.js'
import { TIMING } from '../src/core/config.js'
import { languagesDecoded, parseProfile, serializeProfile } from '../src/core/profile.js'
import { shareCard, squaresText } from '../src/core/results.js'
import { createProfile, initialState } from '../src/core/state.js'
import { loadProfile, saveProfile } from '../src/adapters/storage.js'
import { KEYS, en, ko, t } from '../src/i18n/index.js'

const memoryStore = () => {
  const m = new Map()
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }
}

function loseAfter(p, served) {
  for (let i = 0; i < served; i++) {
    for (const g of p.run.order) p.add(g.item, g.qty)
    p.give(); p.wait(TIMING.next + TIMING.bubble)
  }
  for (let i = 0; i < 3; i++) { p.add(p.run.shelf[0], 6); p.give() }
  p.wait(TIMING.closing)
}

describe('profile', () => {
  it('survives a reload: best, title, languages, interface language and sound', () => {
    const p = play({ state: initialState() })
    p.send({ type: 'setLang', lang: 'ko' })
    p.send({ type: 'setSound', on: false })
    p.send({ type: 'start', mode: 'daily', seed: 15, languageId: 'daily:2026-12-30' })
    p.wait(TIMING.bubble)
    loseAfter(p, 9)
    const store = memoryStore()
    saveProfile(p.state.profile, store)
    const back = loadProfile(store)
    expect(back).toEqual({
      best: 9, bestTitle: 1, uiLang: 'ko', sound: false,
      languages: { 'daily:2026-12-30': { best: 9, runs: 1 } },
    })
    expect(languagesDecoded(back)).toBe(1)
  })

  it('broken or blocked storage never stops the game', () => {
    expect(parseProfile('{oops')).toEqual(createProfile())
    expect(parseProfile('{"uiLang":"fr","best":-3,"sound":"yes"}')).toEqual(createProfile())
    const blocked = { getItem() { throw new Error('blocked') }, setItem() { throw new Error('blocked') } }
    expect(loadProfile(blocked)).toEqual(createProfile())
    expect(saveProfile(createProfile(), blocked)).toBe(false)
    expect(parseProfile(serializeProfile({ ...createProfile(), best: 4 })).best).toBe(4)
  })

  it('best is kept per language and overall; missing customers are counted', () => {
    const p = play({ state: initialState() })
    p.send({ type: 'start', mode: 'daily', seed: 15, languageId: 'daily:a' }); p.wait(TIMING.bubble)
    loseAfter(p, 4)
    p.send({ type: 'start', mode: 'daily', seed: 15, languageId: 'daily:a' }); p.wait(TIMING.bubble)
    loseAfter(p, 1)
    expect(p.run.results).toMatchObject({ served: 1, best: 4, newBest: false, missingForBest: 3 })
    p.send({ type: 'start', mode: 'new', seed: 99 }); p.wait(TIMING.bubble)
    loseAfter(p, 2)
    expect(p.run.results).toMatchObject({ best: 2, newBest: true })
    expect(p.state.profile.best).toBe(4)
    expect(languagesDecoded(p.state.profile)).toBe(2)
  })
})

describe('results screen actions', () => {
  it('share opens the card and Back returns; the card always has squares', () => {
    const p = play({ mode: 'new', seed: 42 })
    loseAfter(p, 2)
    expect(p.run.results.history).toBe(null) // results show squares in daily mode only
    p.send({ type: 'share' })
    expect(p.state.screen).toBe('share')
    expect(shareCard(p.run)).toMatchObject({ served: 2, title: 'trainee', squares: ['first', 'first', 'lost'] })
    p.send({ type: 'back' })
    expect(p.state.screen).toBe('results')
  })

  it('changing the interface language on the results goes to the start screen', () => {
    const p = play()
    loseAfter(p, 1)
    p.send({ type: 'setLang', lang: 'ko' })
    expect(p.state.screen).toBe('start')
    expect(p.state.profile.uiLang).toBe('ko')
  })

  it('changing language or sound during play changes nothing in the game', () => {
    const p = play()
    const before = structuredClone(p.run)
    p.send({ type: 'setLang', lang: 'ko' })
    p.send({ type: 'setSound', on: false })
    p.send({ type: 'setSound', on: true })
    expect(p.run).toEqual(before)
    expect(p.state.screen).toBe('shop')
  })

  it('history squares as text, VIP first try is a star', () => {
    expect(squaresText(['first', 'vip', 'retry', 'lost'])).toBe('🟩🌟🟨🟥')
  })
})

describe('English and Korean', () => {
  it('every key has English text; placeholders are filled', () => {
    for (const k of KEYS) expect(typeof en[k]).toBe('string')
    expect(t('en', 'customerN', { n: 3 })).toBe('Customer 3')
    expect(t('ko', 'customerN', { n: 3 })).toBe('3번째 손님')
    expect(t('ko', 'nope')).toBe('nope')
  })

  it('Korean keys are a subset of the English ones', () => {
    for (const k of Object.keys(ko)) expect(KEYS).toContain(k)
  })
})
