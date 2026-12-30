// Every choice a language makes, with weights.
// Measured = counts from 36 reference languages (docs/REFERENCE_NOTES.md section 3).
// Ours = TEST.md asks for it, the reference never shows it (docs/PLAN.md, U1).

export const CATEGORY_PLACE = { above: 15, left: 14, around: 7 } // measured
export const NUMBER_PLACE = { after: 24, before: 12 } // measured
export const MARK_PLACE = { beside: 22, above: 14 } // measured
export const MARK_STYLE = { dash: 17, square: 11, slash: 5, dot: 3 } // measured
export const ONE_SILENT = { no: 24, yes: 12 } // measured: "one" written with one mark, or no number word
export const HAND = { straight: 1, curved: 1 } // both seen, odds unknown

// How a quantity is written. Daily languages always use marks, like every
// reference daily. New languages sometimes use the other three (ours).
export const QUANTITY = {
  daily: { marks: 1 },
  new: { marks: 70, position: 10, rotation: 10, repetition: 10 },
}

// Drawn sign families (src/view/glyphs.js). A language picks 4 category signs
// and one number sign (docs/FIX_LIST.md group 3: only families seen in the reference).
export const CATEGORY_SIGNS = ['bowl', 'double', 'bracket', 'peak', 'diamond', 'frame'] // the six families seen
export const NUMBER_SIGNS = ['hand', 'spiral', 'eye', 'cup', 'trident', 'corner'] // claw, spiral (square when straight), eye, cup, trident, L
// Signs that look the same turned upside down can't carry a rotation.
export const ROTATION_SAFE = ['hand', 'spiral', 'cup', 'trident', 'corner']
