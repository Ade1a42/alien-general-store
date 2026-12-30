// Seeded random numbers. The core never calls Math.random.

// FNV-1a: text -> unsigned 32-bit number.
export function hash(text) {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

// mulberry32. The state is a plain number so it can live inside the game state.
export function next(state) {
  const a = (state + 0x6d2b79f5) >>> 0
  let t = a
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, a]
}

// A small mutable helper over one stream, for code that draws several numbers in a row.
export function stream(seed) {
  let s = seed >>> 0
  const float = () => { const [v, n] = next(s); s = n; return v }
  return {
    float,
    int: (min, max) => min + Math.floor(float() * (max - min + 1)),
    pick: (list) => list[Math.floor(float() * list.length)],
    weighted(weights) {
      const entries = Object.entries(weights)
      let r = float() * entries.reduce((sum, [, w]) => sum + w, 0)
      for (const [key, w] of entries) if ((r -= w) < 0) return key
      return entries.at(-1)[0]
    },
    shuffle(list) {
      const out = list.slice()
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(float() * (i + 1))
        ;[out[i], out[j]] = [out[j], out[i]]
      }
      return out
    },
    get state() { return s },
  }
}

// Independent streams from one seed, e.g. split(seed, 'orders').
export const split = (seed, label) => hash(`${seed >>> 0}:${label}`)
