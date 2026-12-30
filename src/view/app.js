// The game screen. Built once, then every render updates only what changed, so
// CSS animations can play. It reads the state and sends actions; it decides no rules.
import { LIVES, TITLES, VIP_EVERY } from '../core/config.js'
import { cannotBuy, priceOf } from '../core/merchant.js'
import { languagesDecoded } from '../core/profile.js'
import { isVip, shelfPages } from '../core/progress.js'
import { squaresText } from '../core/results.js'
import { giveEnabled, patienceLeft } from '../core/state.js'
import { t } from '../i18n/index.js'
import { translate } from '../language/translate.js'
import { customerSvg, eyeColour, lookOf } from './art/customer.js'
import { itemSvg } from './art/items.js'
import { WARE_ICON, backShelves, badge, coin, lantern, titleColour } from './art/scene.js'
import { createEffects } from './effects.js'
import { INK, inkFor, tokenSvg, wordGlyph } from './glyphs.js'

const fmt = (n) => n.toLocaleString('en-US')
const WARES = ['magnifier', 'hourglass', 'pass', 'potion']

export function mountApp(root, { dispatch, getExtra }) {
  root.innerHTML = `
  <div id="game">
    <header>
      <span class="score">${coin()}<span class="num" id="scoreBox">0</span></span>
      <span id="bestBox"></span>
      <span id="combo"></span>
      <span id="hearts"></span>
      <button class="pill" id="langBtn" data-action="lang"></button>
      <button class="pill" id="mute" data-action="sound"></button>
    </header>
    <div id="titleBar"><span id="titleName"></span><div class="gauge"><i id="gaugeFill"></i></div><span id="titleNext"></span></div>
    <div id="custBar"><span id="custNo"></span><div id="pips">${Array.from({ length: VIP_EVERY }, (_, i) => `<div class="pip${i === VIP_EVERY - 1 ? ' vip' : ''}"></div>`).join('')}</div><span id="nextVip"></span></div>
    <div id="scene">
      ${backShelves()}<div id="glow"></div>${lantern()}
      <div id="board"></div>
      <div id="customer" class="away instant"><div id="vipTag">VIP</div><div id="customerArt"></div></div>
      <div id="confused">?</div>
      <div id="patience"><div id="patienceFill"></div><i class="zone" style="left:33.3%"></i><i class="zone" style="left:66.6%"></i></div>
      <div id="bubble"></div>
      <div id="langTag"></div>
      <div id="plus"></div><div id="sparks"></div><div id="banner"></div>
    </div>
    <div id="coach"></div>
    <div id="trayBar"><div id="tray"></div>
      <button class="btn" id="clearBtn" data-action="clear"></button>
      <button class="btn" id="giveBtn" data-action="give"></button></div>
    <div id="itemBar"></div>
    <div id="shelf"></div>

    <div class="overlay" id="start"><button class="pill" id="ovLang" data-action="lang"></button><div class="inner"></div></div>
    <div class="overlay" id="results"><button class="pill" data-action="lang"></button><div class="inner"></div></div>
    <div class="overlay" id="share"><button class="pill" data-action="lang"></button><div class="inner"></div></div>
    <div class="overlay" id="shop"><div class="inner"></div></div>
  </div>`

  const $ = (sel) => root.querySelector(sel)
  const memo = {}
  const changed = (key, value) => {
    const v = JSON.stringify(value)
    if (memo[key] === v) return false
    memo[key] = v
    return true
  }
  const view = { page: 0, mood: 'idle', shownScore: 0 }
  const fx = createEffects(root, view)

  // Items react on press, every other button on click (REFERENCE_NOTES section 8).
  root.addEventListener('pointerdown', (e) => {
    const item = e.target.closest('[data-item]')
    if (item) { dispatch({ type: 'add', item: item.dataset.item }); fx.tap(item) }
  })
  root.addEventListener('click', (e) => {
    const el = e.target.closest('[data-action],[data-buy],[data-use],[data-page]')
    if (!el) return
    if (el.dataset.buy) dispatch({ type: 'buy', ware: el.dataset.buy })
    else if (el.dataset.use) dispatch({ type: 'use', ware: el.dataset.use })
    else if (el.dataset.page) { view.page += +el.dataset.page; memo.shelf = null; render(lastState) }
    else dispatch({ action: el.dataset.action })
  })

  let lastState = null
  // `events` = what just happened; a sale leaves the score to the count-up effect.
  function render(state, events = []) {
    lastState = state
    const L = state.profile.uiLang
    const run = state.run
    document.documentElement.lang = L

    // header
    if (changed('lang', [L, state.screen, state.profile.sound])) {
      $('#langBtn').textContent = t(L, 'langButton')
      root.querySelectorAll('.overlay > [data-action="lang"]').forEach((b) => { b.textContent = t(L, 'langButtonMenu') })
      $('#mute').textContent = t(L, state.profile.sound ? 'soundOn' : 'soundOff')
      $('#clearBtn').textContent = t(L, 'clear')
      $('#giveBtn').textContent = t(L, 'give')
    }
    const lives = run?.lives ?? LIVES
    $('#hearts').textContent = '♥'.repeat(lives) + '♡'.repeat(LIVES - lives)
    const combo = run?.combo ?? 0
    if (changed('combo', [combo, L])) $('#combo').textContent = combo >= 2 ? t(L, 'combo', { n: combo }) : ''
    if (!fx.countingScore && !events.some((e) => e.type === 'served')) $('#scoreBox').textContent = fmt(run?.score ?? 0)
    // once the run is over the header keeps showing the best from before it, as the reference does
    const prevBest = run ? run.results?.previousBest ?? state.profile.languages[run.languageId]?.best ?? 0 : 0
    const best = $('#bestBox')
    if (run && prevBest > 0 && run.served > prevBest) { best.textContent = t(L, 'newBestBadge'); best.className = 'new' }
    else { best.textContent = run && prevBest > 0 ? t(L, run.mode === 'daily' ? 'todayBest' : 'bestScore', { n: prevBest }) : ''; best.className = '' }

    // title bar and customer bar
    const title = run?.title ?? 0
    const served = run?.served ?? 0
    if (changed('title', [title, served, L])) {
      $('#titleName').innerHTML = `${badge(title)}<span>${t(L, `title_${TITLES[title].id}`)}</span>`
      $('#titleName').style.color = titleColour(title)
      $('#gaugeFill').style.background = titleColour(title)
      const next = TITLES[title + 1]
      const from = TITLES[title].served
      $('#gaugeFill').style.width = next ? `${((served - from) / (next.served - from)) * 100}%` : '100%'
      $('#titleNext').innerHTML = next ? `${t(L, 'next')} ${badge(title + 1, 13)} ${t(L, 'more', { n: next.served - served })}` : t(L, 'topTitle')
    }
    const customer = run?.customer ?? 1
    if (changed('cust', [customer, L])) {
      $('#custNo').textContent = t(L, 'customerN', { n: customer })
      const inBlock = ((customer - 1) % VIP_EVERY) + 1
      root.querySelectorAll('.pip').forEach((p, i) => p.classList.toggle('on', i < inBlock))
      const toVip = VIP_EVERY - (customer % VIP_EVERY)
      $('#nextVip').textContent = toVip === VIP_EVERY ? t(L, 'vipHere') : toVip === 1 ? t(L, 'vipNext') : t(L, 'vipIn', { n: toVip })
    }

    // scene
    $('#scene').classList.toggle('vip', !!run && isVip(run.customer) && ['entering', 'waiting', 'served'].includes(run.phase))
    if (run && changed('board', [run.clues, run.language.seed])) {
      $('#board').innerHTML = `<div class="title">${t(L, 'wordOfDay')}</div>` + run.clues.map((item) =>
        `<div class="row" data-clue="${item}"><svg class="glyph" viewBox="0 0 40 40" width="40" height="40">${wordGlyph(item, run.language, { category: INK.cream, shape: INK.cream })}</svg> = ${itemSvg(item, 29)}</div>`).join('')
    } else if (changed('boardTitle', L) && run) {
      const tt = $('#board .title'); if (tt) tt.textContent = t(L, 'wordOfDay')
    }
    if (run && changed('customer', [run.seed, run.customer, run.look, view.mood])) {
      const look = run.look ? { ...lookOf(run.seed, run.customer, isVip(run.customer)), ...run.look } : lookOf(run.seed, run.customer, isVip(run.customer))
      $('#customerArt').innerHTML = customerSvg(look, view.mood)
      $('#confused').style.color = eyeColour(look)
      $('#customer').classList.toggle('vip', isVip(run.customer))
    }
    if (run) {
      $('#langTag').textContent = run.mode === 'daily' ? t(L, 'dailyAlien') : t(L, 'languageN', { n: run.seed })
      // a timed-out customer keeps its bubble and an empty bar until it leaves
      const showBubble = ['waiting', 'served', 'timeout'].includes(run.phase) || (run.phase === 'closing' && run.feedback)
      if (changed('bubble', [run.phase === 'served', run.order, run.feedback, run.known, run.magnified, run.customer, showBubble])) {
        const ink = run.phase === 'served' ? () => INK.green : inkFor(run)
        $('#bubble').innerHTML = translate(run.order, run.language).map((tk) =>
          `<span class="slot">${run.magnified && tk.kind === 'word' && (tk.copy ?? 0) === 0 ? `<span class="hint">${itemSvg(tk.item, 22)}</span>` : ''}${tokenSvg(tk, run.language, ink)}</span>`).join('')
      }
      $('#bubble').classList.toggle('show', showBubble)
      const left = run.phase === 'timeout' ? 0 : patienceLeft(run, state.t)
      $('#patience').classList.toggle('on', left !== null)
      if (left !== null) {
        const fill = $('#patienceFill')
        fill.style.width = `${left * 100}%`
        fill.style.background = left > 2 / 3 ? 'rgb(125,240,214)' : left > 1 / 3 ? 'rgb(255,209,102)' : 'rgb(255,122,138)'
      }
      $('#coach').textContent = run.customer === 1 ? t(L, 'hintSign') : run.customer === 2 ? t(L, 'hintSymbols') : ''
    }

    // tray and power-ups
    // after a sale the sold items stay on the tray until the next customer
    for (const e of events) if (e.type === 'served') view.sold = e.tray
    const sold = run && ['served', 'leaving'].includes(run.phase) ? view.sold : null
    if (changed('tray', [sold ?? run?.tray, !!sold, L])) {
      const tray = sold ?? run?.tray ?? []
      // keep the old items and where they were, so a sale can fly them to the customer
      const g = $('#game').getBoundingClientRect()
      view.lastTray = [...root.querySelectorAll('#tray .pic')].map((pic) => {
        const r = pic.getBoundingClientRect()
        return { html: pic.outerHTML, left: r.left - g.left, top: r.top - g.top, width: r.width }
      })
      $('#tray').innerHTML = tray.length
        ? tray.map((id, i) => itemSvg(id, 30, sold ? 'sold' : i === tray.length - 1 ? 'drop' : '')).join('')
        : `<span class="placeholder">${t(L, 'tapItems')}</span>`
    }
    $('#giveBtn').disabled = !giveEnabled(state)
    $('#giveBtn').classList.toggle('sold', !!sold?.length)
    if (changed('owned', [run?.owned])) {
      $('#itemBar').innerHTML = run ? ['magnifier', 'hourglass', 'pass'].filter((w) => run.owned[w])
        .map((w) => `<button class="chip" data-use="${w}">${WARE_ICON[w]()}${run.owned[w]}</button>`).join('') : ''
    }

    // shelf
    if (changed('shelf', [run?.shelf, run?.newItems, view.page])) {
      const shelf = run?.shelf ?? []
      const pages = shelfPages(shelf)
      view.page = Math.max(0, Math.min(view.page, pages.length - 1))
      const card = (id) => `<button class="item${run.newItems.includes(id) ? ' new' : ''}" data-item="${id}" aria-label="${id}">${itemSvg(id, 60)}</button>`
      const paged = pages.length > 1
      $('#shelf').innerHTML = `<div class="row">
        ${paged ? '<button class="pager" data-page="-1">‹</button>' : ''}
        <div class="viewport"><div id="track" style="transform:translateX(-${view.page * 100}%)">
          ${pages.map((p) => `<div class="page">${p.map(card).join('')}</div>`).join('')}</div></div>
        ${paged ? '<button class="pager" data-page="1">›</button>' : ''}</div>
        ${paged ? `<div id="pageDots">${pages.map((_, i) => `<span class="${i === view.page ? 'on' : ''}"></span>`).join('')}</div>` : ''}`
    }

    renderOverlays(state, L)
  }

  function renderOverlays(state, L) {
    const run = state.run
    for (const id of ['start', 'results', 'share', 'shop']) {
      $(`#${id}`).classList.toggle('on', state.screen === (id === 'shop' ? 'merchant' : id))
    }
    if (state.screen === 'start' && changed('ovStart', [state.profile, L])) {
      const p = state.profile
      const returning = Object.keys(p.languages).length > 0
      $('#start .inner').innerHTML = `
        <h1 class="ovTitle">${t(L, 'gameTitle')}</h1>
        <p class="ovText">${t(L, 'tagline')}${returning
          ? `</p><span class="big">${t(L, 'served', { n: fmt(p.best) })}</span><span class="small">${t(L, 'myBest')}</span>
             <p class="ovText" style="margin:8px 0 0"><b class="good">${badge(p.bestTitle)} ${t(L, `title_${TITLES[p.bestTitle].id}`)}</b> · ${t(L, 'titleOf', { n: p.bestTitle + 1 })}</p>
             ${ladder(p.bestTitle)}<p class="ovText">${t(L, 'languagesDecoded', { n: languagesDecoded(p) })}</p>`
          : `\n\n${t(L, 'taglineFast')}</p>`}
        <div class="ovBtns"><button class="main" data-action="daily">${t(L, 'openShop')}</button>
          <button class="sub" data-action="new">${t(L, 'newLanguage')}</button></div>`
    }
    if (state.screen === 'results' && changed('ovResults', [run.results, L])) {
      const r = run.results
      const langName = run.mode === 'daily' ? t(L, 'dailyAlien') : t(L, 'languageN', { n: run.seed })
      const beat = r.newBest && r.previousBest > 0
      $('#results .inner').innerHTML = `
        <h1 class="ovTitle">${t(L, 'closingTime')}</h1>
        <div class="scroll ovText">
          <span class="big">${fmt(r.served)}</span>
          <div class="small">${t(L, 'customersServed')}</div>
          <div class="rTitle" style="color:${titleColour(r.title)}">${badge(r.title, 19)} ${t(L, `title_${TITLES[r.title].id}`)}${r.newTitle ? ` <span class="good">${t(L, 'newTitle')}</span>` : ''}</div>
          ${ladder(r.title)}
          ${beat ? `<div class="good">${t(L, 'newBest')}</div>` : r.newBest || !r.best ? '' : `<div class="small">${t(L, 'missingForBest', { best: r.best, n: r.missingForBest })}</div>`}
          <div>${t(L, 'earned')} ${coin('coin inline')} ${fmt(r.earned)}</div>
          <div class="bestHere">${t(L, 'bestHere', { lang: langName, n: r.best })}${beat ? ` <span class="good">${t(L, 'newMark')}</span>` : ''}</div>
          ${r.history ? `<div class="squares">${squaresText(r.history)}</div>` : ''}
          ${r.missed.length ? `<div class="missedTitle">${t(L, 'missedOrders')}</div>${r.missed.map((m) => missedRow(m, run.language)).join('')}` : ''}
        </div>
        <div class="ovBtns"><button class="main" data-action="share">${t(L, 'share')}</button>
          <button class="sub" data-action="again">${t(L, 'openAgain')}</button>
          <button class="sub" data-action="new">${t(L, 'newLanguage')}</button></div>`
    }
    if (state.screen === 'share' && changed('ovShare', [getExtra().shareImage?.length, L])) {
      $('#share .inner').innerHTML = `
        <h1 class="ovTitle">${t(L, 'closingTime')}</h1>
        <img id="shareImg" src="${getExtra().shareImage ?? ''}" alt="">
        <p class="small" style="margin:0 0 14px">${t(L, 'saveHint')}</p>
        <div class="ovBtns">
          ${globalThis.navigator?.share ? `<button class="main" data-action="nativeShare">${t(L, 'share')}</button>` : ''}
          <a class="main" style="display:flex;align-items:center;justify-content:center;text-decoration:none" download="alien-general-store.png" href="${getExtra().shareImage ?? ''}">${t(L, 'saveImage')}</a>
          <button class="sub" data-action="back">${t(L, 'back')}</button></div>`
    }
    if (state.screen === 'merchant' && changed('ovShop', [run.score, run.bought, run.owned, run.lives, L])) {
      $('#shop .inner').innerHTML = `
        <div id="shopTitle">${t(L, 'merchant')}</div>
        <div id="wallet">${coin()} ${fmt(run.score)}</div>
        <div id="shopList">${WARES.map((w) => `<div class="shopItem">
          <span class="ic">${WARE_ICON[w]()}</span>
          <span class="tx"><b>${t(L, `ware_${w}`)}</b>${t(L, `ware_${w}_info`)}${w === 'potion' ? '' : ' · ' + t(L, 'owned', { n: run.owned[w] })}</span>
          <button data-buy="${w}" ${cannotBuy(run, w) ? 'disabled' : ''}>${coin('coin small')}${fmt(priceOf(w, run.bought[w]))}</button></div>`).join('')}</div>
        <button id="shopGo" data-action="leaveShop">${t(L, 'backToWork')}</button>`
    }
  }

  const ladder = (title) => `<div class="ladder">${TITLES.map((_, i) => `<span class="${i < title ? 'done' : i === title ? 'now' : ''}"></span>`).join('')}</div>`

  function missedRow(m, lang) {
    const words = translate(m.order, lang).map((tk) => tokenSvg(tk, lang, () => INK.fresh)).join('')
    const pics = m.order.map((g) => `<span class="sgroup">${Array.from({ length: g.qty }, () => itemSvg(g.item, 30)).join('')}</span>`).join('<span class="plus">+</span>')
    return `<div class="missed"><span class="chipText">${words}</span>${pics}</div>`
  }

  return {
    render,
    effects: (events, state) => fx.play(events, state, render),
  }
}
