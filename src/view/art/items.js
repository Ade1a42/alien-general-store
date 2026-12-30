// Our own item drawings, 40 x 40 each. Every call gets fresh gradient ids so many
// copies can sit on one page.
let uid = 0

const shadow = (rx = 9) => `<ellipse cx="20" cy="38" rx="${rx}" ry="2.2" fill="#000" opacity=".35"/>`
const shine = (cx, cy, rx = 2.4, ry = 1.4, rot = -30) =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#fff" opacity=".55" transform="rotate(${rot} ${cx} ${cy})"/>`
const radial = (id, a, b) =>
  `<radialGradient id="${id}" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient>`
const linear = (id, a, b, x2 = 1, y2 = 1) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`

const DRAW = {
  pearl: (g) => `<defs>${radial(g, '#ffffff', '#b9b2cf')}</defs>${shadow(8)}
    <circle cx="20" cy="21" r="12" fill="url(#${g})"/>${shine(15.5, 15.5, 3.2, 2)}`,

  amethyst: (g) => `<defs>${linear(g, '#d8b8ff', '#5a2ab0')}</defs>${shadow(9)}
    <path d="M20 4 L32 18 L20 35 L8 18 Z" fill="url(#${g})"/>
    <path d="M20 4 L20 35 M8 18 L32 18" stroke="#fff" stroke-width=".8" opacity=".35"/>
    <path d="M20 4 L32 18 L20 18 Z" fill="#fff" opacity=".22"/>`,

  aquamarine: (g) => `<defs>${linear(g, '#c8fff6', '#1f9fae', 1, 0)}</defs>${shadow(6)}
    <path d="M20 3 L26 10 L26 29 L20 36 L14 29 L14 10 Z" fill="url(#${g})"/>
    <path d="M20 3 L20 36 M14 10 L26 10 M14 29 L26 29" stroke="#fff" stroke-width=".8" opacity=".4"/>
    <path d="M14 10 L20 3 L20 36 L14 29 Z" fill="#fff" opacity=".25"/>`,

  flask: (g) => `<defs>${radial(g, '#8ec8ff', '#1f4fb0')}</defs>${shadow(9)}
    <rect x="16.5" y="5" width="7" height="4" rx="1" fill="#8a6a4a"/>
    <rect x="17" y="8.5" width="6" height="8" fill="#e8eef8"/>
    <circle cx="20" cy="25" r="10.5" fill="url(#${g})"/>
    <path d="M10.5 24 Q20 28 29.5 24" stroke="#fff" stroke-width="1" opacity=".3" fill="none"/>${shine(15.5, 20.5, 3, 1.8)}`,

  cocktail: (g) => `<defs>${linear(g, '#ff9ab8', '#a8204a', 0, 1)}</defs>${shadow(8)}
    <path d="M7 8 L33 8 L20 23 Z" fill="url(#${g})"/>
    <path d="M7 8 L33 8" stroke="#ffe0ea" stroke-width="1.5"/>
    <path d="M20 23 L20 34 M13 35 L27 35" stroke="#e8e0d4" stroke-width="2.5" stroke-linecap="round"/>${shine(14, 11, 2.2, 1.3)}`,

  bottle: (g) => `<defs>${linear(g, '#2a7a50', '#7fe0a8', 1, 0)}</defs>${shadow(7)}
    <rect x="17" y="3" width="6" height="6" rx="1" fill="#d8d0c2"/>
    <rect x="13" y="9" width="14" height="27" rx="4" fill="url(#${g})"/>
    <rect x="15" y="13" width="2.5" height="18" rx="1.2" fill="#fff" opacity=".35"/>`,

  apple: (g) => `<defs>${radial(g, '#ff7a6a', '#b0141e')}</defs>${shadow(9)}
    <path d="M20 12 Q19 7 22 4" stroke="#6a4020" stroke-width="2" fill="none" stroke-linecap="round"/>
    <path d="M22 8 Q28 4 31 8 Q26 11 22 8 Z" fill="#3fb86a"/>
    <path d="M20 12 C12 8 6 14 7.5 22 C9 31 15 35 20 33 C25 35 31 31 32.5 22 C34 14 28 8 20 12 Z" fill="url(#${g})"/>${shine(13.5, 17, 3, 1.8)}`,

  star: (g) => `<defs>${radial(g, '#fff19a', '#d89a10')}</defs>${shadow(10)}
    <polygon points="20,4 24.5,15 36,15.5 27,23 30.5,34.5 20,28 9.5,34.5 13,23 4,15.5 15.5,15" fill="url(#${g})" stroke="#b07a08" stroke-width=".8" stroke-linejoin="round"/>${shine(17, 16)}`,

  carrot: (g) => `<defs>${linear(g, '#ffb04a', '#e0601a')}</defs>${shadow(10)}
    <path d="M27 11 Q30 4 34 3 M27 11 Q33 8 37 10 M27 11 Q28 5 25 2" stroke="#3fb86a" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <path d="M24 9 Q31 12 30 16 L9 35 Q6 36 7 33 Z" fill="url(#${g})"/>
    <path d="M15 24 L18 25 M19 20 L22 21 M12 29 L14 30" stroke="#b04a10" stroke-width="1" stroke-linecap="round"/>`,

  sunflower: (g) => `<defs>${radial(g, '#ffe36a', '#e0a010')}</defs>${shadow(7)}
    <path d="M20 22 L20 36" stroke="#3fae5a" stroke-width="2.4"/>
    <path d="M20 30 Q26 26 29 29 Q25 33 20 30 Z" fill="#3fae5a"/>
    ${Array.from({ length: 12 }, (_, i) => `<ellipse cx="20" cy="7.5" rx="3" ry="5.5" fill="url(#${g})" transform="rotate(${i * 30} 20 15)"/>`).join('')}
    <circle cx="20" cy="15" r="5" fill="#6a3a14"/><circle cx="18.5" cy="13.5" r="1.3" fill="#a06030"/>`,

  cactus: (g) => `<defs>${linear(g, '#7fe07a', '#2a8a3a', 1, 0)}</defs>${shadow(9)}
    <path d="M12 29 L28 29 L26 37 L14 37 Z" fill="#c8643a"/><rect x="11" y="27" width="18" height="3.5" rx="1" fill="#e07a48"/>
    <rect x="16" y="6" width="8" height="22" rx="4" fill="url(#${g})"/>
    <path d="M16 18 L11 18 Q9 18 9 15 L9 11" stroke="url(#${g})" stroke-width="4.5" fill="none" stroke-linecap="round"/>
    <path d="M24 14 L29 14 Q31 14 31 11 L31 8" stroke="url(#${g})" stroke-width="4.5" fill="none" stroke-linecap="round"/>
    <path d="M20 9 L20 25" stroke="#1f6a2a" stroke-width=".8" opacity=".6"/>`,

  bamboo: (g) => `<defs>${linear(g, '#9be86a', '#3a9a3a', 1, 0)}</defs>${shadow(6)}
    <rect x="17" y="4" width="6" height="32" rx="2" fill="url(#${g})"/>
    <path d="M17 13 L23 13 M17 22 L23 22 M17 30 L23 30" stroke="#2a6a2a" stroke-width="1.4"/>
    <path d="M23 13 Q30 9 35 11 Q29 14 23 13 Z M17 22 Q10 18 5 20 Q11 23 17 22 Z" fill="#4fbf4a"/>`,
}

export function itemSvg(id, size = 40, classes = '') {
  const g = `i${id}${++uid}`
  return `<svg class="pic${classes ? ` ${classes}` : ''}" viewBox="0 0 40 40" width="${size}" height="${size}" data-item-pic="${id}">${DRAW[id](g)}</svg>`
}
