// Captures the same states in the reference game and in our build, at the
// same window size and pixel ratio, for docs/TEST.md section 3.
// Usage: npx vite --port 5179 &   then   node verification/capture.mjs [480x720|375x812]
// Output: verification/out/<size>/{reference,ours}/<state>.png and timeline.json
import fs from 'node:fs'
import { chromium } from 'playwright'

const REFERENCE = 'https://html-classic.itch.zone/html/21071809/index.html'
const OURS = process.env.OURS ?? 'http://localhost:5179/?seed=15'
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

async function run(name) {
  const a = adapters[name]
  const dir = `${outDir}${name}/`
  fs.mkdirSync(dir, { recursive: true })
  const browser = await chromium.launch({ channel: 'chrome' })
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: DPR })
  const wait = (ms) => page.waitForTimeout(ms)
  const t0 = Date.now()
  const timeline = []
  const shot = async (state) => {
    await page.screenshot({ path: `${dir}${state}.png` })
    timeline.push({ state, ms: Date.now() - t0 })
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
  }

  await page.goto(a.url, { waitUntil: 'domcontentloaded', timeout: 60000 })
  await wait(1500)
  await shot('start')
  await a.open(page)
  await wait(1900)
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
}

await Promise.all([run('reference'), run('ours')])
