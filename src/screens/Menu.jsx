import { MODES } from '../lib/modes.js'
import { DIFFICULTIES } from '../lib/quiz.js'
import { displayStreak, todayKey } from '../lib/daily.js'

function pluralDays(count) {
  const mod10 = count % 10
  const mod100 = count % 100
  if (mod10 === 1 && mod100 !== 11) return 'день'
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'дня'
  return 'дней'
}

export default function Menu({
  bests,
  settings,
  daily,
  stats,
  unlockedCount,
  totalAchievements,
  onStart,
  onDaily,
  onSettings,
  onAchievements,
  onSongless,
}) {
  const today = todayKey()
  const todayResult = daily.best[today]
  const streak = displayStreak(daily, today)
  const dateLabel = new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
  }).format(new Date())
  const difficulty = DIFFICULTIES[settings.difficulty] || DIFFICULTIES.normal

  return (
    <div className="menu container">
      <div className="menu-top">
        <div className="hero__badge">🌍 Географическая викторина</div>
        <div className="menu-top__actions">
          <button
            type="button"
            className="pill-btn pill-btn--songless"
            onClick={onSongless}
          >
            🎵 Songless <span aria-hidden="true">↗</span>
          </button>
          <button type="button" className="pill-btn" onClick={onAchievements}>
            🏆 Достижения
            <span className="pill-btn__count">
              {unlockedCount}/{totalAchievements}
            </span>
          </button>
          <button type="button" className="pill-btn" onClick={onSettings}>
            ⚙️ Настройки
          </button>
        </div>
      </div>

      <header className="hero">
        <h1 className="hero__title">ГеоКвиз</h1>
        <p className="hero__subtitle">
          Флаги, столицы, города, валюты, языки, достопримечательности,
          карта мира и маршруты путешественника. Проверь, насколько хорошо ты
          знаешь планету, — и попутно узнай что-то новое.
        </p>
        <div className="hero__chips">
          <span>{settings.roundLength} вопросов</span>
          <span>{difficulty.title} уровень</span>
          <span>{settings.timer ? 'С таймером' : 'Без таймера'}</span>
          <span>{stats.games > 0 ? `Игр: ${stats.games}` : 'Новичок'}</span>
        </div>
      </header>

      <section className="daily-card" aria-labelledby="daily-title">
        <div className="daily-card__glow" aria-hidden="true" />
        <div className="daily-card__main">
          <span className="daily-card__eyebrow">
            📅 Ежедневное испытание · {dateLabel}
          </span>
          <h2 id="daily-title" className="daily-card__title">
            {todayResult ? 'Сегодняшний вызов пройден!' : 'Вызов дня ждёт тебя'}
          </h2>
          <p className="daily-card__text">
            {todayResult
              ? `Лучший результат за сегодня: ${todayResult.correct} из ${todayResult.total} · ${todayResult.score} очков. Можно переиграть и улучшить.`
              : '10 вопросов из всех режимов — одинаковые для всех игроков. Сыграй и продли серию.'}
          </p>
        </div>
        <div className="daily-card__side">
          <div className="daily-card__streak" title="Серия дней подряд">
            <span>🔥 Серия</span>
            <strong>{streak}</strong>
            <small>{pluralDays(streak)}</small>
          </div>
          <button
            type="button"
            className="btn btn--primary daily-card__btn"
            onClick={onDaily}
          >
            {todayResult ? 'Сыграть ещё раз' : 'Принять вызов'}
          </button>
        </div>
      </section>

      <section className="modes" aria-labelledby="modes-title">
        <div className="section-head">
          <h2 id="modes-title">Выбери режим</h2>
          <span>{MODES.length} режимов</span>
        </div>
        <div className="modes__grid">
          {MODES.map((mode) => {
            const best = bests[mode.id] || 0
            return (
              <button
                key={mode.id}
                type="button"
                className={`mode-card ${mode.featured ? 'mode-card--featured' : ''}`}
                style={{ '--tint': mode.tint }}
                onClick={() => onStart(mode.id)}
              >
                <span className="mode-card__icon" aria-hidden="true">
                  {mode.icon}
                </span>
                {mode.featured && (
                  <span className="mode-card__badge">все режимы</span>
                )}
                <span className="mode-card__title">{mode.title}</span>
                <span className="mode-card__desc">{mode.desc}</span>
                <span className="mode-card__foot">
                  {best > 0 ? `Рекорд: ${best}` : 'Играть →'}
                </span>
              </button>
            )
          })}
        </div>
      </section>

      <footer className="foot">
        Население — приблизительные оценки ООН. Флаги собраны локально (flag-icons),
        фотографии достопримечательностей — с Викисклада, фразы на языках —
        короткие учебные примеры, маршруты — по сухопутным границам. Сделано с ❤️
        к географии.
      </footer>
    </div>
  )
}
