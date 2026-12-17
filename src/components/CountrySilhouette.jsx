import { getSilhouette } from '../lib/shapes.js'

export default function CountrySilhouette({ id, name, tone = '' }) {
  const silhouette = getSilhouette(id)
  if (!silhouette) {
    return <div className="silhouette silhouette--empty">Силуэт недоступен</div>
  }

  return (
    <div className={`silhouette ${tone ? `silhouette--${tone}` : ''}`}>
      <svg
        viewBox={silhouette.viewBox}
        role="img"
        aria-label="Силуэт страны"
        preserveAspectRatio="xMidYMid meet"
      >
        <path d={silhouette.d} fillRule="evenodd" />
      </svg>
    </div>
  )
}
