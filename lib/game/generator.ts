import { getFreeTiles, posKey } from "./geometry";
import { buildResponsiveLayout } from "./layouts";
import { createRng } from "./rng";
import { verifySolvable } from "./solver";
import { getTierConfig } from "./tiers";
import { TILE_FACES } from "./tileThemes";
import type { BoardState, Position, Tier, TileInstance } from "./types";

// Default portrait aspect used when no play area is known (SSR / Node callers).
const DEFAULT_ASPECT = 0.62;

const FACE_POOL: number[] = [];
for (const face of TILE_FACES) {
  for (let c = 0; c < 4; c++) {
    FACE_POOL.push(face.id);
  }
}

function buildPairFaces(
  pairCount: number,
  rng: ReturnType<typeof createRng>
): number[] {
  const out = rng.shuffle(FACE_POOL).slice(0, pairCount);
  // Pad defensively if the pool is ever smaller than the pair count.
  while (out.length < pairCount) out.push(FACE_POOL[out.length % FACE_POOL.length]);
  return out;
}

function toFauxTiles(positions: Position[]): TileInstance[] {
  return positions.map((position, i) => ({
    id: `t-${i}-${posKey(position)}`,
    position,
    faceId: 0,
  }));
}

// Assign faces so the board is *guaranteed* solvable.
//
// We simulate a solve on a blank board: repeatedly take two tiles that are free
// at the same moment and "remove" them, recording the pair. Replaying that exact
// order in the real game removes two free, face-matching tiles each step — always
// a legal move — and clears the board. We reuse `getFreeTiles` (the same logic
// the live game uses) so the simulation and real play agree.
//
// Tiles are removed highest-z first. Because the geometry tapers (every upper
// layer sits strictly inside the one below), a lower layer's outer ring is never
// covered, so there are always ≥2 free tiles until the board is empty — the
// simulation never strands. Returns null only if that invariant is somehow
// broken, in which case the caller retries.
function assignSolvable(
  faux: TileInstance[],
  rng: ReturnType<typeof createRng>
): Map<string, number> | null {
  const pairFaces = buildPairFaces(faux.length / 2, rng);
  const assignment = new Map<string, number>();
  let working = faux.slice();
  let pairIdx = 0;

  while (working.length > 0) {
    const free = getFreeTiles(working);
    if (free.length < 2) return null;
    free.sort((a, b) => b.position.z - a.position.z);

    const a = free[0];
    const b = free[1];
    const faceId = pairFaces[pairIdx++] ?? 0;
    assignment.set(posKey(a.position), faceId);
    assignment.set(posKey(b.position), faceId);

    const removed = new Set([a.id, b.id]);
    working = working.filter((t) => !removed.has(t.id));
  }

  return assignment;
}

function toTiles(
  faux: TileInstance[],
  assignment: Map<string, number>
): TileInstance[] {
  return faux.map((tile) => ({
    ...tile,
    faceId: assignment.get(posKey(tile.position)) ?? 0,
  }));
}

export function generateLevel(
  tier: Tier,
  seed: string,
  aspect: number = DEFAULT_ASPECT
): BoardState {
  const config = getTierConfig(tier);
  const bucket = aspect.toFixed(1);
  const attempts = tier === "very_hard" ? 24 : 16;

  for (let attempt = 0; attempt < attempts; attempt++) {
    const rng = createRng(`${seed}:${tier}:${bucket}:a${attempt}`);
    const positions = buildResponsiveLayout(tier, aspect, rng);
    if (positions.length % 2 !== 0) continue;

    const faux = toFauxTiles(positions);
    const assignment = assignSolvable(faux, rng);
    if (!assignment) continue;

    const tiles = toTiles(faux, assignment);
    if (!verifySolvable(tiles)) continue;

    return {
      tiles,
      seed: attempt === 0 ? seed : `${seed}-a${attempt}`,
      tier,
      layoutId: config.layoutId,
    };
  }

  throw new Error(`Failed to generate level for tier ${tier}`);
}

export function newGameSeed(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
