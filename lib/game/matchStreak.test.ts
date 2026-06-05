import { describe, expect, it } from "vitest";
import {
  createMatchStreakState,
  onInvalidPick,
  onSuccessfulMatch,
  QUICK_MATCH_WINDOW_MS,
} from "./matchStreak";

describe("matchStreak", () => {
  it("does not praise the first match", () => {
    const r = onSuccessfulMatch(createMatchStreakState(), 1000);
    expect(r.state.streak).toBe(1);
    expect(r.praiseKey).toBeNull();
  });

  it("praises from the second quick match", () => {
    let state = createMatchStreakState();
    state = onSuccessfulMatch(state, 1000).state;
    const r = onSuccessfulMatch(state, 2000);
    expect(r.state.streak).toBe(2);
    expect(r.praiseKey).toBe("nice");
  });

  it("resets streak after a slow match", () => {
    let state = createMatchStreakState();
    state = onSuccessfulMatch(state, 1000).state;
    state = onSuccessfulMatch(state, 2000).state;
    const r = onSuccessfulMatch(state, 2000 + QUICK_MATCH_WINDOW_MS + 1);
    expect(r.state.streak).toBe(1);
    expect(r.praiseKey).toBeNull();
  });

  it("clears streak on invalid pick", () => {
    let state = createMatchStreakState();
    state = onSuccessfulMatch(state, 1000).state;
    state = onSuccessfulMatch(state, 2000).state;
    state = onInvalidPick();
    expect(state.streak).toBe(0);
    expect(state.lastMatchAt).toBeNull();
  });
});
