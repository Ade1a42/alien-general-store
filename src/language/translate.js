import { ITEMS } from '../core/catalog.js'

// order + language -> tokens to draw, left to right. Data only; the view draws them.
//   { kind: 'word', item, group, slot? }   slot 0/1/2 = quantity by position
//   { kind: 'number', qty, group, marks, turn }  marks = count, turn = quarter turns
//   { kind: 'joiner' }
// `group` links a token to its order group, so feedback colours reach every stroke.
export function translate(order, lang) {
  const q = lang.quantity
  const tokens = []
  order.forEach(({ item, qty }, group) => {
    if (group > 0) tokens.push({ kind: 'joiner' })
    const word = { kind: 'word', item, group }
    if (q.method === 'repetition') {
      for (let i = 0; i < qty; i++) tokens.push({ ...word, copy: i })
      return
    }
    if (q.method === 'position') {
      tokens.push({ ...word, slot: qty - 1 })
      return
    }
    let number = null
    if (q.method === 'rotation') number = { kind: 'number', qty, group, marks: 0, turn: qty - 1 }
    else if (!(qty === 1 && q.oneSilent)) number = { kind: 'number', qty, group, marks: qty, turn: 0 }
    if (number && q.numberPlace === 'before') tokens.push(number)
    tokens.push(word)
    if (number && q.numberPlace === 'after') tokens.push(number)
  })
  return tokens
}

// Reads tokens back into an order. Used by tests to prove every method is readable.
export function read(tokens) {
  const groups = []
  for (const tk of tokens) {
    if (tk.kind === 'joiner') continue
    const g = (groups[tk.group] ??= { item: null, qty: 1 })
    if (tk.kind === 'word') {
      g.item = tk.item
      if (tk.slot !== undefined) g.qty = tk.slot + 1
      if (tk.copy !== undefined) g.qty = tk.copy + 1
    }
    if (tk.kind === 'number') g.qty = tk.turn ? tk.turn + 1 : Math.max(tk.marks, 1)
  }
  return groups
}

// Part keys used for "known" (teal) and "new" (dark) colouring.
export const partKeys = (item) => [`cat:${ITEMS[item].category}`, `shape:${ITEMS[item].shape}`]
