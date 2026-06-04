import { findMatchablePair, removeTiles } from "./engine";
import { isTileFree } from "./geometry";
import type { TileInstance } from "./types";

export function greedySolve(tiles: TileInstance[], maxSteps = 500): boolean {
  let state = [...tiles];
  let steps = 0;
  while (state.length > 0 && steps < maxSteps) {
    const pair = findMatchablePair(state);
    if (!pair) return false;
    state = removeTiles(state, [pair[0].id, pair[1].id]);
    steps++;
  }
  return state.length === 0;
}

export function dfsSolve(
  tiles: TileInstance[],
  maxNodes = 8000
): boolean {
  const stack: TileInstance[][] = [tiles];
  let nodes = 0;

  while (stack.length > 0 && nodes < maxNodes) {
    nodes++;
    const state = stack.pop()!;
    if (state.length === 0) return true;

    const freePairs: [TileInstance, TileInstance][] = [];
    const seen = new Set<string>();
    const free = state.filter((t) => isTileFree(t, state));

    for (let i = 0; i < free.length; i++) {
      for (let j = i + 1; j < free.length; j++) {
        if (free[i].faceId !== free[j].faceId) continue;
        const key = [free[i].id, free[j].id].sort().join("|");
        if (seen.has(key)) continue;
        seen.add(key);
        freePairs.push([free[i], free[j]]);
      }
    }

    if (freePairs.length === 0) continue;

    for (const pair of freePairs) {
      stack.push(removeTiles(state, [pair[0].id, pair[1].id]));
    }
  }

  return false;
}

export function verifySolvable(tiles: TileInstance[]): boolean {
  return dfsSolve(tiles);
}
