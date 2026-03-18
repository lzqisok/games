import { create } from 'zustand';
import { Color, GameStatus, toPos, posRow, posCol } from '../core/types';
import type { Board, Move, Position, NBoard, NMove, WorkerMessage, WorkerResponse } from '../core/types';
import { createNBoard, cloneNBoard, makeNMove } from '../core/board';
import { generateLegalNMoves, getLegalNMovesForPos, isInCheck } from '../core/rules';
import { nBoardToBoard, nMoveToMove } from '../core/convert';
import { PIECE_NAMES, INITIAL_BOARD } from '../core/constants';

type Difficulty = 'easy' | 'medium' | 'hard';
type GameMode = 'pvp' | 'ai' | 'aivai';

export interface GameStore {
  board: Board;
  nboard: NBoard;
  mode: GameMode;
  isStarted: boolean;
  timerEnabled: boolean;
  timerPolicy: 'both' | 'humanOnly';
  totalTimeSec: number;
  redTimeLeftSec: number;
  blackTimeLeftSec: number;
  currentPlayer: Color;
  moveHistory: { move: Move; notation: string }[];
  status: GameStatus;
  selectedPosition: Position | null;
  legalMoves: Position[];
  lastMove: Move | null;
  humanColor: Color;
  aiColor: Color;
  aiThinking: boolean;
  aiDepth: number;
  aiTimeLimit: number;
  difficulty: Difficulty;
  redAiDifficulty: Difficulty;
  blackAiDifficulty: Difficulty;
  thinkingInfo: { depth: number; nodes: number; score: number } | null;

  selectPosition: (pos: Position) => void;
  startGame: () => void;
  resetGame: () => void;
  newGame: (humanColor?: Color) => void;
  undoMove: () => void;
  setMode: (mode: GameMode) => void;
  setAiSide: (color: Color) => void;
  setDifficulty: (d: Difficulty) => void;
  setRedAiDifficulty: (d: Difficulty) => void;
  setBlackAiDifficulty: (d: Difficulty) => void;
  setTimerEnabled: (enabled: boolean) => void;
  setTotalTimeSec: (sec: number) => void;
  setTimerPolicy: (policy: 'both' | 'humanOnly') => void;
  triggerAI: () => void;
}

let aiWorkers: Worker[] = [];
let nextAiRequestId = 0;
let activeAiRequestId = 0;
let turnTimer: number | null = null;

function getWorkerPool(count: number): Worker[] {
  while (aiWorkers.length < count) {
    aiWorkers.push(new Worker(new URL('../ai/worker.ts', import.meta.url), { type: 'module' }));
  }
  return aiWorkers.slice(0, count);
}

function getWorkerCountForSearch(): number {
  const cores = typeof navigator !== 'undefined' ? (navigator.hardwareConcurrency ?? 4) : 4;
  if (cores >= 12) return 4;
  if (cores >= 8) return 3;
  if (cores >= 4) return 2;
  return 1;
}

function stopAllWorkers(): void {
  activeAiRequestId = 0;
  for (const w of aiWorkers) {
    const msg: WorkerMessage = { type: 'stop' };
    w.postMessage(msg);
  }
}

function stopTurnTimer(): void {
  if (turnTimer !== null) {
    clearInterval(turnTimer);
    turnTimer = null;
  }
}

function getMoveNotation(board: Board, move: Move): string {
  const piece = board[move.from.row]?.[move.from.col];
  if (!piece) return '';

  const name = PIECE_NAMES[piece.color][piece.type];
  const fromCol = piece.color === Color.Red ? 9 - move.from.col : move.from.col + 1;
  const toCol = piece.color === Color.Red ? 9 - move.to.col : move.to.col + 1;

  const numCharsRed = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
  const numChars = piece.color === Color.Red ? numCharsRed : ['', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

  let action: string;
  let targetStr: string;

  if (move.from.row === move.to.row) {
    action = '平';
    targetStr = numChars[toCol];
  } else {
    const forward = piece.color === Color.Red ? move.from.row > move.to.row : move.from.row < move.to.row;
    action = forward ? '进' : '退';

    if (move.from.col === move.to.col) {
      const distance = Math.abs(move.to.row - move.from.row);
      targetStr = numChars[distance];
    } else {
      targetStr = numChars[toCol];
    }
  }

  return `${name}${numChars[fromCol]}${action}${targetStr}`;
}

const DIFFICULTY_CONFIG: Record<Difficulty, { depth: number; timeLimit: number }> = {
  easy: { depth: 3, timeLimit: 1800 },
  medium: { depth: 6, timeLimit: 5000 },
  hard: { depth: 10, timeLimit: 25000 },
};

function createInitialUIBoard(): Board {
  return INITIAL_BOARD.map(row => row.map(cell => (cell ? { ...cell } : null)));
}

function oppositeColor(color: Color): Color {
  return color === Color.Red ? Color.Black : Color.Red;
}

function isAiTurn(state: Pick<GameStore, 'mode' | 'currentPlayer' | 'aiColor'>): boolean {
  if (state.mode === 'aivai') return true;
  if (state.mode === 'ai') return state.currentPlayer === state.aiColor;
  return false;
}

function getCurrentTurnDifficulty(state: Pick<GameStore, 'mode' | 'currentPlayer' | 'aiColor' | 'difficulty' | 'redAiDifficulty' | 'blackAiDifficulty'>): Difficulty {
  if (state.mode === 'aivai') {
    return state.currentPlayer === Color.Red ? state.redAiDifficulty : state.blackAiDifficulty;
  }
  return state.difficulty;
}

function getAdaptiveSearchConfig(state: Pick<GameStore, 'aiDepth' | 'aiTimeLimit' | 'moveHistory' | 'nboard' | 'currentPlayer' | 'timerEnabled' | 'mode' | 'aiColor' | 'redTimeLeftSec' | 'blackTimeLeftSec' | 'timerPolicy'>): {
  depth: number;
  timeLimit: number;
} {
  let depth = state.aiDepth;
  let timeLimit = state.aiTimeLimit;

  if (state.moveHistory.length <= 8) {
    depth -= 1;
    timeLimit = Math.floor(timeLimit * 0.85);
  } else if (state.moveHistory.length >= 24) {
    depth += 1;
    timeLimit = Math.floor(timeLimit * 1.2);
  }

  const legalCount = generateLegalNMoves(state.nboard, state.currentPlayer === Color.Red).length;
  if (legalCount <= 16) {
    depth += 1;
    timeLimit = Math.floor(timeLimit * 1.18);
  } else if (legalCount >= 48) {
    depth -= 1;
    timeLimit = Math.floor(timeLimit * 0.82);
  }

  const isRedTurn = state.currentPlayer === Color.Red;
  if (isInCheck(state.nboard, isRedTurn)) {
    depth += 1;
    timeLimit = Math.floor(timeLimit * 1.15);
  }

  if (state.timerEnabled && state.mode !== 'pvp') {
    const aiTimeLeft = state.currentPlayer === Color.Red ? state.redTimeLeftSec : state.blackTimeLeftSec;
    const expectedMovesLeft = Math.max(8, 40 - Math.floor(state.moveHistory.length / 2));
    const targetPerMove = Math.floor((aiTimeLeft * 1000) / expectedMovesLeft);
    if (state.mode === 'ai' && state.timerPolicy === 'humanOnly') {
      timeLimit = Math.max(timeLimit, Math.floor(state.aiTimeLimit * 0.9));
    } else {
      timeLimit = Math.min(timeLimit, Math.max(1200, targetPerMove));
      if (aiTimeLeft < 60) {
        depth -= 1;
        timeLimit = Math.floor(timeLimit * 0.7);
      }
    }
  }

  return {
    depth: Math.min(12, Math.max(2, depth)),
    timeLimit: Math.min(30000, Math.max(1200, timeLimit)),
  };
}

function resolveNoLegalMovesForCurrentTurn(nboard: NBoard, currentPlayer: Color): GameStatus {
  const isRedTurn = currentPlayer === Color.Red;
  const legalMoves = generateLegalNMoves(nboard, isRedTurn);
  if (legalMoves.length > 0) return GameStatus.Playing;
  return isInCheck(nboard, isRedTurn)
    ? (isRedTurn ? GameStatus.BlackWin : GameStatus.RedWin)
    : GameStatus.Draw;
}

function startTurnTimer(set: (partial: Partial<GameStore>) => void, get: () => GameStore): void {
  stopTurnTimer();
  const state = get();
  if (!state.timerEnabled || !state.isStarted || state.status !== GameStatus.Playing) return;

  turnTimer = window.setInterval(() => {
    const current = get();
    if (!current.timerEnabled || !current.isStarted || current.status !== GameStatus.Playing) {
      stopTurnTimer();
      return;
    }

    const shouldCountThisTurn = !(
      current.mode === 'ai' &&
      current.timerPolicy === 'humanOnly' &&
      current.currentPlayer === current.aiColor
    );
    if (!shouldCountThisTurn) return;

    const isRedTurn = current.currentPlayer === Color.Red;
    const currentTime = isRedTurn ? current.redTimeLeftSec : current.blackTimeLeftSec;
    const next = currentTime - 1;
    if (next <= 0) {
      stopTurnTimer();
      stopAllWorkers();
      set({
        redTimeLeftSec: isRedTurn ? 0 : current.redTimeLeftSec,
        blackTimeLeftSec: isRedTurn ? current.blackTimeLeftSec : 0,
        status: current.currentPlayer === Color.Red ? GameStatus.BlackWin : GameStatus.RedWin,
        aiThinking: false,
        thinkingInfo: null,
        selectedPosition: null,
        legalMoves: [],
      });
      return;
    }
    if (isRedTurn) {
      set({ redTimeLeftSec: next });
    } else {
      set({ blackTimeLeftSec: next });
    }
  }, 1000);
}

export const useGameStore = create<GameStore>((set, get) => ({
  board: createInitialUIBoard(),
  nboard: createNBoard(),
  mode: 'pvp',
  isStarted: false,
  timerEnabled: false,
  timerPolicy: 'both',
  totalTimeSec: 600,
  redTimeLeftSec: 600,
  blackTimeLeftSec: 600,
  currentPlayer: Color.Red,
  moveHistory: [],
  status: GameStatus.Playing,
  selectedPosition: null,
  legalMoves: [],
  lastMove: null,
  humanColor: Color.Red,
  aiColor: Color.Black,
  aiThinking: false,
  aiDepth: 6,
  aiTimeLimit: 5000,
  difficulty: 'medium',
  redAiDifficulty: 'medium',
  blackAiDifficulty: 'medium',
  thinkingInfo: null,

  selectPosition: (pos: Position) => {
    const state = get();
    if (!state.isStarted) return;
    if (state.status !== GameStatus.Playing) return;
    if (state.aiThinking) return;
    if (state.mode === 'aivai') return;
    if (state.mode === 'ai' && state.currentPlayer !== state.humanColor) return;

    const piece = state.board[pos.row]?.[pos.col];
    const npos = toPos(pos.row, pos.col);
    const controllableColor = state.mode === 'pvp' ? state.currentPlayer : state.humanColor;

    if (state.selectedPosition) {
      if (state.selectedPosition.row === pos.row && state.selectedPosition.col === pos.col) {
        set({ selectedPosition: null, legalMoves: [] });
        return;
      }

      const isLegal = state.legalMoves.some(p => p.row === pos.row && p.col === pos.col);
      if (isLegal) {
        const selPos = toPos(state.selectedPosition.row, state.selectedPosition.col);
        const nmove: NMove = { from: selPos, to: npos, captured: state.nboard[npos] };
        const uiMove = nMoveToMove(nmove);

        const newNBoard = cloneNBoard(state.nboard);
        const notation = getMoveNotation(state.board, uiMove);
        makeNMove(newNBoard, nmove);
        const newBoard = nBoardToBoard(newNBoard);

        const isRedCurrent = state.currentPlayer === Color.Red;
        const nextIsRed = !isRedCurrent;
        const nextPlayer = nextIsRed ? Color.Red : Color.Black;
        const newStatus = resolveNoLegalMovesForCurrentTurn(newNBoard, nextPlayer);

        set({
          board: newBoard,
          nboard: newNBoard,
          currentPlayer: nextPlayer,
          moveHistory: [...state.moveHistory, { move: uiMove, notation }],
          status: newStatus,
          selectedPosition: null,
          legalMoves: [],
          lastMove: uiMove,
        });

        if (newStatus === GameStatus.Playing) {
          startTurnTimer(set, get);
        } else {
          stopTurnTimer();
        }

        const shouldTriggerAi = state.mode === 'ai' && nextPlayer === state.aiColor;
        if (newStatus === GameStatus.Playing && shouldTriggerAi) {
          setTimeout(() => get().triggerAI(), 100);
        }
        return;
      }

      if (piece && piece.color === controllableColor) {
        const legalNMoves = getLegalNMovesForPos(state.nboard, npos);
        set({
          selectedPosition: pos,
          legalMoves: legalNMoves.map(m => ({ row: posRow(m.to), col: posCol(m.to) })),
        });
        return;
      }

      set({ selectedPosition: null, legalMoves: [] });
      return;
    }

    if (piece && piece.color === controllableColor) {
      const legalNMoves = getLegalNMovesForPos(state.nboard, npos);
      set({
        selectedPosition: pos,
        legalMoves: legalNMoves.map(m => ({ row: posRow(m.to), col: posCol(m.to) })),
      });
    }
  },

  startGame: () => {
    const state = get();
    get().newGame(state.humanColor);
  },

  resetGame: () => {
    const state = get();
    const nboard = createNBoard();
    const status = resolveNoLegalMovesForCurrentTurn(nboard, Color.Red);
    stopAllWorkers();
    set({
      board: createInitialUIBoard(),
      nboard,
      currentPlayer: Color.Red,
      moveHistory: [],
      status,
      selectedPosition: null,
      legalMoves: [],
      lastMove: null,
      humanColor: state.mode === 'ai' ? state.humanColor : Color.Red,
      aiColor: state.mode === 'ai' ? oppositeColor(state.humanColor) : Color.Black,
      aiThinking: false,
      thinkingInfo: null,
      isStarted: false,
      redTimeLeftSec: state.totalTimeSec,
      blackTimeLeftSec: state.totalTimeSec,
    });
    stopTurnTimer();
  },

  newGame: (humanColor?: Color) => {
    const state = get();
    const color = humanColor ?? state.humanColor;
    const nboard = createNBoard();
    const status = resolveNoLegalMovesForCurrentTurn(nboard, Color.Red);
    stopAllWorkers();
    set({
      board: createInitialUIBoard(),
      nboard,
      currentPlayer: Color.Red,
      moveHistory: [],
      status,
      selectedPosition: null,
      legalMoves: [],
      lastMove: null,
      humanColor: state.mode === 'ai' ? color : Color.Red,
      aiColor: state.mode === 'ai' ? oppositeColor(color) : Color.Black,
      aiThinking: false,
      thinkingInfo: null,
      isStarted: true,
      redTimeLeftSec: state.totalTimeSec,
      blackTimeLeftSec: state.totalTimeSec,
    });

    if (status === GameStatus.Playing) {
      startTurnTimer(set, get);
    } else {
      stopTurnTimer();
    }

    const shouldTriggerAi = state.mode === 'aivai' || (state.mode === 'ai' && color === Color.Black);
    if (status === GameStatus.Playing && shouldTriggerAi) {
      setTimeout(() => get().triggerAI(), 300);
    }
  },

  undoMove: () => {
    const state = get();
    if (!state.isStarted) return;
    if (state.mode === 'ai' && state.moveHistory.length < 2) return;
    if (state.mode === 'pvp' && state.moveHistory.length < 1) return;
    if (state.aiThinking) return;
    stopAllWorkers();

    const rollbackSteps = state.mode === 'ai' ? 2 : 1;
    const newHistory = state.moveHistory.slice(0, -rollbackSteps);

    const nboard = createNBoard();
    for (const entry of newHistory) {
      const fromPos = toPos(entry.move.from.row, entry.move.from.col);
      const toPos2 = toPos(entry.move.to.row, entry.move.to.col);
      const nmove: NMove = { from: fromPos, to: toPos2, captured: nboard[toPos2] };
      makeNMove(nboard, nmove);
    }

    set({
      board: nBoardToBoard(nboard),
      nboard,
      currentPlayer: newHistory.length % 2 === 0 ? Color.Red : Color.Black,
      moveHistory: newHistory,
      status: resolveNoLegalMovesForCurrentTurn(nboard, newHistory.length % 2 === 0 ? Color.Red : Color.Black),
      selectedPosition: null,
      legalMoves: [],
      lastMove: newHistory.length > 0 ? newHistory[newHistory.length - 1].move : null,
      aiThinking: false,
      thinkingInfo: null,
    });

    const afterUndo = get();
    if (afterUndo.status === GameStatus.Playing) {
      startTurnTimer(set, get);
    } else {
      stopTurnTimer();
    }

    const next = get();
    if (isAiTurn(next)) {
      setTimeout(() => get().triggerAI(), 100);
    }
  },

  setMode: (mode: GameMode) => {
    const state = get();
    if (state.aiThinking) return;
    if (state.isStarted) return;
    if (mode === state.mode) return;

    set({
      mode,
      humanColor: mode === 'ai' ? state.humanColor : Color.Red,
      aiColor: mode === 'ai' ? oppositeColor(state.humanColor) : Color.Black,
      timerPolicy: mode === 'aivai' ? 'both' : state.timerPolicy,
      thinkingInfo: null,
      aiThinking: false,
    });
    setTimeout(() => get().resetGame(), 0);
  },

  setAiSide: (color: Color) => {
    const state = get();
    if (state.aiThinking) return;
    if (state.isStarted) return;
    if (state.mode === 'ai' && state.humanColor === color && state.moveHistory.length === 0) return;
    set({
      mode: 'ai',
      humanColor: color,
      aiColor: oppositeColor(color),
      thinkingInfo: null,
      aiThinking: false,
    });
    setTimeout(() => get().resetGame(), 0);
  },

  setDifficulty: (d: Difficulty) => {
    const state = get();
    if (state.isStarted) return;
    const config = DIFFICULTY_CONFIG[d];
    set({
      difficulty: d,
      aiDepth: config.depth,
      aiTimeLimit: config.timeLimit,
    });
  },

  setRedAiDifficulty: (d: Difficulty) => {
    const state = get();
    if (state.isStarted) return;
    set({ redAiDifficulty: d });
  },

  setBlackAiDifficulty: (d: Difficulty) => {
    const state = get();
    if (state.isStarted) return;
    set({ blackAiDifficulty: d });
  },

  setTimerEnabled: (enabled: boolean) => {
    const state = get();
    if (state.isStarted) return;
    set({
      timerEnabled: enabled,
      redTimeLeftSec: state.totalTimeSec,
      blackTimeLeftSec: state.totalTimeSec,
    });
    if (!enabled) stopTurnTimer();
  },

  setTotalTimeSec: (sec: number) => {
    const state = get();
    if (state.isStarted) return;
    const clamped = Math.max(60, Math.min(3600, Math.floor(sec)));
    set({
      totalTimeSec: clamped,
      redTimeLeftSec: clamped,
      blackTimeLeftSec: clamped,
    });
  },

  setTimerPolicy: (policy: 'both' | 'humanOnly') => {
    const state = get();
    if (state.isStarted) return;
    set({ timerPolicy: state.mode === 'aivai' ? 'both' : policy });
  },

  triggerAI: () => {
    const state = get();
    if (!state.isStarted) return;
    if (state.status !== GameStatus.Playing) return;
    if (!isAiTurn(state)) return;

    const terminal = resolveNoLegalMovesForCurrentTurn(state.nboard, state.currentPlayer);
    if (terminal !== GameStatus.Playing) {
      set({ status: terminal, aiThinking: false, thinkingInfo: null });
      stopTurnTimer();
      return;
    }

    stopAllWorkers();
    set({ aiThinking: true, thinkingInfo: null });
    const requestId = ++nextAiRequestId;
    activeAiRequestId = requestId;

    function applyMoveForCurrentState(currentState: GameStore, move: NMove): void {
      const nm: NMove = { ...move, captured: currentState.nboard[move.to] };
      const newNBoard = cloneNBoard(currentState.nboard);
      const uiMove = nMoveToMove(nm);
      const notation = getMoveNotation(currentState.board, uiMove);
      makeNMove(newNBoard, nm);
      const newBoard = nBoardToBoard(newNBoard);
      const nextPlayer = currentState.currentPlayer === Color.Red ? Color.Black : Color.Red;
      const newStatus = resolveNoLegalMovesForCurrentTurn(newNBoard, nextPlayer);

      set({
        board: newBoard,
        nboard: newNBoard,
        currentPlayer: nextPlayer,
        moveHistory: [...currentState.moveHistory, { move: uiMove, notation }],
        status: newStatus,
        selectedPosition: null,
        legalMoves: [],
        lastMove: uiMove,
        aiThinking: false,
        thinkingInfo: null,
      });

      if (newStatus === GameStatus.Playing) {
        startTurnTimer(set, get);
        const nextState = get();
        if (isAiTurn(nextState)) {
          setTimeout(() => get().triggerAI(), 100);
        }
      } else {
        stopTurnTimer();
      }
    }

    const turnDifficulty = getCurrentTurnDifficulty(state);
    const turnConfig = DIFFICULTY_CONFIG[turnDifficulty];
    const searchCfg = getAdaptiveSearchConfig({
      ...state,
      aiDepth: turnConfig.depth,
      aiTimeLimit: turnConfig.timeLimit,
    });
    const parallelBudget = turnDifficulty === 'hard' ? getWorkerCountForSearch() : turnDifficulty === 'medium' ? 2 : 1;
    const workerCount = Math.min(parallelBudget, Math.max(1, generateLegalNMoves(state.nboard, state.currentPlayer === Color.Red).length));
    const workers = getWorkerPool(workerCount);
    const progressByWorker = new Array(workerCount).fill(0).map(() => ({ depth: 0, nodes: 0, score: 0 }));
    let finished = 0;
    let best: { move: NMove | null; score: number } = { move: null, score: -Number.MAX_SAFE_INTEGER };

    workers.forEach((worker, idx) => {
      worker.onmessage = (e: MessageEvent<WorkerResponse>) => {
        const resp = e.data;
        if (resp.requestId !== requestId || activeAiRequestId !== requestId) return;

        if (resp.type === 'thinking') {
          progressByWorker[idx] = {
            depth: resp.depth ?? 0,
            nodes: resp.nodes ?? 0,
            score: resp.score ?? 0,
          };
          const depth = Math.max(...progressByWorker.map(p => p.depth));
          const nodes = progressByWorker.reduce((sum, p) => sum + p.nodes, 0);
          const score = progressByWorker.reduce((s, p) => (p.depth >= depth ? p.score : s), 0);
          set({ thinkingInfo: { depth, nodes, score } });
          return;
        }

        if (resp.type === 'bestMove') {
          finished += 1;
          if (resp.move && (resp.score ?? -Number.MAX_SAFE_INTEGER) > best.score) {
            best = { move: resp.move, score: resp.score ?? 0 };
          }
        } else if (resp.type === 'error') {
          finished += 1;
        }

        if (finished < workerCount) return;
        if (activeAiRequestId !== requestId) return;
        activeAiRequestId = 0;

        const currentState = get();
        if (!isAiTurn(currentState)) {
          set({ aiThinking: false, thinkingInfo: null });
          return;
        }

        if (best.move) {
          applyMoveForCurrentState(currentState, best.move);
          return;
        }

        const terminalNow = resolveNoLegalMovesForCurrentTurn(currentState.nboard, currentState.currentPlayer);
        if (terminalNow !== GameStatus.Playing) {
          set({ status: terminalNow, aiThinking: false, thinkingInfo: null });
          stopTurnTimer();
          return;
        }

        const legalMoves = generateLegalNMoves(currentState.nboard, currentState.currentPlayer === Color.Red);
        if (legalMoves.length > 0) {
          applyMoveForCurrentState(currentState, legalMoves[0]);
          return;
        }

        set({ aiThinking: false, thinkingInfo: null });
      };

      const boardCopy = new Int8Array(state.nboard);
      const msg: WorkerMessage = {
        type: 'search',
        requestId,
        boardBuf: boardCopy.buffer,
        color: state.currentPlayer === Color.Red ? 1 : -1,
        tuningProfile: turnDifficulty,
        depth: searchCfg.depth,
        timeLimit: searchCfg.timeLimit,
        partitionModulo: workerCount,
        partitionIndex: idx,
      };
      worker.postMessage(msg);
    });
  },
}));
