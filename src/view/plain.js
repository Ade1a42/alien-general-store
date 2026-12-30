// Temporary plain screen (stages 1-4). It only reads the state; the real SVG
// screen replaces it in stage 5.
import { TITLES, VIP_EVERY } from '../core/config.js'
import { cannotBuy, priceOf } from '../core/merchant.js'
import { languagesDecoded } from '../core/profile.js'
import { squaresText } from '../core/results.js'
import { giveEnabled, patienceLeft } from '../core/state.js'
import { t } from '../i18n/index.js'
import { translate } from '../language/translate.js'
import { INK, inkFor, tokenSvg, wordGlyph } from './glyphs.js'

const words = (order) => order.map((g) => `${g.qty} × ${g.item}`).join(' + ')
const langName = (run, L) => (run.mode === 'daily' ? t(L, 'dailyAlien') : t(L, 'languageN', { n: run.seed }))

export function renderPlain(root, state, extra = {}) {
  const L = state.profile.uiLang
  const run = state.run
  const top = `<p>
    <button data-action="lang">${t(L, state.screen === 'shop' || state.screen === 'merchant' ? 'langButton' : 'langButtonMenu')}</button>
    <button data-action="sound">${t(L, state.profile.sound ? 'soundOn' : 'soundOff')}</button></p>`

  if (state.screen === 'start') {
    const p = state.profile
    const returning = Object.keys(p.languages).length > 0
    root.innerHTML = `${top}
      <h1>${t(L, 'gameTitle')}</h1>
      <p style="white-space:pre-line">${t(L, 'tagline')}</p>
      ${returning
        ? `<p><b data-test="best">${t(L, 'served', { n: p.best })}</b> ${t(L, 'myBest')}</p>
           <p>${t(L, `title_${TITLES[p.bestTitle].id}`)} · ${t(L, 'titleOf', { n: p.bestTitle + 1 })}</p>
           <p>${t(L, 'languagesDecoded', { n: languagesDecoded(p) })}</p>`
        : `<p>${t(L, 'taglineFast')}</p>`}
      <button data-action="daily">${t(L, 'openShop')}</button>
      <button data-action="new">${t(L, 'newLanguage')}</button>`
    return
  }

  if (state.screen === 'share') {
    root.innerHTML = `${top}
      <h1>${t(L, 'closingTime')}</h1>
      <img data-test="share" src="${extra.shareImage ?? ''}" width="320" height="320" alt="">
      <p>${t(L, 'saveHint')}</p>
      ${globalThis.navigator?.share ? `<button data-action="nativeShare">${t(L, 'share')}</button>` : ''}
      <a download="alien-general-store.png" href="${extra.shareImage ?? ''}"><button>${t(L, 'saveImage')}</button></a>
      <button data-action="back">${t(L, 'back')}</button>`
    return
  }

  if (state.screen === 'results') {
    const r = run.results
    root.innerHTML = `${top}
      <h1>${t(L, 'closingTime')}</h1>
      <p><b data-test="served">${r.served}</b> ${t(L, 'customersServed')}</p>
      <p>${t(L, `title_${TITLES[r.title].id}`)} ${r.newTitle ? t(L, 'newTitle') : ''}</p>
      <p>${r.newBest ? (r.previousBest > 0 ? t(L, 'newBest') : '') : t(L, 'missingForBest', { best: r.best, n: r.missingForBest })}</p>
      <p>${t(L, 'earned')} ${r.earned}</p>
      <p>${t(L, 'bestHere', { lang: langName(run, L), n: r.best })} ${r.newBest && r.previousBest > 0 ? t(L, 'newMark') : ''}</p>
      ${r.history ? `<p data-test="history">${squaresText(r.history)}</p>` : ''}
      <h2>${t(L, 'missedOrders')}</h2>
      <ul>${r.missed.map((m) => `<li>${translate(m.order, run.language).map((tk) => tokenSvg(tk, run.language, () => INK.fresh)).join('')} = ${words(m.order)}</li>`).join('')}</ul>
      <button data-action="share">${t(L, 'share')}</button>
      <button data-action="again">${t(L, 'openAgain')}</button>
      <button data-action="new">${t(L, 'newLanguage')}</button>`
    return
  }

  if (state.screen === 'merchant') {
    root.innerHTML = `${top}
      <h1>${t(L, 'merchant')}</h1><p>🪙 ${run.score}</p>
      ${['magnifier', 'hourglass', 'pass', 'potion'].map((w) => `<p><button data-buy="${w}" ${cannotBuy(run, w) ? 'disabled' : ''}>${t(L, `ware_${w}`)} · ${priceOf(w, run.bought[w])}</button>
        ${t(L, `ware_${w}_info`)}${w === 'potion' ? '' : ' · ' + t(L, 'owned', { n: run.owned[w] })}</p>`).join('')}
      <button data-action="leaveShop">${t(L, 'backToWork')}</button>`
    return
  }

  const lang = run.language
  const bubble = run.phase === 'entering' ? '…'
    : translate(run.order, lang).map((tk) => tokenSvg(tk, lang, inkFor(run))).join('')
  const board = run.clues.map((item) =>
    `<span class="clue"><svg class="glyph" viewBox="0 0 40 40" width="32" height="32">${wordGlyph(item, lang, { category: INK.known, shape: INK.known })}</svg> = ${item}</span>`).join(' ')
  const hint = run.customer === 1 ? t(L, 'hintSign') : run.customer === 2 ? t(L, 'hintSymbols') : ''
  const toVip = VIP_EVERY - (run.customer % VIP_EVERY)
  root.innerHTML = `${top}
    <p>🪙 <b>${run.score}</b> · ${'♥'.repeat(run.lives)}${'♡'.repeat(3 - run.lives)} · ${run.combo >= 2 ? t(L, 'combo', { n: run.combo }) : ''}</p>
    <p>${t(L, `title_${TITLES[run.title].id}`)} · ${t(L, 'customerN', { n: run.customer })} ·
      ${toVip === VIP_EVERY ? t(L, 'vipHere') : toVip === 1 ? t(L, 'vipNext') : t(L, 'vipIn', { n: toVip })} · ${langName(run, L)}</p>
    <p><meter data-test="patience" min="0" max="1" low="0.34" high="0.67" optimum="1" value="${patienceLeft(run, state.t) ?? 1}"></meter> ${run.phase}</p>
    <p class="board">${t(L, 'wordOfDay')}: ${board}</p>
    <div class="bubble" data-test="bubble">${bubble}</div>
    ${run.magnified ? `<p>🔍 ${words(run.order)}</p>` : ''}
    <p class="hint">${hint}</p>
    <p>${run.tray.length ? run.tray.join(', ') : t(L, 'tapItems')}</p>
    <p>${['magnifier', 'hourglass', 'pass'].filter((w) => run.owned[w]).map((w) => `<button data-use="${w}">${t(L, `ware_${w}`)} ${run.owned[w]}</button>`).join(' ')}</p>
    <p>${run.shelf.map((id) => `<button data-item="${id}"${run.newItems.includes(id) ? ' style="outline:2px solid gold"' : ''}>${id}</button>`).join(' ')}</p>
    <p>
      <button data-action="clear">${t(L, 'clear')}</button>
      <button data-action="give" ${giveEnabled(state) ? '' : 'disabled'}>${t(L, 'give')}</button>
    </p>`
}

export function updatePatience(root, state) {
  const bar = root.querySelector('[data-test="patience"]')
  if (bar) bar.value = patienceLeft(state.run, state.t) ?? 1
}
