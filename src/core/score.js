import { POINTS } from './config.js'

// points = base + speed + combo + tip. `combo` is the combo after this success.
// `speed` comes from the patience bar (stage 3); 0 while there is no bar.
export function orderPoints({ kinds, combo, speed = 0, vip = false }) {
  const base = kinds === 1 ? POINTS.oneKind : POINTS.moreKinds
  const streak = Math.min(POINTS.comboMax, Math.floor(combo / POINTS.comboEvery))
  return base + speed + streak + (vip ? POINTS.vipTip : 0)
}
