// Генератор карты сухопутных границ: src/data/borders.js
// Соседство определяется по общим вершинам полигонов Natural Earth.
// Запуск: npm run borders

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { COUNTRIES } from '../src/data/countries.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const geo = JSON.parse(
  fs.readFileSync(path.join(root, 'src/data/world.geo.json'), 'utf8'),
)

const ISO_BY_NAME = { France: 'fr', Norway: 'no', Kosovo: 'xk' }
const ISO_ALIASES = { 'CN-TW': 'tw' }
const ids = new Set(COUNTRIES.map((country) => country.id))

// Ложные контакты из-за низкого разрешения 110m: это не сухопутная граница.
// Египет и Иордания сходятся одной точкой на Акабском заливе.
const NOT_BORDERS = new Set(['eg|jo'])

function isoOf(feature) {
  const raw = feature.properties.ISO_A2
  if (raw && raw !== '-99') return (ISO_ALIASES[raw] || raw).toLowerCase()
  return ISO_BY_NAME[feature.properties.NAME] || null
}

function vertexSet(feature) {
  const geometry = feature.geometry
  const polygons =
    geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates
  const set = new Set()
  for (const polygon of polygons) {
    for (const ring of polygon) {
      for (const [x, y] of ring) set.add(`${x.toFixed(3)},${y.toFixed(3)}`)
    }
  }
  return set
}

const shapes = new Map()
for (const feature of geo.features) {
  if (feature.properties.NAME === 'Antarctica') continue
  if (feature.properties.NAME === 'Fr. S. Antarctic Lands') continue
  const id = isoOf(feature)
  if (id && ids.has(id)) shapes.set(id, vertexSet(feature))
}

const neighbors = new Map([...shapes.keys()].map((id) => [id, new Set()]))
const list = [...shapes.keys()]
for (let i = 0; i < list.length; i += 1) {
  for (let j = i + 1; j < list.length; j += 1) {
    const a = shapes.get(list[i])
    const b = shapes.get(list[j])
    const smaller = a.size < b.size ? a : b
    const bigger = smaller === a ? b : a
    let touch = false
    for (const point of smaller) {
      if (bigger.has(point)) {
        touch = true
        break
      }
    }
    if (NOT_BORDERS.has([list[i], list[j]].sort().join('|'))) continue
    if (touch) {
      neighbors.get(list[i]).add(list[j])
      neighbors.get(list[j]).add(list[i])
    }
  }
}

const lines = [
  '// Соседи по суше. Файл сгенерирован: npm run borders',
  '// Источник — Natural Earth 110m (общие вершины полигонов).',
  '',
  'export const BORDERS = {',
]
for (const id of [...neighbors.keys()].sort()) {
  const values = [...neighbors.get(id)].sort()
  lines.push(`  ${id}: [${values.map((v) => `'${v}'`).join(', ')}],`)
}
lines.push('}', '')

fs.writeFileSync(path.join(root, 'src/data/borders.js'), lines.join('\n'))

const total = [...neighbors.values()].reduce((sum, set) => sum + set.size, 0) / 2
const isolated = [...neighbors.entries()]
  .filter(([, value]) => value.size === 0)
  .map(([id]) => id)
console.log(`границы: ${neighbors.size} стран, ${total} пар`)
console.log(`без сухопутных границ: ${isolated.join(', ') || 'нет'}`)
