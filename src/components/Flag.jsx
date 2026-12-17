import { useEffect, useState } from 'react'

// Флаги лежат рядом с приложением (public/flags), поэтому не зависят от
// внешнего CDN. Если локальный файл вдруг не найдётся, пробуем зеркало
// flag-icons на GitHub, а в крайнем случае показываем нейтральную заглушку —
// без первой буквы названия страны, чтобы не подсказывать ответ.
function flagSources(id) {
  const base = import.meta.env.BASE_URL || '/'
  return [
    `${base}flags/${id}.svg`,
    `https://raw.githubusercontent.com/lipis/flag-icons/main/flags/4x3/${id}.svg`,
  ]
}

export default function Flag({ id, name, variant = 'chip' }) {
  const sources = flagSources(id)
  const [sourceIndex, setSourceIndex] = useState(0)

  useEffect(() => {
    setSourceIndex(0)
  }, [id])

  if (sourceIndex >= sources.length) {
    return (
      <span
        className={`flag flag--${variant} flag--fallback`}
        role="img"
        aria-label="Флаг недоступен"
      >
        <svg viewBox="0 0 24 24" width="45%" height="45%" aria-hidden="true">
          <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <path
            d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9S14.5 18.4 12 21M12 3C9.5 5.6 8.2 8.6 8.2 12s1.3 6.4 3.8 9"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
          />
        </svg>
      </span>
    )
  }

  return (
    <img
      key={`${id}-${sourceIndex}`}
      className={`flag flag--${variant}`}
      src={sources[sourceIndex]}
      alt={variant === 'hero' ? 'Флаг страны' : `Флаг: ${name}`}
      loading={variant === 'hero' ? 'eager' : 'lazy'}
      decoding="async"
      draggable={false}
      onError={() => setSourceIndex((index) => index + 1)}
    />
  )
}
