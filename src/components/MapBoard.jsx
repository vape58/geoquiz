import { useEffect, useRef, useState } from 'react'
import world from '../data/world.geo.json'
import {
  MAP_ISO_ALIASES,
  MAP_ISO_BY_NAME,
  MAP_TERRITORY_IDS,
} from '../data/mapCountries.js'

const W = 1000
const H = 500

function project(coord) {
  const [lon, lat] = coord
  return [((lon + 180) / 360) * W, ((85 - lat) / 145) * H]
}

function ringToPath(ring) {
  let d = ''
  for (let i = 0; i < ring.length; i += 1) {
    const [x, y] = project(ring[i])
    d += `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`
  }
  return `${d}Z`
}

function featureToPath(feature) {
  const geometry = feature.geometry
  const polygons =
    geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates
  let d = ''
  for (const polygon of polygons) {
    for (const ring of polygon) d += ringToPath(ring)
  }
  return d
}

function featureBBox(feature) {
  const geometry = feature.geometry
  const polygons =
    geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const polygon of polygons) {
    for (const ring of polygon) {
      for (const coord of ring) {
        const [x, y] = project(coord)
        if (x < minX) minX = x
        if (x > maxX) maxX = x
        if (y < minY) minY = y
        if (y > maxY) maxY = y
      }
    }
  }
  return { minX, minY, maxX, maxY }
}

function ringInfo(ring) {
  let area = 0
  let cx = 0
  let cy = 0
  for (let i = 0; i < ring.length - 1; i += 1) {
    const [x1, y1] = project(ring[i])
    const [x2, y2] = project(ring[i + 1])
    const cross = x1 * y2 - x2 * y1
    area += cross
    cx += (x1 + x2) * cross
    cy += (y1 + y2) * cross
  }
  area /= 2
  if (Math.abs(area) < 1e-6) return { cx: 0, cy: 0, area: 0 }
  return { cx: cx / (6 * area), cy: cy / (6 * area), area: Math.abs(area) }
}

function featureCentroid(feature) {
  const geometry = feature.geometry
  const polygons =
    geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates
  let best = null
  for (const polygon of polygons) {
    const info = ringInfo(polygon[0])
    if (!best || info.area > best.area) best = info
  }
  return best ? [best.cx, best.cy] : null
}

function featureIso(feature) {
  const raw = feature.properties.ISO_A2
  if (raw && raw !== '-99') {
    return (MAP_ISO_ALIASES[raw] || raw).toLowerCase()
  }
  return MAP_ISO_BY_NAME[feature.properties.NAME] || null
}

const SHAPES = world.features
  .filter(
    (feature) =>
      feature.properties.NAME !== 'Antarctica' &&
      feature.properties.NAME !== 'Fr. S. Antarctic Lands',
  )
  .map((feature) => ({
    iso: featureIso(feature),
    name: feature.properties.NAME_RU || feature.properties.NAME,
    d: featureToPath(feature),
    centroid: featureCentroid(feature),
    bbox: featureBBox(feature),
  }))

const SHAPE_BY_ISO = new Map(
  SHAPES.filter((shape) => shape.iso).map((shape) => [shape.iso, shape]),
)

const LON_LINES = Array.from({ length: 13 }, (_, i) => -180 + i * 30)
const LAT_LINES = [-60, -30, 0, 30, 60]

function clampTransform({ k, x, y }) {
  const minX = W * (1 - k)
  const minY = H * (1 - k)
  return {
    k,
    x: Math.min(0, Math.max(minX, x)),
    y: Math.min(0, Math.max(minY, y)),
  }
}

// Масштаб и сдвиг, при которых старт и финиш маршрута видны крупно.
function fitRouteTransform(startId, endId) {
  const boxes = [SHAPE_BY_ISO.get(startId), SHAPE_BY_ISO.get(endId)]
    .filter((shape) => shape?.bbox)
    .map((shape) => shape.bbox)
  if (!boxes.length) return { k: 1, x: 0, y: 0 }

  let minX = Math.min(...boxes.map((box) => box.minX))
  let maxX = Math.max(...boxes.map((box) => box.maxX))
  let minY = Math.min(...boxes.map((box) => box.minY))
  let maxY = Math.max(...boxes.map((box) => box.maxY))

  // Воздух вокруг маршрута, чтобы были видны соседние страны.
  const padX = Math.max(34, (maxX - minX) * 0.6)
  const padY = Math.max(26, (maxY - minY) * 0.8)
  minX -= padX
  maxX += padX
  minY -= padY
  maxY += padY

  const k = Math.min(
    4.2,
    Math.max(1, Math.min(W / (maxX - minX), H / (maxY - minY))),
  )
  const cx = (minX + maxX) / 2
  const cy = (minY + maxY) / 2
  return clampTransform({ k, x: W / 2 - cx * k, y: H / 2 - cy * k })
}

function RouteMarker({ id, kind, zoom }) {
  const shape = SHAPE_BY_ISO.get(id)
  if (!shape?.centroid) return null
  const [cx, cy] = shape.centroid
  const inv = 1 / zoom
  const isGoal = kind === 'end'
  const dot = (isGoal ? 7.5 : 6.5) * inv
  const halo = (isGoal ? 15 : 12.5) * inv
  return (
    <g
      className={`map-route-marker map-route-marker--${kind}`}
      aria-hidden="true"
    >
      <circle cx={cx} cy={cy} r={halo} className="map-route-marker__halo" />
      <circle cx={cx} cy={cy} r={dot} className="map-route-marker__dot" />
    </g>
  )
}

export default function MapBoard({
  targetId,
  picked,
  answered,
  onPick,
  route = null,
  resetKey,
}) {
  const svgRef = useRef(null)
  const dragRef = useRef(null)
  const hintTimerRef = useRef(null)
  const [transform, setTransform] = useState(() =>
    route ? fitRouteTransform(route.startId, route.endId) : { k: 1, x: 0, y: 0 },
  )
  const [hint, setHint] = useState(null)

  const routeMode = Boolean(route)

  useEffect(() => {
    setHint(null)
    setTransform(
      route
        ? fitRouteTransform(route.startId, route.endId)
        : { k: 1, x: 0, y: 0 },
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetKey, targetId])

  useEffect(() => () => clearTimeout(hintTimerRef.current), [])

  useEffect(() => {
    const svg = svgRef.current
    if (!svg) return undefined

    function handleWheel(event) {
      event.preventDefault()
      const rect = svg.getBoundingClientRect()
      const px = ((event.clientX - rect.left) / rect.width) * W
      const py = ((event.clientY - rect.top) / rect.height) * H
      const factor = event.deltaY < 0 ? 1.22 : 1 / 1.22

      setTransform((current) => {
        const k = Math.min(9, Math.max(1, current.k * factor))
        const x = px - (px - current.x) * (k / current.k)
        const y = py - (py - current.y) * (k / current.k)
        return clampTransform({ k, x, y })
      })
    }

    svg.addEventListener('wheel', handleWheel, { passive: false })
    return () => svg.removeEventListener('wheel', handleWheel)
  }, [])

  function zoomBy(factor) {
    setTransform((current) => {
      const k = Math.min(9, Math.max(1, current.k * factor))
      const x = W / 2 - (W / 2 - current.x) * (k / current.k)
      const y = H / 2 - (H / 2 - current.y) * (k / current.k)
      return clampTransform({ k, x, y })
    })
  }

  function handlePointerDown(event) {
    if (event.button !== 0) return
    // Клик по стране ловим здесь: из-за pointer capture событие click
    // достаётся <svg>, а не <path>, поэтому onClick на стране не работает.
    const shape = event.target.closest?.('.map-country')
    dragRef.current = {
      sx: event.clientX,
      sy: event.clientY,
      x: transform.x,
      y: transform.y,
      k: transform.k,
      moved: false,
      iso: shape?.dataset.iso || null,
      name: shape?.dataset.name || null,
      onShape: Boolean(shape),
    }
    if (event.currentTarget.setPointerCapture) {
      try {
        event.currentTarget.setPointerCapture(event.pointerId)
      } catch {
        /* синтетическое событие без активного указателя */
      }
    }
  }

  function handlePointerMove(event) {
    const drag = dragRef.current
    if (!drag) return
    const dxPx = event.clientX - drag.sx
    const dyPx = event.clientY - drag.sy
    if (!drag.moved && Math.hypot(dxPx, dyPx) < 6) return
    drag.moved = true

    const rect = event.currentTarget.getBoundingClientRect()
    const dx = (dxPx / rect.width) * W
    const dy = (dyPx / rect.height) * H
    setTransform(clampTransform({ k: drag.k, x: drag.x + dx, y: drag.y + dy }))
  }

  function handlePointerUp(event) {
    const drag = dragRef.current
    dragRef.current = null
    if (event.currentTarget.releasePointerCapture) {
      try {
        event.currentTarget.releasePointerCapture(event.pointerId)
      } catch {
        /* палец/указатель уже отпущен */
      }
    }
    if (!drag || drag.moved) return
    if (drag.onShape) handleCountryClick(drag.iso, drag.name)
  }

  function handlePointerCancel(event) {
    dragRef.current = null
    if (event.currentTarget.releasePointerCapture) {
      try {
        event.currentTarget.releasePointerCapture(event.pointerId)
      } catch {
        /* уже отпущен */
      }
    }
  }

  function handleCountryClick(iso, name) {
    if (!onPick || answered) return
    if (!iso || MAP_TERRITORY_IDS.has(iso)) {
      setHint(`${name} не входит в игру`)
      clearTimeout(hintTimerRef.current)
      hintTimerRef.current = setTimeout(() => setHint(null), 1800)
      return
    }
    onPick(iso)
  }

  // ——— Подсветка маршрута в «Путешественнике» ———
  const visitedSet = routeMode ? new Set(route.visited) : null
  const correctSet =
    routeMode && route.answered ? new Set(route.correctPath) : null
  const solved = routeMode && route.answered && route.ok
  const failed = routeMode && route.answered && !route.ok
  const currentId = routeMode
    ? route.visited.length
      ? route.visited[route.visited.length - 1]
      : route.startId
    : null
  const wrongId = routeMode && !route.answered ? route.wrongId : null
  const visitedOffPath = Boolean(
    failed && route.visited.some((id) => !correctSet.has(id)),
  )

  function routeClasses(iso) {
    if (!routeMode || !iso) return ''
    if (solved) {
      return iso === route.startId ||
        iso === route.endId ||
        visitedSet.has(iso)
        ? 'is-route-done'
        : ''
    }
    if (failed) {
      if (correctSet.has(iso)) return 'is-route-reveal'
      if (visitedSet.has(iso)) return 'is-route-miss'
      return ''
    }
    const classes = []
    if (iso === route.startId) classes.push('is-route-start')
    if (iso === route.endId) classes.push('is-route-end')
    if (visitedSet.has(iso)) {
      classes.push('is-route-visited')
      if (iso === currentId) classes.push('is-route-current')
    }
    if (wrongId === iso) classes.push('is-route-wrong')
    return classes.join(' ')
  }

  const targetShape = !routeMode && answered
    ? SHAPES.find((shape) => shape.iso === targetId)
    : null
  const pickedShape =
    !routeMode && answered && picked
      ? SHAPES.find((shape) => shape.iso === picked)
      : null

  const boardClass = [
    'map-board',
    routeMode ? 'map-board--route' : '',
    !routeMode && answered ? 'is-answered' : '',
    routeMode && route.answered ? 'is-route-finished' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={boardClass}>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={
          routeMode
            ? 'Карта мира: маршрут между странами'
            : 'Карта мира. Нажми на страну, чтобы ответить'
        }
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
      >
        <g transform={`translate(${transform.x} ${transform.y}) scale(${transform.k})`}>
          <g className="map-graticule" aria-hidden="true">
            {LON_LINES.map((lon) => {
              const [x1, y1] = project([lon, 85])
              const [x2, y2] = project([lon, -60])
              return <line key={`lon-${lon}`} x1={x1} y1={y1} x2={x2} y2={y2} />
            })}
            {LAT_LINES.map((lat) => {
              const [x1, y1] = project([-180, lat])
              const [x2, y2] = project([180, lat])
              return <line key={`lat-${lat}`} x1={x1} y1={y1} x2={x2} y2={y2} />
            })}
          </g>
          {SHAPES.map((shape, index) => {
            const isCorrect = !routeMode && answered && shape.iso === targetId
            const isWrong =
              !routeMode &&
              answered &&
              picked &&
              shape.iso === picked &&
              shape.iso !== targetId
            return (
              <path
                key={`${shape.name}-${index}`}
                data-iso={shape.iso || ''}
                data-name={shape.name}
                d={shape.d}
                className={[
                  'map-country',
                  isCorrect ? 'is-correct' : '',
                  isWrong ? 'is-wrong' : '',
                  routeClasses(shape.iso),
                ]
                  .filter(Boolean)
                  .join(' ')}
              />
            )
          })}
          {routeMode && (
            <>
              <RouteMarker
                id={route.startId}
                kind={route.answered ? 'done' : 'start'}
                zoom={transform.k}
              />
              {!route.answered &&
                currentId !== route.startId &&
                currentId !== route.endId && (
                  <RouteMarker
                    id={currentId}
                    kind="current"
                    zoom={transform.k}
                  />
                )}
              <RouteMarker
                id={route.endId}
                kind={route.answered ? 'done' : 'end'}
                zoom={transform.k}
              />
              {wrongId &&
                wrongId !== route.startId &&
                wrongId !== route.endId && (
                  <RouteMarker id={wrongId} kind="wrong" zoom={transform.k} />
                )}
            </>
          )}
          {targetShape?.centroid && (
            <g className="map-marker map-marker--ok" aria-hidden="true">
              <circle
                cx={targetShape.centroid[0]}
                cy={targetShape.centroid[1]}
                r="9"
                className="map-marker__halo"
              />
              <circle
                cx={targetShape.centroid[0]}
                cy={targetShape.centroid[1]}
                r="3"
                className="map-marker__dot"
              />
            </g>
          )}
          {pickedShape?.centroid && pickedShape.iso !== targetId && (
            <g className="map-marker map-marker--bad" aria-hidden="true">
              <circle
                cx={pickedShape.centroid[0]}
                cy={pickedShape.centroid[1]}
                r="7"
                className="map-marker__halo"
              />
              <circle
                cx={pickedShape.centroid[0]}
                cy={pickedShape.centroid[1]}
                r="2.6"
                className="map-marker__dot"
              />
            </g>
          )}
        </g>
      </svg>

      {routeMode && (
        <div className="map-legend">
          {route.answered ? (
            route.ok ? (
              <span className="map-legend__item map-legend__item--done">
                Маршрут пройден
              </span>
            ) : (
              <>
                <span className="map-legend__item map-legend__item--done">
                  Правильный путь
                </span>
                {visitedOffPath && (
                  <span className="map-legend__item map-legend__item--miss">
                    Твои заходы
                  </span>
                )}
              </>
            )
          ) : (
            <>
              <span className="map-legend__item map-legend__item--start">
                Откуда
              </span>
              {route.visited.length > 0 && (
                <span className="map-legend__item map-legend__item--current">
                  Ты здесь
                </span>
              )}
              <span className="map-legend__item map-legend__item--end">
                Куда
              </span>
            </>
          )}
        </div>
      )}

      <div className="map-controls">
        <button type="button" onClick={() => zoomBy(1.4)} aria-label="Приблизить">
          +
        </button>
        <button type="button" onClick={() => zoomBy(1 / 1.4)} aria-label="Отдалить">
          −
        </button>
        <button
          type="button"
          onClick={() =>
            setTransform(
              route
                ? fitRouteTransform(route.startId, route.endId)
                : { k: 1, x: 0, y: 0 },
            )
          }
          aria-label="Сбросить масштаб"
        >
          ⟲
        </button>
      </div>

      <span className="map-hint">Колесо — зум · перетаскивание — сдвиг</span>
      {hint && <span className="map-toast">{hint}</span>}
    </div>
  )
}
