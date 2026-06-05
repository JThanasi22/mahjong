import type { Tier } from "./types";

export type TierConfig = {
  id: Tier;
  layoutId: string;
  tileCount: number;
  uniqueFaces: number;
  basePoints: number;
  // --- Structure: the 3D shape of the tile mound ---
  // How tall the stack may grow. Geometry (erosion) caps this on narrow,
  // portrait boards, so it is an upper bound rather than a guarantee.
  layers: number;
  // Share of the tile budget placed on the flat base. Lower → smaller base,
  // more tiles stacked above → denser, more-covered, harder boards.
  baseFraction: number;
  // Each stacked layer's size relative to the one below it. Higher → the upper
  // layers cover more of the layer beneath → more buried tiles → harder.
  layerFalloff: number;
  // Separate mounds grown per stacked layer. More peaks → more uneven,
  // visually complex terrain with more exposed edges to scan.
  peaks: number;
  // --- Placement: how a matched pair's two tiles are distributed ---
  // 0..1 bias toward separating the two tiles of a pair (in space and depth)
  // rather than pairing whatever is adjacent on top. Higher → more planning.
  spread: number;
  // --- Selection ---
  // 0..1 difficulty band the generator scores candidate boards against and
  // selects toward. Beginner picks the gentlest board it found; very_hard the
  // most punishing (while still solvable).
  targetDifficulty: number;
};

export const TIER_CONFIGS: Record<Tier, TierConfig> = {
  beginner: {
    id: "beginner",
    layoutId: "turtle",
    tileCount: 72,
    uniqueFaces: 18,
    basePoints: 100,
    layers: 2,
    baseFraction: 0.66,
    layerFalloff: 0.42,
    peaks: 1,
    spread: 0.1,
    targetDifficulty: 0.18,
  },
  normal: {
    id: "normal",
    layoutId: "turtle",
    tileCount: 96,
    uniqueFaces: 24,
    basePoints: 250,
    layers: 3,
    baseFraction: 0.6,
    layerFalloff: 0.5,
    peaks: 2,
    spread: 0.38,
    targetDifficulty: 0.42,
  },
  hard: {
    id: "hard",
    layoutId: "turtle",
    tileCount: 120,
    uniqueFaces: 30,
    basePoints: 500,
    layers: 4,
    baseFraction: 0.56,
    layerFalloff: 0.56,
    peaks: 2,
    spread: 0.6,
    targetDifficulty: 0.64,
  },
  very_hard: {
    id: "very_hard",
    layoutId: "turtle",
    tileCount: 144,
    uniqueFaces: 36,
    basePoints: 1000,
    layers: 5,
    baseFraction: 0.52,
    layerFalloff: 0.62,
    peaks: 3,
    spread: 0.82,
    targetDifficulty: 0.85,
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
