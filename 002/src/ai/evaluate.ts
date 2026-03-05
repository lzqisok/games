import { NP, NR, NA, NB, NC, NN } from '../core/types';
import type { NBoard } from '../core/types';
import { N_PIECE_VALUES, N_POS_VALUES, MIRROR_POS } from '../core/constants';
import { generateAllNMoves } from '../core/moveGen';
import { findKingPos } from '../core/board';
import { isSquareAttacked } from '../core/rules';

const PAWN_CROSSED_RIVER_BONUS = 40;
const KING_SAFETY_WEIGHT = 8;
const ROOK_OPEN_FILE_BONUS = 15;
const MOBILITY_WEIGHT = 2;
const KING_DANGER_WEIGHT = 14;
const HANGING_PENALTY_DIVISOR = 12;
const OPENING_PHASE = 128;
const ENDGAME_PHASE = 0;

function calcPhase(board: NBoard): number {
  let phase = 0;
  for (let i = 0; i < 90; i++) {
    const pc = board[i];
    if (pc === 0) continue;
    const t = pc > 0 ? pc : -pc;
    if (t === NR || t === NC || t === NN) phase += 16;
    else if (t === NB || t === NA) phase += 8;
    else if (t === NP) phase += 2;
  }
  return Math.max(ENDGAME_PHASE, Math.min(OPENING_PHASE, phase));
}

function lerp(opening: number, endgame: number, phase: number): number {
  return Math.floor((opening * phase + endgame * (OPENING_PHASE - phase)) / OPENING_PHASE);
}

function calcKingDanger(board: NBoard, isRed: boolean): number {
  const kp = findKingPos(board, isRed);
  if (kp < 0) return 2000;
  const row = (kp / 9) | 0;
  const col = kp % 9;
  let danger = isSquareAttacked(board, kp, !isRed) ? 40 : 0;

  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = row + dr;
      const nc = col + dc;
      if (nr < 0 || nr > 9 || nc < 0 || nc > 8) continue;
      const npos = nr * 9 + nc;
      if (isSquareAttacked(board, npos, !isRed)) danger += 6;
    }
  }
  return danger;
}

export function evaluate(board: NBoard): number {
  const phase = calcPhase(board);
  let score = 0;
  let redAdvisors = 0, redBishops = 0, blackAdvisors = 0, blackBishops = 0;

  for (let pos = 0; pos < 90; pos++) {
    const pc = board[pos];
    if (pc === 0) continue;

    const isRed = pc > 0;
    const type = isRed ? pc : -pc;
    const baseValue = N_PIECE_VALUES[type];
    const posValue = N_POS_VALUES[type][isRed ? pos : MIRROR_POS[pos]];

    let value = baseValue + posValue;

    if (type === NP) {
      const row = (pos / 9) | 0;
      const crossed = isRed ? row <= 4 : row >= 5;
      if (crossed) value += lerp(PAWN_CROSSED_RIVER_BONUS, PAWN_CROSSED_RIVER_BONUS + 20, phase);
    }

    if (isRed) {
      score += value;
      if (type === NA) redAdvisors++;
      if (type === NB) redBishops++;
    } else {
      score -= value;
      if (type === NA) blackAdvisors++;
      if (type === NB) blackBishops++;
    }
  }

  const redMobility = generateAllNMoves(board, true).length;
  const blackMobility = generateAllNMoves(board, false).length;
  score += (redMobility - blackMobility) * lerp(MOBILITY_WEIGHT, MOBILITY_WEIGHT + 1, phase);

  const redDanger = calcKingDanger(board, true);
  const blackDanger = calcKingDanger(board, false);
  score += (blackDanger - redDanger) * lerp(KING_DANGER_WEIGHT + 4, KING_DANGER_WEIGHT - 3, phase);

  // King safety
  const redSafety = redAdvisors * 10 + redBishops * 8;
  const blackSafety = blackAdvisors * 10 + blackBishops * 8;
  score += (redSafety - blackSafety) * lerp(KING_SAFETY_WEIGHT + 2, KING_SAFETY_WEIGHT - 2, phase);

  // Rook open file bonus
  for (let pos = 0; pos < 90; pos++) {
    const pc = board[pos];
    if (pc === 0) continue;
    const type = pc > 0 ? pc : -pc;
    if (type !== NR) continue;

    const isRed = pc > 0;
    const col = pos % 9;
    let ownPawnOnFile = false;
    const pawnCode = isRed ? NP : -NP;
    for (let r = 0; r < 10; r++) {
      if (board[r * 9 + col] === pawnCode) { ownPawnOnFile = true; break; }
    }

    if (!ownPawnOnFile) {
      score += isRed ? ROOK_OPEN_FILE_BONUS : -ROOK_OPEN_FILE_BONUS;
    }

    if (type === NR || type === NC || type === NN) {
      const attacked = isSquareAttacked(board, pos, !isRed);
      const defended = isSquareAttacked(board, pos, isRed);
      if (attacked && !defended) {
        const penalty = Math.floor(N_PIECE_VALUES[type] / lerp(HANGING_PENALTY_DIVISOR + 2, HANGING_PENALTY_DIVISOR - 2, phase));
        score += isRed ? -penalty : penalty;
      }
    }
  }

  return score;
}
