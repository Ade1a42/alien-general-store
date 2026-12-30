import { ITEMS } from './catalog.js'

// An order is an ordered list of groups [{ item, qty }]; the list order is the
// order the words are written in. A tray is a list of item ids in press order.

export function countTray(tray) {
  const counts = {}
  for (const id of tray) counts[id] = (counts[id] || 0) + 1
  return counts
}

// Composition and quantities must match; the order of presses does not matter.
export function matches(order, tray) {
  const counts = countTray(tray)
  if (Object.keys(counts).length !== order.length) return false
  return order.every((g) => counts[g.item] === g.qty)
}

// Colours for every part of every word after a wrong answer (CAPTURE_NOTES):
// an ordered item on the tray -> category and shape green, quantity green if the
// count is right. A missing item -> each part green if any tray item shares it
// (even an ordered one: 2 cocktails for cocktail + bottle turn the bottle's
// drink part green), red otherwise; quantity red.
export function feedback(order, tray) {
  const counts = countTray(tray)
  const others = Object.keys(counts)
  return order.map(({ item, qty }) => {
    if (counts[item]) {
      return { item, quantity: counts[item] === qty ? 'green' : 'red', category: 'green', shape: 'green' }
    }
    const { category, shape } = ITEMS[item]
    return {
      item,
      quantity: 'red',
      category: others.some((id) => ITEMS[id].category === category) ? 'green' : 'red',
      shape: others.some((id) => ITEMS[id].shape === shape) ? 'green' : 'red',
    }
  })
}
