export const QUICK_MATCH_WINDOW_MS = 3500;
export const MIN_PRAISE_STREAK = 2;

export type PraiseKey = "nice" | "great" | "amazing" | "unstoppable";

export type MatchStreakState = {
  streak: number;
  lastMatchAt: number | null;
};

export function createMatchStreakState(): MatchStreakState {
  return { streak: 0, lastMatchAt: null };
}

export function resetMatchStreak(): MatchStreakState {
  return createMatchStreakState();
}

export function onInvalidPick(): MatchStreakState {
  return resetMatchStreak();
}

export function praiseKeyForStreak(streak: number): PraiseKey | null {
  if (streak < MIN_PRAISE_STREAK) return null;
  if (streak >= 5) return "unstoppable";
  if (streak >= 4) return "amazing";
  if (streak >= 3) return "great";
  return "nice";
}

export function onSuccessfulMatch(
  state: MatchStreakState,
  now: number
): { state: MatchStreakState; praiseKey: PraiseKey | null } {
  const quick =
    state.lastMatchAt !== null &&
    now - state.lastMatchAt <= QUICK_MATCH_WINDOW_MS;
  const streak = quick ? state.streak + 1 : 1;
  const next: MatchStreakState = { streak, lastMatchAt: now };
  return { state: next, praiseKey: praiseKeyForStreak(streak) };
}
