import { PATIENCE_FROM, SHELF_PAGE, SHELF_STEPS, TITLES, VIP_EVERY } from './config.js'

// Patience in ms for a customer, or null when there is no bar (REFERENCE_NOTES 5).
export function patienceMs(customer, kinds) {
  if (customer < PATIENCE_FROM) return null
  const base = customer <= 31
    ? 20 - 0.4 * (customer - 6)
    : Math.max(6, 10 - 0.15 * (customer - 31))
  return Math.round((base + 4 * (kinds - 1)) * 1000)
}

// `left` = share of the bar still full (0..1). Exactly 2/3 gives 2, exactly 1/3 gives 0.
export function speedPoints(left) {
  if (left > 2 / 3) return 5
  if (left > 1 / 3) return 2
  return 0
}

export const isVip = (customer) => customer % VIP_EVERY === 0

export function shelfSize(served) {
  let size = 0
  for (const step of SHELF_STEPS) if (served >= step.served) size = step.items
  return size
}

export function titleIndex(served) {
  let index = 0
  TITLES.forEach((title, i) => { if (served >= title.served) index = i })
  return index
}

// Shelf pages of 6 (2 rows of 3). The reference pages already at 9 items.
export function shelfPages(shelf) {
  const pages = []
  for (let i = 0; i < shelf.length; i += SHELF_PAGE) pages.push(shelf.slice(i, i + SHELF_PAGE))
  return pages
}
