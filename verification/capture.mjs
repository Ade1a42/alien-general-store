// Captures the same states in the reference game and in our build, at the
// same window size and pixel ratio, for docs/TEST.md section 3.
// The reference is played first; for every customer it records the order, score,
// combo and look (eye count and colour, robe colour) from the rendered page. Ours
// then plays `?scenario=reference` (the reference's language of 2026-12-30) with
// that script, so both show the same orders and numbers (docs/FIX_LIST.md 24-26).
// Looping animations are frozen at their start before every screenshot.
// Usage: npx vite --port 5179 &   then   node verification/capture.mjs [480x720|375x812]
// Output: verification/out/<size>/{reference,ours}/<state>.png, timeline.json, script.json
import fs from 'node:fs'
import { chromium } from 'playwright'

const REFERENCE = 'https://html-classic.itch.zone/html/21071809/index.html'
const OURS = process.env.OURS ?? 'http://localhost:5179/?scenario=reference'
const [w, h] = (process.argv[2] ?? '480x720').split('x').map(Number)
const DPR = 2
const outDir = new URL(`./out/${w}x${h}/`, import.meta.url).pathname
const READER = fs.readFileSync(new URL('./lib/reference-reader.js', import.meta.url), 'utf8')

// The same moments in both games.
export const STATES = ['start', 'first-order', 'filled-tray', 'success', 'mixed-order', 'mistake', 'vip', 'merchant', 'results', 'restart']

// Each game gets an adapter: how to read the order, press, give and find screens.
const adapters = {
  reference: {
    url: REFERENCE,
    open: (p) => p.click('[data-act="daily"]'),
    order: async (p) => (await p.evaluate(READER)).order.map((o) => ({ sel: `#shelf .item[data-cat="${o.cat}"][data-shape="${o.shape}"]`, qty: o.qty })),
    first: () => '#shelf .item:nth-child(1)',
    give: '#giveBtn',
    resultsVisible: (p) => p.isVisible('#overlay'),
    shopVisible: (p) => p.isVisible('#shop:not(.hidden)'),
    leaveShop: (p) => p.click('#shopGo'),
    again: (p) => p.click('#ovBtns button:nth-child(2)'),
    pager: '#shelf button:not(.item)',
  },
  ours: {
    url: OURS,
    open: (p) => p.click('[data-action="daily"]'),
    order: async (p) => (await p.evaluate(() => window.__state.run.order)).map((g) => ({ sel: `[data-item="${g.item}"]`, qty: g.qty })),
    first: () => '#shelf .item:nth-child(1)',
    give: '#giveBtn',
    resultsVisible: (p) => p.isVisible('#results.on'),
    shopVisible: (p) => p.isVisible('#shop.on'),
    leaveShop: (p) => p.click('#shopGo'),
    again: (p) => p.click('#results [data-action="again"]'),
    pager: '#shelf .pager',
  },
}

// The reference's names for shapes, and the rendered customer, in our terms.
const SHAPE = { long: 'tall', round: 'round' }
const ITEM = { drink: { tall: 'bottle', round: 'flask', pointed: 'cocktail' }, food: { tall: 'carrot', round: 'apple', pointed: 'star' },
  gem: { round: 'pearl', pointed: 'amethyst', tall: 'aquamarine' }, plant: { round: 'sunflower', pointed: 'cactus', tall: 'bamboo' } }
const ourItem = (cat, shape) => ITEM[cat]?.[SHAPE[shape] ?? 'pointed']
const LOOK = `(() => {
  const svg = document.querySelector('#customer svg'); if (!svg) return null
  const hex = (c) => '#' + c.match(/\\d+/g).slice(0, 3).map((n) => (+n).toString(16).padStart(2, '0')).join('')
  const circles = [...svg.querySelectorAll('circle')].map((c) => getComputedStyle(c).fill).filter((f) => f.startsWith('rgb'))
  const count = {}; for (const f of circles) count[f] = (count[f] || 0) + 1
  const [eye, eyes] = Object.entries(count).sort((x, y) => y[1] - x[1])[0] ?? []
  // the robe is the biggest solid shape
  const robe = [...svg.querySelectorAll('path,ellipse')].filter((e) => getComputedStyle(e).fill.startsWith('rgb'))
    .map((e) => { const b = e.getBBox(); return { f: getComputedStyle(e).fill, area: b.width * b.height } })
    .filter((x) => x.f.match(/\\d+/g).slice(0, 3).reduce((a, b) => a + +b, 0) > 60)
    .sort((x, y) => y.area - x.area)[0]?.f
  return { eyes: Math.min(3, Math.max(1, eyes || 2)), pupil: eye ? hex(eye) : undefined, robe: robe ? hex(robe) : undefined }
})()`
// stop every endless animation (breathing, blinking, lamp) at its start
const freeze = (page) => page.evaluate(() => document.getAnimations().forEach((x) => {
  if (x.effect?.getTiming?.().iterations === Infinity) { x.pause(); x.currentTime = 0 }
}))
const lighten = (hex, k) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - k) + 255 * k).toString(16).padStart(2, '0')).join('')

async function run(name, script) {
  const a = adapters[name]
  const dir = `${outDir}${name}/`
  fs.mkdirSync(dir, { recursive: true })
  const browser = await chromium.launch({ channel: 'chrome' })
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: DPR })
  if (script) await page.addInitScript((s) => { window.__referenceScript = s }, script)
  const wait = (ms) => page.waitForTimeout(ms)
  const t0 = Date.now()
  const timeline = []
  const recorded = { customers: {} }
  const shot = async (state) => {
    await freeze(page)
    await page.screenshot({ path: `${dir}${state}.png` })
    timeline.push({ state, ms: Date.now() - t0 })
  }
  // reference only: what this customer looks like and asks for, and the score so far
  const record = async () => {
    if (name !== 'reference') return
    const n = Number((await page.textContent('#custNo').catch(() => '')).match(/\d+/)?.[0])
    if (!n || recorded.customers[n]) return
    const r = await page.evaluate(READER)
    const look = await page.evaluate(LOOK)
    const num = async (sel) => Number((await page.textContent(sel).catch(() => '0')).replace(/[^\d]/g, '')) || 0
    recorded.customers[n] = {
      order: r.order.every((o) => o.cat && o.shape) ? r.order.map((o) => ({ item: ourItem(o.cat, o.shape), qty: o.qty })) : undefined,
      score: await num('#scoreBox'),
      combo: await num('#combo'),
      // a VIP keeps our gold robe and eyes; only the eye count is copied
      look: look ? (n % 10 ? { eyes: look.eyes, pupil: look.pupil, ...(look.robe && { robe: [lighten(look.robe, 0.12), look.robe] }) } : { eyes: look.eyes }) : undefined,
    }
    recorded.itemOrder = (await page.$$eval('#shelf .item', (b) => b.map((x) => [x.dataset.cat, x.dataset.shape]))).map(([c, s]) => ourItem(c, s))
  }
  const press = async (sel) => {
    for (let k = 0; k < 4; k++) {
      const box = await page.$eval(sel, (e) => { const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 } }).catch(() => null)
      if (box && box.x > 0 && box.x < w) { await page.mouse.click(box.x, box.y); return }
      const arrows = await page.$$(a.pager)
      if (!arrows.length) return
      await arrows[box && box.x < 0 ? 0 : arrows.length - 1].click(); await wait(450)
    }
  }
  const serve = async () => { for (const g of await a.order(page)) for (let q = 0; q < g.qty; q++) await press(g.sel); await page.click(a.give) }
  const next = async () => {
    await wait(1900)
    if (await a.shopVisible(page)) return
    await page.waitForSelector('#bubble.show', { timeout: 5000 }).catch(() => {})
    await wait(300)
    await record()
  }

  await page.goto(a.url, { waitUntil: 'domcontentloaded', timeout: 60000 })
  await wait(1500)
  await shot('start')
  await a.open(page)
  await wait(1900)
  await record()
  await shot('first-order')
  const [firstItem] = await a.order(page)
  await press(firstItem.sel)
  await wait(400)
  await shot('filled-tray')
  await page.click(a.give)
  await wait(150)
  await shot('success')
  await next(); await serve(); await next(); await serve(); await next()
  await shot('mixed-order') // customer 4: A + B
  await serve(); await next()
  // customer 5 wants 2 B + 1 A: give one of each
  for (const g of await a.order(page)) await press(g.sel)
  await page.click(a.give)
  await wait(250)
  await shot('mistake')
  await wait(800); await serve(); await next()
  for (let c = 6; c < 10; c++) { await serve(); await next() }
  await serve() // customer 10, the VIP
  await wait(300)
  await shot('vip')
  await wait(1700)
  if (await a.shopVisible(page)) await shot('merchant')
  await a.leaveShop(page).catch(() => {})
  await next()
  while (!(await a.resultsVisible(page))) {
    await record()
    for (let q = 0; q < 6; q++) await press(a.first())
    await page.click(a.give).catch(() => {})
    await wait(500)
    if (Date.now() - t0 > 240000) break
  }
  await wait(2600)
  await shot('results')
  await a.again(page)
  await wait(1900)
  await shot('restart')
  await browser.close()
  fs.writeFileSync(`${dir}timeline.json`, JSON.stringify({ size: `${w}x${h}`, dpr: DPR, date: new Date().toISOString(), timeline }, null, 1))
  console.log(name, 'captured', timeline.length, 'states')
  return recorded
}

// item order: what the reference unlocked, then the rest of the scenario's order
const recorded = await run('reference')
const base = ['bottle', 'flask', 'cocktail', 'carrot', 'apple', 'star', 'pearl', 'amethyst', 'aquamarine', 'sunflower', 'cactus', 'bamboo']
const itemOrder = [...new Set([...(recorded.itemOrder ?? []).filter(Boolean), ...base])]
const script = { itemOrder, customers: recorded.customers }
fs.writeFileSync(`${outDir}script.json`, JSON.stringify(script, null, 1))
await run('ours', script)
