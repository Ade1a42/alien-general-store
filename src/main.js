import './style.css'
import { update } from './core/reducer.js'
import { shareCard } from './core/results.js'
import { initialState } from './core/state.js'
import { dailySeed, dayKey, randomSeed } from './adapters/date.js'
import { drawShareCard } from './adapters/share.js'
import { loadProfile, saveProfile } from './adapters/storage.js'
import { SCENARIOS, applyScenario, applyScript, scriptLanguage } from './dev/scenarios.js'
import { mountApp } from './view/app.js'
import { createSound } from './audio/index.js'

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
// a scripted scenario plays normally but with the reference's language and recorded customers
const script = scenario?.script ? (window.__referenceScript ?? {}) : null
if (scenario && !script) state = applyScenario(state, scenario, now())
let extra = {}

// Buttons name an action; this turns it into a core action.
function fromButton(name) {
  switch (name) {
    // "Open again" always starts the daily language, also after a new-language run.
    case 'daily': case 'again': return { type: 'start', mode: 'daily', ...daily(), quantity, ...(script && { language: scriptLanguage(script) }) }
    case 'new': return { type: 'start', mode: 'new', seed: randomSeed(), quantity }
    case 'lang': return { type: 'setLang', lang: state.profile.uiLang === 'en' ? 'ko' : 'en' }
    case 'sound': return { type: 'setSound', on: !state.profile.sound }
    case 'nativeShare': nativeShare(); return null
    default: return { type: name } // clear, give, leaveShop, share, back
  }
}

function dispatch(action) {
  const a = action.action ? fromButton(action.action) : action
  if (!a) return
  const out = update(state, { ...a, t: now() })
  state = script ? applyScript(out.state, out.events, script) : out.state
  if (import.meta.env.DEV) window.__state = state // read by browser checks, dev server only
  for (const e of out.events) if (e.type === 'profileChanged') saveProfile(state.profile)
  if (state.screen === 'share' && !extra.shareImage) extra.shareImage = drawShareCard(shareCard(state.run), state.profile.uiLang)
  if (state.screen !== 'share') extra = {}
  app.render(state, out.events)
  if (out.events.length) { app.effects(out.events, state); sound.play(out.events, state) }
}

// Audio may only start after a user gesture; the first one also starts the music.
const sound = createSound()
for (const type of ['pointerdown', 'keydown']) {
  addEventListener(type, () => sound.gesture(state.profile.sound), { capture: true })
}

// The system share sheet, where the browser has one; Save image works everywhere.
async function nativeShare() {
  try {
    const blob = await (await fetch(extra.shareImage)).blob()
    const file = new File([blob], 'alien-general-store.png', { type: 'image/png' })
    await navigator.share({ files: [file], title: 'Alien General Store' })
  } catch { /* cancelled or unsupported */ }
}

const app = mountApp(root, { dispatch, getExtra: () => extra })
app.render(state)
// a scenario starts mid-run, so its customer has to walk in like any other
if (scenario && !script) app.effects([{ type: 'customerEnter', t: now(), customer: state.run.customer }], state)
const frame = () => { dispatch({ type: 'tick' }); requestAnimationFrame(frame) }
requestAnimationFrame(frame)
