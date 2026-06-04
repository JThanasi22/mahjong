import { getTierConfig } from "../tiers";
import type { Position, Tier } from "../types";
import type { createRng } from "../rng";

type Rng = ReturnType<typeof createRng>;

// How many stacked layers each tier gets. Harder tiers build taller mounds.
const DEPTH_BY_TIER: Record<Tier, number> = {
  beginner: 2,
  normal: 3,
  hard: 3,
  very_hard: 4,
};

// Fraction of the tile budget placed on the flat base layer; the rest forms the
// stacked mounds. Tuned so the base rectangle dominates and reads as a board.
const BASE_FRACTION = 0.58;
// Each mound layer aims for this fraction of the layer directly below it.
const LAYER_FALLOFF = 0.55;

const keyXY = (p: { x: number; y: number }) => `${p.x},${p.y}`;

function neighborsXY(p: Position): Array<{ x: number; y: number }> {
  return [
    { x: p.x - 2, y: p.y },
    { x: p.x + 2, y: p.y },
    { x: p.x, y: p.y - 2 },
    { x: p.x, y: p.y + 2 },
  ];
}

function rect(z: number, cols: number, rows: number): Position[] {
  const out: Position[] = [];
  for (let cx = 0; cx < cols; cx++) {
    for (let cy = 0; cy < rows; cy++) {
      out.push({ x: cx * 2, y: cy * 2, z });
    }
  }
  return out;
}

// Strict erosion: keep only cells whose 4 grid-neighbours are all present.
// This drops the outer ring, so the next layer always sits strictly inside the
// one below — every upper tile is fully supported and the board tapers. It also
// guarantees the lower layer's outer ring is never covered (key for solvability).
function erode(layer: Position[]): Position[] {
  const present = new Set(layer.map(keyXY));
  return layer.filter((p) =>
    neighborsXY(p).every((n) => present.has(keyXY(n)))
  );
}

// BFS-grow a random connected region of `want` cells from a random start cell.
function growBlob(cells: Position[], want: number, rng: Rng): Position[] {
  if (want >= cells.length) return cells.slice();
  const present = new Set(cells.map(keyXY));
  const byKey = new Map(cells.map((c) => [keyXY(c), c] as const));
  const chosen = new Set<string>();
  const frontier: Position[] = [];

  const pushNeighbors = (p: Position) => {
    for (const n of neighborsXY(p)) {
      const k = keyXY(n);
      const cell = byKey.get(k);
      if (cell && present.has(k) && !chosen.has(k)) frontier.push(cell);
    }
  };

  const start = rng.pick(cells);
  chosen.add(keyXY(start));
  pushNeighbors(start);

  while (chosen.size < want && frontier.length > 0) {
    const cell = frontier.splice(rng.int(frontier.length), 1)[0];
    const k = keyXY(cell);
    if (chosen.has(k)) continue;
    chosen.add(k);
    pushNeighbors(cell);
  }

  return cells.filter((c) => chosen.has(keyXY(c)));
}

// Force the layout to exactly `target` tiles. Over-budget: drop the highest-z
// tiles (removing a top tile never unsupports anything). Under-budget: extend
// the flat base outward (added cells are uncovered ground = always valid).
function fitCount(positions: Position[], target: number): Position[] {
  if (positions.length === target) return positions;

  if (positions.length > target) {
    const sorted = positions
      .slice()
      .sort((a, b) => a.z - b.z || a.y - b.y || a.x - b.x);
    return sorted.slice(0, target);
  }

  const out = positions.slice();
  const base = out.filter((p) => p.z === 0);
  const present = new Set(base.map(keyXY));
  let maxX = 0;
  let maxY = 0;
  for (const p of base) {
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }

  let need = target - out.length;
  let x = maxX + 2;
  while (need > 0) {
    for (let y = 0; y <= maxY && need > 0; y += 2) {
      const k = `${x},${y}`;
      if (present.has(k)) continue;
      present.add(k);
      out.push({ x, y, z: 0 });
      need--;
    }
    x += 2;
  }
  return out;
}

// Build a random, depth-bearing board whose base rectangle is shaped to the
// play-area aspect ratio so the renderer fills both axes. Seeded via `rng`.
export function buildResponsiveLayout(
  tier: Tier,
  aspect: number,
  rng: Rng
): Position[] {
  const { tileCount } = getTierConfig(tier);
  const maxLayers = DEPTH_BY_TIER[tier];

  // Base rectangle: cols/rows ≈ aspect, cols*rows ≈ baseCount.
  const baseCount = Math.round(tileCount * BASE_FRACTION);
  const safeAspect = Math.max(0.3, Math.min(3, aspect));
  const cols = Math.max(4, Math.round(Math.sqrt(baseCount * safeAspect)));
  const rows = Math.max(4, Math.ceil(baseCount / cols));

  const layers: Position[][] = [rect(0, cols, rows)];

  for (let z = 1; z < maxLayers; z++) {
    const eroded = erode(layers[z - 1]);
    if (eroded.length < 6) break;
    const want = Math.min(
      eroded.length,
      Math.round(layers[z - 1].length * LAYER_FALLOFF)
    );
    if (want < 2) break;
    const blob = growBlob(eroded, want, rng);
    if (blob.length < 2) break;
    layers.push(blob.map((p) => ({ x: p.x, y: p.y, z })));
  }

  return fitCount(layers.flat(), tileCount);
}
