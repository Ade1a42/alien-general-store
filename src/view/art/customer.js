// Our own customer drawing: a hooded robe with an eye band, 180 x 200.
// The look is picked from the run seed and the customer number, so a replay of
// the same run shows the same customers.
import { hash, stream } from '../../core/rng.js'

const ROBES = [
  ['#7a3448', '#3a1424'], ['#3a5a80', '#18263a'], ['#6a6034', '#2e2814'],
  ['#5a4480', '#241a3a'], ['#3a6a50', '#16301f'], ['#6a3a6a', '#2a1430'],
]
const PUPILS = ['#a99cff', '#ff6a7a', '#7fe8d0', '#ffd060']
const TOPS = ['ears', 'horns', 'antennae', 'crown', 'spike', 'none']
const MOUTHS = ['zigzag', 'wave']

export function lookOf(seed, customer, vip) {
  const r = stream(hash(`look:${seed}:${customer}`))
  return {
    robe: vip ? ['#c89a2a', '#5a4010'] : r.pick(ROBES),
    eyes: r.int(1, 3),
    pupil: r.pick(PUPILS),
    top: r.pick(TOPS),
    mouth: r.pick(MOUTHS),
    vip,
  }
}

const TOP_ART = {
  ears: (c) => `<path d="M62 84 L58 36 L86 66 Z M118 84 L122 36 L94 66 Z" fill="${c}"/>`,
  horns: () => `<path d="M66 64 Q44 46 48 14 Q58 44 76 56 Z M114 64 Q136 46 132 14 Q122 44 104 56 Z" fill="#e8dcc0"/>`,
  antennae: (c, pupil) => `<path d="M78 58 Q70 34 58 22 M102 58 Q110 34 122 22" stroke="${c}" stroke-width="4" fill="none" stroke-linecap="round"/>
    <circle cx="58" cy="22" r="6" fill="${pupil}"/><circle cx="122" cy="22" r="6" fill="${pupil}"/>`,
  crown: () => `<path d="M72 62 L76 34 L84 52 L90 26 L96 52 L104 34 L108 62 Z" fill="#f2c94c"/>`,
  spike: (c) => `<path d="M82 60 Q88 30 104 16 Q98 40 100 60 Z" fill="${c}"/>`,
  none: () => '',
}

// mood: 'idle' | 'happy' | 'confused' | 'angry'
export function customerSvg(look, mood = 'idle') {
  const [light, dark] = look.robe
  const id = `robe${Math.random().toString(36).slice(2, 8)}`
  const spacing = 20
  const xs = Array.from({ length: look.eyes }, (_, i) => 90 + (i - (look.eyes - 1) / 2) * spacing)
  const eyes = mood === 'happy'
    ? xs.map((x) => `<path d="M${x - 6} 106 Q${x} 96 ${x + 6} 106" stroke="${look.vip ? '#ffd060' : look.pupil}" stroke-width="4" fill="none" stroke-linecap="round"/>`).join('')
    : mood === 'angry'
      ? `<path d="M74 96 L86 102 L74 108 M106 96 L94 102 L106 108" stroke="#ff6a7a" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
      : xs.map((x) => `<circle cx="${x}" cy="102" r="${look.eyes === 1 ? 7 : 6}" fill="${look.vip ? '#ffd060' : look.pupil}"/>`).join('')
  const mouth = look.mouth === 'zigzag'
    ? `<path d="M70 140 L80 132 L90 140 L100 132 L110 140" stroke="${light}" stroke-width="3" fill="none" stroke-linejoin="round" opacity=".9"/>`
    : `<path d="M68 138 Q79 128 90 136 Q101 144 112 134" stroke="${light}" stroke-width="3" fill="none" opacity=".9"/>`
  return `<svg viewBox="0 0 180 200" width="180" height="200" class="body">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${dark}"/><stop offset=".45" stop-color="${light}"/><stop offset="1" stop-color="${dark}"/></linearGradient></defs>
    ${TOP_ART[look.top](light, look.pupil)}
    <path d="M44 200 C42 126 58 66 90 62 C122 66 138 126 136 200 Z" fill="url(#${id})"/>
    <path d="M52 192 C50 134 62 80 86 68" stroke="#f3d9a0" stroke-width="2.5" fill="none" opacity=".45"/>
    <path d="M70 150 L66 200 M90 150 L90 200 M110 150 L114 200" stroke="${dark}" stroke-width="3" opacity=".5"/>
    <g class="eyes"><ellipse cx="90" cy="102" rx="34" ry="14" fill="#0b0810"/>${eyes}</g>
    ${mouth}
  </svg>`
}
