// ============ Numeric types for engine (core/ and ai/) ============

// Position: row * 9 + col, range 0-89
export type Pos = number;

// Piece code: 0=empty, positive=Red, negative=Black
// |1|=King, |2|=Advisor, |3|=Bishop, |4|=Knight, |5|=Rook, |6|=Cannon, |7|=Pawn
export type PC = number;

export const NK = 1;  // King
export const NA = 2;  // Advisor
export const NB = 3;  // Bishop
export const NN = 4;  // Knight
export const NR = 5;  // Rook
export const NC = 6;  // Cannon
export const NP = 7;  // Pawn

export type NBoard = Int8Array;

export interface NMove {
  from: Pos;
  to: Pos;
  captured: PC; // 0 = no capture
}

// Pos helpers
export const toPos = (row: number, col: number): Pos => row * 9 + col;
export const posRow = (pos: Pos): number => (pos / 9) | 0;
export const posCol = (pos: Pos): number => pos % 9;

// PC helpers
export const pcType = (pc: PC): number => pc > 0 ? pc : -pc;
export const pcIsRed = (pc: PC): boolean => pc > 0;
export const pcIsBlack = (pc: PC): boolean => pc < 0;
export const pcIsEmpty = (pc: PC): boolean => pc === 0;
export const pcIsSameColor = (a: PC, b: PC): boolean => (a > 0 && b > 0) || (a < 0 && b < 0);

// ============ UI types (components/ and store/) ============

export const PieceType = {
  King: 'king',
  Advisor: 'advisor',
  Bishop: 'bishop',
  Knight: 'knight',
  Rook: 'rook',
  Cannon: 'cannon',
  Pawn: 'pawn',
} as const;
export type PieceType = (typeof PieceType)[keyof typeof PieceType];

export const Color = {
  Red: 'red',
  Black: 'black',
} as const;
export type Color = (typeof Color)[keyof typeof Color];

export interface Piece {
  type: PieceType;
  color: Color;
}

export interface Position {
  row: number;
  col: number;
}

export interface Move {
  from: Position;
  to: Position;
  captured?: Piece;
}

export type Board = (Piece | null)[][];

export const GameStatus = {
  Playing: 'playing',
  RedWin: 'redWin',
  BlackWin: 'blackWin',
  Draw: 'draw',
} as const;
export type GameStatus = (typeof GameStatus)[keyof typeof GameStatus];

export interface WorkerMessage {
  type: 'search' | 'stop';
  requestId?: number;
  boardBuf?: ArrayBuffer;
  color?: number; // 1=Red, -1=Black
  tuningProfile?: 'easy' | 'medium' | 'hard';
  depth?: number;
  timeLimit?: number;
  partitionModulo?: number;
  partitionIndex?: number;
  useOpeningBook?: boolean;
}

export interface WorkerResponse {
  type: 'bestMove' | 'thinking' | 'error';
  requestId?: number;
  move?: NMove;
  score?: number;
  depth?: number;
  nodes?: number;
  message?: string;
}
