import { NK, NP, NR, NC, NN } from './types';
import type { NBoard, NMove, Pos, PC } from './types';
import { BOARD_COLS, BOARD_ROWS } from './constants';
import { findKingPos, makeNMove, undoNMove } from './board';
import { generateAllNMoves } from './moveGen';

export function isSquareAttacked(board: NBoard, pos: Pos, byRed: boolean): boolean {
  const row = (pos / 9) | 0;
  const col = pos % 9;

  // 1. Rook / Cannon / King along straight lines
  const dirs: [number, number][] = [[-1,0],[1,0],[0,-1],[0,1]];
  for (const [dr, dc] of dirs) {
    let r = row + dr;
    let c = col + dc;
    let screenFound = false;

    while (r >= 0 && r < BOARD_ROWS && c >= 0 && c < BOARD_COLS) {
      const pc = board[r * 9 + c];
      if (pc !== 0) {
        if (!screenFound) {
          const isAttacker = byRed ? pc > 0 : pc < 0;
          if (isAttacker) {
            const t = pc > 0 ? pc : -pc;
            if (t === NR || t === NK) return true;
          }
          screenFound = true;
        } else {
          const isAttacker = byRed ? pc > 0 : pc < 0;
          if (isAttacker) {
            const t = pc > 0 ? pc : -pc;
            if (t === NC) return true;
          }
          break;
        }
      }
      r += dr;
      c += dc;
    }
  }

  // 2. Knight attacks (reverse check)
  const knightChecks: [number,number,number,number][] = [
    [-2,-1,-1,0],[-2,1,-1,0],[2,-1,1,0],[2,1,1,0],
    [-1,-2,0,-1],[1,-2,0,-1],[-1,2,0,1],[1,2,0,1],
  ];
  const attackerKnight: PC = byRed ? NN : -NN;
  for (const [tr,tc,lr,lc] of knightChecks) {
    const nr = row + tr;
    const nc = col + tc;
    if (nr < 0 || nr >= BOARD_ROWS || nc < 0 || nc >= BOARD_COLS) continue;
    if (board[nr * 9 + nc] !== attackerKnight) continue;
    if (board[(row + lr) * 9 + (col + lc)] === 0) return true;
  }

  // 3. Pawn attacks
  const attackerPawn: PC = byRed ? NP : -NP;
  if (byRed) {
    if (row + 1 < BOARD_ROWS && board[(row + 1) * 9 + col] === attackerPawn) return true;
    if (row <= 4) {
      if (col - 1 >= 0 && board[row * 9 + col - 1] === attackerPawn) return true;
      if (col + 1 < BOARD_COLS && board[row * 9 + col + 1] === attackerPawn) return true;
    }
  } else {
    if (row - 1 >= 0 && board[(row - 1) * 9 + col] === attackerPawn) return true;
    if (row >= 5) {
      if (col - 1 >= 0 && board[row * 9 + col - 1] === attackerPawn) return true;
      if (col + 1 < BOARD_COLS && board[row * 9 + col + 1] === attackerPawn) return true;
    }
  }

  return false;
}

export function isInCheck(board: NBoard, isRed: boolean): boolean {
  const kingPos = findKingPos(board, isRed);
  if (kingPos < 0) return true;
  return isSquareAttacked(board, kingPos, !isRed);
}

export function isNMoveLegal(board: NBoard, move: NMove, isRed: boolean): boolean {
  makeNMove(board, move);
  const legal = !isInCheck(board, isRed);
  undoNMove(board, move);
  return legal;
}

export function generateLegalNMoves(board: NBoard, isRed: boolean): NMove[] {
  const pseudo = generateAllNMoves(board, isRed);
  return pseudo.filter(m => isNMoveLegal(board, m, isRed));
}

export function isCheckmate(board: NBoard, isRed: boolean): boolean {
  if (!isInCheck(board, isRed)) return false;
  return generateLegalNMoves(board, isRed).length === 0;
}

export function isStalemate(board: NBoard, isRed: boolean): boolean {
  if (isInCheck(board, isRed)) return false;
  return generateLegalNMoves(board, isRed).length === 0;
}

export function getLegalNMovesForPos(board: NBoard, pos: Pos): NMove[] {
  const pc = board[pos];
  if (pc === 0) return [];
  const isRed = pc > 0;
  const allMoves = generateAllNMoves(board, isRed);
  const posMoves = allMoves.filter(m => m.from === pos);
  return posMoves.filter(m => isNMoveLegal(board, m, isRed));
}
