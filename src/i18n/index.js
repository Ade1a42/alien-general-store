import en from './en.js'
import ko from './ko.js'

const TABLES = { en, ko }

// t('ko', 'customerN', { n: 3 }) -> '3번째 손님'. Missing keys fall back to English.
export function t(lang, key, params = {}) {
  const raw = TABLES[lang]?.[key] ?? en[key] ?? key
  return raw.replace(/\{(\w+)\}/g, (_, k) => params[k] ?? '')
}

export const KEYS = Object.keys(en)
export { en, ko }
