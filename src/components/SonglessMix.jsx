import { useMemo, useState } from 'react'
import { normalizeSongText, togglePlaylistSong } from '../lib/songless.js'

function pluralSongs(count) {
  const mod10 = count % 10
  const mod100 = count % 100
  if (mod10 === 1 && mod100 !== 11) return 'песня'
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'песни'
  return 'песен'
}

function shuffle(list) {
  const copy = [...list]
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

const RANDOM_MIX_SIZE = 10

export default function SonglessMix({ songs, playlist, onChange, onStart }) {
  const [query, setQuery] = useState('')
  const [genre, setGenre] = useState('all')
  const [notice, setNotice] = useState('')

  const selected = useMemo(() => new Set(playlist), [playlist])

  const genres = useMemo(() => {
    const counts = new Map()
    for (const song of songs) {
      counts.set(song.genre, (counts.get(song.genre) || 0) + 1)
    }
    return [...counts.entries()].sort(
      (a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ru'),
    )
  }, [songs])

  const filtered = useMemo(() => {
    const normalized = normalizeSongText(query)
    return songs.filter((song) => {
      if (genre !== 'all' && song.genre !== genre) return false
      if (!normalized) return true
      return [song.title, song.artist, ...(song.aliases || [])].some((value) =>
        normalizeSongText(value).includes(normalized),
      )
    })
  }, [songs, query, genre])

  function flash(message) {
    setNotice(message)
    window.setTimeout(() => {
      setNotice((current) => (current === message ? '' : current))
    }, 2400)
  }

  function addRandomMix() {
    const pool = filtered.length ? filtered : songs
    if (!pool.length) return
    const count = Math.min(RANDOM_MIX_SIZE, pool.length)
    onChange(shuffle(pool).slice(0, count).map((song) => song.id))
    flash(`🎲 В миксе ${count} ${pluralSongs(count)}`)
  }

  function clearMix() {
    onChange([])
    setNotice('')
  }

  return (
    <section className="songless-card songless-mix">
      <div className="songless-mix__head">
        <div>
          <span className="songless-puzzle">Свой плейлист-микс</span>
          <h2>Собери свой микс</h2>
          <p>
            Выбери любимые песни из базы — игра прозвучит только их, в случайном
            порядке. Микс сохраняется в браузере.
          </p>
        </div>
        <div className="songless-mix__summary">
          <span>
            В миксе: <strong>{playlist.length}</strong> {pluralSongs(playlist.length)}
          </span>
          <button
            type="button"
            className="btn btn--primary"
            onClick={onStart}
            disabled={!playlist.length}
          >
            ▶ Играть микс
          </button>
        </div>
      </div>

      <div className="songless-mix__controls">
        <div className="songless-mix__search-row">
          <input
            type="search"
            className="songless-input"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Поиск: название, исполнитель…"
            aria-label="Поиск песни для микса"
            autoComplete="off"
            spellCheck="false"
          />
          <button
            type="button"
            className="btn btn--ghost songless-mix__random"
            onClick={addRandomMix}
            title="Заменить микс случайными песнями из выбранного жанра"
          >
            🎲 Случайные {RANDOM_MIX_SIZE}
          </button>
          {playlist.length > 0 && (
            <button
              type="button"
              className="btn btn--ghost songless-mix__clear"
              onClick={clearMix}
            >
              Очистить
            </button>
          )}
        </div>

        <div
          className="songless-mix__chips"
          role="group"
          aria-label="Фильтр по жанрам"
        >
          <button
            type="button"
            className={`songless-chip ${genre === 'all' ? 'is-active' : ''}`}
            aria-pressed={genre === 'all'}
            onClick={() => setGenre('all')}
          >
            Все <small>{songs.length}</small>
          </button>
          {genres.map(([name, count]) => (
            <button
              key={name}
              type="button"
              className={`songless-chip ${genre === name ? 'is-active' : ''}`}
              aria-pressed={genre === name}
              onClick={() => setGenre(name)}
            >
              {name} <small>{count}</small>
            </button>
          ))}
        </div>
      </div>

      {notice && (
        <p className="songless-mix__notice" role="status">
          {notice}
        </p>
      )}

      {filtered.length > 0 ? (
        <ul className="songless-mix__list">
          {filtered.map((song) => {
            const isSelected = selected.has(song.id)
            return (
              <li key={song.id}>
                <button
                  type="button"
                  className={`songless-mix-song ${isSelected ? 'is-selected' : ''}`}
                  aria-pressed={isSelected}
                  onClick={() => onChange(togglePlaylistSong(playlist, song.id))}
                >
                  <span className="songless-mix-song__check" aria-hidden="true">
                    {isSelected ? '✓' : '+'}
                  </span>
                  <span className="songless-mix-song__body">
                    <strong>{song.title}</strong>
                    <span>
                      {song.artist}
                      {song.year ? ` · ${song.year}` : ''}
                    </span>
                  </span>
                  <span className="songless-mix-song__meta">
                    <small>{song.genre}</small>
                    <small aria-hidden="true">
                      🎵 запись
                    </small>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="songless-mix__empty">
          Ничего не нашлось — попробуй другой запрос или жанр.
        </p>
      )}

      <div className="songless-mix__foot">
        <span>
          {filtered.length} {pluralSongs(filtered.length)} в списке · выбрано{' '}
          {playlist.length}
        </span>
        <button
          type="button"
          className="btn btn--primary"
          onClick={onStart}
          disabled={!playlist.length}
        >
          ▶ Играть микс ({playlist.length})
        </button>
      </div>
    </section>
  )
}
