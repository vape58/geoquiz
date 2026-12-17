// Живые подсказки для режима «Языки»: ищем по началу названия языка или страны.
// Возвращаем язык вместе со страной-представителем, чтобы показывать
// подсказку в формате «Русский (Россия)».

import { LANGUAGES } from '../data/languages.js'
import { COUNTRY_BY_ID } from '../data/countries.js'

export const LANGUAGE_SUGGESTION_LIMIT = 8

function normalize(value) {
  return String(value)
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/язык\w*/g, '')
    .replace(/[^a-zа-я]+/g, ' ')
    .trim()
}

function compact(value) {
  return value.replace(/\s+/g, '')
}

const LANGUAGE_INDEX = LANGUAGES.map((item) => {
  const countryName = COUNTRY_BY_ID[item.countryId]?.name || ''
  const countryKey = normalize(countryName)
  return {
    name: item.name,
    countryId: item.countryId,
    country: countryName,
    nameKey: compact(normalize(item.name)),
    countryKey: compact(countryKey),
    countryWords: countryKey.split(' ').filter(Boolean),
  }
})

function matchRank(entry, query) {
  if (entry.nameKey.startsWith(query)) return 0
  if (entry.countryKey.startsWith(query)) return 1
  if (entry.countryWords.some((word) => word.startsWith(query))) return 2
  return -1
}

export function findLanguageSuggestions(query, limit = LANGUAGE_SUGGESTION_LIMIT) {
  const key = compact(normalize(query))
  if (!key || limit <= 0) return []

  return LANGUAGE_INDEX.map((entry) => ({
    entry,
    rank: matchRank(entry, key),
  }))
    .filter((item) => item.rank >= 0)
    .sort(
      (a, b) =>
        a.rank - b.rank ||
        a.entry.name.localeCompare(b.entry.name, 'ru', { sensitivity: 'base' }),
    )
    .slice(0, limit)
    .map(({ entry }) => ({
      name: entry.name,
      countryId: entry.countryId,
      country: entry.country,
    }))
}
