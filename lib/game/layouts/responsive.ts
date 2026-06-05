import { getTierConfig } from "../tiers";
import type { Position, Tier } from "../types";
import type { createRng } from "../rng";

type Rng = ReturnType<typeof createRng>;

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

// Grow `peaks` separate connected mounds that together total ~`want` cells.
// Each peak is a blob grown from the cells not yet used by earlier peaks, so the
// layer becomes several distinct hills instead of one smooth dome — harder tiers
// read as more complex terrain. Falls back to a single blob when peaks <= 1.
function growPeaks(
  cells: Position[],
  want: number,
  peaks: number,
  rng: Rng
): Position[] {
  if (peaks <= 1 || want >= cells.length) return growBlob(cells, want, rng);

  const chosen: Position[] = [];
  const used = new Set<string>();
  let remaining = want;
  let pool = cells.slice();

  for (let p = 0; p < peaks && remaining > 0 && pool.length > 0; p++) {
    // Last peak takes whatever is left; earlier peaks take an even share.
    const share =
      p === peaks - 1
        ? remaining
        : Math.max(2, Math.round(remaining / (peaks - p)));
    const blob = growBlob(pool, Math.min(share, pool.length), rng);
    for (const c of blob) {
      chosen.push(c);
      used.add(keyXY(c));
    }
    remaining -= blob.length;
    pool = pool.filter((c) => !used.has(keyXY(c)));
  }

  return chosen;
}

// Force the layout to exactly `target` tiles. Over-budget (only minor rounding,
// since layers are capped by the remaining budget below): drop the highest-z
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
// play-area aspect ratio so the renderer fills both axes. The tier config drives
// how complex the structure is: base size, how much each layer covers the one
// below, how many separate peaks, and how tall it may grow. Seeded via `rng`.
//
// Tiles are consumed bottom-up against the tier's budget (`tileCount`): lower
// layers fill toward their falloff cap before the next layer starts, so the
// budget is never overshot across layers — the topmost layer takes the leftover
// and is the only partial one. That keeps `fitCount` from ever decapitating the
// mound (it only extends the base when the geometry can't stack enough).
export function buildResponsiveLayout(
  tier: Tier,
  aspect: number,
  rng: Rng
): Position[] {
  const cfg = getTierConfig(tier);
  const target = cfg.tileCount;

  // Base rectangle: cols/rows ≈ aspect, cols*rows ≈ baseCount.
  const baseCount = Math.round(target * cfg.baseFraction);
  const safeAspect = Math.max(0.3, Math.min(3, aspect));
  const cols = Math.max(4, Math.round(Math.sqrt(baseCount * safeAspect)));
  const rows = Math.max(4, Math.ceil(baseCount / cols));

  const layers: Position[][] = [rect(0, cols, rows)];
  let placed = layers[0].length;

  for (let z = 1; z < cfg.layers; z++) {
    if (placed >= target) break;
    const eroded = erode(layers[z - 1]);
    if (eroded.length < 4) break;

    const remaining = target - placed;
    const want = Math.min(
      eroded.length,
      Math.round(layers[z - 1].length * cfg.layerFalloff),
      remaining
    );
    if (want < 2) break;

    // Cap peaks so each has room for a meaningful mound (~a 3x3 footprint).
    const peaks = Math.min(cfg.peaks, Math.max(1, Math.floor(eroded.length / 9)));
    const blob = growPeaks(eroded, want, peaks, rng);
    if (blob.length < 2) break;

    layers.push(blob.map((p) => ({ x: p.x, y: p.y, z })));
    placed += blob.length;
  }

  return fitCount(layers.flat(), target);
}
