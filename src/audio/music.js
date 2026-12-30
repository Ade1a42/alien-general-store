// Background loop (REFERENCE_NOTES section 11): a chord every 3 s, Fmaj7 Em7
// Dm7 Cmaj7, four triangles with a 0.6 s attack lasting 3.15 s, a sine bass, a
// quiet sine melody and a hi-hat. The melody uses C D E G A from C5 to G6, as
// heard on the video; which note comes when is not known, ours picks at random.
const CHORDS = [
  { notes: [174.61, 220, 261.63, 329.63], bass: 87.31 }, // Fmaj7
  { notes: [164.81, 196, 246.94, 293.66], bass: 82.41 }, // Em7
  { notes: [146.83, 174.61, 220, 261.63], bass: 73.42 }, // Dm7
  { notes: [130.81, 164.81, 196, 246.94], bass: 65.41 }, // Cmaj7
]
const BAR = 3
// C5 D5 E5 G5 A5 C6 D6 E6 G6
export const MELODY = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98]

export function createMusic(audio, { random = Math.random, setTimer = setInterval, clearTimer = clearInterval } = {}) {
  let timer = null
  let bar = 0
  let nextAt = 0

  function scheduleBar(at) {
    const chord = CHORDS[bar % CHORDS.length]
    const rel = at - audio.now
    for (const freq of chord.notes) audio.tone({ type: 'triangle', freq, at: rel, dur: 3.15, peak: 0.028, attack: 0.6, bus: 'music' })
    audio.tone({ type: 'sine', freq: chord.bass, at: rel, dur: 3.15, peak: 0.09, attack: 0.05, bus: 'music' })
    for (let beat = 0; beat < 4; beat++) {
      audio.hiss({ from: 6000, to: 9000, at: rel + beat * 0.75 + 0.375, dur: 0.05, peak: 0.012, bus: 'music' })
      if (random() < 0.55) {
        const freq = MELODY[Math.floor(random() * MELODY.length)]
        audio.tone({ type: 'sine', freq, at: rel + beat * 0.75, dur: 0.5, peak: 0.035, attack: 0.02, bus: 'music' })
      }
    }
    bar++
  }

  // Schedules a little ahead so timer jitter never causes gaps.
  function pump() {
    while (nextAt < audio.now + 1) {
      scheduleBar(Math.max(nextAt, audio.now + 0.05))
      nextAt += BAR
    }
  }

  return {
    start() {
      if (timer || !audio.context) return
      nextAt = audio.now + 0.05
      pump()
      timer = setTimer(pump, 250)
    },
    stop() { if (timer) clearTimer(timer); timer = null },
    get running() { return !!timer },
  }
}
