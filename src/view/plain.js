// Temporary plain screen (stage 1). It only reads the state and dispatches actions;
// the real SVG screen replaces it in stage 5.
import { TITLES, VIP_EVERY } from '../core/config.js'
import { cannotBuy, priceOf } from '../core/merchant.js'
import { giveEnabled, patienceLeft } from '../core/state.js'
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
  if (state.screen === 'merchant') {
    root.innerHTML = `
      <h1>Wandering Merchant</h1><p>Coins: ${run.score}</p>
      ${['magnifier', 'hourglass', 'pass', 'potion'].map((w) => `<p><button data-buy="${w}" ${cannotBuy(run, w) ? 'disabled' : ''}>${w} · ${priceOf(w, run.bought[w])}</button> owned ${run.owned[w] ?? '-'}</p>`).join('')}
      <button data-action="leaveShop">Back to work</button>`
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
    <p>${TITLES[run.title].id} · Customer ${run.customer}${run.customer % VIP_EVERY === 0 ? ' · VIP' : ''} · Served ${run.served} · ${run.phase} · ${run.mode === 'daily' ? 'Daily Alien' : 'Language ' + run.languageId}</p>
    <p>Patience: <meter data-test="patience" min="0" max="1" low="0.34" high="0.67" optimum="1" value="${patienceLeft(run, state.t) ?? 1}"></meter></p>
    ${run.magnified ? `<p>Magnifier: ${run.order.map((g) => `${g.qty} × ${g.item}`).join(' + ')}</p>` : ''}
    <p class="board">Word of the day: ${board}</p>
    <div class="bubble" data-test="bubble">${bubble}</div>
    <p class="hint">${hint}</p>
    <p>Tray: [${run.tray.join(', ')}]</p>
    <p>${['magnifier', 'hourglass', 'pass'].filter((w) => run.owned[w]).map((w) => `<button data-use="${w}">${w} ${run.owned[w]}</button>`).join(' ')}</p>
    <p>${run.shelf.map((id) => `<button data-item="${id}"${run.newItems.includes(id) ? ' style="outline:2px solid gold"' : ''}>${id}</button>`).join(' ')}</p>
    <p>
      <button data-action="clear">Clear</button>
      <button data-action="give" ${giveEnabled(state) ? '' : 'disabled'}>Give</button>
    </p>`
}

export function updatePatience(root, state) {
  const bar = root.querySelector('[data-test="patience"]')
  if (bar) bar.value = patienceLeft(state.run, state.t) ?? 1
}
