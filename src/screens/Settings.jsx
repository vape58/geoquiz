import { DIFFICULTIES, ROUND_LENGTHS } from '../lib/quiz.js'
import { playSound } from '../lib/sound.js'

export default function Settings({ settings, onChange, onBack }) {
  function update(patch, sound = 'click') {
    onChange({ ...settings, ...patch })
    playSound(sound)
  }

  return (
    <div className="screen container settings-screen">
      <button type="button" className="ghost-btn screen-back" onClick={onBack}>
        ← В меню
      </button>

      <header className="screen-head">
        <span className="screen-head__icon" aria-hidden="true">
          ⚙️
        </span>
        <div>
          <h1>Настройки</h1>
          <p>Подстрой игру под себя — изменения сразу сохраняются.</p>
        </div>
      </header>

      <section className="panel" aria-labelledby="settings-difficulty">
        <div className="panel__head">
          <h2 id="settings-difficulty">Сложность</h2>
          <span>жизни, время и число вариантов</span>
        </div>
        <div className="choice-cards">
          {Object.values(DIFFICULTIES).map((item) => {
            const active = settings.difficulty === item.id
            return (
              <button
                key={item.id}
                type="button"
                className={`choice-card ${active ? 'is-active' : ''}`}
                onClick={() => update({ difficulty: item.id })}
                aria-pressed={active}
              >
                <span className="choice-card__radio" aria-hidden="true" />
                <span className="choice-card__title">{item.title}</span>
                <span className="choice-card__desc">{item.desc}</span>
              </button>
            )
          })}
        </div>
        <p className="panel__note">
          В ежедневном испытании всегда действует обычная сложность — так вопросы
          остаются одинаковыми для всех.
        </p>
      </section>

      <section className="panel" aria-labelledby="settings-length">
        <div className="panel__head">
          <h2 id="settings-length">Длина раунда</h2>
          <span>сколько вопросов в одной игре</span>
        </div>
        <div className="segmented" role="group" aria-label="Длина раунда">
          {ROUND_LENGTHS.map((length) => {
            const active = settings.roundLength === length
            return (
              <button
                key={length}
                type="button"
                className={`segmented__btn ${active ? 'is-active' : ''}`}
                onClick={() => update({ roundLength: length })}
                aria-pressed={active}
              >
                {length} вопросов
              </button>
            )
          })}
        </div>
      </section>

      <section className="panel" aria-labelledby="settings-toggles">
        <div className="panel__head">
          <h2 id="settings-toggles">Таймер и звук</h2>
          <span>можно переключить в любой момент</span>
        </div>
        <div className="toggle-list">
          <button
            type="button"
            className={`toggle-row ${settings.timer ? 'is-on' : ''}`}
            onClick={() => update({ timer: !settings.timer }, settings.timer ? 'click' : 'correct')}
            role="switch"
            aria-checked={settings.timer}
          >
            <span className="toggle-row__icon" aria-hidden="true">
              ⏱️
            </span>
            <span className="toggle-row__text">
              <strong>Таймер</strong>
              <small>
                {settings.timer
                  ? 'Время на ответ ограничено (кроме «Языков» и «Путешественника»)'
                  : 'Без ограничения по времени'}
              </small>
            </span>
            <span className="switch" aria-hidden="true">
              <span className="switch__thumb" />
            </span>
          </button>

          <button
            type="button"
            className={`toggle-row ${settings.sound ? 'is-on' : ''}`}
            onClick={() => update({ sound: !settings.sound }, settings.sound ? 'click' : 'correct')}
            role="switch"
            aria-checked={settings.sound}
          >
            <span className="toggle-row__icon" aria-hidden="true">
              {settings.sound ? '🔊' : '🔇'}
            </span>
            <span className="toggle-row__text">
              <strong>Звук</strong>
              <small>
                {settings.sound
                  ? 'Звуковые эффекты включены'
                  : 'Звук выключен — играй в тишине'}
              </small>
            </span>
            <span className="switch" aria-hidden="true">
              <span className="switch__thumb" />
            </span>
          </button>
        </div>
      </section>

      <div className="settings-done">
        <button type="button" className="btn btn--primary" onClick={onBack}>
          Готово
        </button>
      </div>
    </div>
  )
}
