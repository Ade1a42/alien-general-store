// Reads the order shown by the REFERENCE game from its rendered page, so the
// capture script can play it. It only compares shapes in memory (fingerprints
// of the visible SVG, board picture colours); nothing is saved or reused.
// Evaluated in the reference page with page.evaluate(source).
(() => {
  const fp = (g) => [...g.querySelectorAll('path,circle,rect,line,polyline,ellipse')].map(e => e.tagName + (e.getAttribute('d') || e.getAttribute('points') || '') + (e.getAttribute('r') || '')).join('|')
  const parts = (svg) => [...svg.children].filter(c => c.tagName === 'g' && c.getAttribute('transform')).map(fp)
  // shelf: fingerprint of each item picture -> cat/shape
  const shelf = [...document.querySelectorAll('#shelf .item')].map(b => ({ cat: b.dataset.cat, shape: b.dataset.shape, pic: fp(b.querySelector('svg')) }))
  const cols = (svg) => [...svg.querySelectorAll('[fill],[stop-color],[stroke]')].map(e => e.getAttribute('stop-color') || e.getAttribute('fill') || e.getAttribute('stroke')).filter(c => c && c.startsWith('#')).join(',')
  const learn = window.__learn || (window.__learn = { cat: {}, shape: {} })
  for (const row of document.querySelectorAll('#board .row')) {
    const [catFp, shapeFp] = parts(row.querySelector('svg.glyph'))
    const pc = cols(row.querySelector('svg.pic'))
    const hit = [...document.querySelectorAll('#shelf .item')].find(b => cols(b.querySelector('svg')) === pc)
    if (hit) { learn.cat[catFp] = hit.dataset.cat; learn.shape[shapeFp] = hit.dataset.shape }
  }
  const tokens = [...document.querySelectorAll('#bubble .slot svg.glyph')].map(svg => {
    let pa = [...svg.querySelectorAll('g.pa')]
    if (pa.length < 2) pa = [...svg.children].filter(c => c.tagName === 'g' && c.getAttribute('transform')).map(g => g.querySelector('g') || g)
    if (pa.length >= 2) return { t: 'word', ps: pa.map(fp), cls: pa.map(g => g.getAttribute('class')).join('+'), tf: pa.map(g => g.parentElement.getAttribute('transform')).join(' / ') }
    const marks = [...svg.children].find(c => c.tagName === 'g')
    if (marks) return { t: 'num', n: marks.children.length }
    return { t: 'join' }
  })
  const groups = [[]]
  for (const k of tokens) k.t === 'join' ? groups.push([]) : groups.at(-1).push(k)
  const order = groups.map(g => {
    const w = g.find(k => k.t === 'word'), n = g.find(k => k.t === 'num')
    if (!w) return { bad: true, g: JSON.stringify(g).slice(0, 200) }
    const [a, b] = w.ps
    let cat = learn.cat[a] ?? learn.cat[b], shape = learn.shape[b] ?? learn.shape[a]
    if (cat && !shape) {
      const unknownFp = learn.cat[a] ? b : a
      const known = new Set(Object.values(learn.shape))
      const cands = shelf.filter(s => s.cat === cat && !known.has(s.shape))
      if (cands.length === 1) { shape = cands[0].shape; learn.shape[unknownFp] = shape }
    }
    return { cat, shape, qty: n ? n.n : 1, unknown: !cat || !shape ? w.ps.map(s => s.slice(0, 20)) : undefined }
  })
  const place = tokens.find(k => k.t === 'word')
  return { order, place: place && place.cls + ' | ' + place.tf, tokens: tokens.map(k => k.t + (k.n ?? '')).join(' '), shelf: shelf.map(s => s.cat + '/' + s.shape) }
})()
