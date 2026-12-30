// Turns game events into animations. Timings measured on the reference
// (REFERENCE_NOTES section 10): count-up 0.33 s, "+N" 1 s, fly 0.45 s, shake
// 0.3 s, banners 1.8 s (VIP +0.15 s, title +0.2 s or +1.5 s after a VIP banner).
import { TITLES } from '../core/config.js'
import { t } from '../i18n/index.js'

const fmt = (n) => n.toLocaleString('en-US')

// Restarts a CSS animation by toggling a class.
function replay(el, cls) {
  if (!el) return
  el.classList.remove(cls)
  void el.offsetWidth
  el.classList.add(cls)
}

export function createEffects(root, view) {
  const $ = (sel) => root.querySelector(sel)
  const timers = new Set()
  const later = (ms, fn) => { const id = setTimeout(() => { timers.delete(id); fn() }, ms); timers.add(id) }
  const fx = { countingScore: false }

  fx.tap = (button) => replay(button, 'tap')

  function countScore(from, to) {
    fx.countingScore = true
    const box = $('#scoreBox')
    const start = performance.now()
    const step = (now) => {
      const k = Math.min(1, (now - start) / 330)
      const eased = 1 - (1 - k) ** 2 // quadratic ease-out fits the reference values
      box.textContent = fmt(Math.round(from + (to - from) * eased))
      if (k < 1) requestAnimationFrame(step)
      else fx.countingScore = false
    }
    requestAnimationFrame(step)
  }

  function banner(html, delay) {
    later(delay, () => {
      const b = $('#banner')
      b.innerHTML = html
      replay(b, 'on')
    })
  }

  // 14 small sparks burst from the customer's head when the item arrives
  // (0.38 s after Give) and shrink as they spread, 0.8 s.
  function sparks() {
    later(380, () => {
      const box = $('#sparks')
      box.innerHTML = Array.from({ length: 14 }, (_, i) => {
        const a = (i / 14) * Math.PI * 2 + (i % 2) * 0.2, d = 45 + ((i * 37) % 55)
        return `<i style="--dx:${Math.round(Math.cos(a) * d)}px;--dy:${Math.round(Math.sin(a) * d)}px"></i>`
      }).join('')
      later(800, () => { box.innerHTML = '' })
    })
  }

  // Copies of the tray items fly to the customer's eyes, shrink to 40 % and fade (0.45 s);
  // the items themselves stay on the tray until the next customer.
  function flyToCustomer() {
    const game = $('#game')
    const g = game.getBoundingClientRect()
    const target = $('#customer').getBoundingClientRect()
    for (const item of view.lastTray ?? []) {
      const holder = document.createElement('div')
      holder.innerHTML = item.html
      const clone = holder.firstElementChild
      clone.classList.add('flyer')
      clone.classList.remove('drop')
      clone.style.left = `${item.left}px`
      clone.style.top = `${item.top}px`
      game.appendChild(clone)
      const dx = target.left - g.left + target.width / 2 - item.left - item.width / 2
      const dy = target.top - g.top + 89 - item.top - item.width / 2
      requestAnimationFrame(() => requestAnimationFrame(() => {
        clone.style.transform = `translate(${dx}px, ${dy}px) scale(.4)`
        clone.style.opacity = '0'
      }))
      later(500, () => clone.remove())
    }
  }

  function setMood(mood, render, state) {
    view.mood = mood
    render(state)
  }

  fx.play = (events, state, render) => {
    const L = state.profile.uiLang
    const customer = $('#customer')
    let vipBanner = false
    for (const e of events) {
      switch (e.type) {
        case 'runStart':
          for (const id of timers) clearTimeout(id)
          timers.clear()
          view.page = 0
          break
        case 'customerEnter':
          view.mood = 'idle'
          render(state)
          customer.classList.add('away', 'instant')
          void customer.offsetWidth
          customer.classList.remove('instant')
          requestAnimationFrame(() => customer.classList.remove('away'))
          if (e.customer === 31) banner(t(L, 'rushHour'), 0)
          break
        case 'orderShown':
          break
        case 'served': {
          const before = state.run.score - e.points
          countScore(before, state.run.score)
          $('#plus').textContent = `+${e.points}`
          replay($('#plus'), 'on')
          if (e.combo >= 2) replay($('#combo'), 'pulse')
          replay($('.score .num'), 'pulse')
          sparks()
          flyToCustomer()
          setMood('happy', render, state)
          if (e.vip) {
            vipBanner = true
            banner(`${t(L, 'vipCleared', { n: state.run.customer })}<small>${t(L, 'vipTip', { n: 30 })}</small>`, 150)
            later(150, () => replay($('#scene'), 'flash'))
          }
          break
        }
        case 'mistake':
          replay($('#scene'), 'shake')
          replay($('#confused'), 'on')
          break
        case 'gameOver':
          replay($('#scene'), 'shake')
          setMood('angry', render, state)
          break
        case 'timeout': // the customer stays, cross, until it leaves 1.4 s later
          setMood('angry', render, state)
          break
        case 'customerLeave':
          customer.classList.add('away')
          break
        case 'unlocked':
          later(50, () => {
            for (const id of e.items) replay(root.querySelector(`.item[data-item="${id}"]`), 'pop')
            replay(root.querySelector('#board .row:last-child'), 'pop')
          })
          break
        case 'titleUp':
          banner(`${t(L, 'promoted')}<small>${t(L, `title_${e.title}`)}</small>`, vipBanner ? 1500 : 200)
          later(vipBanner ? 1500 : 200, () => replay($('#scene'), 'flash'))
          replay($('.gauge'), 'flash')
          break
        case 'bought':
          replay(root.querySelector(`[data-buy="${e.ware}"]`), 'bought')
          break
        default:
          break
      }
    }
  }

  fx.titleName = (L, title) => t(L, `title_${TITLES[title].id}`)
  return fx
}
