import type { NBoard, NMove } from '../core/types';
import { N_PIECE_VALUES } from '../core/constants';

function mvvLvaScore(board: NBoard, move: NMove): number {
  if (move.captured === 0) return 0;
  const victimType = move.captured > 0 ? move.captured : -move.captured;
  const attackerPc = board[move.from];
  const attackerType = attackerPc > 0 ? attackerPc : -attackerPc;
  return N_PIECE_VALUES[victimType] * 10 - N_PIECE_VALUES[attackerType];
}

function isGoodCapture(board: NBoard, move: NMove, badCaptureMargin: number): boolean {
  if (move.captured === 0) return false;
  const victimType = move.captured > 0 ? move.captured : -move.captured;
  const attackerPc = board[move.from];
  const attackerType = attackerPc > 0 ? attackerPc : -attackerPc;
  return N_PIECE_VALUES[victimType] + badCaptureMargin >= N_PIECE_VALUES[attackerType];
}

export class MoveOrderer {
  // History heuristic: historyTable[from][to], from/to are Pos (0-89)
  private historyTable: number[][];
  private killerMoves: (NMove | null)[][];
  private counterTable: number[][];

  constructor() {
    this.historyTable = Array.from({ length: 90 }, () => new Array(90).fill(0));
    this.killerMoves = Array.from({ length: 64 }, () => [null, null]);
    this.counterTable = Array.from({ length: 90 }, () => new Array(90).fill(0));
  }

  updateHistory(move: NMove, depth: number, factor: number = 1): void {
    this.historyTable[move.from][move.to] += factor * depth * depth;
  }

  updateHistoryMalus(move: NMove, depth: number, factor: number = 1): void {
    this.historyTable[move.from][move.to] -= factor * depth;
    if (this.historyTable[move.from][move.to] < 0) {
      this.historyTable[move.from][move.to] = 0;
    }
  }

  updateKiller(move: NMove, depth: number): void {
    if (move.captured !== 0) return;
    const slot = this.killerMoves[depth];
    if (!slot) return;
    if (slot[0] && slot[0].from === move.from && slot[0].to === move.to) return;
    slot[1] = slot[0];
    slot[0] = move;
  }

  updateCounter(prevMove: NMove | null, move: NMove): void {
    if (!prevMove) return;
    this.counterTable[prevMove.to][move.to] += 2;
  }

  private isKiller(move: NMove, depth: number): boolean {
    const slot = this.killerMoves[depth];
    if (!slot) return false;
    return (
      (slot[0] !== null && slot[0].from === move.from && slot[0].to === move.to) ||
      (slot[1] !== null && slot[1].from === move.from && slot[1].to === move.to)
    );
  }

  orderMoves(
    board: NBoard,
    moves: NMove[],
    depth: number,
    ttMove: NMove | null,
    prevMove: NMove | null,
    pvMove: NMove | null = null,
    badCaptureMargin: number = 80,
  ): NMove[] {
    const scored = moves.map(move => {
      let score = 0;

      if (ttMove && move.from === ttMove.from && move.to === ttMove.to) {
        score = 1000000;
      } else if (pvMove && move.from === pvMove.from && move.to === pvMove.to) {
        score = 950000;
      } else if (move.captured !== 0) {
        const captureScore = mvvLvaScore(board, move);
        score = (isGoodCapture(board, move, badCaptureMargin) ? 100000 : 70000) + captureScore;
      } else if (this.isKiller(move, depth)) {
        score = 90000;
      } else {
        score = this.historyTable[move.from][move.to] + (prevMove ? this.counterTable[prevMove.to][move.to] * 32 : 0);
      }

      return { move, score };
    });

    scored.sort((a, b) => b.score - a.score);
    return scored.map(s => s.move);
  }

  clear(): void {
    for (let i = 0; i < 90; i++) {
      for (let j = 0; j < 90; j++) {
        this.historyTable[i][j] = 0;
        this.counterTable[i][j] = 0;
      }
    }
    this.killerMoves = Array.from({ length: 64 }, () => [null, null]);
  }
}
