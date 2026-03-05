import { BLACK } from '../core/types'
import { useGameStore } from '../store/gameStore'

export function GameStatus() {
  const winner = useGameStore((s) => s.winner)
  const draw = useGameStore((s) => s.draw)
  const currentPlayer = useGameStore((s) => s.currentPlayer)
  const aiThinking = useGameStore((s) => s.aiThinking)
  const message = useGameStore((s) => s.message)

  const turnText = currentPlayer === BLACK ? '黑方' : '白方'
  const winnerText = winner === BLACK ? '黑方' : '白方'

  return (
    <section className="panel">
      <h3>对局状态</h3>
      <p className="status-main">{winner ? `${winnerText}获胜` : draw ? '平局' : `${turnText}行棋`}</p>
      <p className="status-sub">{aiThinking ? 'AI 正在计算...' : message}</p>
    </section>
  )
}
