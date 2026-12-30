import { TITLES } from './config.js'

// What the share card shows (a 1080 x 1080 picture, drawn by src/adapters/share.js).
// The card always carries the history squares, also for a new language.
export function shareCard(run) {
  return {
    served: run.served,
    title: TITLES[run.title].id,
    titleIndex: run.title,
    squares: run.history.slice(),
    languageId: run.languageId,
    mode: run.mode,
    seed: run.seed,
  }
}

// History squares as text (also used for the copied share text).
// The reference prints them as emoji; a VIP served on the first try is a star.
export const SQUARE = { first: '🟩', vip: '🌟', retry: '🟨', lost: '🟥' }
export const squaresText = (history) => history.map((h) => SQUARE[h]).join('')
