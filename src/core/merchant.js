import { LIVES, PRICE_GROWTH, WARES } from './config.js'

// Price of the next purchase of `ware`, after `bought` earlier ones this run.
export const priceOf = (ware, bought = 0) => Math.round(WARES[ware] * PRICE_GROWTH ** bought)

// Why a ware can't be bought right now, or null.
export function cannotBuy(run, ware) {
  if (ware === 'potion' && run.lives >= LIVES) return 'fullHearts'
  if (run.score < priceOf(ware, run.bought[ware])) return 'tooExpensive'
  return null
}
