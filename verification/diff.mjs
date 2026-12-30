// Pixel difference maps for every captured state (docs/TEST.md section 3).
// Compares verification/out/<size>/reference/<state>.png with .../ours/<state>.png
// inside the browser (canvas), writes .../diff/<state>.png and results.json.
// A pixel differs when any channel differs by more than THRESHOLD (0 = exact);
// the map shows those in red. `visible` also counts pixels off by more than
// VISIBLE (16 of 255), which leaves out anti-aliasing and gradient rounding.
// Usage: node verification/diff.mjs [480x720|375x812]
import fs from 'node:fs'
import { chromium } from 'playwright'

const size = process.argv[2] ?? '480x720'
const THRESHOLD = Number(process.env.THRESHOLD ?? 0)
const VISIBLE = 16
const root = new URL(`./out/${size}/`, import.meta.url).pathname
fs.mkdirSync(`${root}diff`, { recursive: true })
const states = fs.readdirSync(`${root}reference`).filter((f) => f.endsWith('.png') && fs.existsSync(`${root}ours/${f}`))

const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage()
const results = []
for (const file of states) {
  const a = fs.readFileSync(`${root}reference/${file}`).toString('base64')
  const b = fs.readFileSync(`${root}ours/${file}`).toString('base64')
  const r = await page.evaluate(async ({ a, b, threshold, limit }) => {
    const load = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = 'data:image/png;base64,' + src })
    const [ia, ib] = await Promise.all([load(a), load(b)])
    const w = Math.min(ia.width, ib.width), h = Math.min(ia.height, ib.height)
    const read = (img) => { const c = new OffscreenCanvas(w, h); const g = c.getContext('2d'); g.drawImage(img, 0, 0); return g.getImageData(0, 0, w, h).data }
    const da = read(ia), db = read(ib)
    const out = new OffscreenCanvas(w, h)
    const g = out.getContext('2d')
    const img = g.createImageData(w, h)
    let diff = 0, visible = 0
    for (let i = 0; i < da.length; i += 4) {
      const d = Math.max(Math.abs(da[i] - db[i]), Math.abs(da[i + 1] - db[i + 1]), Math.abs(da[i + 2] - db[i + 2]))
      if (d > limit) visible++
      if (d > threshold) { diff++; img.data.set([255, 40, 60, 255], i) }
      else { const v = (da[i] + da[i + 1] + da[i + 2]) / 12; img.data.set([v, v, v, 255], i) }
    }
    g.putImageData(img, 0, 0)
    const blob = await out.convertToBlob({ type: 'image/png' })
    const buf = new Uint8Array(await blob.arrayBuffer())
    let bin = ''
    for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000))
    return { w, h, diff, visible, png: btoa(bin) }
  }, { a, b, threshold: THRESHOLD, limit: VISIBLE })
  fs.writeFileSync(`${root}diff/${file}`, Buffer.from(r.png, 'base64'))
  const total = r.w * r.h
  results.push({ state: file.replace('.png', ''), width: r.w, height: r.h, differentPixels: r.diff, percent: +((r.diff / total) * 100).toFixed(2), visiblePercent: +((r.visible / total) * 100).toFixed(2) })
  console.log(file.padEnd(18), `${r.diff} px differ (${((r.diff / total) * 100).toFixed(2)} %), visibly ${((r.visible / total) * 100).toFixed(2)} %`)
}
fs.writeFileSync(`${root}diff/results.json`, JSON.stringify({ size, threshold: THRESHOLD, visible: VISIBLE, results }, null, 1))
await browser.close()
