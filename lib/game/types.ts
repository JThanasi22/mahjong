export type Tier = "beginner" | "normal" | "hard" | "very_hard";

export type Position = {
  x: number;
  y: number;
  z: number;
};

export type TileInstance = {
  id: string;
  position: Position;
  faceId: number;
};

export type BoardState = {
  tiles: TileInstance[];
  seed: string;
  tier: Tier;
  layoutId: string;
};

export type GameAction =
  | { type: "select"; tileId: string }
  | { type: "deselect" }
  | { type: "remove_pair"; tileIds: [string, string] };
