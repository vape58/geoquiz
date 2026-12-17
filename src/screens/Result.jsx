import { useMemo, useState } from 'react'
import Confetti from '../components/Confetti.jsx'
import Flag from '../components/Flag.jsx'
import { reviewInfo } from '../lib/review.js'
import { playSound } from '../lib/sound.js'

function pluralDays(count) {
  const mod10 = count % 10
  const mod100 = count % 100
  if (mod10 === 1 && mod100 !== 11) return 'день'
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'дня'
  return 'дней'
}

export default function Result({
  result,
  mode,
  isRecord,
  best,
  daily = null,
  onAgain,
  onMenu,
  onRetryMistakes,
}) {
  const [shareStatus, setShareStatus] = useState('')

  const accuracy = result.total
    ? Math.round((result.correct / result.total) * 100)
    : 0

  const answers = result.answers || []
  const mistakes = useMemo(() => answers.filter((item) => !item.ok), [answers])
  const showConfetti = (accuracy >= 70 && result.total >= 5) || isRecord

  let title = 'Земля большая — есть что изучать'
  if (result.retry && accuracy === 100) title = 'Ошибки исправлены! Отлично 🎯'
  else if (accuracy === 100) title = 'Идеально! Ты — ходячий атлас 🌍'
  else if (accuracy >= 80) title = 'Отличный результат!'
  else if (accuracy >= 60) title = 'Хорошо, но есть куда расти'
  else if (accuracy >= 40) title = 'Неплохо для разминки'

  async function shareResult() {
    const url = `${window.location.origin}${import.meta.env.BASE_URL || '/'}`
    const lines = [
      `ГеоКвиз · ${mode.title}: ${result.correct} из ${result.total} (${accuracy}%), ${result.score} очков.`,
      result.bestStreak ? `Лучшая серия — ${result.bestStreak}.` : '',
      result.daily ? 'Ежедневное испытание 🔥' : '',
      `Проверь себя: ${url}`,
    ].filter(Boolean)
    const text = lines.join('\n')

    try {
      if (navigator.share) {
        await navigator.share({ title: 'ГеоКвиз', text, url })
        setShareStatus('Отправлено!')
        return
      }
    } catch (error) {
      if (error?.name === 'AbortError') return
    }

    try {
      await navigator.clipboard.writeText(text)
      setShareStatus('Скопировано!')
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
        setShareStatus('Скопировано!')
      } catch {
        setShareStatus('Не удалось скопировать')
      }
    }
    setTimeout(() => setShareStatus(''), 2600)
  }

  function retryMistakes() {
    playSound('click')
    onRetryMistakes(mistakes.map((item) => item.question))
  }

  return (
    <div className="result">
      {showConfetti && <Confetti />}

      <div className="result__card">
        <div className="result__badge">
          <span aria-hidden="true">{mode.icon}</span>
          {mode.title}
        </div>

        {result.retry && (
          <div className="result__retry-badge">🔁 Повтор ошибок</div>
        )}

        {isRecord && (
          <div className="result__record">🏆 Новый рекорд!</div>
        )}

        {daily && (
          <div className="result__daily">
            📅 Ежедневное испытание · серия {daily.streak}{' '}
            {pluralDays(daily.streak)}
            {daily.isNewDay ? ' — день засчитан!' : ' — сегодня уже засчитано'}
          </div>
        )}

        <div
          className="result__ring"
          style={{ '--acc': `${accuracy * 3.6}deg` }}
          role="img"
          aria-label={`Точность ${accuracy} процентов`}
        >
          <div className="result__ring-inner">
            <span className="result__score">{result.score}</span>
            <span className="result__score-label">очков</span>
          </div>
        </div>

        <h1 className="result__title">{title}</h1>
        <p className="result__sub">
          Правильных ответов: {result.correct} из {result.total}
          {result.retry ? ' · повтор ошибок' : ''}
        </p>

        <div className="result__stats">
          <div>
            <span>
              {result.correct}/{result.total}
            </span>
            <small>верно</small>
          </div>
          <div>
            <span>{accuracy}%</span>
            <small>точность</small>
          </div>
          <div>
            <span>{result.bestStreak ?? 0}</span>
            <small>серия</small>
          </div>
          <div>
            <span>{best}</span>
            <small>рекорд</small>
          </div>
        </div>

        <div className="result__actions">
          {mistakes.length > 0 && onRetryMistakes && (
            <button
              type="button"
              className="btn btn--primary"
              onClick={retryMistakes}
            >
              🔁 Повторить ошибки ({mistakes.length})
            </button>
          )}
          <button
            type="button"
            className={`btn ${
              mistakes.length > 0 && onRetryMistakes ? 'btn--soft' : 'btn--primary'
            }`}
            onClick={onAgain}
          >
            {result.retry ? 'Сыграть полный раунд' : 'Играть ещё'}
          </button>
          <button type="button" className="btn btn--soft" onClick={shareResult}>
            {shareStatus || '📤 Поделиться результатом'}
          </button>
          <button type="button" className="btn btn--ghost" onClick={onMenu}>
            В меню
          </button>
        </div>

        {mistakes.length > 0 && (
          <section className="review" aria-labelledby="review-title">
            <div className="review__head">
              <h2 id="review-title">Разбор ошибок</h2>
              <span>{mistakes.length} из {result.total}</span>
            </div>
            <ul className="review__list">
              {mistakes.map((entry, index) => {
                const info = reviewInfo(entry)
                return (
                  <li className="review__item" key={index}>
                    {info.flagId ? (
                      <Flag
                        id={info.flagId}
                        name={info.correct}
                        variant="mini"
                      />
                    ) : (
                      <span className="review__icon" aria-hidden="true">
                        ✗
                      </span>
                    )}
                    <div className="review__body">
                      <strong className="review__title">{info.title}</strong>
                      <span className="review__yours">
                        Твой ответ: <b>{info.yours}</b>
                      </span>
                      <span className="review__correct">
                        Правильно: <b>{info.correct}</b>
                      </span>
                    </div>
                  </li>
                )
              })}
            </ul>
          </section>
        )}

        {answers.length > 0 && mistakes.length === 0 && (
          <p className="review__perfect">
            ✓ Все ответы верные — ошибок для разбора нет!
          </p>
        )}
      </div>
    </div>
  )
}
