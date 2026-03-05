import { Color, PieceType, NK, NA, NB, NN, NR, NC, NP } from './types';
import type { Board, Piece, NBoard } from './types';

export const BOARD_ROWS = 10;
export const BOARD_COLS = 9;
export const BOARD_SIZE = 90;

// ============ Numeric initial board (Int8Array) ============
// Red=positive, Black=negative
const r = 1; // red multiplier
const b = -1; // black multiplier

// prettier-ignore
export const N_INITIAL_BOARD: NBoard = new Int8Array([
  b*NR, b*NN, b*NB, b*NA, b*NK, b*NA, b*NB, b*NN, b*NR,  // row 0
     0,    0,    0,    0,    0,    0,    0,    0,    0,      // row 1
     0, b*NC,    0,    0,    0,    0,    0, b*NC,    0,      // row 2
  b*NP,    0, b*NP,    0, b*NP,    0, b*NP,    0, b*NP,     // row 3
     0,    0,    0,    0,    0,    0,    0,    0,    0,      // row 4
     0,    0,    0,    0,    0,    0,    0,    0,    0,      // row 5
  r*NP,    0, r*NP,    0, r*NP,    0, r*NP,    0, r*NP,     // row 6
     0, r*NC,    0,    0,    0,    0,    0, r*NC,    0,      // row 7
     0,    0,    0,    0,    0,    0,    0,    0,    0,      // row 8
  r*NR, r*NN, r*NB, r*NA, r*NK, r*NA, r*NB, r*NN, r*NR,    // row 9
]);

// Piece values indexed by |pc| (1-7)
// Index 0 unused
export const N_PIECE_VALUES: readonly number[] = [
  0,      // 0: empty
  10000,  // 1: King
  120,    // 2: Advisor
  120,    // 3: Bishop
  300,    // 4: Knight
  600,    // 5: Rook
  300,    // 6: Cannon
  30,     // 7: Pawn
];

// Position value tables: N_POS_VALUES[pieceType][pos]
// From Red's perspective (Red at bottom, rows 7-9)
// Indexed by pos = row * 9 + col (flattened 10x9)
function flatten(table: number[][]): Int8Array {
  const arr = new Int8Array(90);
  for (let row = 0; row < 10; row++) {
    for (let col = 0; col < 9; col++) {
      arr[row * 9 + col] = table[row][col];
    }
  }
  return arr;
}

// prettier-ignore
export const N_POS_VALUES: readonly Int8Array[] = [
  new Int8Array(90), // 0: unused
  // 1: King
  flatten([
    [0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0],[0,0,0,1,5,1,0,0,0],[0,0,0,5,10,5,0,0,0],
    [0,0,0,10,15,10,0,0,0],
  ]),
  // 2: Advisor
  flatten([
    [0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0],[0,0,0,20,0,20,0,0,0],[0,0,0,0,25,0,0,0,0],
    [0,0,0,20,0,20,0,0,0],
  ]),
  // 3: Bishop
  flatten([
    [0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0],[0,0,20,0,0,0,20,0,0],
    [0,0,0,0,0,0,0,0,0],[18,0,0,0,25,0,0,0,18],[0,0,0,0,0,0,0,0,0],
    [0,0,20,0,0,0,20,0,0],
  ]),
  // 4: Knight
  flatten([
    [0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0],
    [4,8,16,12,4,12,16,8,4],[4,10,28,16,8,16,28,10,4],
    [8,14,16,20,18,20,16,14,8],[6,14,12,18,16,18,12,14,6],
    [4,10,12,14,12,14,12,10,4],[2,8,8,4,8,4,8,8,2],
    [0,2,4,4,-2,4,4,2,0],[0,-4,0,0,0,0,0,-4,0],
  ]),
  // 5: Rook
  flatten([
    [14,14,12,18,16,18,12,14,14],[16,20,18,24,26,24,18,20,16],
    [12,12,12,18,18,18,12,12,12],[12,18,16,22,22,22,16,18,12],
    [12,14,12,18,18,18,12,14,12],[12,16,14,20,20,20,14,16,12],
    [6,10,8,14,14,14,8,10,6],[4,8,6,14,12,14,6,8,4],
    [8,4,8,16,8,16,8,4,8],[-2,6,4,12,12,12,4,6,-2],
  ]),
  // 6: Cannon
  flatten([
    [6,4,0,-10,-12,-10,0,4,6],[2,2,0,-4,-14,-4,0,2,2],
    [2,2,0,-10,-8,-10,0,2,2],[0,0,-2,4,10,4,-2,0,0],
    [0,0,0,2,8,2,0,0,0],[-2,0,4,2,6,2,4,0,-2],
    [0,0,0,2,4,2,0,0,0],[4,0,8,6,10,6,8,0,4],
    [0,2,4,6,6,6,4,2,0],[0,0,2,6,6,6,2,0,0],
  ]),
  // 7: Pawn
  flatten([
    [0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0],
    [10,0,10,0,8,0,10,0,10],[0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0],
    [-2,0,-2,0,6,0,-2,0,-2],[0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0],
  ]),
];

// Mirror position for Black: mirror row = 9 - row
// Pre-compute mirrored positions: mirrorPos[pos] = (9 - row) * 9 + col
export const MIRROR_POS: Int8Array = (() => {
  const arr = new Int8Array(90);
  for (let i = 0; i < 90; i++) {
    const row = (i / 9) | 0;
    const col = i % 9;
    arr[i] = (9 - row) * 9 + col;
  }
  return arr;
})();

// ============ UI constants (kept for rendering) ============

function p(color: Color, type: PieceType): Piece {
  return { color, type };
}

const _ = null;

export const INITIAL_BOARD: Board = [
  [p(Color.Black,PieceType.Rook), p(Color.Black,PieceType.Knight), p(Color.Black,PieceType.Bishop), p(Color.Black,PieceType.Advisor), p(Color.Black,PieceType.King), p(Color.Black,PieceType.Advisor), p(Color.Black,PieceType.Bishop), p(Color.Black,PieceType.Knight), p(Color.Black,PieceType.Rook)],
  [_,_,_,_,_,_,_,_,_],
  [_, p(Color.Black,PieceType.Cannon), _,_,_,_,_, p(Color.Black,PieceType.Cannon), _],
  [p(Color.Black,PieceType.Pawn),_,p(Color.Black,PieceType.Pawn),_,p(Color.Black,PieceType.Pawn),_,p(Color.Black,PieceType.Pawn),_,p(Color.Black,PieceType.Pawn)],
  [_,_,_,_,_,_,_,_,_],
  [_,_,_,_,_,_,_,_,_],
  [p(Color.Red,PieceType.Pawn),_,p(Color.Red,PieceType.Pawn),_,p(Color.Red,PieceType.Pawn),_,p(Color.Red,PieceType.Pawn),_,p(Color.Red,PieceType.Pawn)],
  [_, p(Color.Red,PieceType.Cannon), _,_,_,_,_, p(Color.Red,PieceType.Cannon), _],
  [_,_,_,_,_,_,_,_,_],
  [p(Color.Red,PieceType.Rook), p(Color.Red,PieceType.Knight), p(Color.Red,PieceType.Bishop), p(Color.Red,PieceType.Advisor), p(Color.Red,PieceType.King), p(Color.Red,PieceType.Advisor), p(Color.Red,PieceType.Bishop), p(Color.Red,PieceType.Knight), p(Color.Red,PieceType.Rook)],
];

export const PIECE_NAMES: Record<Color, Record<PieceType, string>> = {
  [Color.Red]: {
    [PieceType.King]: '帅', [PieceType.Advisor]: '仕', [PieceType.Bishop]: '相',
    [PieceType.Knight]: '马', [PieceType.Rook]: '车', [PieceType.Cannon]: '炮', [PieceType.Pawn]: '兵',
  },
  [Color.Black]: {
    [PieceType.King]: '将', [PieceType.Advisor]: '士', [PieceType.Bishop]: '象',
    [PieceType.Knight]: '马', [PieceType.Rook]: '车', [PieceType.Cannon]: '砲', [PieceType.Pawn]: '卒',
  },
};

export const PIECE_VALUES: Record<PieceType, number> = {
  [PieceType.King]: 10000, [PieceType.Rook]: 600, [PieceType.Cannon]: 300,
  [PieceType.Knight]: 300, [PieceType.Advisor]: 120, [PieceType.Bishop]: 120, [PieceType.Pawn]: 30,
};

export const COLUMN_NAMES_RED = ['九', '八', '七', '六', '五', '四', '三', '二', '一'];
export const COLUMN_NAMES_BLACK = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
