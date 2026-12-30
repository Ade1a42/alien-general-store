// 4 categories x 3 shapes = 12 items. A shape means the same in every category.
export const CATEGORIES = ['gem', 'drink', 'food', 'plant']
export const SHAPES = ['round', 'pointed', 'tall']

const NAMES = {
  gem: { round: 'pearl', pointed: 'amethyst', tall: 'aquamarine' },
  drink: { round: 'flask', pointed: 'cocktail', tall: 'bottle' },
  food: { round: 'apple', pointed: 'star', tall: 'carrot' },
  plant: { round: 'sunflower', pointed: 'cactus', tall: 'bamboo' },
}

export const ITEMS = {}
for (const category of CATEGORIES) {
  for (const shape of SHAPES) {
    const id = NAMES[category][shape]
    ITEMS[id] = { id, category, shape }
  }
}

export const itemOf = (category, shape) => NAMES[category][shape]
