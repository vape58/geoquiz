// Распознавание названия страны, которое игрок вписывает в «Путешественнике».
// Прощаем регистр, «ё», пробелы, дефисы, апострофы, падежи на -ия/-ии,
// частые сокращения и опечатки (одну для коротких названий, до двух для длинных).

import { COUNTRIES } from '../data/countries.js'

export function normalizeCountryName(value) {
  return String(value)
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[^a-zа-я0-9]/g, '')
}

// Вторые названия, сокращения и разговорные варианты. Ключ — id страны.
const ALIASES = {
  by: ['Белоруссия'],
  gb: [
    'Англия',
    'Британия',
    'Соединённое Королевство',
    'Объединённое Королевство',
  ],
  ru: ['Российская Федерация', 'РФ'],
  do: ['Доминикана'],
  us: [
    'Америка',
    'Соединённые Штаты',
    'Соединённые Штаты Америки',
    'Штаты',
  ],
  ae: ['Объединённые Арабские Эмираты', 'Эмираты'],
  cf: ['Центральноафриканская Республика'],
  cd: ['Демократическая Республика Конго', 'ДРК', 'Конго'],
  cg: ['Республика Конго'],
  kr: ['Корея', 'Республика Корея'],
  kp: ['КНДР'],
  nl: ['Голландия'],
  md: ['Молдавия'],
  kg: ['Кыргызстан'],
  tm: ['Туркмения'],
  sz: ['Свазиленд'],
  mk: ['Македония'],
  mm: ['Бирма'],
  cz: ['Чешская Республика'],
  cv: ['Острова Зелёного Мыса'],
  ci: ['Берег Слоновой Кости'],
  tl: ['Тимор-Лесте'],
  bs: ['Багамские Острова'],
  za: ['Южно-Африканская Республика', 'Южная Африка'],
  ba: ['Босния'],
  cn: ['КНР'],
}

// Нормализованное название → id стран, которые так называются.
// Обычно страна одна, но «Конго» — это и Республика Конго, и ДР Конго.
const CANDIDATES = new Map()

function addCandidate(name, id) {
  const key = normalizeCountryName(name)
  if (!key) return
  let ids = CANDIDATES.get(key)
  if (!ids) {
    ids = []
    CANDIDATES.set(key, ids)
  }
  if (!ids.includes(id)) ids.push(id)
}

for (const country of COUNTRIES) addCandidate(country.name, country.id)
for (const [id, names] of Object.entries(ALIASES)) {
  for (const alias of names) addCandidate(alias, id)
}

// Для нечёткого сравнения берём только названия от 3 букв и отдельно
// ограничиваем число опечаток, чтобы «Иран» и «Ирак» не путались.
const FUZZY = [...CANDIDATES.entries()]
  .filter(([key]) => key.length >= 3)
  .map(([key, ids]) => ({ key, ids }))

function distance(a, b) {
  if (a === b) return 0
  if (!a.length) return b.length
  if (!b.length) return a.length

  let prev = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i += 1) {
    const row = [i]
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + cost)
    }
    prev = row
  }
  return prev[b.length]
}

function maxTypos(length) {
  return length >= 9 ? 2 : 1
}

// Ищет страны, которые игрок мог иметь в виду.
// exact — точное совпадение с названием или псевдонимом;
// similar — названия с опечатками (если точного совпадения нет).
export function findCountries(input) {
  const key = normalizeCountryName(input)
  if (!key) return { exact: [], similar: [] }

  const exact = CANDIDATES.get(key)
  if (exact) return { exact: [...exact], similar: [] }
  if (key.length < 4) return { exact: [], similar: [] }

  const limit = maxTypos(key.length)
  const found = []
  for (const entry of FUZZY) {
    if (Math.abs(entry.key.length - key.length) > limit) continue
    if (distance(key, entry.key) > limit) continue
    for (const id of entry.ids) {
      if (!found.includes(id)) found.push(id)
    }
  }
  return { exact: [], similar: found }
}
