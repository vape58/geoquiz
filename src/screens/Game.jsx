import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import Flag from '../components/Flag.jsx'
import LandmarkPhoto from '../components/LandmarkPhoto.jsx'
import CountrySilhouette from '../components/CountrySilhouette.jsx'
import {
  DIFFICULTIES,
  QUESTION_TIME,
  TOTAL_QUESTIONS,
  buildRound,
} from '../lib/quiz.js'
import { playSound } from '../lib/sound.js'
import { formatPop, lowerFirst } from '../lib/utils.js'
import { isLanguageMatch } from '../lib/languageMatch.js'
import { findLanguageSuggestions } from '../lib/languageSuggest.js'
import {
  findCountries,
  normalizeCountryName,
} from '../lib/countryMatch.js'
import { areNeighbors } from '../lib/borders.js'
import { COUNTRY_BY_ID } from '../data/countries.js'

const MapBoard = lazy(() => import('../components/MapBoard.jsx'))

const LETTERS = ['А', 'Б', 'В', 'Г']

const LANG_ATTEMPTS = 3
const ROUTE_ATTEMPTS = 3

function languageHint(question, attempt) {
  const country = question.country
  if (!country) return ''
  if (attempt <= 1) {
    return `Подсказка: это язык страны в регионе «${country.continent}».`
  }
  if (attempt === 2) {
    return `Подсказка: валюта этой страны — ${lowerFirst(country.currency)}.`
  }
  return ''
}

const DEFAULT_SETTINGS = {
  difficulty: 'normal',
  roundLength: 10,
  timer: true,
  sound: true,
}

export default function Game({
  mode,
  best = 0,
  settings = DEFAULT_SETTINGS,
  presetQuestions = null,
  retry = false,
  dailyKey = null,
  onFinish,
  onExit,
  onToggleSound,
}) {
  // В ежедневном испытании сложность фиксированная — иначе у игроков были бы
  // разные наборы вопросов в один и тот же день.
  const difficulty = dailyKey
    ? DIFFICULTIES.normal
    : DIFFICULTIES[settings.difficulty] || DIFFICULTIES.normal
  const questionTime = difficulty.time
  const maxLives = difficulty.lives

  const [questions] = useState(
    () =>
      presetQuestions ||
      buildRound(mode.id, {
        count: dailyKey ? TOTAL_QUESTIONS : settings.roundLength,
        difficulty: difficulty.id,
      }),
  )
  const total = questions.length
  const [idx, setIdx] = useState(0)
  const [status, setStatus] = useState('idle')
  const [picked, setPicked] = useState(null)
  const [lastOk, setLastOk] = useState(false)
  const [gained, setGained] = useState(0)
  const [score, setScore] = useState(0)
  const [streak, setStreak] = useState(0)
  const [bestStreak, setBestStreak] = useState(0)
  const [correct, setCorrect] = useState(0)
  const [lives, setLives] = useState(maxLives)
  const [history, setHistory] = useState([])
  const [timeLeft, setTimeLeft] = useState(questionTime)
  const [typed, setTyped] = useState('')
  const [attempts, setAttempts] = useState(0)
  const [langHints, setLangHints] = useState([])
  const [langSuggestOff, setLangSuggestOff] = useState(false)
  const [langSuggestActive, setLangSuggestActive] = useState(0)
  const [routePath, setRoutePath] = useState([])
  const [routeErrors, setRouteErrors] = useState(0)
  const [routeNote, setRouteNote] = useState('')
  const [routeTone, setRouteTone] = useState('info')
  const [routeWrong, setRouteWrong] = useState(null)

  const answeredRef = useRef(false)
  const nextRef = useRef(null)
  const autoRef = useRef(null)
  const langInputRef = useRef(null)
  const langSuggestListRef = useRef(null)
  const routeInputRef = useRef(null)
  const wrongRef = useRef(null)

  const q = questions[idx]
  // В «Языках» и «Путешественнике» таймера нет: нужно подумать и поискать.
  // Таймер также можно полностью отключить в настройках.
  const timeLimited =
    settings.timer !== false &&
    q.type !== 'languages' &&
    q.type !== 'routes'

  // Живые подсказки над полем ввода в режиме «Языки».
  const langSuggestions = useMemo(
    () =>
      q.type === 'languages' && status === 'idle' && !langSuggestOff
        ? findLanguageSuggestions(typed)
        : [],
    [q, status, typed, langSuggestOff],
  )
  const activeLangSuggest = langSuggestions.length
    ? Math.min(Math.max(langSuggestActive, 0), langSuggestions.length - 1)
    : -1

  const isChoice = [
    'flags',
    'capitals',
    'continents',
    'currency',
    'landmarks',
    'silhouettes',
    'cities',
  ].includes(q.type)
  const isCountryPrompt = [
    'flags',
    'capitals',
    'continents',
    'currency',
  ].includes(q.type)

  function advance() {
    const info = nextRef.current
    clearTimeout(autoRef.current)
    if (!info) return

    if (info.livesAfter <= 0 || info.answeredCount >= total) {
      playSound(info.correctAfter === info.answeredCount && info.answeredCount > 0 ? 'win' : 'click')
      onFinish({
        modeId: mode.id,
        score: info.scoreAfter,
        correct: info.correctAfter,
        total: info.answeredCount,
        bestStreak: info.bestStreakAfter,
        answers: info.answers,
        retry,
        daily: Boolean(dailyKey),
        dailyKey,
        difficulty: difficulty.id,
      })
      return
    }

    nextRef.current = null
    setStatus('idle')
    setPicked(null)
    setGained(0)
    setTyped('')
    setAttempts(0)
    setLangHints([])
    setLangSuggestOff(false)
    setLangSuggestActive(0)
    setRoutePath([])
    setRouteErrors(0)
    setRouteNote('')
    setRouteTone('info')
    setRouteWrong(null)
    setTimeLeft(questionTime)
    setIdx((value) => value + 1)
  }

  function handleAnswer(ok, value, attemptsUsed = 1) {
    if (answeredRef.current) return
    answeredRef.current = true

    const base = 10 + Math.min(streak, 5) * 2
    const factor = attemptsUsed >= 3 ? 0.35 : attemptsUsed === 2 ? 0.6 : 1
    const points = ok ? Math.max(2, Math.round(base * factor)) : 0
    const nextStreak = ok ? streak + 1 : 0
    const livesAfter = ok ? lives : lives - 1
    const scoreAfter = score + points
    const correctAfter = correct + (ok ? 1 : 0)
    const answeredCount = idx + 1

    setStatus('answered')
    setPicked(value)
    setLastOk(ok)
    setGained(points)
    playSound(ok ? 'correct' : 'wrong')
    const answers = [
      ...history,
      { ok, question: q, picked: value, attempts: attemptsUsed },
    ]
    setHistory(answers)

    if (ok) {
      setScore(scoreAfter)
      setStreak(nextStreak)
      setCorrect(correctAfter)
      setBestStreak(Math.max(bestStreak, nextStreak))
    } else {
      setLives(livesAfter)
      setStreak(0)
    }

    nextRef.current = {
      livesAfter,
      scoreAfter,
      correctAfter,
      answeredCount,
      bestStreakAfter: Math.max(bestStreak, nextStreak),
      answers,
    }
    autoRef.current = setTimeout(
      advance,
      ok ? 1600 : q.type === 'routes' ? 4200 : 2800,
    )
  }

  function checkLanguage(rawValue) {
    if (status !== 'idle' || q.type !== 'languages') return

    const value = String(rawValue || '').trim()
    if (!value) return

    const attempt = Math.min(attempts + 1, LANG_ATTEMPTS)
    if (isLanguageMatch(value, q.answer)) {
      handleAnswer(true, value, attempt)
      return
    }

    setAttempts(attempt)
    setLangHints((list) => {
      const hint = languageHint(q, attempt)
      return hint ? [...list, hint] : list
    })
    setTyped('')
    setLangSuggestOff(false)
    setLangSuggestActive(0)

    if (attempt >= LANG_ATTEMPTS) {
      handleAnswer(false, value, LANG_ATTEMPTS)
    } else {
      langInputRef.current?.focus()
    }
  }

  function submitLanguage(event) {
    event?.preventDefault()
    if (status !== 'idle' || q.type !== 'languages') return

    const picked =
      activeLangSuggest >= 0 ? langSuggestions[activeLangSuggest].name : typed
    checkLanguage(picked)
  }

  function chooseLanguage(suggestion) {
    if (status !== 'idle' || q.type !== 'languages') return
    setTyped(suggestion.name)
    checkLanguage(suggestion.name)
  }

  function onLangKeyDown(event) {
    // Не мешаем вводу через IME (например, при переключении раскладки).
    if (event.nativeEvent.isComposing) return

    if (event.key === 'Escape') {
      if (langSuggestions.length) {
        event.preventDefault()
        setLangSuggestOff(true)
        setLangSuggestActive(0)
      }
      return
    }

    if (!langSuggestions.length) return

    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setLangSuggestActive((activeLangSuggest + 1) % langSuggestions.length)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setLangSuggestActive(
        activeLangSuggest <= 0
          ? langSuggestions.length - 1
          : activeLangSuggest - 1,
      )
    } else if (event.key === 'Enter' && activeLangSuggest >= 0) {
      event.preventDefault()
      chooseLanguage(langSuggestions[activeLangSuggest])
    }
  }

  function routeLast() {
    return routePath.length ? routePath[routePath.length - 1] : q.start
  }

  function showRouteNote(text, tone = 'info') {
    setRouteNote(text)
    setRouteTone(tone)
  }

  function submitRoute(event) {
    event?.preventDefault()
    if (status !== 'idle' || q.type !== 'routes') return

    const raw = typed.trim()
    if (!raw) return

    const { exact, similar } = findCountries(raw)
    const ids = exact.length ? exact : similar
    if (!ids.length) {
      const shown = raw.length > 28 ? `${raw.slice(0, 28)}…` : raw
      showRouteNote(`Не знаю страну «${shown}». Проверь написание.`, 'info')
      routeInputRef.current?.focus()
      return
    }

    const last = routeLast()
    const visited = new Set([
      q.start.id,
      ...routePath.map((country) => country.id),
    ])
    const unvisited = ids.filter((id) => !visited.has(id))
    const moves = unvisited.filter((id) => areNeighbors(last.id, id))

    // Неоднозначные названия («Конго» — это и Республика Конго, и ДР Конго,
    // а «Лавия» с опечаткой похожа сразу на Латвию и Ливию) уточняем,
    // чтобы не угадывать за игрока и не тратить попытку.
    const ambiguous =
      moves.length > 1
        ? moves
        : moves.length === 0 && unvisited.length > 1
          ? unvisited
          : null
    if (ambiguous) {
      const variants = ambiguous
        .map((candidateId) => `«${COUNTRY_BY_ID[candidateId].name}»`)
        .join(' или ')
      showRouteNote(`Уточни: ${variants}.`, 'info')
      routeInputRef.current?.focus()
      return
    }

    const id =
      moves.length === 1 ? moves[0] : unvisited.length ? unvisited[0] : ids[0]
    const country = COUNTRY_BY_ID[id]

    if (visited.has(id)) {
      showRouteNote(
        id === q.start.id
          ? `${country.name} — это старт маршрута.`
          : `${country.name} уже есть в маршруте.`,
        'info',
      )
      setTyped('')
      routeInputRef.current?.focus()
      return
    }

    if (!areNeighbors(last.id, id)) {
      const nextErrors = routeErrors + 1
      setRouteErrors(nextErrors)
      setRouteWrong(id)
      showRouteNote(`${country.name} и ${last.name} не граничат по суше.`, 'bad')
      clearTimeout(wrongRef.current)
      wrongRef.current = setTimeout(() => setRouteWrong(null), 800)
      setTyped('')
      if (nextErrors >= ROUTE_ATTEMPTS) {
        handleAnswer(false, 'route', ROUTE_ATTEMPTS)
      } else {
        routeInputRef.current?.focus()
      }
      return
    }

    // Страна граничит с последней выбранной — ход по суше принят.
    setTyped('')
    setRouteWrong(null)
    if (id === q.end.id) {
      setRouteNote('')
      handleAnswer(true, 'route', routeErrors + 1)
      return
    }

    setRoutePath((list) => [...list, country])
    const aliasNote =
      normalizeCountryName(raw) !== normalizeCountryName(country.name)
        ? `Записал как «${country.name}».`
        : ''
    if (aliasNote) showRouteNote(aliasNote, 'info')
    else setRouteNote('')

    if (areNeighbors(id, q.end.id)) {
      handleAnswer(true, 'route', routeErrors + 1)
      return
    }
    routeInputRef.current?.focus()
  }

  function undoRoute() {
    if (status !== 'idle' || !routePath.length) return
    setRoutePath((list) => list.slice(0, -1))
    setRouteNote('')
    setRouteWrong(null)
    routeInputRef.current?.focus()
  }

  useEffect(() => {
    answeredRef.current = false
    if (!timeLimited) {
      setTimeLeft(questionTime)
      return undefined
    }
    setTimeLeft(questionTime)
    const startedAt = Date.now()
    const interval = setInterval(() => {
      if (answeredRef.current) return
      const left = questionTime - (Date.now() - startedAt)
      if (left <= 0) {
        clearInterval(interval)
        setTimeLeft(0)
        handleAnswer(false, null)
      } else {
        setTimeLeft(left)
      }
    }, 100)

    return () => clearInterval(interval)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx, timeLimited, questionTime])

  useEffect(() => {
    function onKeyDown(event) {
      if (status === 'answered') {
        if (event.key === 'Enter') {
          event.preventDefault()
          advance()
        }
        return
      }
      if (q.type === 'truefalse') {
        if (event.key === '1') handleAnswer(true, true)
        if (event.key === '2') handleAnswer(false, false)
        return
      }
      if (q.type === 'population') {
        if (event.key === '1') handleAnswer(q.a.id === q.answerId, q.a.id)
        if (event.key === '2') handleAnswer(q.b.id === q.answerId, q.b.id)
        return
      }
      if (q.type === 'map') return
      if (q.type === 'languages') return
      if (q.type === 'routes') return
      const number = Number(event.key)
      if (number >= 1 && number <= 4 && q.options[number - 1]) {
        handleAnswer(q.options[number - 1] === q.answer, q.options[number - 1])
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, status])

  useEffect(
    () => () => {
      clearTimeout(autoRef.current)
      clearTimeout(wrongRef.current)
    },
    [],
  )

  useEffect(() => {
    if (q.type === 'languages') langInputRef.current?.focus()
    if (q.type === 'routes') routeInputRef.current?.focus()
  }, [idx, q.type])

  // Держим выбранную стрелками подсказку в видимой части списка.
  useEffect(() => {
    if (activeLangSuggest < 0) return
    const list = langSuggestListRef.current
    const option = list?.querySelector(`#lang-suggest-${activeLangSuggest}`)
    if (!list || !option) return
    const listRect = list.getBoundingClientRect()
    const optionRect = option.getBoundingClientRect()
    if (optionRect.top < listRect.top) {
      list.scrollTop -= listRect.top - optionRect.top
    } else if (optionRect.bottom > listRect.bottom) {
      list.scrollTop += optionRect.bottom - listRect.bottom
    }
  }, [activeLangSuggest, langSuggestions])

  let feedbackText = ''
  if (q.type === 'truefalse') {
    feedbackText = q.answer ? 'Это правда.' : 'Это ложь.'
  } else if (q.type === 'population') {
    feedbackText = `${q.a.name} — ${formatPop(q.a.pop)}, ${q.b.name} — ${formatPop(q.b.pop)}.`
  } else if (q.type === 'map') {
    feedbackText = `Правильный ответ: ${q.target.name}.`
  } else if (q.type === 'routes') {
    feedbackText = lastOk
      ? `Маршрут: ${[q.start, ...routePath, q.end]
          .map((country) => country.name)
          .join(' → ')}.`
      : `Правильный путь: ${q.answer}.`
  } else {
    feedbackText = `Правильный ответ: ${q.answer}.`
  }

  return (
    <div className="game">
      <header className="game-head">
        <button type="button" className="ghost-btn" onClick={onExit}>
          ← Меню
        </button>
        <div className="game-head__mode">
          <span className="game-head__icon" aria-hidden="true">
            {mode.icon}
          </span>
          {mode.title}
        </div>
        <div className="game-head__best">
          {dailyKey ? `Серия: ${Math.max(best, 0)}` : `Рекорд: ${best || '—'}`}
        </div>
        <button
          type="button"
          className="icon-btn"
          onClick={onToggleSound}
          aria-label={settings.sound === false ? 'Включить звук' : 'Выключить звук'}
          title={settings.sound === false ? 'Включить звук' : 'Выключить звук'}
        >
          {settings.sound === false ? '🔇' : '🔊'}
        </button>
      </header>

      <div className="hud">
        <div className="hud__score">
          <span>Очки</span>
          <strong>{score}</strong>
        </div>
        <div className={`hud__streak ${streak > 0 ? 'is-hot' : ''}`}>
          🔥 <strong>{streak}</strong>
        </div>
        <div className="hud__lives" aria-label={`Жизни: ${lives} из ${maxLives}`}>
          {Array.from({ length: maxLives }, (_, i) => (
            <span key={i} className={`heart ${i < lives ? '' : 'is-empty'}`}>
              ♥
            </span>
          ))}
        </div>
        <div className="hud__count">
          {idx + 1} / {total}
        </div>
      </div>

      <div className="progress" aria-hidden="true">
        {Array.from({ length: total }, (_, i) => {
          const item = history[i]
          return (
            <span
              key={i}
              className={[
                'seg',
                item ? (item.ok ? 'seg--ok' : 'seg--bad') : '',
                !item && i === idx ? 'seg--current' : '',
              ]
                .filter(Boolean)
                .join(' ')}
            />
          )
        })}
      </div>
      {timeLimited && (
        <div className="timer" aria-hidden="true">
          <span
            className={`timer__fill ${
              timeLeft <= 8000 && status !== 'answered' ? 'is-low' : ''
            }`}
            style={{ width: `${Math.max(0, (timeLeft / questionTime) * 100)}%` }}
          />
        </div>
      )}

      <section
        className={[
          'qcard',
          status === 'answered' ? (lastOk ? 'is-ok' : 'is-bad') : '',
        ]
          .filter(Boolean)
          .join(' ')}
        key={idx}
      >
        {isCountryPrompt && (
          <div className="q-top">
            <p className="q-label">
              {q.type === 'flags' && 'Чей это флаг?'}
              {q.type === 'capitals' && 'Выбери столицу'}
              {q.type === 'continents' && 'В какой части света находится страна?'}
              {q.type === 'currency' && 'Какая валюта используется в стране?'}
            </p>
            {q.type === 'flags' ? (
              <Flag
                key={q.country.id}
                id={q.country.id}
                name={q.country.name}
                variant="hero"
              />
            ) : (
              <div className="country-chip">
                <Flag id={q.country.id} name={q.country.name} variant="chip" />
                <span className="country-chip__name">{q.country.name}</span>
              </div>
            )}
          </div>
        )}

        {q.type === 'languages' && (
          <div className="q-top">
            <p className="q-label">На каком языке это написано?</p>
            <blockquote className="lang-sample" dir="auto">
              {q.text}
            </blockquote>
          </div>
        )}

        {q.type === 'languages' && (
          <div className="lang-answer">
            <div className="lang-form-wrap">
              {langSuggestions.length > 0 && (
                <div className="lang-suggest">
                  <ul
                    ref={langSuggestListRef}
                    id="lang-suggest-list"
                    className="lang-suggest__list"
                    role="listbox"
                    aria-label="Подходящие языки"
                  >
                    {langSuggestions.map((suggestion, index) => (
                      <li key={suggestion.name} role="presentation">
                        <button
                          id={`lang-suggest-${index}`}
                          type="button"
                          role="option"
                          aria-selected={index === activeLangSuggest}
                          tabIndex={-1}
                          className={`lang-suggest__item ${
                            index === activeLangSuggest ? 'is-active' : ''
                          }`}
                          onMouseDown={(event) => event.preventDefault()}
                          onMouseEnter={() => setLangSuggestActive(index)}
                          onClick={() => chooseLanguage(suggestion)}
                        >
                          <svg
                            className="lang-suggest__icon"
                            viewBox="0 0 24 24"
                            width="16"
                            height="16"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            aria-hidden="true"
                          >
                            <circle cx="11" cy="11" r="7" />
                            <path d="m20 20-3.5-3.5" />
                          </svg>
                          <span className="lang-suggest__name">
                            {suggestion.name}
                          </span>
                          <span className="lang-suggest__country">
                            ({suggestion.country})
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <form className="lang-form" onSubmit={submitLanguage}>
                <input
                  ref={langInputRef}
                  className="lang-input"
                  type="text"
                  value={typed}
                  onChange={(event) => {
                    setTyped(event.target.value)
                    setLangSuggestOff(false)
                    setLangSuggestActive(0)
                  }}
                  onKeyDown={onLangKeyDown}
                  placeholder="Напиши язык, например: японский"
                  disabled={status !== 'idle'}
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  role="combobox"
                  aria-label="Название языка"
                  aria-autocomplete="list"
                  aria-expanded={langSuggestions.length > 0}
                  aria-controls={
                    langSuggestions.length > 0
                      ? 'lang-suggest-list'
                      : undefined
                  }
                  aria-activedescendant={
                    activeLangSuggest >= 0
                      ? `lang-suggest-${activeLangSuggest}`
                      : undefined
                  }
                />
                <button
                  className="lang-submit"
                  type="submit"
                  disabled={status !== 'idle' || !typed.trim()}
                >
                  Проверить
                </button>
              </form>
            </div>

            {status === 'idle' && (
              <div className="lang-tries">
                <span className="lang-tries__dots" aria-hidden="true">
                  {Array.from({ length: LANG_ATTEMPTS }, (_, i) => (
                    <i
                      key={i}
                      className={i < LANG_ATTEMPTS - attempts ? 'is-on' : ''}
                    />
                  ))}
                </span>
                <span>
                  Осталось попыток: {LANG_ATTEMPTS - attempts}
                </span>
              </div>
            )}

            {langHints.length > 0 && (
              <ul className="lang-hints">
                {langHints.map((hint) => (
                  <li key={hint}>{hint}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        {q.type === 'landmarks' && (
          <div className="q-top q-top--tight">
            <p className="q-label">В какой стране это находится?</p>
            <LandmarkPhoto landmark={q.landmark} />
          </div>
        )}

        {q.type === 'cities' && (
          <div className="q-top">
            <p className="q-label">В какой стране находится этот город?</p>
            <div className="city-hero">
              <span className="city-hero__icon" aria-hidden="true">
                🏙️
              </span>
              <span className="city-hero__name">{q.city}</span>
            </div>
          </div>
        )}

        {q.type === 'silhouettes' && (
          <div className="q-top q-top--tight">
            <p className="q-label">Чья это страна? Узнай по силуэту</p>
            <CountrySilhouette
              id={q.country.id}
              name={q.country.name}
              tone={status === 'answered' ? (lastOk ? 'ok' : 'bad') : ''}
            />
          </div>
        )}

        {q.type === 'truefalse' && (
          <div className="q-top">
            <p className="q-label">Правда или ложь?</p>
            <blockquote className="statement">{q.statement}</blockquote>
          </div>
        )}

        {q.type === 'population' && (
          <div className="q-top q-top--tight">
            <p className="q-label">Кто больше по населению?</p>
            <div className="pop-grid">
              {[q.a, q.b].map((country) => {
                const isPicked = picked === country.id
                const isCorrect = status === 'answered' && country.id === q.answerId
                const isWrong = status === 'answered' && isPicked && !isCorrect
                return (
                  <button
                    key={country.id}
                    type="button"
                    className={[
                      'pop-card',
                      isCorrect ? 'is-correct' : '',
                      isWrong ? 'is-wrong' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    disabled={status !== 'idle'}
                    onClick={() =>
                      handleAnswer(country.id === q.answerId, country.id)
                    }
                  >
                    <Flag id={country.id} name={country.name} variant="mid" />
                    <span className="pop-card__name">{country.name}</span>
                    <span className="pop-card__pop">
                      {status === 'answered' ? formatPop(country.pop) : '?'}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {q.type === 'map' && (
          <div className="q-top q-top--tight">
            <p className="q-label">Найди на карте</p>
            <div className="country-chip">
              <Flag id={q.target.id} name={q.target.name} variant="chip" />
              <span className="country-chip__name">{q.target.name}</span>
            </div>
          </div>
        )}

        {q.type === 'routes' && (
          <>
            <div className="q-top q-top--tight">
              <p className="q-label">Проложи путь по суше</p>
              <div className="route-line">
                <span className="route-node route-node--start">
                  <Flag id={q.start.id} name={q.start.name} variant="chip" />
                  <span className="route-node__text">
                    <span className="route-node__label">Откуда</span>
                    <span className="route-node__name">{q.start.name}</span>
                  </span>
                </span>

                {routePath.map((country, index) => (
                  <span className="route-step" key={country.id}>
                    <span className="route-line__arrow" aria-hidden="true">
                      →
                    </span>
                    <button
                      type="button"
                      className="route-node route-node--picked"
                      onClick={() => {
                        if (status !== 'idle') return
                        setRoutePath((list) => list.slice(0, index))
                        setRouteNote('')
                      }}
                      disabled={status !== 'idle'}
                      title="Убрать эту страну и всё после неё"
                    >
                      <Flag id={country.id} name={country.name} variant="chip" />
                      <span className="route-node__text">
                        <span className="route-node__name">{country.name}</span>
                      </span>
                    </button>
                  </span>
                ))}

                <span className="route-line__arrow" aria-hidden="true">
                  →
                </span>
                <span className="route-node route-node--end">
                  <Flag id={q.end.id} name={q.end.name} variant="chip" />
                  <span className="route-node__text">
                    <span className="route-node__label">Куда</span>
                    <span className="route-node__name">{q.end.name}</span>
                  </span>
                </span>
              </div>
            </div>

            <div className="route-layout">
              <div className="route-map">
                <Suspense
                  fallback={
                    <div className="map-loading">Загружаем карту мира…</div>
                  }
                >
                  <MapBoard
                    resetKey={idx}
                    route={{
                      startId: q.start.id,
                      endId: q.end.id,
                      visited: routePath.map((country) => country.id),
                      wrongId: status === 'idle' ? routeWrong : null,
                      answered: status === 'answered',
                      ok: status === 'answered' && lastOk,
                      correctPath: q.path.map((country) => country.id),
                    }}
                  />
                </Suspense>
              </div>

              <div className="route-answer">
                <form className="route-form" onSubmit={submitRoute}>
                  <input
                    ref={routeInputRef}
                    className={`route-input ${
                      routeWrong && status === 'idle' ? 'is-wrong' : ''
                    }`}
                    type="text"
                    value={typed}
                    onChange={(event) => setTyped(event.target.value)}
                    placeholder="Впиши страну"
                    disabled={status !== 'idle'}
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    aria-label="Следующая страна маршрута"
                  />
                  <button
                    className="route-submit"
                    type="submit"
                    disabled={status !== 'idle' || !typed.trim()}
                  >
                    Идти →
                  </button>
                </form>

                <div className="route-tries">
                  <span className="route-tries__dots" aria-hidden="true">
                    {Array.from({ length: ROUTE_ATTEMPTS }, (_, i) => (
                      <i
                        key={i}
                        className={
                          i < ROUTE_ATTEMPTS - routeErrors ? 'is-on' : ''
                        }
                      />
                    ))}
                  </span>
                  <span>
                    Осталось попыток: {ROUTE_ATTEMPTS - routeErrors}
                  </span>
                  {routePath.length > 0 && status === 'idle' && (
                    <button
                      type="button"
                      className="route-undo"
                      onClick={undoRoute}
                    >
                      ↩ Убрать
                    </button>
                  )}
                </div>

                {routeNote && (
                  <p
                    className={`route-note route-note--${routeTone}`}
                    role="status"
                  >
                    {routeNote}
                  </p>
                )}

                <p className="route-help">
                  Впиши страну, которая граничит с последней выбранной. Дошёл
                  до соседа пункта «Куда» — маршрут собран.
                </p>
              </div>
            </div>
          </>
        )}

        {isChoice && (
          <div className="options options--grid">
            {q.options.map((option, index) => {
              const isCorrect = status === 'answered' && option === q.answer
              const isWrong =
                status === 'answered' && picked === option && option !== q.answer
              const isDim =
                status === 'answered' && !isCorrect && !isWrong
              return (
                <button
                  key={option}
                  type="button"
                  className={[
                    'option',
                    isCorrect ? 'is-correct' : '',
                    isWrong ? 'is-wrong' : '',
                    isDim ? 'is-dim' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  disabled={status !== 'idle'}
                  onClick={() => handleAnswer(option === q.answer, option)}
                >
                  <span className="option__letter">{LETTERS[index]}</span>
                  <span className="option__text">{option}</span>
                  {isCorrect && <span className="option__mark">✓</span>}
                  {isWrong && <span className="option__mark">✗</span>}
                </button>
              )
            })}
          </div>
        )}

        {q.type === 'truefalse' && (
          <div className="tf-grid">
            {[
              { value: true, label: 'Правда', icon: '✅' },
              { value: false, label: 'Ложь', icon: '❌' },
            ].map((item) => {
              const isCorrect = status === 'answered' && q.answer === item.value
              const isPicked = status === 'answered' && picked === item.value
              const isWrong = isPicked && !isCorrect
              const isDim = status === 'answered' && !isCorrect && !isPicked
              return (
                <button
                  key={item.label}
                  type="button"
                  className={[
                    'tf-btn',
                    isCorrect ? 'is-correct' : '',
                    isWrong ? 'is-wrong' : '',
                    isDim ? 'is-dim' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  disabled={status !== 'idle'}
                  onClick={() => handleAnswer(item.value === q.answer, item.value)}
                >
                  <span aria-hidden="true">{item.icon}</span>
                  {item.label}
                </button>
              )
            })}
          </div>
        )}

        {q.type === 'map' && (
          <Suspense fallback={<div className="map-loading">Загружаем карту мира…</div>}>
            <MapBoard
              targetId={q.target.id}
              picked={
                typeof picked === 'string' && picked !== 'none' ? picked : null
              }
              answered={status === 'answered'}
              onPick={(iso) => handleAnswer(iso === q.target.id, iso ?? 'none')}
            />
          </Suspense>
        )}
      </section>

      <div className="feedback-slot" aria-live="polite">
        {status === 'answered' && (
          <div className={`feedback ${lastOk ? 'is-ok' : 'is-bad'}`}>
            <span className="feedback__icon" aria-hidden="true">
              {lastOk ? '✓' : '✗'}
            </span>
            <div className="feedback__text">
              <strong>
                {lastOk ? 'Верно!' : picked === null ? 'Время вышло' : 'Неверно'}
              </strong>
              <span>{feedbackText}</span>
            </div>
            {lastOk && <span className="feedback__gain">+{gained}</span>}
            <button type="button" className="next-btn" onClick={advance}>
              Дальше →
            </button>
          </div>
        )}
      </div>

      <div className="game-foot">
        {q.type === 'map'
          ? 'Нажми на страну на карте · колесо — зум'
          : q.type === 'languages'
            ? 'Впиши язык или выбери подсказку · ↑↓ — выбор · Enter — проверить'
            : q.type === 'routes'
              ? 'Впиши страну по суше · Enter — проверить · 3 ошибки — минус жизнь'
              : q.type === 'truefalse' || q.type === 'population'
                ? 'Клавиши 1–2 — ответ · Enter — дальше'
                : `Клавиши 1–${q.options?.length || 4} — ответ · Enter — дальше`}
      </div>
    </div>
  )
}
