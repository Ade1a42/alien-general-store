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

// Mixes two #rrggbb colours: k = 0 gives a, 1 gives b.
function mix(a, b, k) {
  const ch = (c, i) => parseInt(c.slice(1 + i * 2, 3 + i * 2), 16)
  return '#' + [0, 1, 2].map((i) => Math.round(ch(a, i) + (ch(b, i) - ch(a, i)) * k).toString(16).padStart(2, '0')).join('')
}

export const eyeColour = (look) => (look.vip ? '#ffd060' : look.pupil)

// Sizes measured on the reference at 480 x 720 (the svg sits at x 150, y 181):
// head top y 40, body 108 wide at the bottom, pointed eye band centred at
// (90, 93) and 70 x 28, eyes 25 apart (18 for three) with radius 4.5, mouth at y 155.
const EYE_Y = 93
const SPACING = { 1: 0, 2: 25, 3: 18 }

// mood: 'idle' | 'happy' | 'confused' | 'angry'
export function customerSvg(look, mood = 'idle') {
  const [light, dark] = look.robe
  const id = `robe${Math.random().toString(36).slice(2, 8)}`
  const eye = eyeColour(look)
  const xs = Array.from({ length: look.eyes }, (_, i) => 90 + (i - (look.eyes - 1) / 2) * SPACING[look.eyes])
  const eyes = mood === 'happy'
    ? xs.map((x) => `<path d="M${x - 5} ${EYE_Y + 3} Q${x} ${EYE_Y - 5} ${x + 5} ${EYE_Y + 3}" stroke="${eye}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`).join('')
    : mood === 'angry'
      ? `<path d="M76 ${EYE_Y - 6} L86 ${EYE_Y} L76 ${EYE_Y + 6} M104 ${EYE_Y - 6} L94 ${EYE_Y} L104 ${EYE_Y + 6}" stroke="#ff6a7a" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
      : xs.map((x) => `<circle cx="${x}" cy="${EYE_Y}" r="${look.eyes === 1 ? 6 : 4.5}" fill="${eye}"/>`).join('')
  // a clear, light mouth line
  const ink = mix(light, '#fff4dc', 0.5)
  const mouth = look.mouth === 'zigzag'
    ? `<path d="M64 158 L74 151 L84 158 L94 151 L104 158 L114 151" stroke="${ink}" stroke-width="3" fill="none" stroke-linejoin="round" stroke-linecap="round"/>`
    : `<path d="M63 154 Q76 146 90 154 Q104 162 117 152" stroke="${ink}" stroke-width="3" fill="none" stroke-linecap="round"/>`
  // warm lamp light on the hood, the robe darkening towards the floor and the sides
  return `<svg viewBox="0 0 180 200" width="180" height="200" class="body">
    <defs>
      <linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${mix(light, '#ffb070', 0.35)}"/><stop offset=".3" stop-color="${light}"/>
        <stop offset=".75" stop-color="${mix(light, dark, 0.6)}"/><stop offset="1" stop-color="${dark}"/></linearGradient>
      <linearGradient id="${id}s" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#000" stop-opacity=".35"/><stop offset=".3" stop-color="#000" stop-opacity="0"/>
        <stop offset=".7" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient>
    </defs>
    <g transform="translate(0 -22)">${TOP_ART[look.top](light, look.pupil)}</g>
    <path d="M36 200 C34 118 52 42 90 40 C128 42 146 118 144 200 Z" fill="url(#${id})"/>
    <path d="M36 200 C34 118 52 42 90 40 C128 42 146 118 144 200 Z" fill="url(#${id}s)"/>
    <path d="M45 190 C43 126 58 54 84 45" stroke="#f3d9a0" stroke-width="2.5" fill="none" opacity=".45"/>
    <path d="M70 168 L66 200 M90 168 L90 200 M110 168 L114 200" stroke="${dark}" stroke-width="3" opacity=".5"/>
    <g class="eyes"><path d="M55 ${EYE_Y} Q90 ${EYE_Y - 28} 125 ${EYE_Y} Q90 ${EYE_Y + 28} 55 ${EYE_Y} Z" fill="#0b0810"/>${eyes}</g>
    ${mouth}
  </svg>`
}
