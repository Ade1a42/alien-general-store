// Draws the share card (1080 x 1080 PNG) with a canvas. Browser only.
// Layout follows the reference card: lantern, name, language line, big number,
// title, history squares, question, address.
import { t } from '../i18n/index.js'

const COLOURS = { first: '#2fbf6a', vip: '#f2c94c', retry: '#f2c94c', lost: '#e0445a' }

export function drawShareCard(card, lang, { date = new Date(), url = location.href.split('?')[0] } = {}) {
  const c = document.createElement('canvas')
  c.width = c.height = 1080
  const g = c.getContext('2d')
  const font = (w, px) => `${w} ${px}px system-ui, -apple-system, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif`

  g.fillStyle = '#0b0912'
  g.fillRect(0, 0, 1080, 1080)
  const glow = g.createRadialGradient(540, 120, 20, 540, 300, 700)
  glow.addColorStop(0, 'rgba(255,170,60,.55)')
  glow.addColorStop(1, 'rgba(255,170,60,0)')
  g.fillStyle = glow
  g.fillRect(0, 0, 1080, 1080)

  // lantern
  g.strokeStyle = '#3a3040'; g.lineWidth = 6
  g.beginPath(); g.moveTo(540, 0); g.lineTo(540, 90); g.stroke()
  g.fillStyle = '#f59a2c'
  g.fillRect(510, 90, 60, 80)
  g.fillStyle = '#ffe3a1'
  g.beginPath(); g.arc(540, 130, 14, 0, Math.PI * 2); g.fill()

  g.textAlign = 'center'
  g.fillStyle = '#f5b04a'
  g.font = font(800, 84)
  g.fillText(t(lang, 'gameTitle'), 540, 290)
  const language = card.mode === 'daily' ? t(lang, 'dailyAlien') : t(lang, 'languageN', { n: card.seed })
  g.fillStyle = '#b9a9d6'
  g.font = font(600, 40)
  g.fillText(`${language} · ${date.getMonth() + 1}/${date.getDate()}`, 540, 350)

  g.fillStyle = '#f3ead7'
  g.font = font(700, 52)
  g.fillText(t(lang, 'understood'), 540, 470)
  g.fillStyle = '#5fe3c0'
  g.font = font(900, 230)
  g.fillText(t(lang, 'served', { n: card.served }), 540, 690)
  g.fillStyle = '#c9b8e8'
  g.font = font(700, 56)
  g.fillText(t(lang, `title_${card.title}`), 540, 790)

  const size = 40, gap = 6, perRow = 20
  card.squares.forEach((h, i) => {
    const row = Math.floor(i / perRow), col = i % perRow
    const inRow = Math.min(perRow, card.squares.length - row * perRow)
    const x0 = 540 - (inRow * (size + gap) - gap) / 2
    g.fillStyle = COLOURS[h]
    g.fillRect(x0 + col * (size + gap), 850 + row * (size + gap), size, size)
  })

  g.fillStyle = '#f3ead7'
  g.font = font(700, 42)
  g.fillText(t(lang, 'howMany'), 540, 990)
  g.fillStyle = '#8f84a3'
  g.font = font(400, 30)
  g.fillText(url, 540, 1040)
  return c.toDataURL('image/png')
}
