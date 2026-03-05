import { ChessSearcher } from '../src/ai/search'
import { cloneNBoard, createNBoard, makeNMove } from '../src/core/board'
import { toPos } from '../src/core/types'
import type { NBoard, NMove } from '../src/core/types'

interface CaseDef {
  name: string
  isRedTurn: boolean
  moves: Array<[number, number, number, number]>
}

interface BenchOptions {
  maxDepth: number
  repeats: number
}

function applyLine(board: NBoard, moves: Array<[number, number, number, number]>): void {
  for (const [fr, fc, tr, tc] of moves) {
    const from = toPos(fr, fc)
    const to = toPos(tr, tc)
    const mv: NMove = { from, to, captured: board[to] }
    makeNMove(board, mv)
  }
}

const cases: CaseDef[] = [
  {
    name: '开局中炮对屏风马',
    isRedTurn: false,
    moves: [
      [7, 1, 7, 4], // 炮二平五
      [0, 1, 2, 2], // 马8进7
      [9, 1, 7, 2], // 马二进三
      [0, 7, 2, 6], // 马2进3
    ],
  },
  {
    name: '中局车马炮纠缠',
    isRedTurn: true,
    moves: [
      [7, 1, 7, 4],
      [0, 1, 2, 2],
      [9, 1, 7, 2],
      [0, 7, 2, 6],
      [6, 4, 5, 4],
      [3, 4, 4, 4],
      [7, 7, 7, 4],
      [2, 1, 2, 4],
    ],
  },
  {
    name: '残局少子对攻',
    isRedTurn: false,
    moves: [
      [7, 1, 7, 4],
      [0, 1, 2, 2],
      [9, 1, 7, 2],
      [0, 7, 2, 6],
      [9, 0, 8, 0],
      [0, 0, 1, 0],
      [9, 8, 8, 8],
      [0, 8, 1, 8],
      [6, 0, 5, 0],
      [3, 0, 4, 0],
    ],
  },
]

function median(values: number[]): number {
  if (values.length === 0) return 0
  const arr = [...values].sort((a, b) => a - b)
  const mid = Math.floor(arr.length / 2)
  return arr.length % 2 === 0 ? Math.floor((arr[mid - 1] + arr[mid]) / 2) : arr[mid]
}

function runBenchmark(timeLimit: number, opts: BenchOptions): void {
  console.log(`\n=== benchmark timeLimit=${timeLimit}ms depth<=${opts.maxDepth} repeats=${opts.repeats} ===`)
  for (const item of cases) {
    const elapsedList: number[] = []
    const nodesList: number[] = []
    let lastBest: string = 'none'
    let lastScore = 0
    for (let i = 0; i < opts.repeats; i++) {
      const board = createNBoard()
      applyLine(board, item.moves)
      const searcher = new ChessSearcher()
      const t0 = Date.now()
      const res = searcher.search(cloneNBoard(board), item.isRedTurn, { maxDepth: opts.maxDepth, timeLimit })
      const elapsed = Date.now() - t0
      elapsedList.push(elapsed)
      nodesList.push(res.nodes)
      lastBest = res.move ? `${res.move.from}->${res.move.to}` : 'none'
      lastScore = res.score
    }
    const elapsed = median(elapsedList)
    const nodes = median(nodesList)
    const nps = elapsed > 0 ? Math.floor((nodes * 1000) / elapsed) : nodes
    console.log(
      `${item.name} | medianElapsed=${elapsed}ms medianNodes=${nodes} nps=${nps} score=${lastScore} best=${lastBest}`,
    )
  }
}

const repeats = Number(process.argv[2] ?? 3)
const maxDepth = Number(process.argv[3] ?? 9)
runBenchmark(3000, { repeats: Math.max(1, repeats), maxDepth: Math.max(2, maxDepth) })
runBenchmark(8000, { repeats: Math.max(1, repeats), maxDepth: Math.max(2, maxDepth) })
