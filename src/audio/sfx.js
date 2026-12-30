// Sound recipes measured on the reference (REFERENCE_NOTES section 11).
import { translate } from '../language/translate.js'
// Frequencies in Hz, times in s, peaks before the master volume.

export const sfx = {
  press(a) {
    a.tone({ type: 'triangle', freq: 1400, to: 840, dur: 0.06, peak: 0.12 })
    a.tone({ type: 'sine', freq: 500, dur: 0.05, peak: 0.06 })
  },

  // bells and chord, shared by success and power-ups
  chime(a, at = 0) {
    a.tone({ type: 'triangle', freq: 1568, at: at + 0.12, dur: 0.4, peak: 0.07 })
    a.tone({ type: 'triangle', freq: 2093, at: at + 0.2, dur: 0.4, peak: 0.06 })
    ;[523, 659, 784].forEach((freq, i) => a.tone({ type: 'sine', freq, at: at + 0.12 + i * 0.04, dur: 0.5, peak: 0.06 }))
  },

  success(a) {
    a.hiss({ from: 600, to: 4000, dur: 0.28, peak: 0.12 })
    sfx.chime(a)
  },

  powerUp(a) {
    sfx.chime(a)
  },

  // a mistake with hearts left: two rising notes, like a question
  mistake(a) {
    a.tone({ type: 'triangle', freq: 420, to: 546, dur: 0.15, peak: 0.08 })
    a.tone({ type: 'triangle', freq: 380, to: 532, at: 0.16, dur: 0.2, peak: 0.07 })
  },

  // timeout, or the last heart lost: two falling buzzes
  fail(a) {
    const filter = { type: 'lowpass', freq: 900 }
    a.tone({ type: 'sawtooth', freq: 180, to: 126, dur: 0.22, peak: 0.07, filter })
    a.tone({ type: 'sawtooth', freq: 140, to: 98, at: 0.18, dur: 0.3, peak: 0.07, filter })
  },

  purchase(a) {
    const filter = { type: 'lowpass', freq: 2200 }
    a.tone({ type: 'square', freq: 988, dur: 0.12, peak: 0.05, filter })
    a.tone({ type: 'square', freq: 1319, at: 0.08, dur: 0.3, peak: 0.05, filter })
  },

  unlock(a, at = 0) {
    ;[660, 990, 1320].forEach((freq, i) => a.tone({ type: 'triangle', freq, at: at + i * 0.09, dur: 0.3, peak: 0.1 }))
  },

  // VIP, title and rush-hour banners
  banner(a, at = 0) {
    ;[523, 659, 784, 1047, 1319].forEach((freq, i) => a.tone({ type: 'triangle', freq, at: at + i * 0.08, dur: 0.5, peak: 0.1 }))
    a.hiss({ from: 3000, to: 8000, at: at + 0.3, dur: 0.6, peak: 0.04 })
  },

  // Customer voice: one pair of notes per sign in the bubble, pairs every
  // 0.25 s, the second note 0.1 s after the first; each note lasts 0.08 s and
  // falls to 85 % of its pitch. `pairs` are pitch ratios to the customer's
  // pitch (see TUNE). Wave and pitch belong to the customer.
  voice(a, { pairs, pitch, wave, at = 0.05 }) {
    const peak = wave === 'square' ? 0.064 : 0.16
    pairs.forEach((pair, i) => pair.forEach((ratio, j) => {
      const f = pitch * ratio
      a.tone({ type: wave, freq: f, to: f * 0.85, at: at + i * 0.25 + j * 0.1, dur: 0.08, peak })
    }))
  },
}

// The tune of each sign, as ratios to the customer's pitch p (first note,
// second note). Measured on docs/video/reference_daily_2026-12-30-16-25-00.webm:
// "and", bottle, flask, cocktail and the numbers. The other words were never
// heard in a recording: their tunes are guesses (one fixed falling or rising pair each).
export const TUNE = {
  and: [1, 0.82],
  number: { 1: [1.18, 0.98], 2: [0.82, 1.09], 3: [0.92, 1.16] }, // three: 0.938/1.130 and 0.904/1.192 heard
  word: {
    bottle: [1, 0.82], flask: [1, 0.82], cocktail: [0.82, 1.09], // measured
    carrot: [1.09, 0.89], apple: [0.89, 1.09], star: [1.18, 0.92], // guesses
    pearl: [0.92, 1.12], amethyst: [1.12, 0.89], aquamarine: [0.85, 1.05], // guesses
    sunflower: [1.05, 0.85], cactus: [0.95, 1.18], bamboo: [1.15, 0.95], // guesses
  },
}

// One pair per sign of the order as written: words, number words, "and".
// A silent "one" has no sign, so no pair.
export const voicePairs = (order, lang) => translate(order, lang).map((t) =>
  t.kind === 'joiner' ? TUNE.and : t.kind === 'number' ? TUNE.number[t.qty] : TUNE.word[t.item])
