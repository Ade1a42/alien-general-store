import { KIND_BANDS, MAX_QTY, MAX_TRAY } from './config.js'

// The order of customer `customer`, drawn from the items on the shelf.
// Customers 1-5 are the teaching pattern; A and B are the first two shelf items.
export function makeOrder(customer, shelf, rng) {
  const [a, b] = shelf
  switch (customer) {
    case 1: return [{ item: a, qty: 1 }]
    case 2: return [{ item: b, qty: 1 }]
    case 3: return [{ item: a, qty: 2 }]
    case 4: return [{ item: a, qty: 1 }, { item: b, qty: 1 }]
    case 5: return [{ item: b, qty: 2 }, { item: a, qty: 1 }]
    default: return randomOrder(customer, shelf, rng)
  }
}

function randomOrder(customer, shelf, rng) {
  const band = KIND_BANDS.find((b) => customer <= b.upTo)
  const allowed = Object.fromEntries(Object.entries(band.weights).filter(([k]) => +k <= shelf.length))
  const kinds = +rng.weighted(allowed)
  const items = rng.shuffle(shelf).slice(0, kinds)
  let left = MAX_TRAY
  return items.map((item, i) => {
    const qty = rng.int(1, Math.min(MAX_QTY, left - (kinds - i - 1)))
    left -= qty
    return { item, qty }
  })
}
