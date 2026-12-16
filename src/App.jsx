import { useState } from 'react'
import Menu from './screens/Menu.jsx'
import Game from './screens/Game.jsx'
import Result from './screens/Result.jsx'
import { MODE_BY_ID } from './lib/modes.js'
import { loadBests, saveBest } from './lib/utils.js'

export default function App() {
  const [screen, setScreen] = useState({ name: 'menu' })
  const [bests, setBests] = useState(() => loadBests())

  function start(modeId) {
    setScreen({ name: 'game', modeId, key: `${modeId}-${Date.now()}` })
  }

  function finish(result) {
    const { isRecord, best } = saveBest(result.modeId, result.score)
    setBests((current) => ({
      ...current,
      [result.modeId]: Math.max(current[result.modeId] || 0, result.score),
    }))
    setScreen({ name: 'result', result, isRecord, best })
  }

  if (screen.name === 'game') {
    const mode = MODE_BY_ID[screen.modeId]
    return (
      <Game
        key={screen.key}
        mode={mode}
        best={bests[screen.modeId] || 0}
        onFinish={finish}
        onExit={() => setScreen({ name: 'menu' })}
      />
    )
  }

  if (screen.name === 'result') {
    const mode = MODE_BY_ID[screen.result.modeId]
    return (
      <Result
        result={screen.result}
        mode={mode}
        isRecord={screen.isRecord}
        best={screen.best}
        onAgain={() => start(screen.result.modeId)}
        onMenu={() => setScreen({ name: 'menu' })}
      />
    )
  }

  return <Menu bests={bests} onStart={start} />
}
