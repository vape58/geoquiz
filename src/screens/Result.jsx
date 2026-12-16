export default function Result({
  result,
  mode,
  isRecord,
  best,
  onAgain,
  onMenu,
}) {
  const accuracy = result.total
    ? Math.round((result.correct / result.total) * 100)
    : 0

  let title = 'Земля большая — есть что изучать'
  if (accuracy === 100) title = 'Идеально! Ты — ходячий атлас 🌍'
  else if (accuracy >= 80) title = 'Отличный результат!'
  else if (accuracy >= 60) title = 'Хорошо, но есть куда расти'
  else if (accuracy >= 40) title = 'Неплохо для разминки'

  return (
    <div className="result">
      <div className="result__card">
        <div className="result__badge">
          <span aria-hidden="true">{mode.icon}</span>
          {mode.title}
        </div>

        {isRecord && (
          <div className="result__record">🏆 Новый рекорд!</div>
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
          <button type="button" className="btn btn--primary" onClick={onAgain}>
            Играть ещё
          </button>
          <button type="button" className="btn btn--ghost" onClick={onMenu}>
            В меню
          </button>
        </div>
      </div>
    </div>
  )
}
