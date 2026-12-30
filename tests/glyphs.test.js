import { describe, expect, it } from 'vitest'
import { CATEGORY_SIGNS, NUMBER_SIGNS } from '../src/language/options.js'
import { numberGlyph, wordGlyph } from '../src/view/glyphs.js'

const lang = (hand, place, sign) => ({ hand, categoryPlace: place, categorySign: { gem: sign, drink: sign, food: sign, plant: sign } })
const category = (svg) => svg.match(/<g data-part="category">(.*?)<\/g>/)[1]
const number = (hand, sign) => numberGlyph({ marks: 1 }, { hand, quantity: { method: 'marks', sign, markPlace: 'beside', markStyle: 'dash' } })

// docs/FIX_LIST.md group 3: only sign families seen in the reference.
describe('alien signs', () => {
  it('uses the six category families and six number words seen in the reference', () => {
    expect(CATEGORY_SIGNS).toEqual(['bowl', 'double', 'bracket', 'peak', 'diamond', 'frame'])
    expect(NUMBER_SIGNS).toEqual(['hand', 'spiral', 'eye', 'cup', 'trident', 'corner'])
  })

  it('draws every category sign in every place and hand', () => {
    for (const sign of CATEGORY_SIGNS) for (const hand of ['straight', 'curved']) for (const place of ['left', 'above', 'around']) {
      const svg = wordGlyph('pearl', lang(hand, place, sign))
      expect(svg).not.toMatch(/undefined|NaN/)
      expect(category(svg).length).toBeGreaterThan(20)
    }
  })

  it('a bracket is two separate halves, one on each side', () => {
    for (const hand of ['straight', 'curved']) for (const place of ['left', 'above', 'around']) {
      expect(category(wordGlyph('pearl', lang(hand, place, 'bracket'))).match(/<path /g)).toHaveLength(2)
    }
  })

  it('a peak is a single plain stroke, and a frame is closed', () => {
    expect(category(wordGlyph('pearl', lang('straight', 'left', 'peak'))).match(/<path d="M[^"]*"/g)[0].split('L')).toHaveLength(3)
    expect(category(wordGlyph('pearl', lang('straight', 'around', 'frame')))).toMatch(/<rect /)
    expect(category(wordGlyph('pearl', lang('curved', 'left', 'frame')))).toMatch(/<ellipse /)
  })

  it('the spiral is square when straight and round when curved; the L is plain', () => {
    expect(number('straight', 'spiral')).not.toMatch(/ Q/)
    expect(number('curved', 'spiral')).toMatch(/ Q/)
    const l = number('straight', 'corner').match(/<path d="([^"]*)"/)[1]
    expect(l.split('L')).toHaveLength(3) // one stroke: down, then the foot
  })

  it('every number word draws in both hands', () => {
    for (const sign of NUMBER_SIGNS) for (const hand of ['straight', 'curved']) expect(number(hand, sign)).not.toMatch(/undefined|NaN/)
  })
})
