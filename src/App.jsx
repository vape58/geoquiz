import { useEffect, useRef, useState } from 'react'
import Menu from './screens/Menu.jsx'
import Game from './screens/Game.jsx'
import Result from './screens/Result.jsx'
import Settings from './screens/Settings.jsx'
import Achievements from './screens/Achievements.jsx'
import Songless from './screens/Songless.jsx'
import { MODE_BY_ID } from './lib/modes.js'
import { loadBests, saveBest } from './lib/utils.js'
import { loadSettings, saveSettings } from './lib/settings.js'
import {
  dailySeed,
  displayStreak,
  loadDaily,
  recordDailyResult,
  todayKey,
} from './lib/daily.js'
import { applyGame, loadStats, saveStats } from './lib/stats.js'
import {
  ACHIEVEMENTS,
  loadUnlocked,
  unlockNewAchievements,
} from './lib/achievements.js'
import { TOTAL_QUESTIONS, buildRound } from './lib/quiz.js'
import { playSound, primeAudio } from './lib/sound.js'

export default function App() {
  const [screen, setScreen] = useState({ name: 'menu' })
  const [bests, setBests] = useState(() => loadBests())
  const [settings, setSettings] = useState(() => loadSettings())
  const [stats, setStats] = useState(() => loadStats())
  const [unlocked, setUnlocked] = useState(() => loadUnlocked())
  const [daily, setDaily] = useState(() => loadDaily())
  const [toasts, setToasts] = useState([])
  const toastTimers = useRef(new Map())

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [screen.name, screen.key, screen.result])

  useEffect(
    () => () => {
      for (const timer of toastTimers.current.values()) clearTimeout(timer)
      toastTimers.current.clear()
    },
    [],
  )

  function pushToasts(achievements) {
    if (!achievements.length) return
    const items = achievements.map((item, index) => ({
      ...item,
      uid: `${item.id}-${Date.now()}-${index}`,
    }))
    setToasts((current) => [...current, ...items])
    for (const item of items) {
      const timer = setTimeout(() => {
        setToasts((current) => current.filter((toast) => toast.uid !== item.uid))
        toastTimers.current.delete(item.uid)
      }, 5200)
      toastTimers.current.set(item.uid, timer)
    }
  }

  function updateSettings(next) {
    setSettings(next)
    saveSettings(next)
  }

  function toggleSound() {
    const next = { ...settings, sound: !settings.sound }
    updateSettings(next)
    if (next.sound) {
      primeAudio()
      playSound('click')
    }
  }

  function start(modeId, extra = {}) {
    primeAudio()
    playSound('click')
    setScreen({
      name: 'game',
      modeId,
      key: `${modeId}-${Date.now()}`,
      ...extra,
    })
  }

  function startDaily() {
    primeAudio()
    playSound('click')
    const key = todayKey()
    const questions = buildRound('mix', {
      seed: dailySeed(key),
      count: TOTAL_QUESTIONS,
      difficulty: 'normal',
    })
    setScreen({
      name: 'game',
      modeId: 'daily',
      dailyKey: key,
      presetQuestions: questions,
      key: `daily-${key}-${Date.now()}`,
    })
  }

  function finish(result) {
    let dailyInfo = null
    if (result.daily) {
      dailyInfo = recordDailyResult(result)
      setDaily(dailyInfo.daily)
    }

    const statsNext = applyGame(stats, result, dailyInfo)
    saveStats(statsNext)
    setStats(statsNext)

    const unlockResult = unlockNewAchievements(statsNext, unlocked)
    setUnlocked(unlockResult.unlocked)
    pushToasts(unlockResult.newly)
    if (unlockResult.newly.length) {
      setTimeout(() => playSound('unlock'), 420)
    }

    let isRecord = false
    let best = bests[result.modeId] || 0
    if (result.daily) {
      best = dailyInfo?.daily.best[result.dailyKey]?.score ?? result.score
    } else if (!result.retry) {
      const saved = saveBest(result.modeId, result.score)
      isRecord = saved.isRecord
      best = saved.best
      setBests((current) => ({
        ...current,
        [result.modeId]: Math.max(current[result.modeId] || 0, result.score),
      }))
    }

    setScreen({
      name: 'result',
      result,
      isRecord,
      best,
      dailyInfo,
    })
  }

  if (screen.name === 'settings') {
    return (
      <>
        <Settings
          settings={settings}
          onChange={updateSettings}
          onBack={() => setScreen({ name: 'menu' })}
        />
        <ToastStack toasts={toasts} />
      </>
    )
  }

  if (screen.name === 'achievements') {
    return (
      <>
        <Achievements
          stats={stats}
          unlocked={unlocked}
          onBack={() => setScreen({ name: 'menu' })}
        />
        <ToastStack toasts={toasts} />
      </>
    )
  }

  if (screen.name === 'songless') {
    return (
      <>
        <Songless onBack={() => setScreen({ name: 'menu' })} />
        <ToastStack toasts={toasts} />
      </>
    )
  }

  if (screen.name === 'game') {
    const mode = MODE_BY_ID[screen.modeId]
    return (
      <>
        <Game
          key={screen.key}
          mode={mode}
          best={
            screen.dailyKey
              ? displayStreak(daily)
              : bests[screen.modeId] || 0
          }
          settings={settings}
          presetQuestions={screen.presetQuestions || null}
          retry={Boolean(screen.retry)}
          dailyKey={screen.dailyKey || null}
          onFinish={finish}
          onExit={() => setScreen({ name: 'menu' })}
          onToggleSound={toggleSound}
        />
        <ToastStack toasts={toasts} />
      </>
    )
  }

  if (screen.name === 'result') {
    const result = screen.result
    const mode = MODE_BY_ID[result.modeId] || MODE_BY_ID.mix
    const dailyInfo = screen.dailyInfo
    return (
      <>
        <Result
          result={result}
          mode={mode}
          isRecord={screen.isRecord}
          best={screen.best}
          daily={
            dailyInfo
              ? {
                  streak: dailyInfo.daily.streak,
                  isNewDay: dailyInfo.isNewDay,
                }
              : null
          }
          onAgain={() =>
            result.daily ? startDaily() : start(result.modeId)
          }
          onMenu={() => setScreen({ name: 'menu' })}
          onRetryMistakes={(questions) =>
            start(result.modeId, { presetQuestions: questions, retry: true })
          }
        />
        <ToastStack toasts={toasts} />
      </>
    )
  }

  return (
    <>
      <Menu
        bests={bests}
        settings={settings}
        daily={daily}
        stats={stats}
        unlockedCount={ACHIEVEMENTS.filter((item) => unlocked[item.id]).length}
        totalAchievements={ACHIEVEMENTS.length}
        onStart={(modeId) => start(modeId)}
        onDaily={startDaily}
        onSettings={() => setScreen({ name: 'settings' })}
        onAchievements={() => setScreen({ name: 'achievements' })}
        onSongless={() => setScreen({ name: 'songless' })}
      />
      <ToastStack toasts={toasts} />
    </>
  )
}

function ToastStack({ toasts }) {
  if (!toasts.length) return null
  return (
    <div className="toast-stack" aria-live="polite" aria-atomic="false">
      {toasts.map((toast) => (
        <div className="toast" key={toast.uid} role="status">
          <span className="toast__icon" aria-hidden="true">
            {toast.icon}
          </span>
          <div className="toast__text">
            <span className="toast__eyebrow">Достижение получено!</span>
            <strong>{toast.title}</strong>
            <span>{toast.desc}</span>
          </div>
        </div>
      ))}
    </div>
  )
}
