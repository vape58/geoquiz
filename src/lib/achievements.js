import { MODES } from './modes.js'

const UNLOCKED_KEY = 'geoquiz.achievements.v1'

const playableModes = MODES.filter((mode) => mode.id !== 'daily')

function distinctModes(stats, pool = playableModes) {
  return pool.filter((mode) => (stats.modes?.[mode.id] || 0) > 0).length
}

function accuracy(stats) {
  if (!stats.answered) return 0
  return stats.correct / stats.answered
}

export const ACHIEVEMENTS = [
  {
    id: 'first-step',
    icon: '🌱',
    title: 'Первый шаг',
    desc: 'Заверши первую игру',
    goal: 1,
    progress: (s) => s.games,
  },
  {
    id: 'five-games',
    icon: '🧭',
    title: 'Вкус путешествий',
    desc: 'Сыграй 5 игр',
    goal: 5,
    progress: (s) => s.games,
  },
  {
    id: 'twenty-games',
    icon: '🏕️',
    title: 'Бывалый турист',
    desc: 'Сыграй 20 игр',
    goal: 20,
    progress: (s) => s.games,
  },
  {
    id: 'hundred-correct',
    icon: '✅',
    title: 'Сотня верных',
    desc: 'Дай 100 правильных ответов',
    goal: 100,
    progress: (s) => s.correct,
  },
  {
    id: 'five-hundred-correct',
    icon: '🎯',
    title: 'Знаток планеты',
    desc: 'Дай 500 правильных ответов',
    goal: 500,
    progress: (s) => s.correct,
  },
  {
    id: 'streak-5',
    icon: '🔥',
    title: 'На волне',
    desc: 'Собери серию из 5 верных ответов',
    goal: 5,
    progress: (s) => s.bestStreak,
  },
  {
    id: 'streak-10',
    icon: '⚡',
    title: 'Неудержимый',
    desc: 'Собери серию из 10 верных ответов',
    goal: 10,
    progress: (s) => s.bestStreak,
  },
  {
    id: 'perfect-first',
    icon: '💎',
    title: 'Без единой ошибки',
    desc: 'Пройди раунд на 100%',
    goal: 1,
    progress: (s) => s.perfect,
  },
  {
    id: 'perfect-three',
    icon: '👑',
    title: 'Ходячий атлас',
    desc: 'Пройди 3 раунда без ошибок',
    goal: 3,
    progress: (s) => s.perfect,
  },
  {
    id: 'explorer',
    icon: '🧳',
    title: 'Исследователь',
    desc: 'Попробуй 5 разных режимов',
    goal: 5,
    progress: (s) => distinctModes(s),
  },
  {
    id: 'all-modes',
    icon: '🌍',
    title: 'Всё под силу',
    desc: 'Сыграй во все режимы',
    goal: playableModes.length,
    progress: (s) => distinctModes(s),
  },
  {
    id: 'flag-master',
    icon: '🚩',
    title: 'Знаток флагов',
    desc: 'Угадай 25 флагов',
    goal: 25,
    progress: (s) => s.types?.flags?.correct || 0,
  },
  {
    id: 'capital-expert',
    icon: '🏛️',
    title: 'Столичный житель',
    desc: 'Верно назови 25 столиц',
    goal: 25,
    progress: (s) => s.types?.capitals?.correct || 0,
  },
  {
    id: 'landmark-hunter',
    icon: '📸',
    title: 'Охотник за чудесами',
    desc: 'Узнай 15 достопримечательностей',
    goal: 15,
    progress: (s) => s.types?.landmarks?.correct || 0,
  },
  {
    id: 'map-reader',
    icon: '🗺️',
    title: 'Штурман',
    desc: 'Найди 15 стран на карте',
    goal: 15,
    progress: (s) => s.types?.map?.correct || 0,
  },
  {
    id: 'linguist',
    icon: '🗣️',
    title: 'Полиглот',
    desc: 'Определи 15 языков',
    goal: 15,
    progress: (s) => s.types?.languages?.correct || 0,
  },
  {
    id: 'silhouette-master',
    icon: '🪞',
    title: 'Мастер силуэтов',
    desc: 'Узнай 15 стран по контуру',
    goal: 15,
    progress: (s) => s.types?.silhouettes?.correct || 0,
  },
  {
    id: 'city-expert',
    icon: '🏙️',
    title: 'Городской житель',
    desc: 'Определи страну по городу 15 раз',
    goal: 15,
    progress: (s) => s.types?.cities?.correct || 0,
  },
  {
    id: 'daily-3',
    icon: '📅',
    title: 'Три дня подряд',
    desc: 'Сыграй ежедневное испытание 3 дня подряд',
    goal: 3,
    progress: (s) => s.dailyStreak,
  },
  {
    id: 'daily-7',
    icon: '🗓️',
    title: 'Неделя географии',
    desc: 'Сыграй ежедневное испытание 7 дней подряд',
    goal: 7,
    progress: (s) => s.dailyStreak,
  },
  {
    id: 'sharpshooter',
    icon: '🏹',
    title: 'Снайпер',
    desc: 'Точность 90%+ при 100 и более ответах',
    goal: 1,
    progress: (s) => (s.answered >= 100 && accuracy(s) >= 0.9 ? 1 : 0),
  },
]

export function loadUnlocked() {
  try {
    const raw = JSON.parse(localStorage.getItem(UNLOCKED_KEY)) || {}
    return raw && typeof raw === 'object' ? raw : {}
  } catch {
    return {}
  }
}

export function saveUnlocked(unlocked) {
  try {
    localStorage.setItem(UNLOCKED_KEY, JSON.stringify(unlocked))
  } catch {
    /* приватный режим */
  }
}

export function achievementProgress(achievement, stats) {
  if (achievement.id === 'sharpshooter') {
    const answered = stats.answered || 0
    const acc = accuracy(stats)
    const done = answered >= 100 && acc >= 0.9
    // Показываем, насколько игрок близок к цели: и по числу ответов, и по точности.
    const percent = done
      ? 100
      : Math.min(
          99,
          Math.round(
            Math.min(1, answered / 100) * Math.min(1, acc / 0.9) * 100,
          ),
        )
    return {
      value: done ? 1 : 0,
      goal: 1,
      done,
      percent,
      label: `${Math.round(acc * 100)}% точности · ${Math.min(answered, 100)}/100 ответов`,
    }
  }

  const value = Number(achievement.progress(stats)) || 0
  return {
    value: Math.min(achievement.goal, value),
    goal: achievement.goal,
    done: value >= achievement.goal,
    percent: Math.min(100, Math.round((value / achievement.goal) * 100)),
  }
}

// Проверяет все достижения и возвращает список только что открытых.
export function unlockNewAchievements(stats, unlocked) {
  const next = { ...unlocked }
  const newly = []
  const now = Date.now()
  for (const achievement of ACHIEVEMENTS) {
    if (next[achievement.id]) continue
    if (achievement.progress(stats) >= achievement.goal) {
      next[achievement.id] = now
      newly.push(achievement)
    }
  }
  if (newly.length) saveUnlocked(next)
  return { unlocked: next, newly }
}
