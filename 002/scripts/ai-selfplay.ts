import { ChessSearcher } from '../src/ai/search'
import { createNBoard, cloneNBoard, makeNMove } from '../src/core/board'
import { generateLegalNMoves, isInCheck } from '../src/core/rules'
import { Color } from '../src/core/types'
import type { NBoard, NMove } from '../src/core/types'

interface SelfPlayOptions {
  games: number
  maxPly: number
  depth: number
  timeLimit: number
}

function getStatus(board: NBoard, current: Color): 'playing' | 'redWin' | 'blackWin' | 'draw' {
  const isRedTurn = current === Color.Red
  const legal = generateLegalNMoves(board, isRedTurn)
  if (legal.length > 0) return 'playing'
  if (isInCheck(board, isRedTurn)) return isRedTurn ? 'blackWin' : 'redWin'
  return 'draw'
}

function playSingleGame(opts: SelfPlayOptions): 'redWin' | 'blackWin' | 'draw' {
  const board = createNBoard()
  let current = Color.Red
  let ply = 0

  while (ply < opts.maxPly) {
    const status = getStatus(board, current)
    if (status !== 'playing') return status

    const searcher = new ChessSearcher()
    const res = searcher.search(cloneNBoard(board), current === Color.Red, {
      maxDepth: opts.depth,
      timeLimit: opts.timeLimit,
    })

    if (!res.move) {
      return 'draw'
    }

    const step: NMove = { ...res.move, captured: board[res.move.to] }
    makeNMove(board, step)
    current = current === Color.Red ? Color.Black : Color.Red
    ply++
  }

  return 'draw'
}

function run(): void {
  const games = Math.max(1, Number(process.argv[2] ?? 20))
  const depth = Math.max(2, Number(process.argv[3] ?? 8))
  const timeLimit = Math.max(500, Number(process.argv[4] ?? 2000))
  const maxPly = Math.max(40, Number(process.argv[5] ?? 180))
  const opts: SelfPlayOptions = { games, depth, timeLimit, maxPly }

  let redWin = 0
  let blackWin = 0
  let draw = 0

  const start = Date.now()
  for (let i = 0; i < opts.games; i++) {
    const result = playSingleGame(opts)
    if (result === 'redWin') redWin++
    else if (result === 'blackWin') blackWin++
    else draw++
  }
  const elapsed = Date.now() - start

  console.log(`AI selfplay done: games=${opts.games} depth=${opts.depth} timeLimit=${opts.timeLimit}ms maxPly=${opts.maxPly}`)
  console.log(`redWin=${redWin} blackWin=${blackWin} draw=${draw} elapsed=${elapsed}ms`)
}

run()
