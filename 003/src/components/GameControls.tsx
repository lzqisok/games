import { BLACK } from '../core/types'
import { useGameStore } from '../store/gameStore'

export function GameControls() {
  const mode = useGameStore((s) => s.mode)
  const forbiddenEnabled = useGameStore((s) => s.forbiddenEnabled)
  const difficulty = useGameStore((s) => s.difficulty)
  const humanPlayer = useGameStore((s) => s.humanPlayer)
  const aiThinking = useGameStore((s) => s.aiThinking)
  const setMode = useGameStore((s) => s.setMode)
  const setForbiddenEnabled = useGameStore((s) => s.setForbiddenEnabled)
  const setDifficulty = useGameStore((s) => s.setDifficulty)
  const setAiSide = useGameStore((s) => s.setAiSide)

  const locked = useGameStore((s) => s.isStarted)

  return (
    <section className="panel">
      <h3>对局设置</h3>

      <div className="control-group">
        <label className="control-label">模式</label>
        <div className="radio-group">
          <button
            className={`radio-btn ${mode === 'pvp' ? 'active' : ''}`}
            disabled={locked}
            onClick={() => setMode('pvp')}
          >
            本地双人
          </button>
          <button
            className={`radio-btn ${mode === 'ai' ? 'active' : ''}`}
            disabled={locked}
            onClick={() => setMode('ai')}
          >
            人机对战
          </button>
        </div>
      </div>

      {mode === 'ai' && (
        <>
          <div className="control-group">
            <label className="control-label">执子</label>
            <div className="radio-group">
              <button
                className={`radio-btn ${humanPlayer === BLACK ? 'active' : ''}`}
                disabled={locked}
                onClick={() => setAiSide(BLACK)}
              >
                我执黑
              </button>
              <button
                className={`radio-btn ${humanPlayer === 2 ? 'active' : ''}`}
                disabled={locked}
                onClick={() => setAiSide(2)}
              >
                我执白
              </button>
            </div>
          </div>

          <div className="control-group">
            <label className="control-label">难度</label>
            <div className="radio-group radio-group--3">
              <button
                className={`radio-btn ${difficulty === 'easy' ? 'active' : ''}`}
                disabled={aiThinking}
                onClick={() => setDifficulty('easy')}
              >
                简单
              </button>
              <button
                className={`radio-btn ${difficulty === 'medium' ? 'active' : ''}`}
                disabled={aiThinking}
                onClick={() => setDifficulty('medium')}
              >
                中等
              </button>
              <button
                className={`radio-btn ${difficulty === 'hard' ? 'active' : ''}`}
                disabled={aiThinking}
                onClick={() => setDifficulty('hard')}
              >
                困难
              </button>
            </div>
          </div>
        </>
      )}

      <label className="control switch-control">
        <span>启用禁手（仅黑方）</span>
        <div className={`switch ${forbiddenEnabled ? 'switch--on' : ''} ${locked ? 'switch--disabled' : ''}`} onClick={() => !locked && setForbiddenEnabled(!forbiddenEnabled)}>
          <div className="switch-knob"></div>
        </div>
      </label>

      {locked && <p className="tip">已开局，模式/禁手设置将在下一局生效。</p>}
    </section>
  )
}
