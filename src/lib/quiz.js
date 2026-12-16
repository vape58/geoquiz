import {
  CONTINENT_IN,
  CONTINENTS,
  COUNTRIES,
  COUNTRY_BY_ID,
} from '../data/countries.js'
import { LAND_COMPONENTS, distancesFrom, shortestPath } from './borders.js'
import { LANDMARKS } from '../data/landmarks.js'
import { LANGUAGES } from '../data/languages.js'
import { MAP_TARGET_IDS } from '../data/mapCountries.js'
import { lowerFirst, pick, shuffle } from './utils.js'

export const TOTAL_QUESTIONS = 10
export const MAX_LIVES = 3
export const QUESTION_TIME = 25_000

const NAMES = [...new Set(COUNTRIES.map((c) => c.name))]
const CAPITALS = [...new Set(COUNTRIES.map((c) => c.capital))]
const CURRENCIES = [...new Set(COUNTRIES.map((c) => c.currency))]
const MAP_POOL = COUNTRIES.filter((c) => MAP_TARGET_IDS.has(c.id))
// Варианты ответа в «Достопримечательностях» — только страны, где они есть.
const LANDMARK_COUNTRIES = [
  ...new Set(
    LANDMARKS.map((item) => COUNTRY_BY_ID[item.countryId]?.name).filter(Boolean),
  ),
]
const MIX_TYPES = [
  'flags',
  'capitals',
  'continents',
  'currency',
  'population',
  'truefalse',
  'map',
  'languages',
  'landmarks',
  'routes',
]

// «Путешественник»: маршрут на 3–4 сухопутных перехода (4–5 стран).
const ROUTE_HOPS_MIN = 3
const ROUTE_HOPS_MAX = 4

function pickCountry(used, pool = COUNTRIES) {
  const fresh = pool.filter((c) => !used.has(c.id))
  return pick(fresh.length ? fresh : pool)
}

function buildOptions(answer, pool) {
  const others = shuffle(pool.filter((value) => value !== answer)).slice(0, 3)
  return shuffle([answer, ...others])
}

function makeChoice(type, used) {
  const country = pickCountry(used)
  used.add(country.id)

  const config = {
    flags: { answer: country.name, pool: NAMES },
    capitals: { answer: country.capital, pool: CAPITALS },
    continents: { answer: country.continent, pool: CONTINENTS },
    currency: { answer: country.currency, pool: CURRENCIES },
  }[type]

  return {
    type,
    country,
    answer: config.answer,
    options: buildOptions(config.answer, config.pool),
  }
}

function makePopulation(used) {
  const fresh = COUNTRIES.filter((c) => !used.has(c.id))
  const source = fresh.length >= 2 ? fresh : COUNTRIES

  let a = pick(source)
  let b = pick(source)
  for (let i = 0; i < 60; i += 1) {
    if (a.id !== b.id && Math.abs(a.pop - b.pop) / Math.max(a.pop, b.pop) >= 0.08) break
    a = pick(source)
    b = pick(source)
  }
  if (a.id === b.id) {
    b = source.find((c) => c.id !== a.id)
  }

  used.add(a.id)
  used.add(b.id)

  return {
    type: 'population',
    a,
    b,
    answerId: a.pop > b.pop ? a.id : b.id,
  }
}

function makeTrueFalse(used) {
  const country = pickCountry(used)
  used.add(country.id)

  const isTrue = Math.random() < 0.5
  const kind = pick(['capital', 'currency', 'continent'])

  if (kind === 'capital') {
    const wrong = pick(CAPITALS.filter((value) => value !== country.capital))
    const value = isTrue ? country.capital : wrong
    return {
      type: 'truefalse',
      country,
      statement: `${country.name}: столица — ${value}.`,
      answer: isTrue,
    }
  }

  if (kind === 'currency') {
    const wrong = pick(CURRENCIES.filter((value) => value !== country.currency))
    const value = isTrue ? country.currency : wrong
    return {
      type: 'truefalse',
      country,
      statement: `${country.name}: валюта — ${lowerFirst(value)}.`,
      answer: isTrue,
    }
  }

  const wrong = pick(CONTINENTS.filter((value) => value !== country.continent))
  const value = isTrue ? country.continent : wrong
  return {
    type: 'truefalse',
    country,
    statement: `${country.name} находится в ${CONTINENT_IN[value]}.`,
    answer: isTrue,
  }
}

function makeMap(used) {
  const country = pickCountry(used, MAP_POOL)
  used.add(country.id)
  return { type: 'map', target: country }
}

function makeLanguage(used) {
  const fresh = LANGUAGES.filter((item) => !used.has(`lang:${item.name}`))
  const item = pick(fresh.length ? fresh : LANGUAGES)
  used.add(`lang:${item.name}`)
  return {
    type: 'languages',
    language: item.name,
    text: item.text,
    country: COUNTRY_BY_ID[item.countryId],
    answer: item.name,
  }
}

function makeLandmark(used) {
  const fresh = LANDMARKS.filter((item) => !used.has(`lm:${item.name}`))
  const item = pick(fresh.length ? fresh : LANDMARKS)
  used.add(`lm:${item.name}`)
  const country = COUNTRY_BY_ID[item.countryId]
  return {
    type: 'landmarks',
    landmark: item,
    country,
    answer: country.name,
    options: buildOptions(country.name, LANDMARK_COUNTRIES),
  }
}

function makeRoute(used) {
  for (let attempt = 0; attempt < 300; attempt += 1) {
    const component = pick(LAND_COMPONENTS)
    const startId = pick(component)
    const dist = distancesFrom(startId)
    const ends = component.filter((id) => {
      const steps = dist.get(id)
      return steps >= ROUTE_HOPS_MIN && steps <= ROUTE_HOPS_MAX
    })
    if (!ends.length) continue

    const endId = pick(ends)
    const key = `route:${startId}:${endId}`
    if (used.has(key)) continue

    const path = shortestPath(startId, endId)
    if (!path || path.length < ROUTE_HOPS_MIN + 1) continue

    used.add(key)
    return {
      type: 'routes',
      start: COUNTRY_BY_ID[startId],
      end: COUNTRY_BY_ID[endId],
      path: path.map((id) => COUNTRY_BY_ID[id]),
      answer: path.map((id) => COUNTRY_BY_ID[id].name).join(' → '),
    }
  }

  // Страховка: первая пара из самой большой компоненты.
  const component = LAND_COMPONENTS[0] ?? []
  const startId = component[0]
  const dist = distancesFrom(startId)
  const endId =
    component.find((id) => dist.get(id) === ROUTE_HOPS_MIN) ??
    component.find((id) => id !== startId) ??
    startId
  const path = shortestPath(startId, endId) ?? [startId]
  return {
    type: 'routes',
    start: COUNTRY_BY_ID[startId],
    end: COUNTRY_BY_ID[endId],
    path: path.map((id) => COUNTRY_BY_ID[id]),
    answer: path.map((id) => COUNTRY_BY_ID[id].name).join(' → '),
  }
}

function makeQuestion(type, used) {
  switch (type) {
    case 'population':
      return makePopulation(used)
    case 'truefalse':
      return makeTrueFalse(used)
    case 'map':
      return makeMap(used)
    case 'languages':
      return makeLanguage(used)
    case 'landmarks':
      return makeLandmark(used)
    case 'routes':
      return makeRoute(used)
    default:
      return makeChoice(type, used)
  }
}

export function buildRound(modeId) {
  const used = new Set()
  const questions = []
  let bag = []

  for (let i = 0; i < TOTAL_QUESTIONS; i += 1) {
    let type = modeId
    if (modeId === 'mix') {
      if (!bag.length) bag = shuffle(MIX_TYPES)
      type = bag.shift()
    }
    questions.push(makeQuestion(type, used))
  }

  return questions
}
