import { describe, it, expect } from 'vitest'
import { createEngine, MASTER_VOLUME, MUSIC_VOLUME } from '../src/audio/engine.js'
import { createSound, voiceOf } from '../src/audio/index.js'
import { createMusic, MELODY } from '../src/audio/music.js'
import { TUNE, sfx, voicePairs } from '../src/audio/sfx.js'
import { REFERENCE_LANGUAGE } from '../src/dev/scenarios.js'

// A fake AudioContext that records every node and parameter change.
function fakeContext() {
  const ctx = { currentTime: 0, sampleRate: 8000, state: 'running', destination: { kind: 'destination' }, nodes: [] }
  const param = (value = 0) => ({
    value, events: [],
    setValueAtTime(v, t) { this.events.push(['set', v, t]); this.value = v },
    exponentialRampToValueAtTime(v, t) { this.events.push(['exp', v, t]) },
    cancelScheduledValues(t) { this.events.push(['cancel', t]) },
  })
  const node = (kind, extra = {}) => {
    const n = { kind, connections: [], connect(to) { this.connections.push(to); return to }, ...extra }
    ctx.nodes.push(n)
    return n
  }
  ctx.createGain = () => node('gain', { gain: param(1) })
  ctx.createOscillator = () => node('osc', { type: 'sine', frequency: param(440), start(t) { this.startAt = t }, stop(t) { this.stopAt = t } })
  ctx.createBiquadFilter = () => node('filter', { type: 'lowpass', frequency: param(350) })
  ctx.createBufferSource = () => node('noise', { start(t) { this.startAt = t }, stop(t) { this.stopAt = t } })
  ctx.createBuffer = (ch, len) => ({ getChannelData: () => new Float32Array(len) })
  ctx.resume = () => {}
  return ctx
}

const setup = () => {
  const ctx = fakeContext()
  const engine = createEngine({ makeContext: () => ctx })
  engine.unlock()
  return { ctx, engine, oscs: () => ctx.nodes.filter((n) => n.kind === 'osc') }
}

describe('sound recipes', () => {
  it('item press: triangle 1400 -> 840 Hz in 0.06 s plus a 500 Hz sine', () => {
    const { engine, oscs } = setup()
    sfx.press(engine)
    const [tri, sine] = oscs()
    expect(tri.type).toBe('triangle')
    expect(tri.frequency.events).toEqual([['set', 1400, 0], ['exp', 840, 0.06]])
    expect(sine.type).toBe('sine')
    expect(sine.frequency.value).toBe(500)
  })

  it('every envelope is exponential from and to 0.0001', () => {
    const { ctx, engine } = setup()
    sfx.success(engine)
    const gains = ctx.nodes.filter((n) => n.kind === 'gain' && n.gain.events.length)
    for (const g of gains) {
      expect(g.gain.events[0][1]).toBe(0.0001)
      expect(g.gain.events.at(-1)).toEqual(expect.arrayContaining(['exp', 0.0001]))
    }
  })

  it('success: noise sweep, bells at 0.12 and 0.20 s, C major chord', () => {
    const { ctx, engine, oscs } = setup()
    sfx.success(engine)
    expect(ctx.nodes.filter((n) => n.kind === 'noise')).toHaveLength(1)
    const starts = Object.fromEntries(oscs().map((o) => [o.frequency.events[0][1], o.startAt]))
    expect(starts[1568]).toBeCloseTo(0.12)
    expect(starts[2093]).toBeCloseTo(0.2)
    expect([starts[523], starts[659], starts[784]]).toEqual([0.12, 0.16, 0.2].map((v) => expect.closeTo(v)))
  })

  it('power-ups: the bells and chord without the noise', () => {
    const { ctx, engine } = setup()
    sfx.powerUp(engine)
    expect(ctx.nodes.filter((n) => n.kind === 'noise')).toHaveLength(0)
    expect(ctx.nodes.filter((n) => n.kind === 'osc')).toHaveLength(5)
  })

  it('voice: one pair per sign (1 kind = 4 notes, 2 kinds = 10 when "one" is written)', () => {
    const lang = REFERENCE_LANGUAGE // "one" is written with one mark
    expect(voicePairs([{ item: 'bottle', qty: 1 }], lang)).toEqual([TUNE.word.bottle, TUNE.number[1]])
    const two = voicePairs([{ item: 'flask', qty: 2 }, { item: 'bottle', qty: 1 }], lang)
    expect(two).toEqual([[1, 0.82], [0.82, 1.09], [1, 0.82], [1, 0.82], [1.18, 0.98]]) // flask two and bottle one
    expect(two.flat()).toHaveLength(10)
    expect(voicePairs([{ item: 'bottle', qty: 1 }], { ...lang, quantity: { ...lang.quantity, oneSilent: true } })).toHaveLength(1)
    expect(voicePairs([{ item: 'cocktail', qty: 3 }], lang)).toEqual([[0.82, 1.09], [0.92, 1.16]])
  })

  it('voice: pairs every 0.25 s, second note after 0.1 s, at the ratios of the customer\'s pitch', () => {
    const { engine, oscs } = setup()
    sfx.voice(engine, { pairs: [[1, 0.82], [1.18, 0.98]], pitch: 300, wave: 'sine' })
    const o = oscs()
    expect(o).toHaveLength(4)
    expect(o[1].startAt - o[0].startAt).toBeCloseTo(0.1)
    expect(o[2].startAt - o[0].startAt).toBeCloseTo(0.25)
    expect(o.map((x) => x.frequency.events[0][1])).toEqual([300, 300 * 0.82, 300 * 1.18, 300 * 0.98].map((f) => expect.closeTo(f)))
    expect(o[0].frequency.events[1][1]).toBeCloseTo(300 * 0.85)
    const v = voiceOf(1, 2)
    expect(v.pitch).toBeGreaterThanOrEqual(200)
    expect(v.pitch).toBeLessThanOrEqual(500)
    expect(voiceOf(1, 2)).toEqual(v)
  })
})

describe('mute and overlap', () => {
  it('master is 2.2; muting during an effect drops it to 0 at once, unmuting restores it', () => {
    const { ctx, engine } = setup()
    expect(engine.master.gain.value).toBe(MASTER_VOLUME)
    sfx.banner(engine)
    ctx.currentTime = 0.2 // in the middle of the banner sound
    engine.setMuted(true)
    expect(engine.master.gain.events.at(-1)).toEqual(['set', 0, 0.2])
    ctx.currentTime = 0.5
    engine.setMuted(false)
    expect(engine.master.gain.events.at(-1)).toEqual(['set', MASTER_VOLUME, 0.5])
  })

  it('six fast presses give six overlapping taps; nothing is cut off', () => {
    const { engine, oscs } = setup()
    for (let i = 0; i < 6; i++) sfx.press(engine)
    expect(oscs().filter((o) => o.type === 'triangle')).toHaveLength(6)
  })

  it('events map to sounds; Clear, menus, language and Share are silent', () => {
    const ctx = fakeContext()
    const sound = createSound({ makeContext: () => ctx, setTimer: () => 1, clearTimer: () => {} })
    sound.gesture(true)
    const before = ctx.nodes.length
    sound.play([{ type: 'cleared' }, { type: 'profileChanged' }, { type: 'shopClosed' }], { run: null })
    expect(ctx.nodes.length).toBe(before)
    sound.play([{ type: 'added' }], { run: null })
    expect(ctx.nodes.length).toBeGreaterThan(before)
  })

  it('a saved "sound off" starts muted; the music still runs underneath', () => {
    const ctx = fakeContext()
    const sound = createSound({ makeContext: () => ctx, setTimer: () => 1, clearTimer: () => {} })
    sound.gesture(false)
    expect(sound.audio.master.gain.value).toBe(0)
    expect(sound.music.running).toBe(true)
    sound.play([{ type: 'sound', on: true }], {})
    expect(sound.audio.master.gain.value).toBe(MASTER_VOLUME)
  })
})

describe('new-item sound', () => {
  it('plays 1.1 s after the Give that unlocks items, not when the next customer comes', () => {
    const ctx = fakeContext()
    const sound = createSound({ makeContext: () => ctx })
    sound.gesture(true)
    const state = { run: { served: 6, shelf: ['a', 'b'], order: [], language: REFERENCE_LANGUAGE } } // 6 served: a third item is due
    const before = ctx.nodes.length
    sound.play([{ type: 'served', points: 10, combo: 1 }], state)
    const unlockNotes = ctx.nodes.slice(before).filter((n) => n.kind === 'osc' && [660, 990, 1320].includes(n.frequency.events[0]?.[1]))
    expect(unlockNotes.map((n) => n.startAt - ctx.currentTime)).toEqual([1.1, 1.19, 1.28].map((t) => expect.closeTo(t)))
    const after = ctx.nodes.length
    sound.play([{ type: 'unlocked', items: ['c'] }], state)
    expect(ctx.nodes.length).toBe(after) // the unlock itself is silent
  })
})

describe('music', () => {
  it('is 30 % quieter than before and its melody uses C D E G A from C5 to G6', () => {
    const { ctx, engine } = setup()
    expect(MUSIC_VOLUME).toBe(0.7)
    expect(ctx.nodes.some((n) => n.kind === 'gain' && n.gain.value === 0.7)).toBe(true)
    const music = createMusic(engine, { random: () => 0.1, setTimer: () => 1, clearTimer: () => {} })
    music.start()
    const melody = ctx.nodes.filter((n) => n.kind === 'osc' && n.type === 'sine' && n.frequency.events[0]?.[1] > 500)
    expect(melody.length).toBeGreaterThan(0)
    for (const n of melody) expect(MELODY).toContain(n.frequency.events[0][1])
    expect(MELODY[0]).toBeCloseTo(523.25)
    expect(MELODY.at(-1)).toBeCloseTo(1567.98)
  })

  it('a chord every 3 s: four triangles and a bass, attack 0.6 s', () => {
    const { ctx, engine } = setup()
    const music = createMusic(engine, { random: () => 0.9, setTimer: () => 1, clearTimer: () => {} })
    music.start()
    const tri = ctx.nodes.filter((n) => n.kind === 'osc' && n.type === 'triangle')
    expect(tri).toHaveLength(4)
    const gain = ctx.nodes.find((n) => n.kind === 'gain' && n.gain.events[1]?.[1] === 0.028)
    expect(gain.gain.events[1][2] - gain.gain.events[0][2]).toBeCloseTo(0.6)
  })
})
