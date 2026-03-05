import { BLACK } from '../core/types'
import { useGameStore } from '../store/gameStore'

function gradeText(grade: 'best' | 'inaccuracy' | 'mistake' | 'blunder'): string {
  if (grade === 'best') return '最佳'
  if (grade === 'inaccuracy') return '可改进'
  if (grade === 'mistake') return '失误'
  return '严重失误'
}

export function ReviewPanel() {
  const moveHistory = useGameStore((s) => s.moveHistory)
  const review = useGameStore((s) => s.review)
  const reviewLoading = useGameStore((s) => s.reviewLoading)
  const reviewError = useGameStore((s) => s.reviewError)
  const reviewCursor = useGameStore((s) => s.reviewCursor)
  const runReviewAnalysis = useGameStore((s) => s.runReviewAnalysis)
  const setReviewCursor = useGameStore((s) => s.setReviewCursor)

  const step = review?.steps[reviewCursor]

  return (
    <section className="panel">
      <div className="review-header">
        <h3>局后复盘</h3>
        <button className="btn-secondary" disabled={reviewLoading || moveHistory.length === 0} onClick={runReviewAnalysis}>
          {reviewLoading ? '分析中...' : '重新分析'}
        </button>
      </div>

      {reviewError && <p className="review-error">{reviewError}</p>}

      {!review && !reviewLoading && (
        <p className="review-empty">对局结束后会自动生成复盘；你也可以手动点击“重新分析”。</p>
      )}

      {review && step && (
        <>
          <div className="review-nav">
            <button className="btn-secondary" disabled={reviewCursor <= 0} onClick={() => setReviewCursor(reviewCursor - 1)}>
              上一步
            </button>
            <span>
              第 {step.ply} 手 / 共 {review.steps.length} 手
            </span>
            <button
              className="btn-secondary"
              disabled={reviewCursor >= review.steps.length - 1}
              onClick={() => setReviewCursor(reviewCursor + 1)}
            >
              下一步
            </button>
          </div>

          <div className="review-step">
            <p>
              实战着法：{step.player === BLACK ? '黑' : '白'}方 ({step.playedMove.row}, {step.playedMove.col})
            </p>
            <p>
              评估偏差：{Math.round(step.delta)}（{gradeText(step.grade)}）
            </p>
            <p>
              黑方局势值：{Math.round(step.evalBlackBefore)} → {Math.round(step.evalBlackAfter)}
            </p>
          </div>

          <div className="review-suggestions">
            <p>推荐着法 Top3：</p>
            <ol>
              {step.suggestions.map((s, idx) => (
                <li key={`${s.row}-${s.col}-${idx}`}>
                  ({s.row}, {s.col})，评分 {Math.round(s.score)}
                </li>
              ))}
            </ol>
          </div>

          <div className="review-summary">
            <p>关键转折手：{review.summary.keyTurns.length ? review.summary.keyTurns.join('、') : '无'}</p>
            <p>{review.summary.text}</p>
          </div>
        </>
      )}
    </section>
  )
}
