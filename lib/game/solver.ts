import { canMatch, findMatchablePair, removeTiles } from "./engine";
import { getFreeTiles, isTileFree } from "./geometry";
import { createRng } from "./rng";
import type { TileInstance } from "./types";

type Rng = ReturnType<typeof createRng>;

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

// Simulate a careless player: at each step remove a *random* matchable pair of
// free tiles. Returns true if the board clears, false if it strands. Run several
// times, the fraction that strand estimates how punishing a board is — a key
// difficulty signal (see generator's scoreDifficulty). Unlike greedy/dfs this
// makes no attempt to play well, which is exactly what we want to measure.
export function naivePlayoutSolves(tiles: TileInstance[], rng: Rng): boolean {
  let state = tiles.slice();
  while (state.length > 0) {
    const free = getFreeTiles(state);
    const pairs: [TileInstance, TileInstance][] = [];
    for (let i = 0; i < free.length; i++) {
      for (let j = i + 1; j < free.length; j++) {
        if (canMatch(free[i], free[j])) pairs.push([free[i], free[j]]);
      }
    }
    if (pairs.length === 0) return false;
    const [a, b] = pairs[rng.int(pairs.length)];
    state = removeTiles(state, [a.id, b.id]);
  }
  return true;
}

// Boards produced by the generator are solvable *by construction* (it simulates
// a full solve while assigning faces). This is an independent confirmation:
// random playouts find a clearing sequence cheaply for the vast majority of
// solvable boards; a bounded systematic search backs them up for the rare
// tightly-constrained board where the random walk keeps stranding.
export function verifySolvable(tiles: TileInstance[]): boolean {
  const rng = createRng("verify");
  for (let i = 0; i < 24; i++) {
    if (naivePlayoutSolves(tiles, rng)) return true;
  }
  return dfsSolve(tiles, 12000);
}
