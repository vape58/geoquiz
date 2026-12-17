import {
  CONTINENT_IN,
  CONTINENTS,
  COUNTRIES,
  COUNTRY_BY_ID,
} from '../data/countries.js'
import { CITIES_BY_COUNTRY } from '../data/cities.js'
import { LAND_COMPONENTS, distancesFrom, shortestPath } from './borders.js'
import { LANDMARKS } from '../data/landmarks.js'
import { LANGUAGES } from '../data/languages.js'
import { MAP_TARGET_IDS } from '../data/mapCountries.js'
import { SHAPE_BY_ISO } from './shapes.js'
import { lowerFirst } from './utils.js'

export const TOTAL_QUESTIONS = 10
export const MAX_LIVES = 3
export const QUESTION_TIME = 25_000
export const ROUND_LENGTHS = [5, 10, 15, 20]

export const DIFFICULTIES = {
  easy: {
    id: 'easy',
    title: 'Лёгкий',
    desc: '4 жизни · 30 секунд · 3 варианта ответа',
    lives: 4,
    time: 30_000,
    options: 3,
    routeMin: 2,
    routeMax: 3,
  },
  normal: {
    id: 'normal',
    title: 'Обычный',
    desc: '3 жизни · 25 секунд · 4 варианта ответа',
    lives: 3,
    time: 25_000,
    options: 4,
    routeMin: 3,
    routeMax: 4,
  },
  hard: {
    id: 'hard',
    title: 'Сложный',
    desc: '2 жизни · 15 секунд · длинные маршруты',
    lives: 2,
    time: 15_000,
    options: 4,
    routeMin: 3,
    routeMax: 5,
  },
}

const NAMES = [...new Set(COUNTRIES.map((c) => c.name))]
const CAPITALS = [...new Set(COUNTRIES.map((c) => c.capital))]
const CURRENCIES = [...new Set(COUNTRIES.map((c) => c.currency))]
const MAP_POOL = COUNTRIES.filter((c) => MAP_TARGET_IDS.has(c.id))
const SILHOUETTE_POOL = MAP_POOL.filter((c) => SHAPE_BY_ISO.has(c.id))
const CITY_COUNTRIES = COUNTRIES.filter(
  (c) => CITIES_BY_COUNTRY[c.id]?.length,
)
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
  'silhouettes',
  'cities',
]

// Детерминированный генератор случайных чисел (mulberry32): одинаковый seed
// даёт одинаковый набор вопросов — это нужно для ежедневного испытания.
export function mulberry32(seed) {
  let state = seed >>> 0
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function hashString(text) {
  let hash = 2166136261
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

function makePicker(random) {
  return (list) => list[Math.floor(random() * list.length)]
}

function makeShuffler(random) {
  return (list) => {
    const arr = [...list]
    for (let i = arr.length - 1; i > 0; i -= 1) {
      const j = Math.floor(random() * (i + 1))
      ;[arr[i], arr[j]] = [arr[j], arr[i]]
    }
    return arr
  }
}

function pickCountry(used, pool, choose) {
  const fresh = pool.filter((c) => !used.has(c.id))
  return choose(fresh.length ? fresh : pool)
}

function buildOptions(answer, pool, count, choose, mix) {
  const size = Math.max(2, count)
  const others = mix(pool.filter((value) => value !== answer)).slice(0, size - 1)
  return mix([answer, ...others])
}

function makeChoice(type, used, ctx) {
  const { choose, mix, difficulty } = ctx
  const country = pickCountry(used, COUNTRIES, choose)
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
    options: buildOptions(
      config.answer,
      config.pool,
      difficulty.options,
      choose,
      mix,
    ),
  }
}

function makeSilhouette(used, ctx) {
  const { choose, mix, difficulty } = ctx
  const country = pickCountry(used, SILHOUETTE_POOL, choose)
  used.add(country.id)
  return {
    type: 'silhouettes',
    country,
    answer: country.name,
    options: buildOptions(country.name, NAMES, difficulty.options, choose, mix),
  }
}

function makeCity(used, ctx) {
  const { choose, mix, difficulty } = ctx
  const country = pickCountry(used, CITY_COUNTRIES, choose)
  used.add(country.id)
  const city = choose(CITIES_BY_COUNTRY[country.id])
  return {
    type: 'cities',
    country,
    city,
    answer: country.name,
    options: buildOptions(country.name, NAMES, difficulty.options, choose, mix),
  }
}

function makePopulation(used, ctx) {
  const { choose } = ctx
  const fresh = COUNTRIES.filter((c) => !used.has(c.id))
  const source = fresh.length >= 2 ? fresh : COUNTRIES

  let a = choose(source)
  let b = choose(source)
  for (let i = 0; i < 60; i += 1) {
    if (
      a.id !== b.id &&
      Math.abs(a.pop - b.pop) / Math.max(a.pop, b.pop) >= 0.08
    ) {
      break
    }
    a = choose(source)
    b = choose(source)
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

function makeTrueFalse(used, ctx) {
  const { choose, random } = ctx
  const country = pickCountry(used, COUNTRIES, choose)
  used.add(country.id)

  const isTrue = random() < 0.5
  const kind = choose(['capital', 'currency', 'continent'])

  if (kind === 'capital') {
    const wrong = choose(CAPITALS.filter((value) => value !== country.capital))
    const value = isTrue ? country.capital : wrong
    return {
      type: 'truefalse',
      country,
      statement: `${country.name}: столица — ${value}.`,
      answer: isTrue,
    }
  }

  if (kind === 'currency') {
    const wrong = choose(CURRENCIES.filter((value) => value !== country.currency))
    const value = isTrue ? country.currency : wrong
    return {
      type: 'truefalse',
      country,
      statement: `${country.name}: валюта — ${lowerFirst(value)}.`,
      answer: isTrue,
    }
  }

  const wrong = choose(CONTINENTS.filter((value) => value !== country.continent))
  const value = isTrue ? country.continent : wrong
  return {
    type: 'truefalse',
    country,
    statement: `${country.name} находится в ${CONTINENT_IN[value]}.`,
    answer: isTrue,
  }
}

function makeMap(used, ctx) {
  const { choose } = ctx
  const country = pickCountry(used, MAP_POOL, choose)
  used.add(country.id)
  return { type: 'map', target: country }
}

function makeLanguage(used, ctx) {
  const { choose } = ctx
  const fresh = LANGUAGES.filter((item) => !used.has(`lang:${item.name}`))
  const item = choose(fresh.length ? fresh : LANGUAGES)
  used.add(`lang:${item.name}`)
  return {
    type: 'languages',
    language: item.name,
    text: item.text,
    country: COUNTRY_BY_ID[item.countryId],
    answer: item.name,
  }
}

function makeLandmark(used, ctx) {
  const { choose, mix, difficulty } = ctx
  const fresh = LANDMARKS.filter((item) => !used.has(`lm:${item.name}`))
  const item = choose(fresh.length ? fresh : LANDMARKS)
  used.add(`lm:${item.name}`)
  const country = COUNTRY_BY_ID[item.countryId]
  return {
    type: 'landmarks',
    landmark: item,
    country,
    answer: country.name,
    options: buildOptions(
      country.name,
      LANDMARK_COUNTRIES,
      difficulty.options,
      choose,
      mix,
    ),
  }
}

function makeRoute(used, ctx) {
  const { choose, mix, difficulty } = ctx
  const hopsMin = difficulty.routeMin
  const hopsMax = difficulty.routeMax
  for (let attempt = 0; attempt < 300; attempt += 1) {
    const component = choose(LAND_COMPONENTS)
    const startId = choose(component)
    const dist = distancesFrom(startId)
    const ends = component.filter((id) => {
      const steps = dist.get(id)
      return steps >= hopsMin && steps <= hopsMax
    })
    if (!ends.length) continue

    const endId = choose(ends)
    const key = `route:${startId}:${endId}`
    if (used.has(key)) continue

    const path = shortestPath(startId, endId)
    if (!path || path.length < hopsMin + 1) continue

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
    component.find((id) => dist.get(id) === hopsMin) ??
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

function makeQuestion(type, used, ctx) {
  switch (type) {
    case 'population':
      return makePopulation(used, ctx)
    case 'truefalse':
      return makeTrueFalse(used, ctx)
    case 'map':
      return makeMap(used, ctx)
    case 'languages':
      return makeLanguage(used, ctx)
    case 'landmarks':
      return makeLandmark(used, ctx)
    case 'routes':
      return makeRoute(used, ctx)
    case 'silhouettes':
      return makeSilhouette(used, ctx)
    case 'cities':
      return makeCity(used, ctx)
    default:
      return makeChoice(type, used, ctx)
  }
}

export function buildRound(modeId, options = {}) {
  const count = options.count || TOTAL_QUESTIONS
  const difficulty = DIFFICULTIES[options.difficulty] || DIFFICULTIES.normal
  const random =
    options.seed === undefined || options.seed === null
      ? Math.random
      : mulberry32(
          typeof options.seed === 'number'
            ? options.seed
            : hashString(String(options.seed)),
        )
  const ctx = {
    random,
    choose: makePicker(random),
    mix: makeShuffler(random),
    difficulty,
  }

  const used = new Set()
  const questions = []
  let bag = []

  for (let i = 0; i < count; i += 1) {
    let type = modeId
    if (modeId === 'mix' || modeId === 'daily') {
      if (!bag.length) bag = ctx.mix(MIX_TYPES)
      type = bag.shift()
    }
    questions.push(makeQuestion(type, used, ctx))
  }

  return questions
}

// Набор вопросов для «Повтора ошибок»: те же объекты вопросов, без генерации.
export function buildFromQuestions(questions) {
  return questions
}

