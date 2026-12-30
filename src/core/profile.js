import { TITLES } from './config.js'
import { createProfile } from './state.js'

export const UI_LANGS = ['en', 'ko']

// Accepts anything (old, broken or edited saves) and returns a valid profile.
export function parseProfile(text) {
  const p = createProfile()
  let data
  try { data = JSON.parse(text) } catch { return p }
  if (!data || typeof data !== 'object') return p
  const count = (v) => Number.isInteger(v) && v >= 0
  if (count(data.best)) p.best = data.best
  if (count(data.bestTitle)) p.bestTitle = Math.min(data.bestTitle, TITLES.length - 1)
  if (UI_LANGS.includes(data.uiLang)) p.uiLang = data.uiLang
  if (typeof data.sound === 'boolean') p.sound = data.sound
  if (data.languages && typeof data.languages === 'object') {
    for (const [id, l] of Object.entries(data.languages)) {
      if (count(l?.best) && count(l?.runs)) p.languages[id] = { best: l.best, runs: l.runs }
    }
  }
  return p
}

export const serializeProfile = (p) => JSON.stringify(p)

export const languagesDecoded = (p) => Object.values(p.languages).filter((l) => l.best > 0).length
