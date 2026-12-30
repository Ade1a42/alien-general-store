// Web Audio graph (REFERENCE_NOTES section 11): every voice ends in one master
// gain of 2.2. Mute moves the master to 0 at once, also in the middle of an
// effect; the music keeps running underneath. The context is injectable so
// tests can use a fake one.
export const MASTER_VOLUME = 2.2
export const MUSIC_VOLUME = 0.7 // the music sits 30 % below the effects (measured on the video)
const FLOOR = 0.0001 // every envelope is exponential from and to this

export function createEngine({ makeContext = () => new AudioContext() } = {}) {
  let ctx = null
  let master = null
  let musicBus = null
  let noise = null
  let muted = false

  function ensure() {
    if (ctx) return ctx
    ctx = makeContext()
    master = ctx.createGain()
    master.gain.value = muted ? 0 : MASTER_VOLUME
    master.connect(ctx.destination)
    // the music has its own low-pass filter before the master
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 2400
    const level = ctx.createGain()
    level.gain.value = MUSIC_VOLUME
    lp.connect(level).connect(master)
    musicBus = lp
    return ctx
  }

  // Browsers start audio only after a user gesture.
  function unlock() {
    ensure()
    if (ctx.state === 'suspended') ctx.resume?.()
  }

  function setMuted(value) {
    muted = value
    if (master) {
      master.gain.cancelScheduledValues?.(ctx.currentTime)
      master.gain.setValueAtTime(muted ? 0 : MASTER_VOLUME, ctx.currentTime)
    }
  }

  function noiseBuffer() {
    if (noise) return noise
    const length = Math.floor(ctx.sampleRate * 1)
    noise = ctx.createBuffer(1, length, ctx.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1
    return noise
  }

  // An exponential envelope: FLOOR -> peak (attack) -> FLOOR at start + dur.
  function envelope(gain, start, dur, peak, attack = 0.005) {
    gain.gain.setValueAtTime(FLOOR, start)
    gain.gain.exponentialRampToValueAtTime(peak, start + attack)
    gain.gain.exponentialRampToValueAtTime(FLOOR, start + dur)
  }

  // One oscillator voice. `to` = end frequency (exponential glide).
  function tone({ type = 'sine', freq, to, at = 0, dur, peak, attack, filter, bus = 'fx' }) {
    if (!ctx) return null
    const start = ctx.currentTime + at
    const osc = ctx.createOscillator()
    osc.type = type
    osc.frequency.setValueAtTime(freq, start)
    if (to) osc.frequency.exponentialRampToValueAtTime(to, start + dur)
    const gain = ctx.createGain()
    envelope(gain, start, dur, peak, attack)
    let out = osc.connect(gain)
    if (filter) {
      const f = ctx.createBiquadFilter()
      f.type = filter.type
      f.frequency.value = filter.freq
      out = gain.connect(f)
    }
    out.connect(bus === 'music' ? musicBus : master)
    osc.start(start)
    osc.stop(start + dur + 0.02)
    return osc
  }

  // Band-passed noise; the filter sweeps from `from` to `to` Hz.
  function hiss({ from, to, at = 0, dur, peak, bus = 'fx' }) {
    if (!ctx) return null
    const start = ctx.currentTime + at
    const src = ctx.createBufferSource()
    src.buffer = noiseBuffer()
    const f = ctx.createBiquadFilter()
    f.type = 'bandpass'
    f.frequency.setValueAtTime(from, start)
    f.frequency.exponentialRampToValueAtTime(to, start + dur)
    const gain = ctx.createGain()
    envelope(gain, start, dur, peak)
    src.connect(f).connect(gain).connect(bus === 'music' ? musicBus : master)
    src.start(start)
    src.stop(start + dur + 0.02)
    return src
  }

  return {
    unlock,
    setMuted,
    tone,
    hiss,
    get muted() { return muted },
    get context() { return ctx },
    get master() { return master },
    get now() { return ctx?.currentTime ?? 0 },
  }
}
