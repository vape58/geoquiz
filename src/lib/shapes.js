import world from '../data/world.geo.json'
import {
  MAP_ISO_ALIASES,
  MAP_ISO_BY_NAME,
} from '../data/mapCountries.js'

export const MAP_W = 1000
export const MAP_H = 500

export function project(coord) {
  const [lon, lat] = coord
  return [((lon + 180) / 360) * MAP_W, ((85 - lat) / 145) * MAP_H]
}

function ringToPath(ring) {
  let d = ''
  for (let i = 0; i < ring.length; i += 1) {
    const [x, y] = project(ring[i])
    d += `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`
  }
  return `${d}Z`
}

function featurePolygons(feature) {
  const geometry = feature.geometry
  return geometry.type === 'Polygon'
    ? [geometry.coordinates]
    : geometry.coordinates
}

function featureToPath(feature) {
  let d = ''
  for (const polygon of featurePolygons(feature)) {
    for (const ring of polygon) d += ringToPath(ring)
  }
  return d
}

function ringBBox(ring) {
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const coord of ring) {
    const [x, y] = project(coord)
    if (x < minX) minX = x
    if (x > maxX) maxX = x
    if (y < minY) minY = y
    if (y > maxY) maxY = y
  }
  return { minX, minY, maxX, maxY }
}

function featureBBox(feature) {
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const polygon of featurePolygons(feature)) {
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
  let lon = 0
  let lat = 0
  for (let i = 0; i < ring.length - 1; i += 1) {
    const [x1, y1] = project(ring[i])
    const [x2, y2] = project(ring[i + 1])
    const cross = x1 * y2 - x2 * y1
    area += cross
    cx += (x1 + x2) * cross
    cy += (y1 + y2) * cross
    lon += ring[i][0]
    lat += ring[i][1]
  }
  const n = Math.max(1, ring.length - 1)
  area /= 2
  if (Math.abs(area) < 1e-6) {
    return { cx: 0, cy: 0, area: 0, lon: lon / n, lat: lat / n }
  }
  return {
    cx: cx / (6 * area),
    cy: cy / (6 * area),
    area: Math.abs(area),
    lon: lon / n,
    lat: lat / n,
  }
}

function featureCentroid(feature) {
  let best = null
  for (const polygon of featurePolygons(feature)) {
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

export const SHAPES = world.features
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
    feature,
  }))

export const SHAPE_BY_ISO = new Map(
  SHAPES.filter((shape) => shape.iso).map((shape) => [shape.iso, shape]),
)

// Некоторые страны на карте мира состоят из метрополии и далёких заморских
// территорий. Для силуэта оставляем только основную часть, иначе Франция
// «растягивается» от Европы до Южной Америки.
const SILHOUETTE_KEEP = {
  fr: ({ lon, lat }) => lon > -10 && lon < 20 && lat > 40,
  us: ({ lon, lat }) => lon > -130 && lat > 24 && lat < 50,
  nl: ({ lon, lat }) => lon > 3 && lon < 8 && lat > 50,
  dk: ({ lon, lat }) => lon > 5 && lon < 16 && lat > 54,
  no: ({ lon, lat }) => lon > 3 && lon < 35 && lat > 57,
  pt: ({ lon, lat }) => lon > -10 && lat > 36,
  es: ({ lon, lat }) => lon > -10 && lat > 35,
  gb: ({ lon, lat }) => lon > -10 && lat > 49,
  cl: ({ lon, lat }) => lon < -65 && lat < -15,
  ec: ({ lon, lat }) => lon > -85 && lat > -5,
}

const silhouetteCache = new Map()

// Силуэт страны: контур без заморских территорий, обрезанный по собственным
// границам. Возвращает path и viewBox, готовые для <svg>.
export function getSilhouette(iso) {
  if (silhouetteCache.has(iso)) return silhouetteCache.get(iso)
  const shape = SHAPE_BY_ISO.get(iso)
  if (!shape) {
    silhouetteCache.set(iso, null)
    return null
  }

  const keep = SILHOUETTE_KEEP[iso]
  const polygons = featurePolygons(shape.feature)
    .map((polygon) => {
      const ring = polygon[0]
      return { ring, box: ringBBox(ring), info: ringInfo(ring) }
    })
    .filter(({ info }) => {
      if (info.area <= 0) return false
      return keep ? keep(info) : true
    })

  const chosen = polygons.length ? polygons : [{
    ring: featurePolygons(shape.feature)[0][0],
    box: featureBBox(shape.feature),
    info: { area: 1 },
  }]

  // Отбрасываем совсем мелкие острова: они только добавляют шума.
  const totalArea = chosen.reduce((sum, item) => sum + item.info.area, 0)
  const significant = chosen.filter(
    (item) => item.info.area >= totalArea * 0.004,
  )
  const use = significant.length ? significant : chosen

  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  let d = ''
  for (const item of use) {
    d += ringToPath(item.ring)
    minX = Math.min(minX, item.box.minX)
    minY = Math.min(minY, item.box.minY)
    maxX = Math.max(maxX, item.box.maxX)
    maxY = Math.max(maxY, item.box.maxY)
  }

  const width = maxX - minX
  const height = maxY - minY
  const pad = Math.max(width, height) * 0.06 + 2
  const result = {
    d,
    viewBox: `${(minX - pad).toFixed(1)} ${(minY - pad).toFixed(1)} ${(width + pad * 2).toFixed(1)} ${(height + pad * 2).toFixed(1)}`,
  }
  silhouetteCache.set(iso, result)
  return result
}
