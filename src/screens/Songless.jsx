import { useEffect, useMemo, useRef, useState } from 'react'
import { SONGS } from '../data/songs.js'
import SonglessMix from '../components/SonglessMix.jsx'
import { playAudio, stopAudio } from '../lib/melody.js'
import {
  MAX_ATTEMPTS,
  clipSeconds,
  dailySong,
  dailyStreak,
  dayNumber,
  isSongMatch,
  loadSongless,
  normalizeSongText,
  randomMixSong,
  randomSong,
  recordDaily,
  recordEndless,
  saveSongless,
  songById,
} from '../lib/songless.js'
import { todayKey } from '../lib/daily.js'

function AttemptDots({ guesses, status }) {
  return (
    <div className="songless-dots" aria-label="Попытки">
      {Array.from({ length: MAX_ATTEMPTS }, (_, index) => {
        const guess = guesses[index]
        let tone = ''
        if (guess) tone = guess.correct ? 'is-correct' : 'is-wrong'
        else if (index === guesses.length && status === 'playing') {
          tone = 'is-current'
        }
        return <span key={index} className={`songless-dot ${tone}`} />
      })}
    </div>
  )
}

function ResultSquares({ guesses }) {
  return (
    <div className="songless-squares" aria-label="Результат попыток">
      {guesses.map((guess, index) => (
        <span
          key={index}
          className={guess.correct ? 'is-correct' : 'is-wrong'}
        >
          {guess.correct ? '🟩' : '⬛'}
        </span>
      ))}
    </div>
  )
}

function formatYear(year) {
  return year ? `${year}` : ''
}

function pluralAttempts(count) {
  const mod10 = count % 10
  const mod100 = count % 100
  if (mod10 === 1 && mod100 !== 11) return 'попытку'
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'попытки'
  return 'попыток'
}

function pluralSongs(count) {
  const mod10 = count % 10
  const mod100 = count % 100
  if (mod10 === 1 && mod100 !== 11) return 'песня'
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'песни'
  return 'песен'
}

export default function Songless({ onBack }) {
  const [store, setStore] = useState(() => loadSongless())
  const [mode, setMode] = useState('daily')
  const [round, setRound] = useState(null)
  const [query, setQuery] = useState('')
  const [activeSuggestion, setActiveSuggestion] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [shareLabel, setShareLabel] = useState('')
  const [audioNotice, setAudioNotice] = useState('')

  const inputRef = useRef(null)
  const autoTimer = useRef(null)
  const didInit = useRef(false)

  const today = todayKey()
  const todayResult = store.daily[today]
  const streak = dailyStreak(store, today)

  const suggestions = useMemo(() => {
    const normalized = normalizeSongText(query)
    if (normalized.length < 2) return []
    const guessed = new Set(
      (round?.guesses || []).map((guess) => normalizeSongText(guess.text)),
    )
    return SONGS.filter((song) => {
      if (guessed.has(normalizeSongText(song.title))) return false
      const title = normalizeSongText(song.title)
      const artistNames = [song.artist, ...(song.aliases || [])].map(
        normalizeSongText,
      )
      return (
        title.includes(normalized) ||
        artistNames.some((name) => name.includes(normalized))
      )
    })
      .sort((a, b) => {
        const aStarts = normalizeSongText(a.title).startsWith(normalized)
        const bStarts = normalizeSongText(b.title).startsWith(normalized)
        return Number(bStarts) - Number(aStarts)
      })
      .slice(0, 6)
  }, [query, round])

  useEffect(() => {
    if (didInit.current) return
    didInit.current = true
    if (!todayResult) {
      startRound('daily', { autoplay: false })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(
    () => () => {
      clearTimeout(autoTimer.current)
      stopAudio()
    },
    [],
  )

  useEffect(() => {
    setActiveSuggestion(0)
  }, [query])

  useEffect(() => {
    if (!round || round.status === 'playing') return
    const timer = setTimeout(() => {
      document
        .querySelector('.songless-result')
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }, 120)
    return () => clearTimeout(timer)
  }, [round?.status])

  function clearAutoTimer() {
    clearTimeout(autoTimer.current)
    autoTimer.current = null
  }

  function playClip(song, attempt) {
    stopAudio()
    clearAutoTimer()
    setAudioNotice('')
    if (store.muted) {
      setPlaying(false)
      return
    }
    setPlaying(true)
    const player = playAudio(song, {
      seconds: clipSeconds(attempt),
      onEnd: () => setPlaying(false),
      onError: () => {
        setPlaying(false)
        setAudioNotice(
          'Не удалось загрузить отрывок. Проверь интернет или нажми «Не знаю».',
        )
      },
      onBlocked: () => {
        setPlaying(false)
        setAudioNotice('Нажми ▶, чтобы послушать отрывок.')
      },
    })
    if (!player.duration) setPlaying(false)
  }

  function playFull(song) {
    stopAudio()
    clearAutoTimer()
    setAudioNotice('')
    if (store.muted) {
      setPlaying(false)
      return
    }
    setPlaying(true)
    const player = playAudio(song, {
      onEnd: () => setPlaying(false),
      onError: () => {
        setPlaying(false)
        setAudioNotice('Не удалось загрузить полную запись.')
      },
      onBlocked: () => setPlaying(false),
    })
    if (!player.duration) setPlaying(false)
  }

  function startRound(nextMode, { autoplay = true } = {}) {
    stopAudio()
    clearAutoTimer()
    let song
    if (nextMode === 'daily') {
      song = dailySong(today)
    } else if (nextMode === 'mix') {
      song = randomMixSong(store.playlist, round?.song?.id)
      if (!song) return
    } else {
      song = randomSong(round?.song?.id)
    }
    setMode(nextMode)
    setRound({
      song,
      guesses: [],
      status: 'playing',
      mode: nextMode,
    })
    setQuery('')
    setActiveSuggestion(0)
    setPlaying(false)
    setShareLabel('')
    setAudioNotice('')
    if (autoplay) {
      autoTimer.current = setTimeout(() => {
        playClip(song, 0)
      }, 260)
    }
  }

  function selectMode(nextMode) {
    if (
      nextMode === mode &&
      (round || (mode === 'mix' && !round) || (mode === 'daily' && todayResult))
    ) {
      return
    }
    stopAudio()
    clearAutoTimer()
    setPlaying(false)
    setQuery('')
    setShareLabel('')
    if (nextMode === 'endless') {
      startRound('endless', { autoplay: false })
      return
    }
    if (nextMode === 'mix') {
      setMode('mix')
      setRound(null)
      return
    }
    setMode('daily')
    if (todayResult) {
      setRound(null)
    } else {
      startRound('daily', { autoplay: false })
    }
  }

  function openMixBuilder() {
    stopAudio()
    clearAutoTimer()
    setPlaying(false)
    setQuery('')
    setShareLabel('')
    setAudioNotice('')
    setRound(null)
    setMode('mix')
  }

  function updatePlaylist(nextPlaylist) {
    setStore((previous) => {
      const updated = { ...previous, playlist: nextPlaylist }
      saveSongless(updated)
      return updated
    })
  }

  function togglePlay() {
    if (!round) return
    if (playing) {
      stopAudio()
      setPlaying(false)
      return
    }
    if (round.status === 'playing') {
      playClip(round.song, round.guesses.length)
    } else {
      playFull(round.song)
    }
  }

  function persistResult(nextRound) {
    const result = {
      songId: nextRound.song.id,
      attempts: nextRound.guesses.length,
      won: nextRound.status === 'won',
      guesses: nextRound.guesses.map((guess) => guess.text),
    }
    setStore((previous) => {
      let updated = previous
      if (nextRound.mode === 'daily') {
        updated = recordDaily(previous, today, result)
      } else if (nextRound.mode === 'endless') {
        updated = recordEndless(previous, result)
      }
      if (updated !== previous) saveSongless(updated)
      return updated
    })
  }

  function applyGuess(text) {
    if (!round || round.status !== 'playing') return
    const value = String(text || '').trim()
    if (!value) return

    const correct = isSongMatch(value, round.song)
    const guesses = [...round.guesses, { text: value, correct }]
    setQuery('')
    setActiveSuggestion(0)

    if (correct || guesses.length >= MAX_ATTEMPTS) {
      const nextRound = {
        ...round,
        guesses,
        status: correct ? 'won' : 'lost',
      }
      setRound(nextRound)
      persistResult(nextRound)
      playFull(round.song)
      return
    }

    const nextRound = { ...round, guesses }
    setRound(nextRound)
    autoTimer.current = setTimeout(() => {
      playClip(round.song, guesses.length)
    }, 280)
  }

  function skip() {
    if (!round || round.status !== 'playing') return
    applyGuess('Пропуск')
  }

  function handleSubmit(event) {
    event.preventDefault()
    const exact = SONGS.find(
      (item) => normalizeSongText(item.title) === normalizeSongText(query),
    )
    if (exact) {
      applyGuess(exact.title)
      return
    }
    if (suggestions.length) {
      applyGuess(suggestions[activeSuggestion]?.title || query)
    } else {
      applyGuess(query)
    }
  }

  function handleKeyDown(event) {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      if (!suggestions.length) return
      setActiveSuggestion((index) => (index + 1) % suggestions.length)
      return
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      if (!suggestions.length) return
      setActiveSuggestion(
        (index) => (index - 1 + suggestions.length) % suggestions.length,
      )
      return
    }
    if (event.key === 'Escape') {
      setQuery('')
    }
  }

  function toggleMute() {
    const next = { ...store, muted: !store.muted }
    setStore(next)
    saveSongless(next)
    if (next.muted) {
      stopAudio()
      setPlaying(false)
    }
  }

  async function shareResult(targetRound = round) {
    if (!targetRound) return
    const squares = targetRound.guesses
      .map((guess, index) => {
        if (typeof guess === 'string') {
          return targetRound.won &&
            index === targetRound.guesses.length - 1
            ? '🟩'
            : '⬛'
        }
        return guess.correct ? '🟩' : '⬛'
      })
      .join('')
    const label =
      targetRound.mode === 'daily'
        ? `#${dayNumber(today)}`
        : targetRound.mode === 'mix'
          ? 'свой микс'
          : 'бесконечный'
    const url = `${window.location.origin}${import.meta.env.BASE_URL || '/'}`
    const text = `🎵 Songless ${label} — ${targetRound.guesses.length}/${MAX_ATTEMPTS}\n${squares}\nИграй: ${url}`

    try {
      if (navigator.share) {
        await navigator.share({ title: 'Songless', text, url })
        setShareLabel('Отправлено!')
        setTimeout(() => setShareLabel(''), 2200)
        return
      }
    } catch (error) {
      if (error?.name === 'AbortError') return
    }

    try {
      await navigator.clipboard.writeText(text)
      setShareLabel('Скопировано!')
    } catch {
      try {
        const area = document.createElement('textarea')
        area.value = text
        area.style.position = 'fixed'
        area.style.opacity = '0'
        document.body.appendChild(area)
        area.select()
        document.execCommand('copy')
        document.body.removeChild(area)
        setShareLabel('Скопировано!')
      } catch {
        setShareLabel('Не удалось скопировать')
      }
    }
    setTimeout(() => setShareLabel(''), 2600)
  }

  function handleBack() {
    stopAudio()
    clearAutoTimer()
    onBack()
  }

  const guessed = round?.guesses || []
  const currentClip = Math.min(guessed.length + 1, MAX_ATTEMPTS)
  const showHint = round?.status === 'playing' && guessed.length >= 3
  const showYear = round?.status === 'playing' && guessed.length >= 4
  const song = round?.song
  const clipDetail = `${clipSeconds(guessed.length)} сек`

  return (
    <div className="songless">
      <div className="songless__glow songless__glow--one" aria-hidden="true" />
      <div className="songless__glow songless__glow--two" aria-hidden="true" />

      <header className="songless-head container">
        <button type="button" className="songless-back" onClick={handleBack}>
          ← ГеоКвиз
        </button>
        <div className="songless-brand">
          <span aria-hidden="true">🎵</span> Songless
        </div>
        <button
          type="button"
          className="icon-btn"
          onClick={toggleMute}
          aria-label={store.muted ? 'Включить звук' : 'Выключить звук'}
        >
          {store.muted ? '🔇' : '🔊'}
        </button>
      </header>

      <main className="songless__main container">
        <div className="songless__intro">
          <p className="songless__eyebrow">Музыкальная викторина</p>
          <h1 className="songless__title">Угадай мелодию</h1>
          <p className="songless__lead">
            Слушай фрагмент и угадывай песню. С каждой ошибкой фрагмент звучит
            дольше — всего шесть попыток.
          </p>
        </div>

        <div className="songless-tabs" role="tablist" aria-label="Режим игры">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'daily'}
            className={`songless-tab ${mode === 'daily' ? 'is-active' : ''}`}
            onClick={() => selectMode('daily')}
          >
            📅 Ежедневный
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'endless'}
            className={`songless-tab ${mode === 'endless' ? 'is-active' : ''}`}
            onClick={() => selectMode('endless')}
          >
            ♾️ Бесконечный
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'mix'}
            className={`songless-tab ${mode === 'mix' ? 'is-active' : ''}`}
            onClick={() => selectMode('mix')}
          >
            🎛 Свой микс
            {store.playlist.length > 0 && (
              <span className="songless-tab__count">{store.playlist.length}</span>
            )}
          </button>
        </div>

        <div className="songless-stats">
          <span>
            🔥 Серия: <strong>{streak}</strong>
          </span>
          <span>
            🏆 Рекорд серии: <strong>{store.endless.best}</strong>
          </span>
          <span>
            🎯 Побед: <strong>{store.endless.wins}</strong>
          </span>
        </div>

        {!round && mode === 'daily' && todayResult && (
          <DailySummary
            result={todayResult}
            streak={streak}
            shareLabel={shareLabel}
            onShare={() => shareResult({ ...todayResult, mode: 'daily' })}
            onReplay={() => startRound('daily')}
            onEndless={() => selectMode('endless')}
          />
        )}

        {!round && mode === 'mix' && (
          <SonglessMix
            songs={SONGS}
            playlist={store.playlist}
            onChange={updatePlaylist}
            onStart={() => startRound('mix')}
          />
        )}

        {!round && mode !== 'mix' && !(mode === 'daily' && todayResult) && (
          <section className="songless-card songless-start">
            <span className="songless-start__icon" aria-hidden="true">
              {mode === 'daily' ? '📅' : '♾️'}
            </span>
            <h2>
              {mode === 'daily'
                ? 'Ежедневный вызов'
                : 'Бесконечный режим'}
            </h2>
            <p>
              {mode === 'daily'
                ? 'Одна песня для всех игроков. Шесть попыток, чтобы угадать.'
                : 'Слушай песни подряд и собирай серию побед.'}
            </p>
            <button
              type="button"
              className="btn btn--primary songless-start__btn"
              onClick={() => startRound(mode)}
            >
              Начать
            </button>
          </section>
        )}

        {round && (
          <>
            <section className="songless-card songless-game">
              <div className="songless-game__top">
                <span className="songless-puzzle">
                  {round.mode === 'daily'
                    ? `Ежедневный вызов #${dayNumber(today)}`
                    : round.mode === 'mix'
                      ? `Свой микс · ${store.playlist.length} ${pluralSongs(store.playlist.length)}`
                      : 'Бесконечная игра'}
                </span>
                <span className="songless-attempt">
                  {round.status === 'playing'
                    ? `Попытка ${Math.min(guessed.length + 1, MAX_ATTEMPTS)} из ${MAX_ATTEMPTS}`
                    : `Попыток: ${guessed.length} из ${MAX_ATTEMPTS}`}
                </span>
              </div>

              <div className={`songless-player ${playing ? 'is-playing' : ''}`}>
                <button
                  type="button"
                  className="songless-play"
                  onClick={togglePlay}
                  aria-label={playing ? 'Пауза' : 'Слушать отрывок'}
                >
                  {playing ? '❚❚' : '▶'}
                </button>
                <div className="songless-wave" aria-hidden="true">
                  {Array.from({ length: 18 }, (_, index) => (
                    <span key={index} style={{ '--i': index }} />
                  ))}
                </div>
                <div className="songless-player__meta">
                  <strong>
                    {round.status === 'playing'
                      ? `Фрагмент ${currentClip} из ${MAX_ATTEMPTS}`
                      : 'Полная запись'}
                  </strong>
                  <span>
                    {round.status === 'playing'
                      ? clipDetail
                      : `${song.genre} · ${formatYear(song.year)}`}
                  </span>
                </div>
              </div>

              {audioNotice && (
                <p className="songless-audio-note" role="status">
                  ⚠️ {audioNotice}
                </p>
              )}

              <AttemptDots guesses={guessed} status={round.status} />

              {showHint && (
                <div className="songless-hint">
                  <span aria-hidden="true">💡</span>
                  <div>
                    <strong>Подсказка:</strong> {song.hint}
                    {showYear && (
                      <span className="songless-hint__year">
                        {' '}
                        · {formatYear(song.year)}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {guessed.length > 0 && (
                <ul className="songless-guesses">
                  {guessed.map((guess, index) => (
                    <li
                      key={`${guess.text}-${index}`}
                      className={guess.correct ? 'is-correct' : 'is-wrong'}
                    >
                      <span className="songless-guesses__mark">
                        {guess.correct ? '✓' : '✕'}
                      </span>
                      <span>{guess.text}</span>
                    </li>
                  ))}
                </ul>
              )}

              {round.status === 'playing' && (
                <form className="songless-form" onSubmit={handleSubmit}>
                  <label className="songless-form__label" htmlFor="songless-input">
                    Введи название песни
                  </label>
                  <div className="songless-form__row">
                    <div className="songless-input-wrap">
                      <input
                        id="songless-input"
                        ref={inputRef}
                        className="songless-input"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder="Например, SOLOIST"
                        autoComplete="off"
                        autoCapitalize="off"
                        spellCheck="false"
                      />
                      {suggestions.length > 0 && (
                        <ul className="songless-suggest" role="listbox">
                          {suggestions.map((item, index) => (
                            <li key={item.id}>
                              <button
                                type="button"
                                role="option"
                                aria-selected={index === activeSuggestion}
                                className={
                                  index === activeSuggestion ? 'is-active' : ''
                                }
                                onMouseDown={(event) => event.preventDefault()}
                                onClick={() => applyGuess(item.title)}
                              >
                                <span>{item.title}</span>
                                <small>{item.genre}</small>
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                    <button
                      type="submit"
                      className="btn btn--primary songless-submit"
                      disabled={!query.trim() && !suggestions.length}
                    >
                      Проверить
                    </button>
                  </div>
                  <div className="songless-form__foot">
                    <span>Enter — проверить · ↑/↓ — подсказки</span>
                    <button
                      type="button"
                      className="songless-skip"
                      onClick={skip}
                    >
                      Не знаю →
                    </button>
                  </div>
                </form>
              )}

              {round.status !== 'playing' && (
                <div
                  className={`songless-result ${
                    round.status === 'won' ? 'is-win' : 'is-lose'
                  }`}
                >
                  <span className="songless-result__icon" aria-hidden="true">
                    {round.status === 'won' ? '🎉' : '🎧'}
                  </span>
                  <h2>
                    {round.status === 'won'
                      ? 'Угадал!'
                      : 'Песня осталась загадкой'}
                  </h2>
                  <p className="songless-result__song">{song.title}</p>
                  <p className="songless-result__artist">
                    {song.artist} · {formatYear(song.year)}
                  </p>
                  <ResultSquares guesses={guessed} />
                  <p className="songless-result__score">
                    {round.status === 'won'
                      ? `Справился за ${guessed.length} ${pluralAttempts(guessed.length)}`
                      : 'Правильный ответ показан выше'}
                  </p>
                  <div className="songless-result__actions">
                    <button
                      type="button"
                      className="btn btn--primary"
                      onClick={() =>
                        round.mode === 'daily'
                          ? startRound('daily')
                          : round.mode === 'mix'
                            ? startRound('mix')
                            : startRound('endless')
                      }
                    >
                      {round.mode === 'daily'
                        ? 'Сыграть ещё раз'
                        : 'Следующая песня →'}
                    </button>
                    {round.mode === 'mix' && (
                      <button
                        type="button"
                        className="btn btn--ghost"
                        onClick={openMixBuilder}
                      >
                        🎛 Собрать другой микс
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn--ghost"
                      onClick={() => shareResult(round)}
                    >
                      📤 Поделиться
                    </button>
                    <button
                      type="button"
                      className="btn btn--ghost"
                      onClick={handleBack}
                    >
                      В меню
                    </button>
                  </div>
                  {shareLabel && (
                    <p className="songless-share-label">{shareLabel}</p>
                  )}
                </div>
              )}
            </section>
          </>
        )}

        <footer className="songless-foot">
          Звучат официальные 30-секундные отрывки песен из каталога iTunes
          (Apple Music previews).
        </footer>
      </main>
    </div>
  )
}

function DailySummary({ result, streak, shareLabel, onShare, onReplay, onEndless }) {
  const song = songById(result.songId) || dailySong()
  const guesses = Array.from({ length: result.attempts }, (_, index) => ({
    text: result.guesses?.[index] || '',
    correct: Boolean(result.won) && index === result.attempts - 1,
  }))
  return (
    <section className="songless-card songless-daily-done">
      <span className="songless-daily-done__icon" aria-hidden="true">
        {result.won ? '🏆' : '🎧'}
      </span>
      <div className="songless-daily-done__body">
        <span className="songless-puzzle">Сегодняшний вызов пройден</span>
        <h2>{song.title}</h2>
        <p>
          {song.artist} · {formatYear(song.year)}
        </p>
        <div className="songless-daily-done__stats">
          <span>
            Результат: <strong>{result.attempts}/{MAX_ATTEMPTS}</strong>
          </span>
          <span>
            Серия: <strong>{streak}</strong>
          </span>
        </div>
        <ResultSquares guesses={guesses} />
        <div className="songless-result__actions">
          <button type="button" className="btn btn--primary" onClick={onReplay}>
            Сыграть ещё раз
          </button>
          <button type="button" className="btn btn--ghost" onClick={onEndless}>
            ♾️ Бесконечный режим
          </button>
          <button type="button" className="btn btn--ghost" onClick={onShare}>
            📤 Поделиться
          </button>
        </div>
        {shareLabel && <p className="songless-share-label">{shareLabel}</p>}
      </div>
    </section>
  )
}
