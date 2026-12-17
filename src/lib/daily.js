const DAILY_KEY = 'geoquiz.daily.v1'

function pad(value) {
  return String(value).padStart(2, '0')
}

export function dateKey(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function todayKey() {
  return dateKey(new Date())
}

export function previousDateKey(key) {
  const [year, month, day] = key.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  date.setDate(date.getDate() - 1)
  return dateKey(date)
}

export function dailySeed(key = todayKey()) {
  return `geoquiz-daily:${key}`
}

function emptyDaily() {
  return { streak: 0, lastDate: null, days: 0, best: {} }
}

export function loadDaily() {
  try {
    const raw = JSON.parse(localStorage.getItem(DAILY_KEY)) || {}
    return {
      streak: Number(raw.streak) || 0,
      lastDate: typeof raw.lastDate === 'string' ? raw.lastDate : null,
      days: Number(raw.days) || 0,
      best: raw.best && typeof raw.best === 'object' ? raw.best : {},
    }
  } catch {
    return emptyDaily()
  }
}

function saveDaily(data) {
  try {
    localStorage.setItem(DAILY_KEY, JSON.stringify(data))
  } catch {
    /* приватный режим */
  }
}

// Текущая серия с учётом того, что сегодняшний день ещё не сыгран:
// вчерашняя серия ещё «жива», а пропущенный день её обнуляет.
export function displayStreak(daily = loadDaily(), today = todayKey()) {
  if (daily.lastDate === today) return daily.streak
  if (daily.lastDate === previousDateKey(today)) return daily.streak
  return 0
}

export function dailyDoneToday(daily = loadDaily(), today = todayKey()) {
  return Boolean(daily.best[today])
}

export function recordDailyResult(result) {
  const key = result.dailyKey || todayKey()
  const data = loadDaily()
  const prev = data.best[key]
  const candidate = {
    score: result.score,
    correct: result.correct,
    total: result.total,
  }
  // Храним лучшую попытку целиком, чтобы «правильных» и «всего» всегда были
  // из одной игры.
  if (
    !prev ||
    candidate.score > prev.score ||
    (candidate.score === prev.score && candidate.correct > prev.correct)
  ) {
    data.best[key] = candidate
  }

  let isNewDay = false
  if (data.lastDate !== key) {
    if (data.lastDate === previousDateKey(key)) {
      data.streak += 1
    } else {
      data.streak = 1
    }
    data.lastDate = key
    data.days += 1
    isNewDay = true
  }

  // Храним только последние 60 дней.
  const keys = Object.keys(data.best).sort()
  for (const old of keys.slice(0, Math.max(0, keys.length - 60))) {
    delete data.best[old]
  }

  saveDaily(data)
  return { daily: data, isNewDay }
}
