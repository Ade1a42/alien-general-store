// Game events -> sounds. Knows nothing about the screen; reads only events.
import { hash, stream } from '../core/rng.js'
import { createEngine } from './engine.js'
import { createMusic } from './music.js'
import { shelfSize } from '../core/progress.js'
import { sfx, voicePairs } from './sfx.js'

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
          // the new-item sound comes 1.1 s after the Give that unlocks items (measured on the video)
          if (shelfSize(state.run.served) > state.run.shelf.length) sfx.unlock(audio, 1.1)
          if (e.vip) { vipBanner = true; sfx.banner(audio, 0.15) }
          break
        case 'mistake': sfx.mistake(audio); break
        case 'timeout': case 'gameOver': sfx.fail(audio); break
        case 'titleUp': sfx.banner(audio, vipBanner ? 1.5 : 0.2); break
        case 'rushHour': sfx.banner(audio, 0); break
        case 'bought': sfx.purchase(audio); break
        case 'used':
          sfx.powerUp(audio)
          if (e.ware === 'pass' && shelfSize(state.run.served) > state.run.shelf.length) sfx.unlock(audio, 1.1)
          break
        case 'orderShown': {
          const run = state.run
          sfx.voice(audio, { pairs: voicePairs(run.order, run.language), ...voiceOf(run.seed, run.customer) })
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
