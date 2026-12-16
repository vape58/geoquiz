// Работа с сухопутными границами: соседи, расстояния, кратчайший путь.
// Данные — src/data/borders.js (генерируется скриптом npm run borders).

import { BORDERS } from '../data/borders.js'

const NEIGHBORS = new Map(
  Object.entries(BORDERS).map(([id, list]) => [id, new Set(list)]),
)

export function areNeighbors(a, b) {
  return Boolean(NEIGHBORS.get(a)?.has(b))
}

export function neighborsOf(id) {
  return BORDERS[id] ?? []
}

// Число сухопутных переходов от startId до каждой достижимой страны.
export function distancesFrom(startId) {
  const dist = new Map([[startId, 0]])
  const queue = [startId]
  for (let head = 0; head < queue.length; head += 1) {
    const id = queue[head]
    for (const next of neighborsOf(id)) {
      if (!dist.has(next)) {
        dist.set(next, dist.get(id) + 1)
        queue.push(next)
      }
    }
  }
  return dist
}

// Кратчайший путь по суше (BFS). null — если страны не соединены.
export function shortestPath(startId, endId) {
  const prev = new Map([[startId, null]])
  const queue = [startId]
  for (let head = 0; head < queue.length; head += 1) {
    const id = queue[head]
    if (id === endId) break
    for (const next of neighborsOf(id)) {
      if (!prev.has(next)) {
        prev.set(next, id)
        queue.push(next)
      }
    }
  }
  if (!prev.has(endId)) return null

  const path = []
  let cur = endId
  while (cur) {
    path.push(cur)
    cur = prev.get(cur)
  }
  return path.reverse()
}

// Компоненты связности по суше (материки и крупные участки суши).
export const LAND_COMPONENTS = (() => {
  const seen = new Set()
  const list = []
  for (const id of Object.keys(BORDERS)) {
    if (seen.has(id) || neighborsOf(id).length === 0) continue
    const queue = [id]
    seen.add(id)
    const comp = []
    while (queue.length) {
      const cur = queue.pop()
      comp.push(cur)
      for (const next of neighborsOf(cur)) {
        if (!seen.has(next)) {
          seen.add(next)
          queue.push(next)
        }
      }
    }
    if (comp.length >= 10) list.push(comp)
  }
  return list
})()
