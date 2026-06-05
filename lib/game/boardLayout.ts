import type { TileInstance } from "./types";

// Per stacked layer, a tile is drawn this much higher (Z_LIFT) and this much to
// the left (Z_SHIFT_X), both in tile-width units scaled by `scale`. The diagonal
// offset reveals the tiles beneath so stacking reads clearly. Tile3D applies the
// same constants when positioning; the metrics/layout below reserve room for it.
export const Z_LIFT = 0.72;
export const Z_SHIFT_X = 0.14;
const TILE_H_UNITS = 2.35;

export type BoardMetrics = {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  maxZ: number;
  spanX: number;
  spanY: number;
};

export type BoardLayout = {
  scale: number;
  width: number;
  height: number;
  originX: number;
  originY: number;
  minX: number;
  minY: number;
};

export function getBoardMetrics(tiles: TileInstance[]): BoardMetrics | null {
  if (tiles.length === 0) return null;
  let minX = Infinity;
  let maxX = 0;
  let minY = Infinity;
  let maxY = 0;
  let maxZ = 0;
  for (let i = 0; i < tiles.length; i++) {
    const p = tiles[i].position;
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
    if (p.z > maxZ) maxZ = p.z;
  }
  const spanX = maxX - minX + 4 + maxZ * Z_SHIFT_X;
  const spanY = maxY - minY + TILE_H_UNITS + maxZ * Z_LIFT;
  return { minX, maxX, minY, maxY, maxZ, spanX, spanY };
}

export function computeBoardLayout(
  metrics: BoardMetrics,
  availW: number,
  availH: number
): BoardLayout {
  const padding = 6;
  const innerW = Math.max(100, availW - padding);
  const innerH = Math.max(100, availH - padding);

  // The board's aspect ratio is generated to match the play area, so taking the
  // largest scale that fits both axes fills the space in both directions.
  const scaleX = innerW / metrics.spanX;
  const scaleY = innerH / metrics.spanY;
  let scale = Math.min(scaleX, scaleY);

  // Guard rails: keep tiles tappable on tiny boards, and avoid absurdly large
  // tiles on very large viewports (e.g. a handful of tiles on a desktop).
  const maxScale = 96;
  const minScale = 12;
  scale = Math.max(minScale, Math.min(maxScale, scale));

  const boardW =
    (metrics.maxX - metrics.minX + 2) * scale + metrics.maxZ * scale * Z_SHIFT_X;
  const boardH =
    (metrics.maxY - metrics.minY + TILE_H_UNITS) * scale +
    metrics.maxZ * scale * Z_LIFT;

  return {
    scale,
    width: innerW,
    height: innerH,
    // Tiles shift left as they stack, so push the origin right by the full shift
    // to keep the leftmost (highest) tile inside the viewport.
    originX: (innerW - boardW) / 2 + metrics.maxZ * scale * Z_SHIFT_X,
    originY: (innerH - boardH) / 2 + metrics.maxZ * scale * Z_LIFT * 0.5,
    minX: metrics.minX,
    minY: metrics.minY,
  };
}
