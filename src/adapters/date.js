import { hash } from '../core/rng.js'

// Local calendar day: the same daily language all day, a new one at midnight.
export function dayKey(date = new Date()) {
  const p = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`
}

export const dailySeed = (date = new Date()) => hash('daily:' + dayKey(date))

export const randomSeed = () => Math.floor(Math.random() * 10000)
