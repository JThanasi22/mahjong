import type { Position, TileInstance } from "./types";

const TILE_W = 2;
const TILE_H = 2;

export function posKey(p: Position): string {
  return `${p.x},${p.y},${p.z}`;
}

export function yRangesOverlap(a: Position, b: Position): boolean {
  return a.y < b.y + TILE_H && a.y + TILE_H > b.y;
}

export function footprintsOverlap(a: Position, b: Position): boolean {
  return (
    a.x < b.x + TILE_W &&
    a.x + TILE_W > b.x &&
    yRangesOverlap(a, b)
  );
}

function sidesBlockedAt(
  position: Position,
  occupied: Map<string, number>,
  allPositions: Position[]
): { left: boolean; right: boolean } {
  let left = false;
  let right = false;
  for (const other of allPositions) {
    if (!occupied.has(posKey(other)) || other.z !== position.z) continue;
    if (!yRangesOverlap(position, other)) continue;
    if (other.x + TILE_W === position.x) left = true;
    if (other.x === position.x + TILE_W) right = true;
  }
  return { left, right };
}

export function isCovered(tile: TileInstance, tiles: TileInstance[]): boolean {
  const p = tile.position;
  for (let i = 0; i < tiles.length; i++) {
    const other = tiles[i];
    if (other.id === tile.id || other.position.z <= p.z) continue;
    if (footprintsOverlap(p, other.position)) return true;
  }
  return false;
}

export function hasBlockingNeighbor(
  tile: TileInstance,
  tiles: TileInstance[],
  side: "left" | "right"
): boolean {
  const p = tile.position;
  for (let i = 0; i < tiles.length; i++) {
    const other = tiles[i];
    if (other.id === tile.id || other.position.z !== p.z) continue;
    if (!yRangesOverlap(p, other.position)) continue;
    if (side === "left" && other.position.x + TILE_W === p.x) return true;
    if (side === "right" && other.position.x === p.x + TILE_W) return true;
  }
  return false;
}

export function isTileFree(tile: TileInstance, tiles: TileInstance[]): boolean {
  if (isCovered(tile, tiles)) return false;
  const leftBlocked = hasBlockingNeighbor(tile, tiles, "left");
  const rightBlocked = hasBlockingNeighbor(tile, tiles, "right");
  return !leftBlocked || !rightBlocked;
}

export function getFreeTiles(tiles: TileInstance[]): TileInstance[] {
  const free: TileInstance[] = [];
  for (let i = 0; i < tiles.length; i++) {
    if (isTileFree(tiles[i], tiles)) free.push(tiles[i]);
  }
  return free;
}

export function isPlacementFree(
  position: Position,
  occupied: Map<string, number>,
  allPositions: Position[]
): boolean {
  const key = posKey(position);
  if (occupied.has(key)) return false;

  for (let i = 0; i < allPositions.length; i++) {
    const other = allPositions[i];
    if (other.z <= position.z) continue;
    if (footprintsOverlap(position, other) && !occupied.has(posKey(other))) {
      return false;
    }
  }

  const { left, right } = sidesBlockedAt(position, occupied, allPositions);
  return !left || !right;
}

export function getPlacementFree(
  allPositions: Position[],
  occupied: Map<string, number>
): Position[] {
  const free: Position[] = [];
  for (let i = 0; i < allPositions.length; i++) {
    const p = allPositions[i];
    if (isPlacementFree(p, occupied, allPositions)) free.push(p);
  }
  return free;
}
