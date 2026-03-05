import { NK } from './types';
import type { NBoard, NMove, Pos, PC } from './types';
import { BOARD_COLS, BOARD_ROWS } from './constants';
import { isInBoundsRC, isInPalaceRC, isOnOwnSideRow, hasCrossedRiverRow } from './board';

function canMoveTo(board: NBoard, pos: Pos, isRed: boolean): boolean {
  const pc = board[pos];
  if (pc === 0) return true;
  return isRed ? pc < 0 : pc > 0;
}

function addMove(moves: NMove[], from: Pos, to: Pos, board: NBoard): void {
  moves.push({ from, to, captured: board[to] });
}

function genKingMoves(board: NBoard, pos: Pos, isRed: boolean, moves: NMove[]): void {
  const row = (pos / 9) | 0;
  const col = pos % 9;
  const dirs = [[-1,0],[1,0],[0,-1],[0,1]];

  for (const [dr, dc] of dirs) {
    const nr = row + dr;
    const nc = col + dc;
    if (isInPalaceRC(nr, nc, isRed)) {
      const to = nr * 9 + nc;
      if (canMoveTo(board, to, isRed)) addMove(moves, pos, to, board);
    }
  }

  // Flying general: check if can "capture" opponent king on same column
  const opKing: PC = isRed ? -NK : NK;
  const step = isRed ? -1 : 1;

  for (let r = row + step; isRed ? r >= 0 : r <= 9; r += step) {
    const p = board[r * 9 + col];
    if (p !== 0) {
      if (p === opKing) addMove(moves, pos, r * 9 + col, board);
      break;
    }
  }
}

function genAdvisorMoves(board: NBoard, pos: Pos, isRed: boolean, moves: NMove[]): void {
  const row = (pos / 9) | 0;
  const col = pos % 9;
  const dirs = [[-1,-1],[-1,1],[1,-1],[1,1]];

  for (const [dr, dc] of dirs) {
    const nr = row + dr;
    const nc = col + dc;
    if (isInPalaceRC(nr, nc, isRed)) {
      const to = nr * 9 + nc;
      if (canMoveTo(board, to, isRed)) addMove(moves, pos, to, board);
    }
  }
}

function genBishopMoves(board: NBoard, pos: Pos, isRed: boolean, moves: NMove[]): void {
  const row = (pos / 9) | 0;
  const col = pos % 9;
  const dirs = [[-2,-2],[-2,2],[2,-2],[2,2]];
  const eyes = [[-1,-1],[-1,1],[1,-1],[1,1]];

  for (let i = 0; i < 4; i++) {
    const [dr, dc] = dirs[i];
    const [er, ec] = eyes[i];
    const nr = row + dr;
    const nc = col + dc;
    if (!isInBoundsRC(nr, nc)) continue;
    if (!isOnOwnSideRow(nr, isRed)) continue;
    const to = nr * 9 + nc;
    if (!canMoveTo(board, to, isRed)) continue;
    if (board[(row + er) * 9 + (col + ec)] !== 0) continue;
    addMove(moves, pos, to, board);
  }
}

function genKnightMoves(board: NBoard, pos: Pos, isRed: boolean, moves: NMove[]): void {
  const row = (pos / 9) | 0;
  const col = pos % 9;
  const patterns: [number,number,number,number][] = [
    [-1,0,-2,-1],[-1,0,-2,1],[1,0,2,-1],[1,0,2,1],
    [0,-1,-1,-2],[0,-1,1,-2],[0,1,-1,2],[0,1,1,2],
  ];

  for (const [lr,lc,tr,tc] of patterns) {
    const nr = row + tr;
    const nc = col + tc;
    if (!isInBoundsRC(nr, nc)) continue;
    const to = nr * 9 + nc;
    if (!canMoveTo(board, to, isRed)) continue;
    if (board[(row + lr) * 9 + (col + lc)] !== 0) continue;
    addMove(moves, pos, to, board);
  }
}

function genRookMoves(board: NBoard, pos: Pos, isRed: boolean, moves: NMove[]): void {
  const row = (pos / 9) | 0;
  const col = pos % 9;
  const dirs = [[-1,0],[1,0],[0,-1],[0,1]];

  for (const [dr, dc] of dirs) {
    let r = row + dr;
    let c = col + dc;
    while (r >= 0 && r < BOARD_ROWS && c >= 0 && c < BOARD_COLS) {
      const to = r * 9 + c;
      const target = board[to];
      if (target !== 0) {
        if (isRed ? target < 0 : target > 0) addMove(moves, pos, to, board);
        break;
      }
      addMove(moves, pos, to, board);
      r += dr;
      c += dc;
    }
  }
}

function genCannonMoves(board: NBoard, pos: Pos, isRed: boolean, moves: NMove[]): void {
  const row = (pos / 9) | 0;
  const col = pos % 9;
  const dirs = [[-1,0],[1,0],[0,-1],[0,1]];

  for (const [dr, dc] of dirs) {
    let r = row + dr;
    let c = col + dc;
    let jumped = false;
    while (r >= 0 && r < BOARD_ROWS && c >= 0 && c < BOARD_COLS) {
      const to = r * 9 + c;
      const target = board[to];
      if (!jumped) {
        if (target !== 0) {
          jumped = true;
        } else {
          addMove(moves, pos, to, board);
        }
      } else {
        if (target !== 0) {
          if (isRed ? target < 0 : target > 0) addMove(moves, pos, to, board);
          break;
        }
      }
      r += dr;
      c += dc;
    }
  }
}

function genPawnMoves(board: NBoard, pos: Pos, isRed: boolean, moves: NMove[]): void {
  const row = (pos / 9) | 0;
  const col = pos % 9;
  const forward = isRed ? -1 : 1;

  const fr = row + forward;
  if (fr >= 0 && fr < BOARD_ROWS) {
    const to = fr * 9 + col;
    if (canMoveTo(board, to, isRed)) addMove(moves, pos, to, board);
  }

  if (hasCrossedRiverRow(row, isRed)) {
    if (col - 1 >= 0) {
      const to = row * 9 + (col - 1);
      if (canMoveTo(board, to, isRed)) addMove(moves, pos, to, board);
    }
    if (col + 1 < BOARD_COLS) {
      const to = row * 9 + (col + 1);
      if (canMoveTo(board, to, isRed)) addMove(moves, pos, to, board);
    }
  }
}

type GenFn = (board: NBoard, pos: Pos, isRed: boolean, moves: NMove[]) => void;

// Indexed by |pc| (1-7)
const GEN_FNS: GenFn[] = [
  () => {}, // 0: unused
  genKingMoves,    // 1: King
  genAdvisorMoves, // 2: Advisor
  genBishopMoves,  // 3: Bishop
  genKnightMoves,  // 4: Knight
  genRookMoves,    // 5: Rook
  genCannonMoves,  // 6: Cannon
  genPawnMoves,    // 7: Pawn
];

export function generateAllNMoves(board: NBoard, isRed: boolean): NMove[] {
  const moves: NMove[] = [];
  for (let pos = 0; pos < 90; pos++) {
    const pc = board[pos];
    if (pc === 0) continue;
    if (isRed ? pc < 0 : pc > 0) continue;
    const type = pc > 0 ? pc : -pc;
    GEN_FNS[type](board, pos, isRed, moves);
  }
  return moves;
}

export function generateMovesForPos(board: NBoard, pos: Pos): NMove[] {
  const pc = board[pos];
  if (pc === 0) return [];
  const isRed = pc > 0;
  const type = pc > 0 ? pc : -pc;
  const moves: NMove[] = [];
  GEN_FNS[type](board, pos, isRed, moves);
  return moves;
}
