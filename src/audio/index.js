// Game events -> sounds. Knows nothing about the screen; reads only events.
import { hash, stream } from '../core/rng.js'
import { createEngine } from './engine.js'
import { createMusic } from './music.js'
import { sfx, syllablesFor } from './sfx.js'

// Customer voice: pitch about 200-500 Hz and sine or square, per customer.
export function voiceOf(seed, customer) {
  const r = stream(hash(`voice:${seed}:${customer}`))
  return { pitch: 200 + r.float() * 300, wave: r.float() < 0.5 ? 'sine' : 'square' }
}

export function createSound(options) {
  const audio = createEngine(options)
  const music = createMusic(audio, options)

  function play(events, state) {
    let vipBanner = false
    for (const e of events) {
      switch (e.type) {
        case 'added': sfx.press(audio); break
        case 'served':
          sfx.success(audio)
          if (e.vip) { vipBanner = true; sfx.banner(audio, 0.15) }
          break
        case 'mistake': sfx.mistake(audio); break
        case 'timeout': case 'gameOver': sfx.fail(audio); break
        case 'unlocked': sfx.unlock(audio, 0.3); break
        case 'titleUp': sfx.banner(audio, vipBanner ? 1.5 : 0.2); break
        case 'rushHour': sfx.banner(audio, 0); break
        case 'bought': sfx.purchase(audio); break
        case 'used': sfx.powerUp(audio); break
        case 'orderShown': {
          const run = state.run
          sfx.voice(audio, { syllables: syllablesFor(run.order), ...voiceOf(run.seed, run.customer) })
          break
        }
        case 'sound': audio.setMuted(!e.on); break
        default: break // clear, menus, language and share make no sound
      }
    }
  }

  return {
    // call on every user gesture; starts audio and music the first time
    gesture(soundOn) {
      const first = !audio.context
      audio.unlock()
      if (first) { audio.setMuted(!soundOn); music.start() }
    },
    play,
    audio,
    music,
  }
}
