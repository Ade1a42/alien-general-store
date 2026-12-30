// Every measured number in one place (docs/REFERENCE_NOTES.md, docs/CAPTURE_NOTES.md).

export const LIVES = 3
export const MAX_TRAY = 6
export const MAX_QTY = 3

// Milliseconds, measured from the Give click on the reference.
export const TIMING = {
  leave: 1100, // served customer starts to leave
  next: 1410, // next customer appears
  bubble: 250, // order bubble shows this long after the customer appears
  closing: 2200, // results appear after the last heart is lost
}

export const POINTS = {
  oneKind: 10,
  moreKinds: 13,
  comboEvery: 3,
  comboMax: 5,
  vipTip: 30,
}

// How many kinds an order has after the tutorial, by customer number.
// Weights follow the live counts (CAPTURE_NOTES, 68 orders); small sample.
export const KIND_BANDS = [
  { upTo: 13, weights: { 1: 4, 2: 19, 3: 1 } },
  { upTo: 40, weights: { 1: 10, 2: 16, 3: 8 } },
  { upTo: Infinity, weights: { 2: 4, 3: 6 } },
]
