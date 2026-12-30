// Temporary plain screen (stage 1). It only reads the state and dispatches actions;
// the real SVG screen replaces it in stage 5.
import { giveEnabled } from '../core/state.js'

const words = (order) => order.map((g) => `${g.qty} × ${g.item}`).join(' + ')
const colour = (c) => (c ? ` style="color:${c === 'green' ? '#3c3' : '#f55'}"` : '')

export function renderPlain(root, state) {
  const run = state.run
  if (state.screen === 'start') {
    root.innerHTML = `
      <h1>Alien General Store</h1>
      <p>Best: ${state.profile.best}</p>
      <button data-action="daily">Open Shop</button>
      <button data-action="new">New language</button>`
    return
  }
  if (state.screen === 'results') {
    const r = run.results
    root.innerHTML = `
      <h1>Closing Time</h1>
      <p><b data-test="served">${r.served}</b> customers served · Earned ${r.earned}</p>
      <p>Best: ${r.best} ${r.newBest ? '· New best!' : `· ${r.missingForBest} short of best`}</p>
      <p>History: ${r.history.join(', ')}</p>
      <h2>Missed orders</h2>
      <ul>${r.missed.map((m) => `<li>Customer ${m.customer}: ${words(m.order)}</li>`).join('')}</ul>
      <button data-action="again">Open again</button>
      <button data-action="new">New language</button>`
    return
  }
  const fb = run.feedback
  const order = run.phase === 'entering' ? '…' : run.order.map((g, i) => {
    const f = fb?.[i]
    return `<span${colour(f?.quantity)}>${g.qty} ×</span> <span${colour(f?.category)}>${g.item}</span>`
  }).join(' + ')
  root.innerHTML = `
    <p>Score <b>${run.score}</b> · ${'♥'.repeat(run.lives)}${'♡'.repeat(3 - run.lives)} · Combo ${run.combo}</p>
    <p>Customer ${run.customer} · Served ${run.served} · ${run.mode} seed ${run.seed} · ${run.phase}</p>
    <h2>Order: ${order}</h2>
    <p>Tray: [${run.tray.join(', ')}]</p>
    <p>${run.shelf.map((id) => `<button data-item="${id}">${id}</button>`).join(' ')}</p>
    <p>
      <button data-action="clear">Clear</button>
      <button data-action="give" ${giveEnabled(state) ? '' : 'disabled'}>Give</button>
    </p>`
}
