import type { Tier } from "./types";

export type TierConfig = {
  id: Tier;
  layoutId: string;
  tileCount: number;
  uniqueFaces: number;
  basePoints: number;
};

export const TIER_CONFIGS: Record<Tier, TierConfig> = {
  beginner: {
    id: "beginner",
    layoutId: "turtle",
    tileCount: 72,
    uniqueFaces: 18,
    basePoints: 100,
  },
  normal: {
    id: "normal",
    layoutId: "turtle",
    tileCount: 96,
    uniqueFaces: 24,
    basePoints: 250,
  },
  hard: {
    id: "hard",
    layoutId: "turtle",
    tileCount: 112,
    uniqueFaces: 28,
    basePoints: 500,
  },
  very_hard: {
    id: "very_hard",
    layoutId: "turtle",
    tileCount: 128,
    uniqueFaces: 32,
    basePoints: 1000,
  },
};

export const TIERS: Tier[] = ["beginner", "normal", "hard", "very_hard"];

export function getTierConfig(tier: Tier): TierConfig {
  return TIER_CONFIGS[tier];
}

export function calcPoints(tier: Tier, durationMs: number, usedHint: boolean): number {
  const base = TIER_CONFIGS[tier].basePoints;
  const timeBonus = Math.max(0, Math.floor((300_000 - durationMs) / 1000));
  const hintPenalty = usedHint ? Math.floor(base * 0.2) : 0;
  return Math.max(10, base + timeBonus - hintPenalty);
}
