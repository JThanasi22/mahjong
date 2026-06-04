import { FLOWER_IDS, SEASON_IDS } from "./tileThemes";
import { getFreeTiles, isTileFree } from "./geometry";
import type { BoardState, TileInstance, Tier } from "./types";

export function canMatch(a: TileInstance, b: TileInstance): boolean {
  if (a.id === b.id) return false;
  if (a.faceId === b.faceId) return true;
  if (FLOWER_IDS.has(a.faceId) && FLOWER_IDS.has(b.faceId)) return true;
  if (SEASON_IDS.has(a.faceId) && SEASON_IDS.has(b.faceId)) return true;
  return false;
}

export function findMatchablePair(
  tiles: TileInstance[]
): [TileInstance, TileInstance] | null {
  const free = getFreeTiles(tiles);
  for (let i = 0; i < free.length; i++) {
    for (let j = i + 1; j < free.length; j++) {
      if (canMatch(free[i], free[j])) return [free[i], free[j]];
    }
  }
  return null;
}

export function removeTiles(
  tiles: TileInstance[],
  ids: [string, string]
): TileInstance[] {
  const set = new Set(ids);
  return tiles.filter((t) => !set.has(t.id));
}

export function isWin(tiles: TileInstance[]): boolean {
  return tiles.length === 0;
}

export function isStuck(tiles: TileInstance[]): boolean {
  return tiles.length > 0 && findMatchablePair(tiles) === null;
}

export function trySelectPair(
  tiles: TileInstance[],
  selectedId: string | null,
  clickedId: string
): {
  tiles: TileInstance[];
  selectedId: string | null;
  matched: boolean;
  invalid: boolean;
} {
  const clicked = tiles.find((t) => t.id === clickedId);
  if (!clicked || !isTileFree(clicked, tiles)) {
    return { tiles, selectedId, matched: false, invalid: true };
  }

  if (!selectedId) {
    return { tiles, selectedId: clickedId, matched: false, invalid: false };
  }

  if (selectedId === clickedId) {
    return { tiles, selectedId: null, matched: false, invalid: false };
  }

  const first = tiles.find((t) => t.id === selectedId);
  if (!first || !isTileFree(first, tiles)) {
    return { tiles, selectedId: clickedId, matched: false, invalid: false };
  }

  if (!canMatch(first, clicked)) {
    return { tiles, selectedId: clickedId, matched: false, invalid: true };
  }

  return {
    tiles: removeTiles(tiles, [first.id, clicked.id]),
    selectedId: null,
    matched: true,
    invalid: false,
  };
}

export function getHintPair(
  tiles: TileInstance[]
): [TileInstance, TileInstance] | null {
  return findMatchablePair(tiles);
}

export function createBoardMeta(
  tier: Tier,
  seed: string,
  layoutId: string
): Pick<BoardState, "seed" | "tier" | "layoutId"> {
  return { seed, tier, layoutId };
}
