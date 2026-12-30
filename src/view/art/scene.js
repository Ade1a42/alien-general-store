// Our own small drawings: shop shelves, lantern, coin, title badges, ware icons.

// Boards at y 196 and 262 of the 480 x 720 window (svg top 145), as measured.
export const backShelves = () => `<svg id="backShelves" viewBox="0 0 420 150" width="420" height="150">
  <rect x="10" y="51" width="400" height="6" fill="#3a2818"/><rect x="10" y="117" width="400" height="6" fill="#3a2818"/>
  ${[[40, 23, 16, 28, '#5a3a6a'], [62, 29, 12, 22, '#2e6a5a'], [300, 19, 18, 32, '#6a4a2a'], [330, 29, 14, 22, '#3a4a7a'],
    [20, 89, 18, 28, '#3a4a6a'], [48, 83, 16, 34, '#6a5a2a'], [290, 87, 18, 30, '#3a6a4a'], [320, 93, 14, 24, '#6a3a4a'], [370, 83, 20, 34, '#4a3a7a']]
    .map(([x, y, w, h, c]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${c}"/>`).join('')}
</svg>`

export const lantern = () => `<svg id="lantern" viewBox="0 0 32 61" width="32" height="61">
  <path d="M16 0 L16 22" stroke="#3a3040" stroke-width="2"/>
  <rect x="7" y="22" width="18" height="4" rx="1" fill="#2a2030"/>
  <path d="M9 26 L23 26 L21 46 L11 46 Z" fill="#f59a2c"/>
  <circle cx="16" cy="35" r="4" fill="#ffe3a1"/>
  <rect x="7" y="46" width="18" height="4" rx="1" fill="#2a2030"/>
</svg>`

export const coin = (cls = 'coin') => `<svg class="${cls}" viewBox="0 0 20 20" width="20" height="20">
  <circle cx="10" cy="10" r="9" fill="#e8a22a"/><circle cx="10" cy="10" r="6.5" fill="#ffd166" stroke="#c07a14" stroke-width="1"/>
  <path d="M8 6.5 L12 6.5 M10 6.5 L10 13.5 M8 13.5 L12 13.5" stroke="#9a5a10" stroke-width="1.6" stroke-linecap="round"/>
</svg>`

// One colour per title (trainee .. legendary), measured on the reference; the
// badge, the title name and its progress bar all use it.
const BADGE = ['#b8a9cc', '#7df0d6', '#8fd16a', '#ffd166', '#ff9b5a', '#d69cff']
export const titleColour = (title) => BADGE[title]
export const badge = (title, size = 14) => `<svg class="badge" viewBox="0 0 14 14" width="${size}" height="${size}">
  ${title === 5
    ? `<path d="M7 1 L12.2 4 L12.2 10 L7 13 L1.8 10 L1.8 4 Z" fill="${BADGE[title]}"/>`
    : `<path d="M7 1 L12 3 L12 7 Q12 11 7 13 Q2 11 2 7 L2 3 Z" fill="${BADGE[title]}"/>`}
  <path d="M7 4 L7.9 6 L10 6.2 L8.4 7.6 L8.9 9.7 L7 8.6 L5.1 9.7 L5.6 7.6 L4 6.2 L6.1 6 Z" fill="#fff" opacity=".85"/>
</svg>`

export const WARE_ICON = {
  magnifier: () => `<svg viewBox="0 0 32 32" width="32" height="32"><circle cx="13" cy="13" r="8" fill="#cfe8ff" stroke="#d8b060" stroke-width="3"/>
    <path d="M19 19 L28 28" stroke="#a06a30" stroke-width="4.5" stroke-linecap="round"/><circle cx="10.5" cy="10.5" r="2.5" fill="#fff" opacity=".8"/></svg>`,
  hourglass: () => `<svg viewBox="0 0 32 32" width="32" height="32"><rect x="7" y="3" width="18" height="3" rx="1" fill="#c08a40"/><rect x="7" y="26" width="18" height="3" rx="1" fill="#c08a40"/>
    <path d="M9 6 L23 6 L17 16 L23 26 L9 26 L15 16 Z" fill="#e8ecf4" stroke="#8a6a40" stroke-width="1"/><path d="M12 24 L20 24 L16 19 Z M13 9 L19 9 L16 13 Z" fill="#f2c94c"/></svg>`,
  pass: () => `<svg viewBox="0 0 32 32" width="32" height="32"><path d="M3 9 L29 9 L29 13 Q26 16 29 19 L29 23 L3 23 L3 19 Q6 16 3 13 Z" fill="#8a7cff"/>
    <path d="M11 13 L22 13 M11 16 L22 16 M11 19 L19 19" stroke="#e8e0ff" stroke-width="1.6" stroke-linecap="round"/></svg>`,
  potion: () => `<svg viewBox="0 0 32 32" width="32" height="32"><path d="M16 28 C6 20 3 15 3 10.5 C3 6.5 6 4 9.5 4 C12.5 4 14.5 6 16 8 C17.5 6 19.5 4 22.5 4 C26 4 29 6.5 29 10.5 C29 15 26 20 16 28 Z" fill="#ff5a78"/>
    <ellipse cx="10" cy="10" rx="2.6" ry="1.8" fill="#fff" opacity=".6" transform="rotate(-30 10 10)"/></svg>`,
}
