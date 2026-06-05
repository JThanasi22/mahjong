import { getFreeTiles, isCovered, posKey } from "./geometry";
import { buildResponsiveLayout } from "./layouts";
import { createRng } from "./rng";
import { naivePlayoutSolves } from "./solver";
import { getTierConfig, type TierConfig } from "./tiers";
import { TILE_FACES } from "./tileThemes";
import type { BoardState, Position, Tier, TileInstance } from "./types";

type Rng = ReturnType<typeof createRng>;

// Default portrait aspect used when no play area is known (SSR / Node callers).
const DEFAULT_ASPECT = 0.62;

const DISTINCT_FACE_IDS: number[] = TILE_FACES.map((f) => f.id);

// Pick `uniqueFaces` distinct faces and spread `pairCount` pairs across them as
// evenly as possible. With uniqueFaces = pairCount/2 (the tier default) each face
// gets exactly two pairs — i.e. the classic four physical copies — so every face
// carries a decoy you can mis-match. (The previous version sliced a shuffled pool
// and gave faces a random 0–4 copies, making difficulty inconsistent.)
function buildPairFaces(
  pairCount: number,
  uniqueFaces: number,
  rng: Rng
): number[] {
  const count = Math.max(1, Math.min(uniqueFaces, DISTINCT_FACE_IDS.length));
  const faces = rng.shuffle(DISTINCT_FACE_IDS).slice(0, count);
  const out: number[] = [];
  for (let i = 0; i < pairCount; i++) out.push(faces[i % faces.length]);
  return rng.shuffle(out);
}

function toFauxTiles(positions: Position[]): TileInstance[] {
  return positions.map((position, i) => ({
    id: `t-${i}-${posKey(position)}`,
    position,
    faceId: 0,
  }));
}

function dist2(a: Position, b: Position): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
}

// Assign faces so the board is *guaranteed* solvable.
//
// We simulate a solve on a blank board: repeatedly take two tiles that are free
// at the same moment and "remove" them, recording the pair. Replaying that exact
// order in the real game removes two free, face-matching tiles each step — always
// a legal move — and clears the board. We reuse `getFreeTiles` (the same logic
// the live game uses) so the simulation and real play agree.
//
// One tile of each pair is always the highest-z free tile, so we keep peeling the
// mound top-down (the taper invariant from the layout guarantees ≥2 free tiles
// remain). The *partner* is where difficulty comes from: with probability
// `spread` we pick the free tile farthest away (in plane distance and depth)
// rather than the next tile on top. That scatters a pair's two matching tiles
// across the board and across layers, so the solver/player must expose distant
// tiles in the right order instead of clearing obvious adjacent twins. Returns
// null if the simulation ever strands, in which case the caller retries.
function assignSolvable(
  faux: TileInstance[],
  rng: Rng,
  uniqueFaces: number,
  spread: number
): Map<string, number> | null {
  const pairFaces = buildPairFaces(faux.length / 2, uniqueFaces, rng);
  const assignment = new Map<string, number>();
  let working = faux.slice();
  let pairIdx = 0;

  while (working.length > 0) {
    const free = getFreeTiles(working);
    if (free.length < 2) return null;
    free.sort((a, b) => b.position.z - a.position.z);

    const a = free[0];
    let b = free[1];
    if (free.length > 2 && rng.next() < spread) {
      let bestD = -1;
      for (let k = 1; k < free.length; k++) {
        // Plane distance plus a depth bonus, so matches also span layers.
        const d =
          dist2(a.position, free[k].position) +
          Math.abs(a.position.z - free[k].position.z) * 6;
        if (d > bestD) {
          bestD = d;
          b = free[k];
        }
      }
    }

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

// Estimate how hard a finished board is, on a 0..1 scale, from three signals:
//  - trap rate: fraction of careless random playouts that strand (the strongest
//    signal — it measures how easy it is to lose by playing without planning),
//  - coverage: share of tiles pinned under another tile (more burial = harder),
//  - tightness: fewer free tiles up front means fewer safe moves to choose from.
function scoreDifficulty(tiles: TileInstance[], rng: Rng): number {
  const total = tiles.length;
  if (total === 0) return 0;

  let covered = 0;
  for (const t of tiles) if (isCovered(t, tiles)) covered++;
  const coverage = covered / total;
  const freeRatio = getFreeTiles(tiles).length / total;

  const trials = total > 110 ? 3 : 4;
  let stuck = 0;
  for (let i = 0; i < trials; i++) {
    if (!naivePlayoutSolves(tiles, rng)) stuck++;
  }
  const trap = stuck / trials;

  const score = 0.45 * trap + 0.35 * coverage + 0.2 * (1 - freeRatio);
  return Math.max(0, Math.min(1, score));
}

export function generateLevel(
  tier: Tier,
  seed: string,
  aspect: number = DEFAULT_ASPECT
): BoardState {
  const config: TierConfig = getTierConfig(tier);
  const bucket = aspect.toFixed(1);
  const maxAttempts = tier === "very_hard" ? 28 : 20;
  const wantCandidates = 4;

  type Candidate = { tiles: TileInstance[]; seed: string; score: number };
  const candidates: Candidate[] = [];

  // Generate a handful of solvable candidates, then keep the one whose estimated
  // difficulty best matches this tier's target band. Variety comes from the
  // per-attempt seed driving both the structure and the spread-based pairing,
  // so candidates span a range of difficulties to choose from.
  for (
    let attempt = 0;
    attempt < maxAttempts && candidates.length < wantCandidates;
    attempt++
  ) {
    const rng = createRng(`${seed}:${tier}:${bucket}:a${attempt}`);
    const positions = buildResponsiveLayout(tier, aspect, rng);
    if (positions.length % 2 !== 0) continue;

    const faux = toFauxTiles(positions);
    const assignment = assignSolvable(
      faux,
      rng,
      config.uniqueFaces,
      config.spread
    );
    // A non-null assignment means the board is solvable by construction.
    if (!assignment) continue;

    const tiles = toTiles(faux, assignment);
    candidates.push({
      tiles,
      seed: attempt === 0 ? seed : `${seed}-a${attempt}`,
      score: scoreDifficulty(tiles, rng),
    });
  }

  if (candidates.length === 0) {
    throw new Error(`Failed to generate level for tier ${tier}`);
  }

  candidates.sort(
    (x, y) =>
      Math.abs(x.score - config.targetDifficulty) -
      Math.abs(y.score - config.targetDifficulty)
  );
  const best = candidates[0];

  return {
    tiles: best.tiles,
    seed: best.seed,
    tier,
    layoutId: config.layoutId,
  };
}

export function newGameSeed(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
