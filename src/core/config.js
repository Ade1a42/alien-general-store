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
  timeoutLeave: 1400, // timed-out customer starts to leave (from the deadline)
  timeoutNext: 1700, // next customer after a timeout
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

export const VIP_EVERY = 10
export const PATIENCE_FROM = 6 // first customer with a patience bar
export const RUSH_HOUR_AT = 31 // "RUSH HOUR" banner; patience starts its slower decline here

// Shelf size by customers served; each step after the first completes a category.
export const SHELF_STEPS = [
  { served: 0, items: 2 },
  { served: 6, items: 3 },
  { served: 10, items: 6 },
  { served: 17, items: 9 },
  { served: 40, items: 12 },
]
export const SHELF_PAGE = 6 // items per shelf page (2 rows of 3)

// Title ladder by customers served (a Pass counts as served).
export const TITLES = [
  { id: 'trainee', served: 0 },
  { id: 'cashier', served: 8 },
  { id: 'sharpEyed', served: 18 },
  { id: 'interpreter', served: 30 },
  { id: 'manager', served: 45 },
  { id: 'legendary', served: 65 },
]

// Merchant wares: first price; each purchase makes the next one x1.5, rounded half up.
export const WARES = {
  magnifier: 50, // draws the items above the words of this order
  hourglass: 30, // refills the patience bar
  pass: 120, // the customer leaves: no points, combo kept, counts as served
  potion: 80, // +1 heart at once; not sold at full hearts
}
export const PRICE_GROWTH = 1.5
