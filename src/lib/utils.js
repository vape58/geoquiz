export function shuffle(list) {
  const arr = [...list]
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

export function pick(list) {
  return list[Math.floor(Math.random() * list.length)]
}

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

export function formatPop(value) {
  if (value >= 1_000_000_000) {
    return `${new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 }).format(value / 1_000_000_000)} млрд`
  }
  if (value >= 1_000_000) {
    return `${new Intl.NumberFormat('ru-RU', {
      maximumFractionDigits: value < 10_000_000 ? 1 : 0,
    }).format(value / 1_000_000)} млн`
  }
  if (value >= 1_000) {
    return `${new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 }).format(value / 1_000)} тыс.`
  }
  return String(value)
}

export function lowerFirst(text) {
  return text.charAt(0).toLowerCase() + text.slice(1)
}

const BESTS_KEY = 'geoquiz.bests.v1'

export function loadBests() {
  try {
    return JSON.parse(localStorage.getItem(BESTS_KEY)) || {}
  } catch {
    return {}
  }
}

export function saveBest(modeId, score) {
  const all = loadBests()
  const prev = all[modeId] || 0
  if (score > prev) {
    all[modeId] = score
    try {
      localStorage.setItem(BESTS_KEY, JSON.stringify(all))
    } catch {
      /* приватный режим — рекорд просто не сохранится */
    }
    return { isRecord: true, best: score }
  }
  return { isRecord: false, best: prev }
}
