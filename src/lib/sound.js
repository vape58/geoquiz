import { loadSettings } from './settings.js'

let audioCtx = null

function getContext() {
  if (typeof window === 'undefined') return null
  const Ctx = window.AudioContext || window.webkitAudioContext
  if (!Ctx) return null
  if (!audioCtx) {
    try {
      audioCtx = new Ctx()
    } catch {
      return null
    }
  }
  if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {})
  return audioCtx
}

function tone(ctx, frequency, startAt, duration, { type = 'sine', volume = 0.06 } = {}) {
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(frequency, startAt)
  gain.gain.setValueAtTime(0.0001, startAt)
  gain.gain.exponentialRampToValueAtTime(volume, startAt + 0.015)
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration)
  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.start(startAt)
  osc.stop(startAt + duration + 0.02)
}

const SOUNDS = {
  click(ctx, t) {
    tone(ctx, 540, t, 0.07, { type: 'triangle', volume: 0.035 })
  },
  correct(ctx, t) {
    tone(ctx, 660, t, 0.12, { type: 'triangle', volume: 0.07 })
    tone(ctx, 880, t + 0.09, 0.18, { type: 'triangle', volume: 0.07 })
  },
  wrong(ctx, t) {
    tone(ctx, 240, t, 0.2, { type: 'sawtooth', volume: 0.045 })
    tone(ctx, 180, t + 0.12, 0.24, { type: 'sawtooth', volume: 0.04 })
  },
  tick(ctx, t) {
    tone(ctx, 880, t, 0.05, { type: 'square', volume: 0.02 })
  },
  win(ctx, t) {
    ;[523.25, 659.25, 783.99, 1046.5].forEach((frequency, index) => {
      tone(ctx, frequency, t + index * 0.11, 0.28, {
        type: 'triangle',
        volume: 0.065,
      })
    })
  },
  unlock(ctx, t) {
    ;[783.99, 1046.5, 1318.5].forEach((frequency, index) => {
      tone(ctx, frequency, t + index * 0.09, 0.24, {
        type: 'sine',
        volume: 0.055,
      })
    })
  },
}

export function playSound(kind) {
  try {
    if (!loadSettings().sound) return
    const ctx = getContext()
    if (!ctx) return
    const player = SOUNDS[kind]
    if (!player) return
    player(ctx, ctx.currentTime + 0.01)
  } catch {
    /* звук не критичен для игры */
  }
}

// Разблокировать аудио после первого действия пользователя.
export function primeAudio() {
  try {
    if (!loadSettings().sound) return
    getContext()
  } catch {
    /* ignore */
  }
}
