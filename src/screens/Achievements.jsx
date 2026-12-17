import {
  ACHIEVEMENTS,
  achievementProgress,
} from '../lib/achievements.js'

export default function Achievements({ stats, unlocked, onBack }) {
  const unlockedCount = ACHIEVEMENTS.filter((item) => unlocked[item.id]).length
  const overall = Math.round((unlockedCount / ACHIEVEMENTS.length) * 100)
  const accuracy = stats.answered
    ? Math.round((stats.correct / stats.answered) * 100)
    : 0

  return (
    <div className="screen container achievements-screen">
      <button type="button" className="ghost-btn screen-back" onClick={onBack}>
        ← В меню
      </button>

      <header className="screen-head">
        <span className="screen-head__icon" aria-hidden="true">
          🏆
        </span>
        <div>
          <h1>Достижения</h1>
          <p>
            Открыто {unlockedCount} из {ACHIEVEMENTS.length}. Играй в разные
            режимы и собирай награды!
          </p>
        </div>
      </header>

      <section className="panel ach-summary">
        <div className="ach-summary__bar" aria-hidden="true">
          <span style={{ width: `${overall}%` }} />
        </div>
        <div className="ach-summary__stats">
          <div>
            <strong>{overall}%</strong>
            <small>прогресс</small>
          </div>
          <div>
            <strong>{stats.games}</strong>
            <small>игр</small>
          </div>
          <div>
            <strong>{stats.correct}</strong>
            <small>верных</small>
          </div>
          <div>
            <strong>{accuracy}%</strong>
            <small>точность</small>
          </div>
          <div>
            <strong>{stats.bestStreak}</strong>
            <small>лучшая серия</small>
          </div>
        </div>
      </section>

      <div className="ach-grid">
        {ACHIEVEMENTS.map((item) => {
          const isUnlocked = Boolean(unlocked[item.id])
          const progress = achievementProgress(item, stats)
          return (
            <article
              key={item.id}
              className={`ach-card ${isUnlocked ? 'is-unlocked' : ''}`}
            >
              <span className="ach-card__icon" aria-hidden="true">
                {isUnlocked ? item.icon : '🔒'}
              </span>
              <div className="ach-card__body">
                <h3>{item.title}</h3>
                <p>{item.desc}</p>
                <div className="ach-card__bar" aria-hidden="true">
                  <span style={{ width: `${progress.percent}%` }} />
                </div>
                <div className="ach-card__meta">
                  {isUnlocked ? (
                    <span className="ach-card__done">✓ Получено</span>
                  ) : (
                    <span>
                      {progress.label ||
                        `${Math.min(progress.value, progress.goal)} / ${progress.goal}`}
                    </span>
                  )}
                  <span>{progress.percent}%</span>
                </div>
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}
