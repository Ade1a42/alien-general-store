// Measures the timeline after one successful Give in the reference and in our
// build (same action, same window), for the animation table in REPORT.md.
// Usage: npx vite --port 5179 &   then   node verification/timing.mjs
import fs from 'node:fs'
import { chromium } from 'playwright'

const games = {
  reference: {
    url: 'https://html-classic.itch.zone/html/21071809/index.html',
    open: '[data-act="daily"]',
    leave: (m) => m.id === 'customer' && m.cls.includes('leave'),
    enter: (m) => m.id === 'customer' && m.cls.includes('enter'),
    bubble: (m) => m.id === 'bubble' && /(^| )show( |$)/.test(m.cls),
  },
  ours: {
    url: process.env.OURS ?? 'http://localhost:5179/?seed=15',
    open: '[data-action="daily"]',
    leave: (m) => m.id === 'customer' && m.cls.includes('away'),
    enter: (m) => m.id === 'customer' && !m.cls.includes('away') && !m.cls.includes('instant'),
    bubble: (m) => m.id === 'bubble' && /(^| )show( |$)/.test(m.cls),
  },
}

const PROBE = `(() => {
  window.__marks = []
  const mo = new MutationObserver((ms) => { for (const m of ms) {
    const el = m.target.nodeType === 1 ? m.target : m.target.parentElement
    window.__marks.push({ t: performance.now(), id: el.id, cls: el.getAttribute('class') || '', text: m.type === 'attributes' ? '' : el.textContent.trim() })
  } })
  for (const id of ['customer', 'bubble', 'scoreBox']) mo.observe(document.getElementById(id), { attributes: true, attributeFilter: ['class'], childList: true, characterData: true, subtree: id === 'scoreBox' })
  document.addEventListener('click', (e) => { if (e.target.closest('#giveBtn')) window.__marks.push({ t: performance.now(), id: 'give', cls: '' }) }, true)
})()`

const out = {}
const browser = await chromium.launch({ channel: 'chrome' })
for (const [name, g] of Object.entries(games)) {
  const page = await browser.newPage({ viewport: { width: 480, height: 720 }, deviceScaleFactor: 2 })
  await page.goto(g.url, { waitUntil: 'domcontentloaded', timeout: 60000 })
  await page.waitForSelector(g.open); await page.waitForTimeout(1000)
  await page.click(g.open); await page.waitForTimeout(1900)
  await page.evaluate(PROBE)
  await page.click('#shelf .item:nth-child(1)')
  await page.click('#giveBtn')
  await page.waitForTimeout(2500)
  const marks = await page.evaluate(() => window.__marks)
  const t0 = marks.find((m) => m.id === 'give').t
  const after = marks.filter((m) => m.t >= t0)
  const first = (fn) => { const m = after.find(fn); return m ? Math.round(m.t - t0) : null }
  const scoreMarks = after.filter((m) => m.id === 'scoreBox' && m.text)
  const finalScore = scoreMarks.at(-1)?.text
  out[name] = {
    scoreStarts: scoreMarks.length ? Math.round(scoreMarks[0].t - t0) : null,
    scoreEnds: Math.round(scoreMarks.find((m) => m.text === finalScore)?.t - t0),
    customerLeaves: first(g.leave),
    nextCustomer: first((m) => g.enter(m) && m.t - t0 > 500),
    bubbleShows: first((m) => g.bubble(m) && m.t - t0 > 500),
  }
  await page.close()
}
await browser.close()
fs.writeFileSync(new URL('./out/timing.json', import.meta.url), JSON.stringify(out, null, 1))
console.log(JSON.stringify(out, null, 1))
