import { NK } from './types';
import type { NBoard, NMove, Pos, PC } from './types';
import { BOARD_COLS, BOARD_ROWS, N_INITIAL_BOARD } from './constants';

export function createNBoard(): NBoard {
  return new Int8Array(N_INITIAL_BOARD);
}

export function cloneNBoard(board: NBoard): NBoard {
  return new Int8Array(board);
}

export function makeNMove(board: NBoard, move: NMove): void {
  board[move.to] = board[move.from];
  board[move.from] = 0;
}

export function undoNMove(board: NBoard, move: NMove): void {
  board[move.from] = board[move.to];
  board[move.to] = move.captured;
}

export function findKingPos(board: NBoard, isRed: boolean): Pos {
  const rowStart = isRed ? 7 : 0;
  const rowEnd = isRed ? 9 : 2;
  const target: PC = isRed ? NK : -NK;
  for (let row = rowStart; row <= rowEnd; row++) {
    for (let col = 3; col <= 5; col++) {
      if (board[row * 9 + col] === target) return row * 9 + col;
    }
  }
  return -1;
}

export function isInBoundsRC(row: number, col: number): boolean {
  return row >= 0 && row < BOARD_ROWS && col >= 0 && col < BOARD_COLS;
}

export function isInPalaceRC(row: number, col: number, isRed: boolean): boolean {
  if (col < 3 || col > 5) return false;
  return isRed ? (row >= 7 && row <= 9) : (row >= 0 && row <= 2);
}

export function isOnOwnSideRow(row: number, isRed: boolean): boolean {
  return isRed ? row >= 5 : row <= 4;
}

export function hasCrossedRiverRow(row: number, isRed: boolean): boolean {
  return isRed ? row <= 4 : row >= 5;
}
