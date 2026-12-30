// End-to-end check of the built game in a real browser (Playwright + installed
// Chrome). Starts `vite preview`, plays the brief's control run on desktop and
// on a 375 px touch phone, checks the JSON scenario, reload, Korean and sound.
// Usage: npm run build && npm run e2e
import { spawn } from 'node:child_process'
import { chromium } from 'playwright'

const PORT = 4179
const BASE = `http://localhost:${PORT}`
let failures = 0
const check = (ok, what) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`)
  if (!ok) failures++
}

// start vite directly (not through npx) so killing it really stops the server;
// --bypass-lock lets it run beside a preview you already have open
const vite = new URL('../node_modules/vite/bin/vite.js', import.meta.url).pathname
const server = spawn(process.execPath, [vite, 'preview', '--port', String(PORT), '--strictPort', '--bypass-lock'], { stdio: 'pipe' })
await new Promise((resolve, reject) => {
  server.stdout.on('data', (d) => { if (String(d).includes(String(PORT))) resolve() })
  server.on('exit', (code) => reject(new Error(`vite preview exited with ${code}`)))
})

const browser = await chromium.launch({ channel: process.env.E2E_CHANNEL ?? 'chrome' })
try {
  for (const device of [
    { name: 'desktop 480x720', viewport: { width: 480, height: 720 }, deviceScaleFactor: 2 },
    { name: 'phone 375x812 touch', viewport: { width: 375, height: 812 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true },
  ]) {
    console.log(`\n# ${device.name}`)
    const context = await browser.newContext(device)
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    const wait = (ms) => page.waitForTimeout(ms)
    const tap = (sel) => (device.hasTouch ? page.tap(sel) : page.click(sel))
    const text = (sel) => page.textContent(sel).then((s) => s.trim())

    await page.goto(`${BASE}/?seed=15`)
    await tap('[data-action="daily"]')
    await wait(500)
    const serve = async (items) => { for (const i of items) await tap(`[data-item="${i}"]`); await tap('#giveBtn'); await wait(1800) }
    // category, shape and marks turn green; the number word's base sign stays dark
    const bubbleInks = () => page.$$eval('#bubble [data-kind="word"] *, #bubble [data-part] *', (els) => [...new Set(els.flatMap((e) => [e.getAttribute('stroke'), e.getAttribute('fill')]).filter((c) => c && c !== 'none'))])
    await tap('[data-item="carrot"]'); await tap('#giveBtn')
    await wait(150)
    check((await bubbleInks()).join() === '#2f8f4e', `right answer: the whole order turns green (${await bubbleInks()})`)
    const afterSale = await page.evaluate(() => ({
      placeholder: !!document.querySelector('#tray .placeholder'),
      hidden: [...document.querySelectorAll('#tray .pic')].every((p) => getComputedStyle(p).visibility === 'hidden'),
      give: getComputedStyle(document.querySelector('#giveBtn')).opacity,
      edges: [getComputedStyle(document.querySelector('#trayBar')).borderTopWidth, getComputedStyle(document.querySelector('#shelf')).borderTopWidth].join(),
    }))
    check(!afterSale.placeholder && afterSale.hidden && afterSale.give === '1', 'right answer: sold item hidden on the tray, no "Tap items", Give stays bright')
    check(afterSale.edges === '3px,8px', 'wooden edges: tray 3 px, shelf 8 px')
    await wait(1650)
    await serve(['apple'])
    await serve(['carrot', 'carrot'])
    await tap('[data-item="apple"]'); await tap('[data-item="carrot"]'); await tap('#clearBtn')
    check(await page.isDisabled('#giveBtn'), 'Clear keeps the customer and disables Give')
    check((await text('#custNo')).includes('4'), 'still customer 4 after Clear')
    await serve(['apple', 'carrot'])
    check((await text('#scoreBox')) === '45', 'score 45 after four orders')
    await tap('[data-item="apple"]'); await tap('[data-item="carrot"]'); await tap('#giveBtn')
    await wait(100)
    check((await text('#hearts')) === '♥♥♡', 'mistake: two hearts left')
    check((await text('#scoreBox')) === '45', 'mistake: score unchanged')
    check(await page.isDisabled('#giveBtn'), 'mistake: tray empty, Give disabled')
    check(!(await page.$eval('#scene', (e) => e.classList.contains('shake'))), 'mistake: no shake (the reference shakes only on sales from combo 5)')
    for (let i = 0; i < 2; i++) { await tap('[data-item="apple"]'); await tap('[data-item="carrot"]'); await tap('#giveBtn'); await wait(100) }
    await wait(2400)
    check(await page.isVisible('#results'), 'last heart: results shown')
    check((await text('#results .big')) === '4', 'results: 4 customers served')
    check((await page.$$('#results .missed')).length === 1, 'results: one missed order')
    await tap('#results [data-action="again"]')
    await wait(400)
    check((await text('#scoreBox')) === '0' && (await text('#hearts')) === '♥♥♥', 'Open again: score 0, three hearts')
    check((await page.$$eval('[data-item]', (b) => b.map((x) => x.dataset.item))).join() === 'carrot,apple', 'Open again: same daily language')

    // rapid double input: two fast taps add two items, a double Give serves once
    await tap('[data-item="carrot"]'); await tap('[data-item="carrot"]')
    check((await page.$$('#tray .pic')).length === 2, 'two fast taps put two items on the tray')
    check(await page.$$eval('#tray .pic', (p) => p.every((x) => getComputedStyle(x).animationName === 'dropIn')), 'each add drops every tray item in again')
    check(await page.$$eval('#bubble [data-part]', (p) => p.length > 0 && p.every((x) => getComputedStyle(x).animationName === 'none')), 'bubble parts do not animate, only the bubble')
    await tap('#clearBtn'); await tap('[data-item="carrot"]')
    await Promise.all([tap('#giveBtn'), tap('#giveBtn').catch(() => {})])
    await wait(400)
    check((await text('#scoreBox')) === '10', 'double Give serves once')

    // sound toggled during an effect, then saved across a reload with best and language
    await tap('#mute')
    check((await text('#mute')) === 'Sound off', 'sound off during play')
    await tap('#langBtn')
    await page.reload()
    await wait(400)
    check((await text('#start .big')) === '4명', 'reload: best result kept (Korean)')
    check((await text('#mute')) === 'Sound off', 'reload: sound setting kept')
    await tap('#start [data-action="lang"]')

    // the brief's JSON example through the test scenario
    await page.goto(`${BASE}/?scenario=step5`)
    await wait(200)
    await tap('#giveBtn')
    await wait(100)
    const s = await page.evaluate(() => ({
      hearts: document.querySelector('#hearts').textContent,
      score: document.querySelector('#scoreBox').textContent,
      give: document.querySelector('#giveBtn').disabled,
      red: [...document.querySelectorAll('#bubble [data-part="quantity"] *')].some((e) => (e.getAttribute('stroke') || e.getAttribute('fill')) === '#d0453f'),
    }))
    check(s.hearts === '♥♥♡' && s.score === '45' && s.give && s.red, 'JSON step 5: 2 hearts, 45 points, Give off, a quantity in red')

    // the title, its bar and the results title take the title's colour
    await page.goto(`${BASE}/?scenario=cashier`)
    await wait(200)
    const colourOf = (sel, prop = 'color') => page.$eval(sel, (e, p) => getComputedStyle(e)[p], prop)
    check(await colourOf('#titleName') === 'rgb(184, 169, 204)', 'Trainee title is lilac')
    await tap('#giveBtn')
    await wait(400)
    check(await colourOf('#titleName') === 'rgb(125, 240, 214)' && await colourOf('#gaugeFill', 'backgroundColor') === 'rgb(125, 240, 214)', 'Cashier title and its bar are teal')
    await wait(1600)
    for (let i = 0; i < 3; i++) { await tap('[data-item="apple"]'); await tap('#giveBtn'); await wait(150) }
    await wait(2600)
    check(await colourOf('#results .rTitle') === 'rgb(125, 240, 214)', 'results: Cashier title is teal')

    // a timed-out customer stays 1.4 s, then leaves
    await page.goto(`${BASE}/?scenario=timeout`)
    await wait(1500 + 700)
    const stays = await page.$eval('#customer', (e) => !e.classList.contains('away'))
    check(stays && (await text('#hearts')) === '♥♥♡' && await page.isVisible('#bubble.show'), 'timeout: one heart lost, the customer and its bubble are still there after 0.7 s')
    await wait(850)
    check(await page.$eval('#customer', (e) => e.classList.contains('away')), 'timeout: the customer is leaving at 1.55 s')
    check(errors.length === 0, `no page errors ${errors.join(' | ')}`)
    await context.close()
  }
} finally {
  await browser.close()
  server.kill()
}
console.log(failures ? `\n${failures} check(s) failed` : '\nall checks passed')
process.exit(failures ? 1 : 0)
