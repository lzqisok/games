import { Color, PieceType, NK, NA, NB, NN, NR, NC, NP, toPos, posRow, posCol } from './types';
import type { Board, Piece, Position, Move, NBoard, NMove, PC } from './types';
import { BOARD_ROWS, BOARD_COLS } from './constants';

const PC_TO_PIECE_TYPE: Record<number, PieceType> = {
  [NK]: PieceType.King,
  [NA]: PieceType.Advisor,
  [NB]: PieceType.Bishop,
  [NN]: PieceType.Knight,
  [NR]: PieceType.Rook,
  [NC]: PieceType.Cannon,
  [NP]: PieceType.Pawn,
};

const PIECE_TYPE_TO_PC: Record<PieceType, number> = {
  [PieceType.King]: NK,
  [PieceType.Advisor]: NA,
  [PieceType.Bishop]: NB,
  [PieceType.Knight]: NN,
  [PieceType.Rook]: NR,
  [PieceType.Cannon]: NC,
  [PieceType.Pawn]: NP,
};

export function pcToPiece(pc: PC): Piece | null {
  if (pc === 0) return null;
  const absType = pc > 0 ? pc : -pc;
  return {
    type: PC_TO_PIECE_TYPE[absType],
    color: pc > 0 ? Color.Red : Color.Black,
  };
}

export function pieceToPc(piece: Piece | null): PC {
  if (!piece) return 0;
  const base = PIECE_TYPE_TO_PC[piece.type];
  return piece.color === Color.Red ? base : -base;
}

export function nBoardToBoard(nb: NBoard): Board {
  const board: Board = [];
  for (let row = 0; row < BOARD_ROWS; row++) {
    const rowArr: (Piece | null)[] = [];
    for (let col = 0; col < BOARD_COLS; col++) {
      rowArr.push(pcToPiece(nb[row * 9 + col]));
    }
    board.push(rowArr);
  }
  return board;
}

export function boardToNBoard(board: Board): NBoard {
  const nb = new Int8Array(90);
  for (let row = 0; row < BOARD_ROWS; row++) {
    for (let col = 0; col < BOARD_COLS; col++) {
      nb[row * 9 + col] = pieceToPc(board[row][col]);
    }
  }
  return nb;
}

export function nMoveToMove(nm: NMove): Move {
  const fromRow = posRow(nm.from);
  const fromCol = posCol(nm.from);
  const toRow = posRow(nm.to);
  const toCol = posCol(nm.to);
  return {
    from: { row: fromRow, col: fromCol },
    to: { row: toRow, col: toCol },
    captured: nm.captured !== 0 ? pcToPiece(nm.captured) ?? undefined : undefined,
  };
}

export function posToPosition(pos: number): Position {
  return { row: posRow(pos), col: posCol(pos) };
}

export function positionToPos(p: Position): number {
  return toPos(p.row, p.col);
}

export function colorToIsRed(color: Color): boolean {
  return color === Color.Red;
}

export function isRedToColor(isRed: boolean): Color {
  return isRed ? Color.Red : Color.Black;
}
