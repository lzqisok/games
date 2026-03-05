import { create } from 'zustand'
import { applyMove, createEmptyBoard, getCell, removeLastMove } from '../core/board'
import { checkWinResult, isDraw, isForbiddenMove } from '../core/rules'
import { BLACK, EMPTY, WHITE, type Difficulty, type GameMode, type Move, type Player, type Position } from '../core/types'
import type { Board } from '../core/board'
import type { ComputeAiPayload, ReviewPayload, ReviewReport, WorkerRequest, WorkerResponse } from '../ai/types'

interface GameState {
  board: Board
  mode: GameMode
  forbiddenEnabled: boolean
  difficulty: Difficulty
  currentPlayer: Player
  humanPlayer: Player
  aiPlayer: Player
  aiThinking: boolean
  winner: Player | null
  draw: boolean
  winningLine: Position[]
  moveHistory: Move[]
  lastMove: Position | null
  message: string
  isStarted: boolean
  review: ReviewReport | null
  reviewLoading: boolean
  reviewError: string
  reviewCursor: number
  makeMove: (row: number, col: number) => void
  undo: () => void
  newGame: () => void
  resetGame: () => void
  runReviewAnalysis: () => void
  setReviewCursor: (cursor: number) => void
  clearReview: () => void
  setMode: (mode: GameMode) => void
  setForbiddenEnabled: (enabled: boolean) => void
  setDifficulty: (difficulty: Difficulty) => void
  setAiSide: (player: Player) => void
}

const workers: Array<Worker | null> = []
let requestId = 0

function getWorker(index = 0): Worker {
  if (!workers[index]) {
    workers[index] = new Worker(new URL('../ai/worker.ts', import.meta.url), { type: 'module' })
  }
  return workers[index]!
}

function requestAiMove(payload: ComputeAiPayload, workerIndex = 0): Promise<{ move: Position | null; score: number }> {
  return new Promise((resolve) => {
    const w = getWorker(workerIndex)
    const id = ++requestId

    const handleMessage = (event: MessageEvent<WorkerResponse>) => {
      if (event.data.id !== id || event.data.type !== 'best-move') return
      w.removeEventListener('message', handleMessage as EventListener)
      resolve({ move: event.data.move, score: event.data.score })
    }
    w.addEventListener('message', handleMessage as EventListener)
    w.postMessage({ id, type: 'compute', payload } satisfies WorkerRequest)
  })
}

function requestReviewAnalysis(payload: ReviewPayload, workerIndex = 0): Promise<ReviewReport | null> {
  return new Promise((resolve) => {
    const w = getWorker(workerIndex)
    const id = ++requestId
    const handleMessage = (event: MessageEvent<WorkerResponse>) => {
      if (event.data.id !== id || event.data.type !== 'review-result') return
      w.removeEventListener('message', handleMessage as EventListener)
      resolve(event.data.review)
    }
    w.addEventListener('message', handleMessage as EventListener)
    w.postMessage({ id, type: 'review', payload } satisfies WorkerRequest)
  })
}

function getParallelPartitions(difficulty: Difficulty): number {
  if (difficulty !== 'hard') return 1
  const cores = typeof navigator !== 'undefined' ? (navigator.hardwareConcurrency ?? 2) : 2
  if (cores >= 12) return 4
  if (cores >= 8) return 3
  if (cores >= 4) return 2
  return 1
}

function other(player: Player): Player {
  return player === BLACK ? WHITE : BLACK
}

function buildNextState(
  board: Board,
  moveHistory: Move[],
  currentPlayer: Player,
  forbiddenEnabled: boolean,
  message = '',
): Pick<GameState, 'board' | 'moveHistory' | 'currentPlayer' | 'winner' | 'winningLine' | 'lastMove' | 'message'> {
  const lastMove = moveHistory.length ? moveHistory[moveHistory.length - 1] : null
  if (lastMove) {
    const ended = checkWinResult(board, lastMove, lastMove.player, { forbiddenEnabled })
    if (ended) {
      return {
        board,
        moveHistory,
        currentPlayer,
        winner: ended.winner,
        winningLine: ended.line,
        lastMove,
        message: ended.reason === 'forbidden' ? '黑方触发禁手，白方胜' : `${ended.winner === BLACK ? '黑' : '白'}方胜`,
      }
    }
  }

  if (isDraw(board)) {
    return {
      board,
      moveHistory,
      currentPlayer,
      winner: null,
      winningLine: [],
      lastMove,
      message: '平局',
    }
  }

  return {
    board,
    moveHistory,
    currentPlayer,
    winner: null,
    winningLine: [],
    lastMove,
    message,
  }
}

function triggerAiTurn(set: (partial: Partial<GameState>) => void, get: () => GameState): void {
  const after = get()
  if (after.winner || after.mode !== 'ai' || after.currentPlayer !== after.aiPlayer) return

  set({ aiThinking: true, message: 'AI 思考中...' })
  const snapshotMoveCount = after.moveHistory.length
  const payload = {
    board: after.board,
    aiPlayer: after.aiPlayer,
    currentPlayer: after.currentPlayer,
    forbiddenEnabled: after.forbiddenEnabled,
    difficulty: after.difficulty,
    moveCount: snapshotMoveCount,
  } satisfies ComputeAiPayload

  const partitionCount = getParallelPartitions(after.difficulty)
  const computePromise =
    partitionCount > 1
      ? Promise.all(
          Array.from({ length: partitionCount }, (_, partitionIndex) =>
            requestAiMove({ ...payload, partitionModulo: partitionCount, partitionIndex }, partitionIndex),
          ),
        ).then((results) => {
          const valid = results.filter((r) => r.move)
          if (valid.length === 0) return { move: null as Position | null, score: -Infinity }
          return valid.reduce((best, cur) => (cur.score > best.score ? cur : best))
        })
      : requestAiMove(payload, 0)

  void computePromise.then((result) => {
    const now = get()
    if (now.winner || now.moveHistory.length !== snapshotMoveCount) {
      set({ aiThinking: false })
      return
    }
    if (!result.move) {
      set({ aiThinking: false, message: 'AI 无法找到可用落点' })
      return
    }

    const aiMove: Move = { ...result.move, player: now.currentPlayer }
    const aiBoard = applyMove(now.board, aiMove)
    const aiNext = buildNextState(aiBoard, [...now.moveHistory, aiMove], other(now.currentPlayer), now.forbiddenEnabled)
    const aiDraw = aiNext.message === '平局'
    set({
      ...aiNext,
      draw: aiDraw,
      aiThinking: false,
    })
    if (aiNext.winner || aiDraw) {
      setTimeout(() => get().runReviewAnalysis(), 0)
    }
  })
}

export const useGameStore = create<GameState>((set, get) => ({
  board: createEmptyBoard(),
  mode: 'pvp',
  forbiddenEnabled: false,
  difficulty: 'medium',
  currentPlayer: BLACK,
  humanPlayer: BLACK,
  aiPlayer: WHITE,
  aiThinking: false,
  winner: null,
  draw: false,
  winningLine: [],
  moveHistory: [],
  lastMove: null,
  message: '请点击开始游戏',
  isStarted: false,
  review: null,
  reviewLoading: false,
  reviewError: '',
  reviewCursor: 0,

  makeMove: (row, col) => {
    const state = get()
    if (state.winner || state.aiThinking) return
    if (getCell(state.board, row, col) !== EMPTY) {
      set({ message: '该位置已有棋子' })
      return
    }
    if (state.mode === 'ai' && state.currentPlayer !== state.humanPlayer) return

    if (state.forbiddenEnabled && state.currentPlayer === BLACK) {
      const tempBoard = applyMove(state.board, { row, col, player: state.currentPlayer })
      if (isForbiddenMove(tempBoard, row, col, { forbiddenEnabled: state.forbiddenEnabled })) {
        set({ message: '⚠️ 此处为禁手，不可落子！' })
        return
      }
    }

    const move: Move = { row, col, player: state.currentPlayer }
    const nextBoard = applyMove(state.board, move)
    const nextPlayer = other(state.currentPlayer)
    const moveHistory = [...state.moveHistory, move]

    const next = buildNextState(nextBoard, moveHistory, nextPlayer, state.forbiddenEnabled)
    const isDrawNow = next.message === '平局'
    set({ ...next, draw: isDrawNow })
    if (next.winner || isDrawNow) {
      setTimeout(() => get().runReviewAnalysis(), 0)
    }
    triggerAiTurn(set, get)
  },

  undo: () => {
    const state = get()
    if (state.moveHistory.length === 0 || state.aiThinking) return

    const step = state.mode === 'ai' ? Math.min(2, state.moveHistory.length) : 1
    let board = state.board
    const moveHistory = [...state.moveHistory]
    for (let i = 0; i < step; i += 1) {
      const last = moveHistory.pop()
      if (!last) break
      board = removeLastMove(board, last)
    }
    const turn = moveHistory.length % 2 === 0 ? BLACK : WHITE
    const next = buildNextState(board, moveHistory, turn, state.forbiddenEnabled, '已悔棋')
    set({ ...next, draw: false, aiThinking: false, review: null, reviewError: '', reviewCursor: 0 })
  },

  newGame: () => {
    const state = get()
    const first = BLACK
    set({
      board: createEmptyBoard(),
      currentPlayer: first,
      winner: null,
      draw: false,
      winningLine: [],
      moveHistory: [],
      lastMove: null,
      aiThinking: false,
      isStarted: true,
      message: `对局已开始，${state.humanPlayer === BLACK ? '你执黑先行' : '黑方先行'}`,
      review: null,
      reviewLoading: false,
      reviewError: '',
      reviewCursor: 0,
    })
    
    // Using timeout to ensure state update has propagated before kicking off AI search
    setTimeout(() => triggerAiTurn(set, get), 0)
  },

  resetGame: () => {
    set({
      board: createEmptyBoard(),
      currentPlayer: BLACK,
      winner: null,
      draw: false,
      winningLine: [],
      moveHistory: [],
      lastMove: null,
      aiThinking: false,
      isStarted: false,
      message: '请点击开始游戏',
      review: null,
      reviewLoading: false,
      reviewError: '',
      reviewCursor: 0,
    })
  },

  runReviewAnalysis: () => {
    const state = get()
    if (state.moveHistory.length === 0) return
    const payload: ReviewPayload = {
      moveHistory: state.moveHistory,
      forbiddenEnabled: state.forbiddenEnabled,
      difficulty: state.difficulty,
    }
    const snapshotLen = state.moveHistory.length
    set({ reviewLoading: true, reviewError: '' })
    void requestReviewAnalysis(payload, 0).then((review) => {
      const now = get()
      if (now.moveHistory.length !== snapshotLen) return
      if (!review) {
        set({ reviewLoading: false, reviewError: '复盘分析失败' })
        return
      }
      set({ review, reviewLoading: false, reviewError: '', reviewCursor: Math.max(0, review.steps.length - 1) })
    })
  },

  setReviewCursor: (cursor) => {
    const state = get()
    const max = Math.max(0, (state.review?.steps.length ?? 1) - 1)
    const next = Math.min(max, Math.max(0, cursor))
    set({ reviewCursor: next })
  },

  clearReview: () => {
    set({ review: null, reviewLoading: false, reviewError: '', reviewCursor: 0 })
  },

  setMode: (mode) => {
    const state = get()
    if (state.moveHistory.length > 0) return
    set({ mode, message: mode === 'pvp' ? '本地双人模式' : '人机模式', review: null, reviewError: '', reviewCursor: 0 })
    triggerAiTurn(set, get)
  },

  setForbiddenEnabled: (enabled) => {
    const state = get()
    if (state.moveHistory.length > 0) return
    set({ forbiddenEnabled: enabled })
  },

  setDifficulty: (difficulty) => {
    set({ difficulty })
  },

  setAiSide: (player) => {
    const state = get()
    if (state.moveHistory.length > 0) return
    set({
      humanPlayer: player,
      aiPlayer: other(player),
      message: player === BLACK ? '你执黑先行' : '你执白后手',
    })
    triggerAiTurn(set, get)
  },
}))
