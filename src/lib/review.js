import { COUNTRY_BY_ID } from '../data/countries.js'

// Превращает вопрос и выбранный ответ в понятную строку для экрана результатов.
export function reviewInfo(entry) {
  const q = entry.question
  const noAnswer = 'Нет ответа'
  const picked = entry.picked

  switch (q.type) {
    case 'flags':
      return {
        title: 'Флаг страны',
        correct: q.country.name,
        yours: picked ?? noAnswer,
        flagId: q.country.id,
      }
    case 'capitals':
      return {
        title: `Столица страны ${q.country.name}`,
        correct: q.country.capital,
        yours: picked ?? noAnswer,
      }
    case 'continents':
      return {
        title: `Часть света: ${q.country.name}`,
        correct: q.country.continent,
        yours: picked ?? noAnswer,
      }
    case 'currency':
      return {
        title: `Валюта: ${q.country.name}`,
        correct: q.country.currency,
        yours: picked ?? noAnswer,
      }
    case 'landmarks':
      return {
        title: `Достопримечательность «${q.landmark.name}»`,
        correct: q.country.name,
        yours: picked ?? noAnswer,
      }
    case 'silhouettes':
      return {
        title: 'Силуэт страны',
        correct: q.country.name,
        yours: picked ?? noAnswer,
        silhouetteId: q.country.id,
      }
    case 'cities':
      return {
        title: `Город ${q.city}`,
        correct: q.country.name,
        yours: picked ?? noAnswer,
      }
    case 'population':
      return {
        title: `Кто больше: ${q.a.name} или ${q.b.name}?`,
        correct: COUNTRY_BY_ID[q.answerId].name,
        yours: picked ? COUNTRY_BY_ID[picked]?.name || '—' : noAnswer,
      }
    case 'truefalse':
      return {
        title: q.statement,
        correct: q.answer ? 'Правда' : 'Ложь',
        yours:
          picked === null || picked === undefined
            ? noAnswer
            : picked
              ? 'Правда'
              : 'Ложь',
      }
    case 'map':
      return {
        title: `Найди на карте: ${q.target.name}`,
        correct: q.target.name,
        yours:
          picked && picked !== 'none'
            ? COUNTRY_BY_ID[picked]?.name || picked
            : noAnswer,
      }
    case 'languages':
      return {
        title: `Язык фразы: «${q.text}»`,
        correct: q.answer,
        yours: picked || noAnswer,
      }
    case 'routes':
      return {
        title: `Маршрут ${q.start.name} → ${q.end.name}`,
        correct: q.answer,
        yours: picked === 'route' ? 'Маршрут не собран' : noAnswer,
      }
    default:
      return {
        title: 'Вопрос',
        correct: String(q.answer ?? ''),
        yours: picked !== null && picked !== undefined ? String(picked) : noAnswer,
      }
  }
}
