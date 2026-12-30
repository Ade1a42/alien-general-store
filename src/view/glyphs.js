// Our own alien signs, drawn as SVG strokes. Every sign is a list of strokes in a
// 10 x 10 box; "straight" handwriting draws them as lines, "curved" smooths them.
import { ITEMS } from '../core/catalog.js'
import { partKeys } from '../language/translate.js'

export const INK = {
  known: '#1d7a8c', // teal: a part the player has met
  fresh: '#2b2238', // dark: a new part, number words, joiners
  green: '#2f8f4e',
  red: '#d0453f',
  cream: '#f3ead8', // signs on the dark board
}

const SHAPES = {
  round: { straight: [[[3, 0], [8, 0], [10, 5], [8, 10], [3, 10], [0, 5], [3, 0]]], curved: 'ring' },
  pointed: { straight: [[[0, 10], [5, 0], [10, 10]]], curved: [[[0, 10], [2, 4], [5, 0], [8, 4], [10, 10]]] },
  tall: { straight: [[[5, 0], [5, 10]]], curved: [[[6, 0], [3.5, 5], [6, 10]]] },
}

const CATEGORY = {
  bar: [[[3, 0], [3, 10], [8, 10]]],
  hook: [[[1, 3], [5, 0], [9, 3], [9, 10]]],
  fork: [[[1, 0], [1, 5], [9, 5], [9, 0]], [[5, 5], [5, 10]]],
  bowl: [[[0, 0], [1.5, 9], [8.5, 9], [10, 0]]],
  double: [[[3, 0], [3, 10]], [[7, 0], [7, 10]]],
  corner: [[[0, 4], [0, 0], [10, 0], [10, 4]]],
  arch: [[[0, 10], [0, 3], [5, 0], [10, 3], [10, 10]]],
  diamond: [[[5, 0], [10, 5], [5, 10], [0, 5], [5, 0]]],
}

const spiral = Array.from({ length: 15 }, (_, i) => {
  const a = i * 0.75, r = 0.4 + i * 0.33
  return [5 + r * Math.cos(a), 5 + r * Math.sin(a)]
})

const NUMBER = {
  hand: [[[1, 10], [1, 1], [5, 5], [9, 1], [9, 10]], [[5, 5], [5, 9]]],
  spiral: [spiral],
  eye: [[[0, 5], [5, 1.5], [10, 5], [5, 8.5], [0, 5]], 'pupil'],
  cup: [[[1, 1], [2, 9], [8, 9], [9, 1]], [[0, 1], [10, 1]]],
  trident: [[[1, 1], [1, 5], [5, 7], [9, 5], [9, 1]], [[5, 0], [5, 10]]],
  corner: [[[2, 0], [2, 9], [9, 9]], [[2, 4], [6, 4]]],
  maze: [[[1, 1], [9, 1], [9, 9], [1, 9], [1, 3], [7, 3], [7, 7], [3, 7], [3, 5]]],
}

const JOINER = { zigzag: [[[0, 7], [2.5, 3], [5, 7], [7.5, 3], [10, 7]]], wave: [[[0, 6], [2.5, 3], [5, 6], [7.5, 9], [10, 6]]] }

// --- drawing helpers -------------------------------------------------------

const fit = (box) => ([x, y]) => [box.x + (x / 10) * box.w, box.y + (y / 10) * box.h]
const n = (v) => Math.round(v * 100) / 100

function strokePath(points, curved) {
  const p = points.map(([x, y]) => [n(x), n(y)])
  if (!curved || p.length < 3) return 'M' + p.map((q) => q.join(' ')).join(' L')
  let d = `M${p[0].join(' ')}`
  for (let i = 1; i < p.length - 1; i++) {
    const mid = [n((p[i][0] + p[i + 1][0]) / 2), n((p[i][1] + p[i + 1][1]) / 2)]
    d += ` Q${p[i].join(' ')} ${mid.join(' ')}`
  }
  return d + ` L${p.at(-1).join(' ')}`
}

const path = (d, colour, width = 3) =>
  `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`

function strokes(list, box, colour, curved, width) {
  const f = fit(box)
  return list.map((s) => {
    if (s === 'ring') return `<ellipse cx="${n(box.x + box.w / 2)}" cy="${n(box.y + box.h / 2)}" rx="${n(box.w / 2)}" ry="${n(box.h / 2)}" fill="none" stroke="${colour}" stroke-width="${width ?? 3}" vector-effect="non-scaling-stroke"/>`
    if (s === 'pupil') { const [cx, cy] = f([5, 5]); return `<circle cx="${n(cx)}" cy="${n(cy)}" r="2.2" fill="${colour}"/>` }
    return path(strokePath(s.map(f), curved), colour, width)
  }).join('')
}

const svg = (body, w = 40, h = 40, extra = '') =>
  `<svg class="glyph" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" ${extra}>${body}</svg>`

// --- signs -----------------------------------------------------------------

// Boxes for the category part and the shape part (proportions measured on the
// reference word layout, docs/CAPTURE_NOTES.md).
const PLACE = {
  left: { category: { x: 2, y: 4, w: 11, h: 32 }, shape: { x: 16, y: 8, w: 21, h: 24 } },
  above: { category: { x: 5, y: 2, w: 30, h: 11 }, shape: { x: 10, y: 16, w: 20, h: 21 } },
  around: { category: { x: 2, y: 3, w: 36, h: 34 }, shape: { x: 13, y: 11, w: 14, h: 17 } },
}

export function wordGlyph(item, lang, ink = {}) {
  const { category, shape } = ITEMS[item]
  const curved = lang.hand === 'curved'
  const place = PLACE[lang.categoryPlace]
  const shapeStrokes = SHAPES[shape][lang.hand]
  const shapeList = shapeStrokes === 'ring' ? ['ring'] : shapeStrokes
  let categoryStrokes = CATEGORY[lang.categorySign[category]]
  // Around the shape, side strokes move out to the edges so the shape fits inside.
  if (lang.categoryPlace === 'around') {
    const out = (x) => (x < 5 ? x * 0.3 : x > 5 ? 10 - (10 - x) * 0.3 : x)
    categoryStrokes = categoryStrokes.map((s) => s.map(([x, y]) => [out(x), y]))
  }
  return (
    `<g data-part="category">${strokes(categoryStrokes, place.category, ink.category ?? INK.fresh, curved)}</g>` +
    `<g data-part="shape">${strokes(shapeList, place.shape, ink.shape ?? INK.fresh, curved)}</g>`
  )
}

function marks(count, style, place, colour) {
  const out = []
  for (let i = 0; i < count; i++) {
    const [x, y] = place === 'beside' ? [33, 8 + i * 9] : [6 + i * 9, 4]
    if (style === 'dash') out.push(path(place === 'beside' ? `M${x - 3} ${y} L${x + 4} ${y}` : `M${x} ${y} L${x + 6} ${y}`, colour, 2.8))
    if (style === 'slash') out.push(path(`M${x - 1} ${y + 3} L${x + 3} ${y - 3}`, colour, 2.8))
    if (style === 'square') out.push(`<rect x="${x - 2}" y="${y - 2}" width="4.4" height="4.4" fill="${colour}"/>`)
    if (style === 'dot') out.push(`<circle cx="${x}" cy="${y}" r="2.6" fill="${colour}"/>`)
  }
  return `<g data-part="quantity">${out.join('')}</g>`
}

export function numberGlyph(token, lang, ink = {}) {
  const q = lang.quantity
  const curved = lang.hand === 'curved'
  const box = q.method === 'rotation' ? { x: 8, y: 8, w: 24, h: 24 }
    : q.markPlace === 'beside' ? { x: 3, y: 8, w: 24, h: 26 } : { x: 8, y: 12, w: 24, h: 25 }
  const colour = token.turn !== undefined && q.method === 'rotation' ? (ink.quantity ?? INK.fresh) : INK.fresh
  const base = strokes(NUMBER[q.sign], box, colour, curved, 2.8)
  if (q.method === 'rotation') return `<g data-part="quantity" transform="rotate(${token.turn * 90} 20 20)">${base}</g>`
  return base + marks(token.marks, q.markStyle, q.markPlace, ink.quantity ?? INK.fresh)
}

export const joinerGlyph = (lang) =>
  strokes(JOINER[lang.joiner], { x: 4, y: 12, w: 32, h: 16 }, INK.fresh, lang.hand === 'curved', 2.6)

// One token as an <svg>. `ink(group, part)` decides colours (known/new/feedback).
export function tokenSvg(token, lang, ink) {
  if (token.kind === 'joiner') return svg(joinerGlyph(lang), 40, 40, 'data-kind="joiner"')
  if (token.kind === 'number') return svg(numberGlyph(token, lang, { quantity: ink(token.group, 'quantity') }), 40, 40, 'data-kind="number"')
  const word = wordGlyph(token.item, lang, { category: ink(token.group, 'category', token.item), shape: ink(token.group, 'shape', token.item) })
  if (token.slot !== undefined) {
    // quantity by position: the word sits on one of three levels, a filled dot marks it
    const colour = ink(token.group, 'quantity') ?? INK.fresh
    const dots = [0, 1, 2].map((i) => `<circle cx="44" cy="${10 + i * 20}" r="2.6" ${i === token.slot ? `fill="${colour}"` : `fill="none" stroke="${INK.fresh}" stroke-width="1.2" opacity=".5"`}/>`).join('')
    return svg(`<g transform="translate(0 ${token.slot * 10})">${word}</g>${dots}`, 48, 60, 'data-kind="word" data-slot="' + token.slot + '"')
  }
  if (token.copy !== undefined) {
    const colour = ink(token.group, 'quantity') ?? INK.fresh
    return svg(word + path('M8 39 L32 39', colour, 1.6), 40, 40, `data-kind="word" data-copy="${token.copy}"`)
  }
  return svg(word, 40, 40, 'data-kind="word"')
}

// Colour rule: feedback wins; otherwise known parts teal, new parts dark.
export function inkFor(run) {
  return (group, part, item) => {
    const f = run.feedback?.[group]
    if (f) return INK[f[part]]
    if (part === 'quantity') return INK.fresh
    const [cat, shape] = partKeys(item)
    return run.known.includes(part === 'category' ? cat : shape) ? INK.known : INK.fresh
  }
}
