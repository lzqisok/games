export type TuningProfile = 'easy' | 'medium' | 'hard';

export interface SearchTuning {
  timeCheckInterval: number;
  nullMoveReduction: number;
  maxQuiescenceDepth: number;
  aspirationInitial: number;
  aspirationGrowth: number;
  deltaMargin: number;
  badCaptureMargin: number;
  historyBonusFactor: number;
  historyMalusFactor: number;
  getLmrReduction: (depth: number, moveIndex: number) => number;
}

const INFINITY_SCORE = 999999;
const MATE_SCORE = 100000;

export const SCORE_LIMITS = {
  infinity: INFINITY_SCORE,
  mate: MATE_SCORE,
} as const;

const BASE_LMR = (depth: number, moveIndex: number): number => {
  if (depth <= 2 || moveIndex < 3) return 0;
  if (depth <= 4) return moveIndex >= 8 ? 2 : 1;
  if (depth <= 7) return moveIndex >= 10 ? 2 : 1;
  return moveIndex >= 12 ? 3 : 2;
};

const TUNING_BY_PROFILE: Record<TuningProfile, SearchTuning> = {
  easy: {
    timeCheckInterval: 1536,
    nullMoveReduction: 3,
    maxQuiescenceDepth: 5,
    aspirationInitial: 56,
    aspirationGrowth: 2,
    deltaMargin: 900,
    badCaptureMargin: 140,
    historyBonusFactor: 1,
    historyMalusFactor: 1,
    getLmrReduction: (depth, moveIndex) => Math.max(0, BASE_LMR(depth, moveIndex) + 1),
  },
  medium: {
    timeCheckInterval: 2048,
    nullMoveReduction: 2,
    maxQuiescenceDepth: 6,
    aspirationInitial: 40,
    aspirationGrowth: 2,
    deltaMargin: 700,
    badCaptureMargin: 80,
    historyBonusFactor: 1,
    historyMalusFactor: 1,
    getLmrReduction: BASE_LMR,
  },
  hard: {
    timeCheckInterval: 2560,
    nullMoveReduction: 2,
    maxQuiescenceDepth: 8,
    aspirationInitial: 28,
    aspirationGrowth: 2,
    deltaMargin: 560,
    badCaptureMargin: 40,
    historyBonusFactor: 2,
    historyMalusFactor: 1,
    getLmrReduction: (depth, moveIndex) => Math.max(0, BASE_LMR(depth, moveIndex) - 1),
  },
};

export function getSearchTuning(profile: TuningProfile): SearchTuning {
  return TUNING_BY_PROFILE[profile];
}
