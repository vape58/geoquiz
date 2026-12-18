import { SONGS } from '../data/songs.js'
import { previousDateKey, todayKey } from './daily.js'

const STORAGE_KEY = 'geoquiz.songless.v1'

export const MAX_ATTEMPTS = 6
// Сколько секунд звучит отрывок записи на каждой попытке.
export const CLIP_SECONDS = [2, 3, 5, 8, 12, 18]

function sanitizePlaylist(ids) {
  if (!Array.isArray(ids)) return []
  const known = new Set(SONGS.map((song) => song.id))
  return [...new Set(ids.filter((id) => known.has(id)))]
}

function emptyState() {
  return {
    daily: {},
    endless: { streak: 0, best: 0, played: 0, wins: 0 },
    playlist: [],
    muted: false,
  }
}

export function loadSongless() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}
    return {
      daily: raw.daily && typeof raw.daily === 'object' ? raw.daily : {},
      endless: {
        streak: Number(raw.endless?.streak) || 0,
        best: Number(raw.endless?.best) || 0,
        played: Number(raw.endless?.played) || 0,
        wins: Number(raw.endless?.wins) || 0,
      },
      playlist: sanitizePlaylist(raw.playlist),
      muted: raw.muted === true,
    }
  } catch {
    return emptyState()
  }
}

export function saveSongless(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    /* приватный режим — прогресс просто не сохранится */
  }
}

function hashString(text) {
  let hash = 2166136261
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

export function dailySong(date = todayKey()) {
  return SONGS[hashString(`songless:${date}`) % SONGS.length]
}

export function dayNumber(date = todayKey()) {
  const [year, month, day] = date.split('-').map(Number)
  const epoch = Date.UTC(2026, 0, 1)
  return Math.floor((Date.UTC(year, month - 1, day) - epoch) / 86_400_000) + 1
}

export function dailyStreak(state, date = todayKey()) {
  const today = state.daily[date]
  if (today && !today.won) return 0
  let cursor = today?.won ? date : previousDateKey(date)
  let count = 0
  while (state.daily[cursor]?.won && count < 3650) {
    count += 1
    cursor = previousDateKey(cursor)
  }
  return count
}

export function randomSong(excludeId) {
  const pool = excludeId
    ? SONGS.filter((song) => song.id !== excludeId)
    : SONGS
  return pool[Math.floor(Math.random() * pool.length)]
}

// Песни, выбранные игроком в свой плейлист-микс (в порядке добавления).
export function mixSongs(playlist) {
  if (!Array.isArray(playlist) || !playlist.length) return []
  const byId = new Map(SONGS.map((song) => [song.id, song]))
  return playlist.map((id) => byId.get(id)).filter(Boolean)
}

// Случайная песня из плейлиста; по возможности не повторяет предыдущую.
export function randomMixSong(playlist, excludeId) {
  const pool = mixSongs(playlist)
  if (!pool.length) return null
  const fresh = excludeId
    ? pool.filter((song) => song.id !== excludeId)
    : pool
  const source = fresh.length ? fresh : pool
  return source[Math.floor(Math.random() * source.length)]
}

export function togglePlaylistSong(playlist, songId) {
  const current = sanitizePlaylist(playlist)
  return current.includes(songId)
    ? current.filter((id) => id !== songId)
    : [...current, songId]
}

export function normalizeSongText(value) {
  return String(value)
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/ñ/g, 'n')
    .replace(/[^a-zа-я0-9]/g, '')
}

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

export function clipSeconds(attempt) {
  return CLIP_SECONDS[Math.min(attempt, CLIP_SECONDS.length - 1)]
}

export function isSongMatch(input, song) {
  const guess = normalizeSongText(input)
  if (!guess) return false

  const title = normalizeSongText(song.title)
  const artist = normalizeSongText(song.artist)
  if (guess === title) return true
  // Имя исполнителя вместо названия песни не засчитывается.
  if (guess === artist) return false

  if (guess.length >= 4 && title.includes(guess)) return true
  if (guess.length >= 6 && guess.includes(title)) return true
  if (guess.length >= 5 && distance(guess, title) <= 1) return true
  return false
}

function betterAttempt(previous, candidate) {
  if (!previous) return candidate
  if (previous.won !== candidate.won) return previous.won ? previous : candidate
  return candidate.attempts < previous.attempts ? candidate : previous
}

export function recordDaily(state, date, result) {
  const entry = {
    songId: result.songId,
    attempts: result.attempts,
    won: result.won,
    guesses: result.guesses,
  }
  return {
    ...state,
    daily: {
      ...state.daily,
      [date]: betterAttempt(state.daily[date], entry),
    },
  }
}

export function recordEndless(state, result) {
  const streak = result.won ? state.endless.streak + 1 : 0
  return {
    ...state,
    endless: {
      streak,
      best: Math.max(state.endless.best, streak),
      played: state.endless.played + 1,
      wins: state.endless.wins + (result.won ? 1 : 0),
    },
  }
}

export function songById(id) {
  return SONGS.find((song) => song.id === id) || null
}
