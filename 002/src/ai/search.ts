import { NR } from '../core/types';
import type { NBoard, NMove } from '../core/types';
import { cloneNBoard, makeNMove, undoNMove } from '../core/board';
import { generateAllNMoves } from '../core/moveGen';
import { isInCheck, isNMoveLegal } from '../core/rules';
import { evaluate } from './evaluate';
import { TranspositionTable, TTFlag, computeHash, toggleTurnHash, updateHash } from './transTable';
import type { HashPair } from './transTable';
import { MoveOrderer } from './moveOrder';
import { N_PIECE_VALUES } from '../core/constants';

const INFINITY_SCORE = 999999;
const MATE_SCORE = 100000;
const NULL_MOVE_REDUCTION = 2;
const MAX_QUIESCENCE_DEPTH = 6;
const TIMECHECK_INTERVAL = 2048;
const ASPIRATION_INITIAL = 40;

export interface SearchOptions {
  maxDepth: number;
  timeLimit: number;
  partitionModulo?: number;
  partitionIndex?: number;
  onProgress?: (depth: number, nodes: number, score: number) => void;
}

export class ChessSearcher {
  private tt: TranspositionTable;
  private moveOrderer: MoveOrderer;
  private nodes: number = 0;
  private startTime: number = 0;
  private timeLimit: number = 0;
  private stopped: boolean = false;
  private timeUp: boolean = false;
  private repetitionStack: string[] = [];
  private repetitionCount: Map<string, number> = new Map();

  constructor() {
    this.tt = new TranspositionTable();
    this.moveOrderer = new MoveOrderer();
  }

  private checkTime(): boolean {
    if (this.timeUp || this.stopped) return true;
    if (this.nodes % TIMECHECK_INTERVAL !== 0) return this.timeUp;
    if (this.timeLimit <= 0) return false;
    if (Date.now() - this.startTime >= this.timeLimit) {
      this.timeUp = true;
    }
    return this.timeUp;
  }

  stop(): void {
    this.stopped = true;
    this.timeUp = true;
  }

  private hashKey(hash: HashPair): string {
    return `${hash.hi}:${hash.lo}`;
  }

  private pushRepetition(hash: HashPair): void {
    const key = this.hashKey(hash);
    this.repetitionStack.push(key);
    this.repetitionCount.set(key, (this.repetitionCount.get(key) ?? 0) + 1);
  }

  private popRepetition(hash: HashPair): void {
    const key = this.hashKey(hash);
    const last = this.repetitionStack.pop();
    if (!last || last !== key) return;
    const count = this.repetitionCount.get(key) ?? 0;
    if (count <= 1) this.repetitionCount.delete(key);
    else this.repetitionCount.set(key, count - 1);
  }

  private isThreefold(hash: HashPair): boolean {
    return (this.repetitionCount.get(this.hashKey(hash)) ?? 0) >= 3;
  }

  search(board: NBoard, isRed: boolean, options: SearchOptions): { move: NMove | null; score: number; nodes: number } {
    this.nodes = 0;
    this.startTime = Date.now();
    this.timeLimit = options.timeLimit;
    this.stopped = false;
    this.timeUp = false;
    this.moveOrderer.clear();
    this.tt.nextGeneration();
    this.repetitionStack = [];
    this.repetitionCount = new Map();

    let bestMove: NMove | null = null;
    let bestScore = 0;

    for (let depth = 1; depth <= options.maxDepth; depth++) {
      if (this.timeUp) break;

      let alpha = depth <= 1 ? -INFINITY_SCORE : bestScore - ASPIRATION_INITIAL;
      let beta = depth <= 1 ? INFINITY_SCORE : bestScore + ASPIRATION_INITIAL;
      let aspiration = ASPIRATION_INITIAL;
      let result: { score: number; move: NMove | null } = { score: 0, move: null };

      while (true) {
        if (this.timeUp) break;
        const workBoard = cloneNBoard(board);
        const hash = computeHash(workBoard, isRed);
        result = this.alphaBeta(workBoard, depth, alpha, beta, isRed, hash, true, null, options.partitionModulo, options.partitionIndex);
        if (this.timeUp) break;
        if (depth <= 1) break;
        if (result.score <= alpha && alpha > -INFINITY_SCORE + 1) {
          alpha = Math.max(-INFINITY_SCORE, alpha - aspiration);
          beta = Math.min(INFINITY_SCORE, beta + Math.floor(aspiration / 2));
          aspiration *= 2;
          continue;
        }
        if (result.score >= beta && beta < INFINITY_SCORE - 1) {
          beta = Math.min(INFINITY_SCORE, beta + aspiration);
          alpha = Math.max(-INFINITY_SCORE, alpha - Math.floor(aspiration / 2));
          aspiration *= 2;
          continue;
        }
        break;
      }

      if (!this.timeUp || depth === 1) {
        bestScore = result.score;
        if (result.move) bestMove = result.move;
        options.onProgress?.(depth, this.nodes, bestScore);
      }
    }

    return { move: bestMove, score: bestScore, nodes: this.nodes };
  }

  private alphaBeta(
    board: NBoard,
    depth: number,
    alpha: number,
    beta: number,
    isRed: boolean,
    hash: HashPair,
    isRoot: boolean,
    prevMove: NMove | null,
    partitionModulo?: number,
    partitionIndex?: number,
  ): { score: number; move: NMove | null } {
    this.nodes++;
    if (this.checkTime()) return { score: 0, move: null };
    this.pushRepetition(hash);
    if (!isRoot && this.isThreefold(hash)) {
      this.popRepetition(hash);
      return { score: 0, move: null };
    }

    const ttEntry = this.tt.get(hash);
    let ttMove: NMove | null = null;

    if (ttEntry && !isRoot) {
      if (ttEntry.depth >= depth) {
        if (ttEntry.flag === TTFlag.Exact) {
          this.popRepetition(hash);
          return { score: ttEntry.score, move: ttEntry.bestMove };
        }
        if (ttEntry.flag === TTFlag.LowerBound) {
          alpha = Math.max(alpha, ttEntry.score);
        }
        if (ttEntry.flag === TTFlag.UpperBound) {
          beta = Math.min(beta, ttEntry.score);
        }
        if (alpha >= beta) {
          this.popRepetition(hash);
          return { score: ttEntry.score, move: ttEntry.bestMove };
        }
      }
      ttMove = ttEntry.bestMove;
    }

    if (depth <= 0) {
      const score = this.quiescence(board, alpha, beta, isRed, 0, prevMove);
      this.popRepetition(hash);
      return { score, move: null };
    }

    const inCheck = isInCheck(board, isRed);

    // Null move pruning
    if (!isRoot && !inCheck && depth >= NULL_MOVE_REDUCTION + 1) {
      const nullResult = this.alphaBeta(
        board,
        depth - 1 - NULL_MOVE_REDUCTION,
        -beta,
        -beta + 1,
        !isRed,
        toggleTurnHash(hash),
        false,
        null,
      );
      if (-nullResult.score >= beta) {
        this.popRepetition(hash);
        return { score: beta, move: null };
      }
    }

    const pseudoMoves = generateAllNMoves(board, isRed);
    const legalMoves: NMove[] = [];
    for (const move of pseudoMoves) {
      if (isNMoveLegal(board, move, isRed)) legalMoves.push(move);
    }

    if (legalMoves.length === 0) {
      this.popRepetition(hash);
      if (inCheck) return { score: -MATE_SCORE + (100 - depth), move: null };
      return { score: 0, move: null };
    }

    let candidateMoves = legalMoves;
    if (isRoot && partitionModulo && partitionIndex !== undefined) {
      candidateMoves = legalMoves.filter((m) => ((m.from * 97 + m.to) % partitionModulo) === partitionIndex);
      if (candidateMoves.length === 0) {
        this.popRepetition(hash);
        return { score: -INFINITY_SCORE + 1, move: null };
      }
    }

    const orderedMoves = this.moveOrderer.orderMoves(board, candidateMoves, depth, ttMove, prevMove);

    let bestMove: NMove | null = null;
    let bestScore = -INFINITY_SCORE;
    let flag: TTFlag = TTFlag.UpperBound;
    let moveIndex = 0;

    for (const move of orderedMoves) {
      if (this.timeUp) break;

      const movingPc = board[move.from];
      makeNMove(board, move);
      const newHash = updateHash(hash, move, movingPc, move.captured);

      let score: number;

      if (moveIndex === 0) {
        const result = this.alphaBeta(board, depth - 1, -beta, -alpha, !isRed, newHash, false, move);
        score = -result.score;
      } else {
        let reduction = 0;
        if (moveIndex >= 4 && depth >= 3 && move.captured === 0 && !inCheck) {
          reduction = 1;
          if (moveIndex >= 8) reduction = 2;
        }

        let result = this.alphaBeta(board, depth - 1 - reduction, -alpha - 1, -alpha, !isRed, newHash, false, move);
        score = -result.score;

        if (reduction > 0 && score > alpha) {
          result = this.alphaBeta(board, depth - 1, -alpha - 1, -alpha, !isRed, newHash, false, move);
          score = -result.score;
        }

        if (score > alpha && score < beta) {
          result = this.alphaBeta(board, depth - 1, -beta, -alpha, !isRed, newHash, false, move);
          score = -result.score;
        }
      }

      undoNMove(board, move);
      moveIndex++;

      if (score > bestScore) {
        bestScore = score;
        bestMove = move;
      }

      if (score > alpha) {
        alpha = score;
        flag = TTFlag.Exact;
      }

      if (alpha >= beta) {
        flag = TTFlag.LowerBound;
        this.moveOrderer.updateKiller(move, depth);
        if (move.captured === 0) this.moveOrderer.updateHistory(move, depth);
        this.moveOrderer.updateCounter(prevMove, move);
        break;
      }
    }

    if (!this.timeUp && bestMove) {
      this.tt.set(hash, depth, bestScore, flag, bestMove);
    }

    this.popRepetition(hash);
    return { score: bestScore, move: bestMove };
  }

  private quiescence(
    board: NBoard,
    alpha: number,
    beta: number,
    isRed: boolean,
    qdepth: number,
    prevMove: NMove | null,
  ): number {
    this.nodes++;
    if (this.checkTime()) return 0;

    // Global q-search depth guard (must apply to both in-check and normal branches)
    if (qdepth >= MAX_QUIESCENCE_DEPTH) {
      return isRed ? evaluate(board) : -evaluate(board);
    }

    const inCheck = isInCheck(board, isRed);
    const pseudoMoves = generateAllNMoves(board, isRed);
    const legalMoves: NMove[] = [];
    for (const move of pseudoMoves) {
      if (isNMoveLegal(board, move, isRed)) legalMoves.push(move);
    }

    if (legalMoves.length === 0) {
      if (inCheck) return -MATE_SCORE + (20 - qdepth);
      return 0;
    }

    if (inCheck) {
      const ordered = this.moveOrderer.orderMoves(board, legalMoves, 0, null, prevMove);
      for (const move of ordered) {
        makeNMove(board, move);
        const score = -this.quiescence(board, -beta, -alpha, !isRed, qdepth + 1, move);
        undoNMove(board, move);
        if (score >= beta) return beta;
        if (score > alpha) alpha = score;
      }
      return alpha;
    }

    const standPat = isRed ? evaluate(board) : -evaluate(board);

    if (standPat >= beta) return beta;

    const DELTA_MARGIN = N_PIECE_VALUES[NR] + 100;
    if (standPat + DELTA_MARGIN < alpha) return alpha;

    if (standPat > alpha) alpha = standPat;

    const forcingMoves: NMove[] = [];
    for (const m of legalMoves) {
      if (m.captured !== 0) {
        forcingMoves.push(m);
        continue;
      }
      if (qdepth <= 1) {
        makeNMove(board, m);
        const givesCheck = isInCheck(board, !isRed);
        undoNMove(board, m);
        if (givesCheck) forcingMoves.push(m);
      }
    }

    forcingMoves.sort((a, b) => {
      const aType = a.captured > 0 ? a.captured : -a.captured;
      const bType = b.captured > 0 ? b.captured : -b.captured;
      const aScore = a.captured !== 0 ? N_PIECE_VALUES[aType] + 5000 : 0;
      const bScore = b.captured !== 0 ? N_PIECE_VALUES[bType] + 5000 : 0;
      return bScore - aScore;
    });

    for (const move of forcingMoves) {
      const captType = move.captured > 0 ? move.captured : -move.captured;
      if (move.captured !== 0 && standPat + N_PIECE_VALUES[captType] + 200 < alpha) continue;

      makeNMove(board, move);
      const score = -this.quiescence(board, -beta, -alpha, !isRed, qdepth + 1, move);
      undoNMove(board, move);

      if (score >= beta) return beta;
      if (score > alpha) alpha = score;
    }

    return alpha;
  }

  clearTT(): void {
    this.tt.clear();
  }
}
