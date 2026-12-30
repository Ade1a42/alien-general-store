// Temporary plain screen (stage 1). It only reads the state and dispatches actions;
// the real SVG screen replaces it in stage 5.
import { giveEnabled } from '../core/state.js'
import { translate } from '../language/translate.js'
import { INK, inkFor, tokenSvg, wordGlyph } from './glyphs.js'

const words = (order) => order.map((g) => `${g.qty} × ${g.item}`).join(' + ')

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
  const lang = run.language
  const bubble = run.phase === 'entering' ? '…'
    : translate(run.order, lang).map((tk) => tokenSvg(tk, lang, inkFor(run))).join('')
  const board = run.clues.map((item) =>
    `<span class="clue"><svg class="glyph" viewBox="0 0 40 40" width="32" height="32">${wordGlyph(item, lang, { category: INK.known, shape: INK.known })}</svg> = ${item}</span>`).join(' ')
  const hint = run.customer === 1 ? 'Give the item shown on the sign' : run.customer === 2 ? 'The symbols look like the items' : ''
  root.innerHTML = `
    <p>Score <b>${run.score}</b> · ${'♥'.repeat(run.lives)}${'♡'.repeat(3 - run.lives)} · Combo ${run.combo}</p>
    <p>Customer ${run.customer} · Served ${run.served} · ${run.phase} · ${run.mode === 'daily' ? 'Daily Alien' : 'Language ' + run.languageId}</p>
    <p class="board">Word of the day: ${board}</p>
    <div class="bubble" data-test="bubble">${bubble}</div>
    <p class="hint">${hint}</p>
    <p>Tray: [${run.tray.join(', ')}]</p>
    <p>${run.shelf.map((id) => `<button data-item="${id}">${id}</button>`).join(' ')}</p>
    <p>
      <button data-action="clear">Clear</button>
      <button data-action="give" ${giveEnabled(state) ? '' : 'disabled'}>Give</button>
    </p>`
}
