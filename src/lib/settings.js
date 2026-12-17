import { ROUND_LENGTHS } from './quiz.js'

const SETTINGS_KEY = 'geoquiz.settings.v1'

export const DEFAULT_SETTINGS = {
  difficulty: 'normal',
  roundLength: 10,
  timer: true,
  sound: true,
}

export function loadSettings() {
  try {
    const raw = JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {}
    return {
      difficulty: ['easy', 'normal', 'hard'].includes(raw.difficulty)
        ? raw.difficulty
        : DEFAULT_SETTINGS.difficulty,
      roundLength: ROUND_LENGTHS.includes(Number(raw.roundLength))
        ? Number(raw.roundLength)
        : DEFAULT_SETTINGS.roundLength,
      timer: raw.timer !== false,
      sound: raw.sound !== false,
    }
  } catch {
    return { ...DEFAULT_SETTINGS }
  }
}

export function saveSettings(settings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
  } catch {
    /* приватный режим — настройки просто не сохранятся */
  }
}
