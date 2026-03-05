import type { NBoard, NMove } from '../core/types';

export const TTFlag = {
  Exact: 0,
  LowerBound: 1,
  UpperBound: 2,
} as const;
export type TTFlag = (typeof TTFlag)[keyof typeof TTFlag];

export interface HashPair {
  hi: number;
  lo: number;
}

export interface TTEntry {
  hashHi: number;
  hashLo: number;
  depth: number;
  score: number;
  flag: TTFlag;
  bestMove: NMove | null;
  age: number;
}

// Zobrist tables: [colorIndex][pieceType][pos]
// colorIndex: 0=Red, 1=Black; pieceType: 1-7; pos: 0-89
const zobHi: number[][][] = [];
const zobLo: number[][][] = [];
let zobTurnHi: number;
let zobTurnLo: number;

let randSeed = 0x9e3779b9;
function rand32(): number {
  randSeed ^= randSeed << 13;
  randSeed ^= randSeed >>> 17;
  randSeed ^= randSeed << 5;
  return randSeed >>> 0;
}

(function initZobrist() {
  for (let c = 0; c < 2; c++) {
    zobHi[c] = [];
    zobLo[c] = [];
    for (let t = 0; t < 8; t++) {
      zobHi[c][t] = [];
      zobLo[c][t] = [];
      for (let p = 0; p < 90; p++) {
        zobHi[c][t][p] = rand32();
        zobLo[c][t][p] = rand32();
      }
    }
  }
  zobTurnHi = rand32();
  zobTurnLo = rand32();
})();

export function computeHash(board: NBoard, isRed: boolean): HashPair {
  let hi = 0;
  let lo = 0;

  for (let pos = 0; pos < 90; pos++) {
    const pc = board[pos];
    if (pc === 0) continue;
    const ci = pc > 0 ? 0 : 1;
    const pt = pc > 0 ? pc : -pc;
    hi = (hi ^ zobHi[ci][pt][pos]) >>> 0;
    lo = (lo ^ zobLo[ci][pt][pos]) >>> 0;
  }

  if (!isRed) {
    hi = (hi ^ zobTurnHi) >>> 0;
    lo = (lo ^ zobTurnLo) >>> 0;
  }

  return { hi, lo };
}

export function updateHash(
  hash: HashPair,
  move: NMove,
  movingPc: number,
  capturedPc: number,
): HashPair {
  const ci = movingPc > 0 ? 0 : 1;
  const pt = movingPc > 0 ? movingPc : -movingPc;

  let hi = hash.hi;
  let lo = hash.lo;

  hi = (hi ^ zobHi[ci][pt][move.from]) >>> 0;
  lo = (lo ^ zobLo[ci][pt][move.from]) >>> 0;
  hi = (hi ^ zobHi[ci][pt][move.to]) >>> 0;
  lo = (lo ^ zobLo[ci][pt][move.to]) >>> 0;

  if (capturedPc !== 0) {
    const cci = capturedPc > 0 ? 0 : 1;
    const cpt = capturedPc > 0 ? capturedPc : -capturedPc;
    hi = (hi ^ zobHi[cci][cpt][move.to]) >>> 0;
    lo = (lo ^ zobLo[cci][cpt][move.to]) >>> 0;
  }

  hi = (hi ^ zobTurnHi) >>> 0;
  lo = (lo ^ zobTurnLo) >>> 0;

  return { hi, lo };
}

export function toggleTurnHash(hash: HashPair): HashPair {
  return {
    hi: (hash.hi ^ zobTurnHi) >>> 0,
    lo: (hash.lo ^ zobTurnLo) >>> 0,
  };
}

const TABLE_SIZE = 1 << 18;
const BUCKET_SIZE = 4;
const TABLE_MASK = TABLE_SIZE - 1;

export class TranspositionTable {
  private table: (TTEntry | null)[][];
  private generation: number;

  constructor() {
    this.table = Array.from({ length: TABLE_SIZE }, () => new Array<TTEntry | null>(BUCKET_SIZE).fill(null));
    this.generation = 0;
  }

  private index(hash: HashPair): number {
    return hash.lo & TABLE_MASK;
  }

  nextGeneration(): void {
    this.generation = (this.generation + 1) & 0xff;
  }

  get(hash: HashPair): TTEntry | null {
    const bucket = this.table[this.index(hash)];
    let best: TTEntry | null = null;
    for (const entry of bucket) {
      if (!entry) continue;
      if (entry.hashHi !== hash.hi || entry.hashLo !== hash.lo) continue;
      if (!best || entry.depth > best.depth) best = entry;
    }
    return best;
  }

  set(hash: HashPair, depth: number, score: number, flag: TTFlag, bestMove: NMove | null): void {
    const bucket = this.table[this.index(hash)];

    for (let i = 0; i < BUCKET_SIZE; i++) {
      const cur = bucket[i];
      if (!cur) continue;
      if (cur.hashHi === hash.hi && cur.hashLo === hash.lo) {
        if (depth >= cur.depth) {
          bucket[i] = { hashHi: hash.hi, hashLo: hash.lo, depth, score, flag, bestMove, age: this.generation };
        } else {
          cur.age = this.generation;
        }
        return;
      }
    }

    for (let i = 0; i < BUCKET_SIZE; i++) {
      if (!bucket[i]) {
        bucket[i] = { hashHi: hash.hi, hashLo: hash.lo, depth, score, flag, bestMove, age: this.generation };
        return;
      }
    }

    let victimIdx = 0;
    let victimScore = Number.POSITIVE_INFINITY;
    for (let i = 0; i < BUCKET_SIZE; i++) {
      const cur = bucket[i]!;
      const ageGap = (this.generation - cur.age + 256) & 0xff;
      const replaceScore = cur.depth * 4 - ageGap;
      if (replaceScore < victimScore) {
        victimScore = replaceScore;
        victimIdx = i;
      }
    }
    bucket[victimIdx] = { hashHi: hash.hi, hashLo: hash.lo, depth, score, flag, bestMove, age: this.generation };
  }

  clear(): void {
    for (let i = 0; i < TABLE_SIZE; i++) {
      for (let j = 0; j < BUCKET_SIZE; j++) {
        this.table[i][j] = null;
      }
    }
    this.generation = 0;
  }
}
