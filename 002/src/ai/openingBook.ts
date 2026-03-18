import type { NBoard, NMove } from '../core/types';
import { NK, NA, NB, NN, NR, NC, NP } from '../core/types';
import { cloneNBoard, createNBoard, makeNMove } from '../core/board';

function boardFingerprint(board: NBoard): string {
  const charMap: Record<number, string> = {
    [NK]: 'K', [NA]: 'A', [NB]: 'B', [NN]: 'N', [NR]: 'R', [NC]: 'C', [NP]: 'P',
  };
  let s = '';
  for (let i = 0; i < 90; i++) {
    const pc = board[i];
    if (pc === 0) {
      s += '.';
    } else {
      const type = pc > 0 ? pc : -pc;
      const ch = charMap[type] || '?';
      s += pc > 0 ? ch : ch.toLowerCase();
    }
  }
  return s;
}

function m(fr: number, fc: number, tr: number, tc: number): NMove {
  return { from: fr * 9 + fc, to: tr * 9 + tc, captured: 0 };
}

interface BookEntry {
  move: NMove;
  weight: number;
  note?: string;
}

interface BookPosition {
  id: string;
  source: string;
  line: NMove[];
  moves: BookEntry[];
}

function w(move: NMove, weight: number, note?: string): BookEntry {
  return { move, weight, note };
}

const BOOK_VERSION = 'v1-small';

const BOOK_POSITIONS: BookPosition[] = [
  {
    id: 'root',
    source: BOOK_VERSION,
    line: [],
    moves: [
      w(m(7, 1, 7, 4), 34, '中炮'),
      w(m(7, 7, 7, 4), 28, '右中炮'),
      w(m(6, 4, 5, 4), 24, '仙人指路'),
      w(m(9, 1, 7, 2), 10, '起马'),
      w(m(9, 7, 7, 6), 10, '起马'),
      w(m(9, 2, 7, 4), 8, '飞相'),
      w(m(9, 6, 7, 4), 8, '飞象'),
    ],
  },
  {
    id: 'after-red-central-cannon',
    source: BOOK_VERSION,
    line: [m(7, 1, 7, 4)],
    moves: [
      w(m(0, 1, 2, 2), 30, '屏风马'),
      w(m(0, 7, 2, 6), 30, '屏风马'),
      w(m(2, 1, 2, 4), 18, '对中炮'),
      w(m(2, 7, 2, 4), 18, '对中炮'),
      w(m(3, 4, 4, 4), 10, '卒5进1'),
    ],
  },
  {
    id: 'after-red-fairy-guide',
    source: BOOK_VERSION,
    line: [m(6, 4, 5, 4)],
    moves: [
      w(m(3, 4, 4, 4), 30, '卒5进1'),
      w(m(0, 7, 2, 6), 20, '起马'),
      w(m(0, 1, 2, 2), 20, '起马'),
      w(m(2, 7, 2, 4), 16, '炮8平5'),
    ],
  },
  {
    id: 'after-red-knight',
    source: BOOK_VERSION,
    line: [m(9, 1, 7, 2)],
    moves: [
      w(m(0, 7, 2, 6), 30, '起马'),
      w(m(0, 1, 2, 2), 30, '起马'),
      w(m(2, 7, 2, 4), 20, '炮8平5'),
      w(m(3, 4, 4, 4), 12, '卒5进1'),
    ],
  },
  {
    id: 'central-cannon-vs-screen-horse',
    source: BOOK_VERSION,
    line: [m(7, 1, 7, 4), m(0, 1, 2, 2)],
    moves: [
      w(m(9, 1, 7, 2), 24, '马二进三'),
      w(m(9, 7, 7, 6), 20, '马八进七'),
      w(m(6, 4, 5, 4), 16, '兵五进一'),
      w(m(9, 8, 7, 8), 12, '车九进一'),
    ],
  },
  {
    id: 'central-cannon-vs-opposite-cannon',
    source: BOOK_VERSION,
    line: [m(7, 1, 7, 4), m(2, 1, 2, 4)],
    moves: [
      w(m(9, 1, 7, 2), 24, '马二进三'),
      w(m(9, 7, 7, 6), 24, '马八进七'),
      w(m(6, 4, 5, 4), 16, '兵五进一'),
    ],
  },
];

const openingBook: Map<string, BookEntry[]> = (() => {
  const map = new Map<string, BookEntry[]>();
  for (const position of BOOK_POSITIONS) {
    const board = createNBoard();
    for (const mv of position.line) {
      const step = { ...mv, captured: board[mv.to] };
      makeNMove(board, step);
    }
    map.set(boardFingerprint(board), position.moves);
  }
  return map;
})();

export function lookupOpeningBook(board: NBoard): NMove | null {
  const fp = boardFingerprint(cloneNBoard(board));
  const entries = openingBook.get(fp);
  if (!entries || entries.length === 0) return null;
  const total = entries.reduce((sum, e) => sum + e.weight, 0);
  let roll = Math.random() * total;
  for (const entry of entries) {
    roll -= entry.weight;
    if (roll <= 0) return entry.move;
  }
  return entries[entries.length - 1].move;
}
