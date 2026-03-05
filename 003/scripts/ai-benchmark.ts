import { applyMove, createEmptyBoard } from '../src/core/board'
import { checkWinResult, isForbiddenMove } from '../src/core/rules'
import { BLACK, type Move, type Position } from '../src/core/types'
import { findBestMoveScored } from '../src/ai/search'
import { AI_BENCHMARK_CASES } from '../src/ai/benchmarkCases'

interface CaseResult {
  id: string
  label: string
  ok: boolean
  elapsedMs: number
  expected: string
  got: string
  score: number
}

function posKey(p: Position): string {
  return `${p.row},${p.col}`
}

function formatMoves(ps: Position[]): string {
  return ps.map((p) => posKey(p)).join(' | ')
}

function boardFromMoves(moves: Move[]) {
  let board = createEmptyBoard()
  for (const mv of moves) {
    board = applyMove(board, mv)
  }
  return board
}

function runOneCase(index: number): CaseResult {
  const c = AI_BENCHMARK_CASES[index]
  const board = boardFromMoves(c.moves)
  const expectedSet = new Set(c.expectedMoves.map((p) => posKey(p)))

  const start = performance.now()
  const result = findBestMoveScored(board, c.currentPlayer, c.aiPlayer, c.forbiddenEnabled, c.difficulty)
  const elapsedMs = performance.now() - start

  let got = 'null'
  let ok = false
  if (result.move) {
    got = posKey(result.move)
    ok = expectedSet.has(got)
  }

  // Extra safety check in forbidden cases: move must not be forbidden for black.
  if (ok && c.forbiddenEnabled && c.currentPlayer === BLACK && result.move) {
    const next = applyMove(board, { row: result.move.row, col: result.move.col, player: BLACK })
    if (isForbiddenMove(next, result.move.row, result.move.col, { forbiddenEnabled: true })) {
      ok = false
      got = `${got} (forbidden)`
    }
  }

  // For win/defense in 1, verify move behavior directly.
  if (ok && result.move && (c.category === 'win-in-1' || c.category === 'defense-in-1')) {
    const next = applyMove(board, { row: result.move.row, col: result.move.col, player: c.currentPlayer })
    const ended = checkWinResult(next, result.move, c.currentPlayer, { forbiddenEnabled: c.forbiddenEnabled })
    if (c.category === 'win-in-1' && ended?.winner !== c.currentPlayer) ok = false
    if (c.category === 'defense-in-1' && ended?.winner === (c.currentPlayer === BLACK ? 2 : 1)) ok = false
  }

  return {
    id: c.id,
    label: c.label,
    ok,
    elapsedMs,
    expected: formatMoves(c.expectedMoves),
    got,
    score: result.score,
  }
}

function main(): void {
  const results = AI_BENCHMARK_CASES.map((_, i) => runOneCase(i))
  const passCount = results.filter((r) => r.ok).length
  const avgMs = results.reduce((acc, r) => acc + r.elapsedMs, 0) / Math.max(1, results.length)
  const solveRate = (passCount / Math.max(1, results.length)) * 100

  console.log('=== AI Benchmark ===')
  console.log(`cases=${results.length}`)
  console.log(`passed=${passCount}`)
  console.log(`solveRate=${solveRate.toFixed(1)}%`)
  console.log(`avgThinkMs=${avgMs.toFixed(2)}`)
  console.log('')

  const misses = results.filter((r) => !r.ok)
  if (misses.length > 0) {
    console.log('Misses:')
    for (const m of misses) {
      console.log(`- [${m.id}] ${m.label}`)
      console.log(`  expected: ${m.expected}`)
      console.log(`  got: ${m.got} (score=${m.score})`)
    }
  } else {
    console.log('All benchmark cases passed.')
  }
}

main()
