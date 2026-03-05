import { applyMove, createEmptyBoard } from '../core/board'
import { BLACK, type Move } from '../core/types'
import { evaluateBoard, evaluateMove } from './evaluate'
import { findTopMovesScored } from './search'
import type { ReviewGrade, ReviewPayload, ReviewReport, ReviewStep } from './types'

function gradeByDelta(delta: number): ReviewGrade {
  if (delta < 4_000) return 'best'
  if (delta < 15_000) return 'inaccuracy'
  if (delta < 50_000) return 'mistake'
  return 'blunder'
}

function sameMove(a: Move, b: { row: number; col: number }): boolean {
  return a.row === b.row && a.col === b.col
}

function buildSummary(steps: ReviewStep[]): { keyTurns: number[]; text: string } {
  if (steps.length === 0) {
    return { keyTurns: [], text: '暂无可复盘数据。' }
  }
  const sorted = [...steps].sort((a, b) => b.delta - a.delta)
  const keyTurns = sorted.slice(0, 3).map((s) => s.ply)
  const blunders = steps.filter((s) => s.grade === 'blunder').length
  const mistakes = steps.filter((s) => s.grade === 'mistake').length
  const text = `关键转折共 ${keyTurns.length} 处（手数：${keyTurns.join('、')}）。全局共出现 ${blunders} 次明显失误（blunder）和 ${mistakes} 次中等失误（mistake）。`
  return { keyTurns, text }
}

export function analyzeGameReview(payload: ReviewPayload): ReviewReport {
  const { moveHistory, forbiddenEnabled, difficulty } = payload
  const steps: ReviewStep[] = []

  let board = createEmptyBoard()
  for (let i = 0; i < moveHistory.length; i += 1) {
    const mv = moveHistory[i]
    const evalBlackBefore = evaluateBoard(board, BLACK)

    const top = findTopMovesScored(board, mv.player, forbiddenEnabled, difficulty, 3)
    const bestScore = top.length > 0 ? top[0].score : 0

    let playedScore = top.find((t) => sameMove(mv, t))?.score
    if (playedScore === undefined) {
      playedScore = evaluateMove(board, mv.row, mv.col, mv.player)
    }
    const delta = Math.max(0, bestScore - playedScore)
    const grade = gradeByDelta(delta)

    board = applyMove(board, mv)
    const evalBlackAfter = evaluateBoard(board, BLACK)

    steps.push({
      ply: i + 1,
      player: mv.player,
      playedMove: { row: mv.row, col: mv.col },
      playedScore,
      bestScore,
      delta,
      grade,
      suggestions: top.map((t) => ({ row: t.row, col: t.col, score: t.score })),
      evalBlackBefore,
      evalBlackAfter,
    })
  }

  return {
    steps,
    summary: buildSummary(steps),
  }
}
