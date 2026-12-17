export const MODES = [
  {
    id: 'mix',
    title: 'Случайный микс',
    desc: 'Все режимы вперемешку — проверка на прочность',
    icon: '🎲',
    tint: '#ffb454',
    featured: true,
  },
  {
    id: 'flags',
    title: 'Флаги',
    desc: 'Узнай страну по флагу',
    icon: '🚩',
    tint: '#ff7a59',
  },
  {
    id: 'silhouettes',
    title: 'Силуэты стран',
    desc: 'Узнай страну по контуру',
    icon: '🪞',
    tint: '#fb7185',
  },
  {
    id: 'capitals',
    title: 'Столицы',
    desc: 'Подбери столицу к стране',
    icon: '🏛️',
    tint: '#6aa6ff',
  },
  {
    id: 'cities',
    title: 'Города',
    desc: 'Определи страну по городу',
    icon: '🏙️',
    tint: '#60a5fa',
  },
  {
    id: 'continents',
    title: 'Части света',
    desc: 'Определи, где находится страна',
    icon: '🌍',
    tint: '#34d399',
  },
  {
    id: 'population',
    title: 'Население',
    desc: 'Кто живёт больше?',
    icon: '👥',
    tint: '#c084fc',
  },
  {
    id: 'currency',
    title: 'Валюты',
    desc: 'Угадай денежную единицу',
    icon: '💰',
    tint: '#fbbf24',
  },
  {
    id: 'languages',
    title: 'Языки',
    desc: 'Впиши язык по фразе',
    icon: '🌐',
    tint: '#2dd4bf',
  },
  {
    id: 'landmarks',
    title: 'Достопримечательности',
    desc: 'В какой стране это находится?',
    icon: '🗿',
    tint: '#a78bfa',
  },
  {
    id: 'truefalse',
    title: 'Правда или ложь',
    desc: 'Проверь факт о стране',
    icon: '🤔',
    tint: '#f472b6',
  },
  {
    id: 'map',
    title: 'Карта',
    desc: 'Найди страну на карте мира',
    icon: '🗺️',
    tint: '#38bdf8',
  },
  {
    id: 'routes',
    title: 'Путешественник',
    desc: 'Найди путь по суше и впиши страны',
    icon: '🧭',
    tint: '#fb923c',
  },
]

export const DAILY_MODE = {
  id: 'daily',
  title: 'Ежедневное испытание',
  desc: '10 вопросов, одинаковых для всех',
  icon: '📅',
  tint: '#fbbf24',
}

export const MODE_BY_ID = Object.fromEntries(
  [...MODES, DAILY_MODE].map((m) => [m.id, m]),
)
