// Frame-by-frame motion after the same actions in the reference and in ours
// (docs/FIX_LIST.md 28). Every animation frame the page records where the moving
// parts are and how visible they are; the curves are then compared.
// Actions: a right Give to customer 1 (fly, "+N", sparks, count-up, leave, next
// customer enters), then a wrong Give to customer 2 (shake).
// Usage: npx vite --port 5179 &   then   node verification/motion.mjs
// Output: verification/out/motion.json and a table on stdout (used by report.mjs).
import fs from 'node:fs'
import { chromium } from 'playwright'

const games = {
  reference: {
    url: 'https://html-classic.itch.zone/html/21071809/index.html',
    open: '[data-act="daily"]',
    sel: { fly: '.flyItem', plus: '.float', spark: '.ptc.spark' },
  },
  ours: {
    url: process.env.OURS ?? 'http://localhost:5179/?scenario=reference',
    open: '[data-action="daily"]',
    sel: { fly: '.flyer', plus: '#plus.on', spark: '#sparks i' },
  },
}

// Runs in the page: one sample per frame until stopped.
const TRACE = (sel) => {
  const box = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, o: +getComputedStyle(e).opacity } }
  window.__trace = []
  const t0 = performance.now()
  const step = () => {
    const c = document.querySelector('#customer')
    const scene = document.querySelector('#scene')
    window.__trace.push({
      t: performance.now() - t0,
      // the customer fades as a whole (container) or by its drawing; count both
      customer: c && { ...box(c.querySelector('svg') ?? c), o: +getComputedStyle(c).opacity * +getComputedStyle(c.querySelector('svg') ?? c).opacity },
      fly: box(document.querySelector(sel.fly)),
      plus: box(document.querySelector(sel.plus)),
      sparks: document.querySelectorAll(sel.spark).length,
      shake: scene ? scene.getBoundingClientRect().x : 0, // works for transform, translate or left
      score: document.querySelector('#scoreBox')?.textContent.trim(),
    })
    if (!window.__stop) requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
}

const browser = await chromium.launch({ channel: 'chrome' })
const out = {}
for (const [name, g] of Object.entries(games)) {
  const page = await browser.newPage({ viewport: { width: 480, height: 720 }, deviceScaleFactor: 2 })
  const wait = (ms) => page.waitForTimeout(ms)
  await page.goto(g.url, { waitUntil: 'domcontentloaded', timeout: 60000 })
  await page.waitForSelector(g.open); await wait(1200)
  await page.click(g.open); await wait(1900)
  // customer 1 wants the first item: a right answer
  await page.click('#shelf .item:nth-child(1)'); await wait(400)
  await page.evaluate(TRACE, g.sel)
  await page.click('#giveBtn')
  await wait(2300)
  const right = await page.evaluate(() => { window.__stop = true; return window.__trace })
  // customer 2 wants the second item: give the first one, a mistake
  await page.evaluate(() => { window.__stop = false })
  await page.click('#shelf .item:nth-child(1)'); await wait(400)
  await page.evaluate(TRACE, g.sel)
  await page.click('#giveBtn')
  await wait(700)
  const wrong = await page.evaluate(() => { window.__stop = true; return window.__trace })
  out[name] = { right, wrong }
  await page.close()
}
await browser.close()

// --- compare ---------------------------------------------------------------
const first = (tr, fn) => { const s = tr.find(fn); return s ? Math.round(s.t) : null }
const last = (tr, fn) => { const s = tr.findLast(fn); return s ? Math.round(s.t) : null }
const at = (tr, ms) => tr.reduce((best, s) => (Math.abs(s.t - ms) < Math.abs(best.t - ms) ? s : best), tr[0])
const moments = (r, w) => {
  const y0 = r[0].customer?.y
  const finalScore = r.at(-1).score
  return {
    'Fly copy appears': first(r, (s) => s.fly),
    'Fly copy gone': last(r, (s) => s.fly && s.fly.o > 0.02),
    '"+N" appears': first(r, (s) => s.plus && s.plus.o > 0.05),
    '"+N" gone': last(r, (s) => s.plus && s.plus.o > 0.02),
    'Sparks appear': first(r, (s) => s.sparks > 0),
    'Sparks gone': last(r, (s) => s.sparks > 0),
    'Score count-up ends': first(r, (s) => s.score === finalScore),
    'Customer starts to leave': first(r, (s) => s.customer && s.customer.o < 0.98),
    'Customer gone': first(r, (s) => s.customer && s.customer.o < 0.02),
    'Next customer fully in': (() => { const g = first(r, (s) => s.customer && s.customer.o < 0.02); return g && first(r, (s) => s.t > g && s.customer && s.customer.o > 0.98 && Math.abs(s.customer.y - y0) < 1) })(),
    'Shake starts (mistake)': first(w, (s) => Math.abs(s.shake - w[0].shake) > 0.5),
    'Shake ends (mistake)': last(w, (s) => Math.abs(s.shake - w[0].shake) > 0.5),
  }
}
const ref = moments(out.reference.right, out.reference.wrong)
const ours = moments(out.ours.right, out.ours.wrong)
const rows = Object.keys(ref).map((k) => ({ moment: k, reference: ref[k], ours: ours[k], diff: ref[k] != null && ours[k] != null ? ours[k] - ref[k] : null }))

// path of the "+N" and of the customer: largest gap in px at the same time
const gap = (key, from, to) => {
  let worst = 0
  for (let ms = from; ms <= to; ms += 16.7) {
    const a = at(out.reference.right, ms)[key], b = at(out.ours.right, ms)[key]
    if (a && b) worst = Math.max(worst, Math.hypot(a.x - b.x, a.y - b.y))
  }
  return Math.round(worst)
}
const paths = { '"+N" path, 0–900 ms': gap('plus', 0, 900), 'Customer, 0–1100 ms (before leaving)': gap('customer', 0, 1100) }

fs.writeFileSync(new URL('./out/motion.json', import.meta.url), JSON.stringify({ rows, paths, traces: out }, null, 1))
console.log('| Moment (ms after Give) | Reference | Ours | Difference |')
for (const r of rows) console.log(`| ${r.moment} | ${r.reference ?? '–'} | ${r.ours ?? '–'} | ${r.diff == null ? '–' : `${r.diff > 0 ? '+' : ''}${r.diff} ms (${(r.diff / 16.7).toFixed(1)} frames)`} |`)
for (const [k, v] of Object.entries(paths)) console.log(`${k}: largest gap ${v} px`)
