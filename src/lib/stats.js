const STATS_KEY = 'geoquiz.stats.v1'

export const DEFAULT_STATS = {
  games: 0,
  answered: 0,
  correct: 0,
  bestStreak: 0,
  perfect: 0,
  modes: {},
  types: {},
  dailyStreak: 0,
  dailyBest: 0,
  dailyDays: 0,
}

function cloneStats(stats) {
  return {
    ...DEFAULT_STATS,
    ...stats,
    modes: { ...(stats.modes || {}) },
    types: Object.fromEntries(
      Object.entries(stats.types || {}).map(([key, value]) => [
        key,
        { ...value },
      ]),
    ),
  }
}

export function loadStats() {
  try {
    return cloneStats(JSON.parse(localStorage.getItem(STATS_KEY)) || {})
  } catch {
    return cloneStats({})
  }
}

export function saveStats(stats) {
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(stats))
  } catch {
    /* приватный режим */
  }
}

// Чистая функция: добавляет итог игры к накопленной статистике.
export function applyGame(stats, result, dailyInfo = null) {
  const next = cloneStats(stats)

  next.games += 1
  next.answered += result.total || 0
  next.correct += result.correct || 0
  next.bestStreak = Math.max(next.bestStreak, result.bestStreak || 0)
  if (result.total >= 5 && result.correct === result.total) next.perfect += 1

  const modeId = result.modeId || 'mix'
  next.modes[modeId] = (next.modes[modeId] || 0) + 1

  for (const answer of result.answers || []) {
    const type = answer.question?.type
    if (!type) continue
    if (!next.types[type]) next.types[type] = { answered: 0, correct: 0 }
    next.types[type].answered += 1
    if (answer.ok) next.types[type].correct += 1
  }

  if (dailyInfo?.daily) {
    next.dailyStreak = Math.max(next.dailyStreak, dailyInfo.daily.streak)
    next.dailyDays = Math.max(next.dailyDays, dailyInfo.daily.days)
    next.dailyBest = Math.max(next.dailyBest, result.score || 0)
  }

  return next
}

export function typeCorrect(stats, type) {
  return stats.types?.[type]?.correct || 0
}
