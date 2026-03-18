import type { NBoard, NMove } from '../core/types';
import { cloneNBoard, makeNMove, undoNMove } from '../core/board';
import { generateAllNMoves } from '../core/moveGen';
import { isInCheck, isNMoveLegal } from '../core/rules';
import { evaluate } from './evaluate';
import { TranspositionTable, TTFlag, computeHash, toggleTurnHash, updateHash } from './transTable';
import type { HashPair } from './transTable';
import { MoveOrderer } from './moveOrder';
import { N_PIECE_VALUES } from '../core/constants';
import {
  getSearchTuning,
  SCORE_LIMITS,
  type SearchTuning,
  type TuningProfile,
} from './tuning';

export interface SearchOptions {
  maxDepth: number;
  timeLimit: number;
  tuningProfile?: TuningProfile;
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
  private tuning: SearchTuning = getSearchTuning('medium');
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
    if (this.nodes % this.tuning.timeCheckInterval !== 0) return this.timeUp;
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

  private sameMove(a: NMove | null, b: NMove | null): boolean {
    return !!a && !!b && a.from === b.from && a.to === b.to;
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
    this.tuning = getSearchTuning(options.tuningProfile ?? 'medium');
    this.stopped = false;
    this.timeUp = false;
    this.moveOrderer.clear();
    this.tt.nextGeneration();
    this.repetitionStack = [];
    this.repetitionCount = new Map();

    let bestMove: NMove | null = null;
    let bestScore = 0;
    let pvRootMove: NMove | null = null;

    for (let depth = 1; depth <= options.maxDepth; depth++) {
      if (this.timeUp) break;

      let alpha = depth <= 1 ? -SCORE_LIMITS.infinity : bestScore - this.tuning.aspirationInitial;
      let beta = depth <= 1 ? SCORE_LIMITS.infinity : bestScore + this.tuning.aspirationInitial;
      let aspiration = this.tuning.aspirationInitial;
      let result: { score: number; move: NMove | null } = { score: 0, move: null };

      while (true) {
        if (this.timeUp) break;
        const workBoard = cloneNBoard(board);
        const hash = computeHash(workBoard, isRed);
        result = this.alphaBeta(
          workBoard,
          depth,
          alpha,
          beta,
          isRed,
          hash,
          true,
          true,
          0,
          null,
          pvRootMove,
          options.partitionModulo,
          options.partitionIndex,
        );
        if (this.timeUp) break;
        if (depth <= 1) break;
        if (result.score <= alpha && alpha > -SCORE_LIMITS.infinity + 1) {
          alpha = Math.max(-SCORE_LIMITS.infinity, alpha - aspiration);
          beta = Math.min(SCORE_LIMITS.infinity, beta + Math.max(aspiration / 2, this.tuning.aspirationInitial));
          aspiration *= this.tuning.aspirationGrowth;
          continue;
        }
        if (result.score >= beta && beta < SCORE_LIMITS.infinity - 1) {
          beta = Math.min(SCORE_LIMITS.infinity, beta + aspiration);
          alpha = Math.max(-SCORE_LIMITS.infinity, alpha - Math.max(aspiration / 2, this.tuning.aspirationInitial));
          aspiration *= this.tuning.aspirationGrowth;
          continue;
        }
        break;
      }

      if (!this.timeUp && result.move) {
        bestScore = result.score;
        bestMove = result.move;
        pvRootMove = result.move;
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
    isPvNode: boolean,
    ply: number,
    prevMove: NMove | null,
    pvMoveHint: NMove | null,
    partitionModulo?: number,
    partitionIndex?: number,
  ): { score: number; move: NMove | null } {
    this.nodes++;
    if (this.checkTime()) return { score: isRed ? evaluate(board) : -evaluate(board), move: null };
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
    if (!isRoot && !inCheck && depth >= this.tuning.nullMoveReduction + 1) {
      const nullResult = this.alphaBeta(
        board,
        depth - 1 - this.tuning.nullMoveReduction,
        -beta,
        -beta + 1,
        !isRed,
        toggleTurnHash(hash),
        false,
        false,
        ply + 1,
        null,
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
      if (inCheck) return { score: -SCORE_LIMITS.mate + (100 - depth), move: null };
      return { score: 0, move: null };
    }

    let candidateMoves = legalMoves;
    if (isRoot && partitionModulo && partitionIndex !== undefined) {
      candidateMoves = legalMoves.filter((m) => ((m.from * 97 + m.to) % partitionModulo) === partitionIndex);
      if (candidateMoves.length === 0) {
        this.popRepetition(hash);
        return { score: -SCORE_LIMITS.infinity + 1, move: null };
      }
    }

    const orderedMoves = this.moveOrderer.orderMoves(
      board,
      candidateMoves,
      depth,
      ttMove,
      prevMove,
      pvMoveHint,
      this.tuning.badCaptureMargin,
    );

    let bestMove: NMove | null = null;
    let bestScore = -SCORE_LIMITS.infinity;
    let flag: TTFlag = TTFlag.UpperBound;
    let moveIndex = 0;
    const quietMovesTried: NMove[] = [];

    for (const move of orderedMoves) {
      if (this.timeUp) break;

      const movingPc = board[move.from];
      const isCapture = move.captured !== 0;
      if (!isCapture) quietMovesTried.push(move);
      makeNMove(board, move);
      const newHash = updateHash(hash, move, movingPc, move.captured);

      let score: number;

      if (moveIndex === 0) {
        const result = this.alphaBeta(
          board,
          depth - 1,
          -beta,
          -alpha,
          !isRed,
          newHash,
          false,
          isPvNode,
          ply + 1,
          move,
          null,
        );
        score = -result.score;
      } else {
        let reduction = 0;
        const canReduce =
          !isPvNode &&
          !inCheck &&
          !isCapture &&
          depth >= 3 &&
          moveIndex >= 3 &&
          !this.sameMove(ttMove, move);
        if (canReduce) {
          reduction = this.tuning.getLmrReduction(depth, moveIndex);
        }

        let result = this.alphaBeta(
          board,
          depth - 1 - reduction,
          -alpha - 1,
          -alpha,
          !isRed,
          newHash,
          false,
          false,
          ply + 1,
          move,
          null,
        );
        score = -result.score;

        if (reduction > 0 && score > alpha) {
          result = this.alphaBeta(
            board,
            depth - 1,
            -alpha - 1,
            -alpha,
            !isRed,
            newHash,
            false,
            false,
            ply + 1,
            move,
            null,
          );
          score = -result.score;
        }

        if (score > alpha && score < beta) {
          result = this.alphaBeta(
            board,
            depth - 1,
            -beta,
            -alpha,
            !isRed,
            newHash,
            false,
            isPvNode,
            ply + 1,
            move,
            null,
          );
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
        this.moveOrderer.updateKiller(move, ply);
        if (!isCapture) {
          this.moveOrderer.updateHistory(move, depth, this.tuning.historyBonusFactor);
          for (const quiet of quietMovesTried) {
            if (quiet.from === move.from && quiet.to === move.to) continue;
            this.moveOrderer.updateHistoryMalus(quiet, depth, this.tuning.historyMalusFactor);
          }
        }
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
    if (this.checkTime()) return isRed ? evaluate(board) : -evaluate(board);

    // Global q-search depth guard (must apply to both in-check and normal branches)
    if (qdepth >= this.tuning.maxQuiescenceDepth) {
      return isRed ? evaluate(board) : -evaluate(board);
    }

    const inCheck = isInCheck(board, isRed);
    const pseudoMoves = generateAllNMoves(board, isRed);
    const legalMoves: NMove[] = [];
    for (const move of pseudoMoves) {
      if (isNMoveLegal(board, move, isRed)) legalMoves.push(move);
    }

    if (legalMoves.length === 0) {
      if (inCheck) return -SCORE_LIMITS.mate + (20 - qdepth);
      return 0;
    }

    if (inCheck) {
      const ordered = this.moveOrderer.orderMoves(board, legalMoves, 0, null, prevMove, null, this.tuning.badCaptureMargin);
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

    if (standPat + this.tuning.deltaMargin < alpha) return alpha;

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
