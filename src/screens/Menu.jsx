import { MODES } from '../lib/modes.js'

export default function Menu({ bests, onStart }) {
  return (
    <div className="menu container">
      <header className="hero">
        <div className="hero__badge">🌍 Географическая викторина</div>
        <h1 className="hero__title">ГеоКвиз</h1>
        <p className="hero__subtitle">
          Флаги, столицы, валюты, языки, карта мира и маршруты путешественника.
          Проверь, насколько хорошо ты знаешь планету, — и попутно узнай
          что-то новое.
        </p>
        <div className="hero__chips">
          <span>10 вопросов</span>
          <span>3 жизни</span>
          <span>Таймер в большинстве режимов</span>
        </div>
      </header>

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
        Население — приблизительные оценки ООН. Флаги — flagcdn.com, фразы на
        языках — короткие учебные примеры, маршруты — по сухопутным границам.
        Сделано с ❤️ к географии.
      </footer>
    </div>
  )
}
