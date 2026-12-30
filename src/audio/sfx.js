// Sound recipes measured on the reference (REFERENCE_NOTES section 11).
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

  // Customer voice: syllables in pairs every 0.25 s, each 0.08 s falling to 85 %
  // of its pitch; 2 to 10 syllables, more for longer orders. Wave and pitch
  // belong to the customer.
  voice(a, { syllables, pitch, wave, at = 0.05 }) {
    const peak = wave === 'square' ? 0.064 : 0.16
    for (let i = 0; i < syllables; i++) {
      const pair = Math.floor(i / 2)
      const t = at + pair * 0.25 + (i % 2) * 0.1
      const f = pitch * (i % 2 ? 1.12 : 1)
      a.tone({ type: wave, freq: f, to: f * 0.85, at: t, dur: 0.08, peak })
    }
  },
}

// Number of syllables for an order: 2 to 10, longer orders say more.
export const syllablesFor = (order) => Math.max(2, Math.min(10, 2 * order.length + order.reduce((n, g) => n + g.qty, 0) - 1))
