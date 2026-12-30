import { CATEGORIES, SHAPES, itemOf } from '../core/catalog.js'
import { split, stream } from '../core/rng.js'
import {
  CATEGORY_PLACE, CATEGORY_SIGNS, HAND, MARK_PLACE, MARK_STYLE, NUMBER_PLACE,
  NUMBER_SIGNS, ONE_SILENT, QUANTITY, ROTATION_SAFE,
} from './options.js'

// seed -> one language. Plain data, so it can sit inside the game state and be
// compared in tests. The same seed and kind always give the same language.
// `quantity` forces a quantity method (tests, `?quantity=` in the address).
export function createLanguage(seed, { kind = 'new', quantity } = {}) {
  const r = stream(split(seed, 'language'))
  const hand = r.weighted(HAND)
  const method = quantity ?? r.weighted(QUANTITY[kind])
  const signs = r.shuffle(CATEGORY_SIGNS).slice(0, CATEGORIES.length)
  const numberSigns = method === 'rotation' ? ROTATION_SAFE : NUMBER_SIGNS

  // Unlock and shelf order: plants came last in every long reference run.
  const categoryOrder = [...r.shuffle(CATEGORIES.filter((c) => c !== 'plant')), 'plant']
  const itemOrder = categoryOrder.flatMap((c) => r.shuffle(SHAPES).map((s) => itemOf(c, s)))

  return {
    seed: seed >>> 0,
    kind, // 'daily' | 'new'
    hand, // 'straight' | 'curved'
    joiner: hand === 'straight' ? 'zigzag' : 'wave',
    categoryPlace: r.weighted(CATEGORY_PLACE),
    categorySign: Object.fromEntries(CATEGORIES.map((c, i) => [c, signs[i]])),
    quantity: {
      method, // 'marks' | 'position' | 'rotation' | 'repetition'
      sign: r.pick(numberSigns),
      numberPlace: r.weighted(NUMBER_PLACE),
      markPlace: r.weighted(MARK_PLACE),
      markStyle: r.weighted(MARK_STYLE),
      oneSilent: r.weighted(ONE_SILENT) === 'yes',
    },
    categoryOrder,
    itemOrder,
  }
}
