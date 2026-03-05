import { NK, NA, NB, NN, NR, NC, NP } from '../core/types';
import type { NBoard, NMove } from '../core/types';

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
}

function w(move: NMove, weight: number): BookEntry {
  return { move, weight };
}

const openingBook: Map<string, BookEntry[]> = new Map();

const INITIAL_FP =
  'rnbakabnr' + '.........' + '.c.....c.' + 'p.p.p.p.p' + '.........' +
  '.........' + 'P.P.P.P.P' + '.C.....C.' + '.........' + 'RNBAKABNR';

openingBook.set(INITIAL_FP, [
  w(m(7,1,7,4), 34), // 中炮
  w(m(7,7,7,4), 28), // 右中炮
  w(m(6,4,5,4), 24), // 挺中兵
  w(m(9,1,7,2), 10), // 左马
  w(m(9,7,7,6), 10), // 右马
  w(m(9,2,7,4), 8),  // 飞相
  w(m(9,6,7,4), 8),  // 飞象
]);

const AFTER_RED_CENTRAL_CANNON =
  'rnbakabnr' + '.........' + '.c.....c.' + 'p.p.p.p.p' + '.........' +
  '.........' + 'P.P.P.P.P' + '....C..C.' + '.........' + 'RNBAKABNR';

openingBook.set(AFTER_RED_CENTRAL_CANNON, [
  w(m(0,1,2,2), 28), // 屏风马
  w(m(0,7,2,6), 28), // 屏风马
  w(m(2,1,2,4), 18), // 对中炮
  w(m(2,7,2,4), 18), // 对中炮
  w(m(3,4,4,4), 10), // 卒5进1
]);

const AFTER_RED_FAIRY_GUIDE =
  'rnbakabnr' + '.........' + '.c.....c.' + 'p.p.p.p.p' + '.........' +
  '....P....' + 'P.P...P.P' + '.C.....C.' + '.........' + 'RNBAKABNR';

openingBook.set(AFTER_RED_FAIRY_GUIDE, [
  w(m(3,4,4,4), 30),
  w(m(0,7,2,6), 20),
  w(m(0,1,2,2), 20),
  w(m(2,7,2,4), 16),
]);

const AFTER_RED_KNIGHT =
  'rnbakabnr' + '.........' + '.c.....c.' + 'p.p.p.p.p' + '.........' +
  '.........' + 'P.P.P.P.P' + '.CN....C.' + '.........' + 'R.BAKABNR';

openingBook.set(AFTER_RED_KNIGHT, [
  w(m(0,7,2,6), 30),
  w(m(0,1,2,2), 30),
  w(m(2,7,2,4), 20),
  w(m(3,4,4,4), 12),
]);

export function lookupOpeningBook(board: NBoard): NMove | null {
  const fp = boardFingerprint(board);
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
