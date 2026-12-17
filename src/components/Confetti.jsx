import { useMemo } from 'react'

const COLORS = ['#ffb454', '#6aa6ff', '#34d399', '#f472b6', '#c084fc', '#fbbf24']
const COUNT = 64

function seeded(index) {
  const x = Math.sin(index * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}

export default function Confetti({ count = COUNT }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: count }, (_, index) => {
        const r1 = seeded(index * 3 + 1)
        const r2 = seeded(index * 3 + 2)
        const r3 = seeded(index * 3 + 3)
        return {
          left: `${(r1 * 100).toFixed(2)}%`,
          delay: `${(r2 * 0.7).toFixed(2)}s`,
          duration: `${(2.2 + r3 * 1.8).toFixed(2)}s`,
          color: COLORS[index % COLORS.length],
          rotate: `${Math.round(r1 * 360)}deg`,
          size: 7 + Math.round(r3 * 7),
          round: index % 4 === 0,
        }
      }),
    [count],
  )

  return (
    <div className="confetti" aria-hidden="true">
      {pieces.map((piece, index) => (
        <span
          key={index}
          className={`confetti__piece ${piece.round ? 'confetti__piece--round' : ''}`}
          style={{
            '--left': piece.left,
            '--delay': piece.delay,
            '--duration': piece.duration,
            '--color': piece.color,
            '--rotate': piece.rotate,
            '--size': `${piece.size}px`,
          }}
        />
      ))}
    </div>
  )
}
