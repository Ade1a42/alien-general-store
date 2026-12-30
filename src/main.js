import './style.css'
import { update } from './core/reducer.js'
import { initialState } from './core/state.js'
import { dailySeed, randomSeed } from './adapters/date.js'
import { SCENARIOS, applyScenario } from './dev/scenarios.js'
import { renderPlain } from './view/plain.js'

const root = document.querySelector('#app')
const params = new URLSearchParams(location.search)
const now = () => performance.now()

// `?seed=N` fixes the daily seed so a run can be repeated; normal play uses the date.
const daySeed = () => (params.has('seed') ? Number(params.get('seed')) : dailySeed())
// `?quantity=position|rotation|repetition|marks` forces how quantities are written (testing).
const quantity = params.get('quantity') ?? undefined

let state = initialState()
const scenario = SCENARIOS[params.get('scenario')]
if (scenario) state = applyScenario(state, scenario, now())

function dispatch(action) {
  const out = update(state, { ...action, t: now() })
  state = out.state
  if (out.events.length || action.type !== 'tick') renderPlain(root, state)
}

// Items react on press, every other button on click (REFERENCE_NOTES section 8).
root.addEventListener('pointerdown', (e) => {
  const item = e.target.closest('[data-item]')?.dataset.item
  if (item) dispatch({ type: 'add', item })
})
root.addEventListener('click', (e) => {
  const action = e.target.closest('[data-action]')?.dataset.action
  if (action === 'daily' || action === 'again') dispatch({ type: 'start', mode: 'daily', seed: daySeed(), quantity })
  if (action === 'new') dispatch({ type: 'start', mode: 'new', seed: randomSeed(), quantity })
  if (action === 'clear') dispatch({ type: 'clear' })
  if (action === 'give') dispatch({ type: 'give' })
})

const frame = () => { dispatch({ type: 'tick' }); requestAnimationFrame(frame) }
renderPlain(root, state)
requestAnimationFrame(frame)
