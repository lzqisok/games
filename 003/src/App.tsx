import { useState } from 'react'
import './App.css'
import { Board } from './components/Board'
import { GameControls } from './components/GameControls'
import { GameStatus } from './components/GameStatus'
import { ReviewPanel } from './components/ReviewPanel'
import { useGameStore } from './store/gameStore'
import { BLACK, WHITE } from './core/types'

function App() {
  const moveHistory = useGameStore((s) => s.moveHistory)
  const winner = useGameStore((s) => s.winner)
  const draw = useGameStore((s) => s.draw)
  const newGame = useGameStore((s) => s.newGame)
  const resetGame = useGameStore((s) => s.resetGame)
  const undo = useGameStore((s) => s.undo)
  const aiThinking = useGameStore((s) => s.aiThinking)

  const isGameOver = winner !== null || draw
  const hasStarted = useGameStore((s) => s.isStarted)

  const [showRestartConfirm, setShowRestartConfirm] = useState(false)

  return (
    <main className="app">
      <section className="board-wrap">
        <div className="board-header">
          <h1>五子棋</h1>
          <div className="board-actions">
            {hasStarted && (
              <>
                <button className="btn-secondary" disabled={aiThinking} onClick={undo}>
                  悔棋
                </button>
                <button className="btn-primary" onClick={() => setShowRestartConfirm(true)}>
                  重开一局
                </button>
              </>
            )}
          </div>
        </div>
        
        {isGameOver && (
          <div className="game-over-banner">
            <h2>{winner === BLACK ? '🏆 黑方获胜！' : winner === WHITE ? '🏆 白方获胜！' : '🤝 平局！'}</h2>
            <span>你可以通过上方按钮重开或悔棋</span>
          </div>
        )}

        <div className="board-container">
          <Board />
          {!hasStarted && (
            <div className="start-game-overlay">
              <button className="btn-large btn-start" onClick={() => newGame()}>
                开始游戏
              </button>
            </div>
          )}
        </div>
        <p className="moves">当前手数：{moveHistory.length}</p>
      </section>

      <div className="side-panels">
        <GameStatus />
        <ReviewPanel />
        <GameControls />
      </div>

      {showRestartConfirm && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>重开一局</h3>
            <p>当前的对局进度将会丢失，确定要重新开始吗？</p>
            <div className="modal-actions">
              <button className="btn-secondary" onClick={() => setShowRestartConfirm(false)}>取消</button>
              <button className="btn-primary" onClick={() => {
                setShowRestartConfirm(false)
                resetGame()
              }}>确定</button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}

export default App
