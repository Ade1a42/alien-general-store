import './style.css'
import { update } from './core/reducer.js'
import { shareCard } from './core/results.js'
import { initialState } from './core/state.js'
import { dailySeed, dayKey, randomSeed } from './adapters/date.js'
import { drawShareCard } from './adapters/share.js'
import { loadProfile, saveProfile } from './adapters/storage.js'
import { SCENARIOS, applyScenario } from './dev/scenarios.js'
import { renderPlain, updatePatience } from './view/plain.js'

const root = document.querySelector('#app')
const params = new URLSearchParams(location.search)
const now = () => performance.now()

// `?seed=N` fixes the daily seed so a run can be repeated; normal play uses the date.
const daily = () => params.has('seed')
  ? { seed: Number(params.get('seed')), languageId: `daily:seed${params.get('seed')}` }
  : { seed: dailySeed(), languageId: `daily:${dayKey()}` }
// `?quantity=position|rotation|repetition|marks` forces how quantities are written (testing).
const quantity = params.get('quantity') ?? undefined

let state = initialState(loadProfile())
const scenario = SCENARIOS[params.get('scenario')]
if (scenario) state = applyScenario(state, scenario, now())
let extra = {}

function dispatch(action) {
  const out = update(state, { ...action, t: now() })
  state = out.state
  if (import.meta.env.DEV) window.__state = state // read by browser checks, dev server only
  for (const e of out.events) if (e.type === 'profileChanged') saveProfile(state.profile)
  if (state.screen === 'share' && !extra.shareImage) extra.shareImage = drawShareCard(shareCard(state.run), state.profile.uiLang)
  if (state.screen !== 'share') extra = {}
  if (out.events.length || action.type !== 'tick') renderPlain(root, state, extra)
  else updatePatience(root, state) // only the bar moves between events
}

// Items react on press, every other button on click (REFERENCE_NOTES section 8).
root.addEventListener('pointerdown', (e) => {
  const item = e.target.closest('[data-item]')?.dataset.item
  if (item) dispatch({ type: 'add', item })
})
root.addEventListener('click', (e) => {
  const buy = e.target.closest('[data-buy]')?.dataset.buy
  if (buy) dispatch({ type: 'buy', ware: buy })
  const use = e.target.closest('[data-use]')?.dataset.use
  if (use) dispatch({ type: 'use', ware: use })
  const action = e.target.closest('[data-action]')?.dataset.action
  // "Open again" always starts the daily language, also after a new-language run.
  if (action === 'daily' || action === 'again') dispatch({ type: 'start', mode: 'daily', ...daily(), quantity })
  if (action === 'new') dispatch({ type: 'start', mode: 'new', seed: randomSeed(), quantity })
  if (action === 'clear') dispatch({ type: 'clear' })
  if (action === 'give') dispatch({ type: 'give' })
  if (action === 'leaveShop') dispatch({ type: 'leaveShop' })
  if (action === 'lang') dispatch({ type: 'setLang', lang: state.profile.uiLang === 'en' ? 'ko' : 'en' })
  if (action === 'sound') dispatch({ type: 'setSound', on: !state.profile.sound })
  if (action === 'share') dispatch({ type: 'share' })
  if (action === 'back') dispatch({ type: 'back' })
  if (action === 'nativeShare') nativeShare()
})

// The system share sheet, where the browser has one; Save image works everywhere.
async function nativeShare() {
  try {
    const blob = await (await fetch(extra.shareImage)).blob()
    const file = new File([blob], 'alien-general-store.png', { type: 'image/png' })
    await navigator.share({ files: [file], title: 'Alien General Store' })
  } catch { /* cancelled or unsupported */ }
}

const frame = () => { dispatch({ type: 'tick' }); requestAnimationFrame(frame) }
renderPlain(root, state)
requestAnimationFrame(frame)
