import { useState } from 'react'

export default function Flag({ id, name, variant = 'chip' }) {
  const [failed, setFailed] = useState(false)

  if (failed) {
    return (
      <span className={`flag flag--${variant} flag--fallback`} aria-hidden="true">
        {name ? name.charAt(0) : '?'}
      </span>
    )
  }

  return (
    <img
      className={`flag flag--${variant}`}
      src={`https://flagcdn.com/w320/${id}.png`}
      alt={`Флаг: ${name}`}
      loading="lazy"
      draggable={false}
      onError={() => setFailed(true)}
    />
  )
}
