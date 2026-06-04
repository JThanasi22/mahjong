export type Suit = "chars" | "bamboo" | "dots" | "wind" | "dragon" | "flower" | "season";

export type PipPosition = [row: number, col: number];

export type TileFace = {
  id: number;
  suit: Suit;
  label: string;
  top: string;
  bottom: string;
  color: string;
  accent: string;
  pipPositions?: PipPosition[];
};

const CHARS = "一二三四五六七八九";
const BAMBOO = ["🎋", "②", "③", "④", "⑤", "⑥", "⑦", "⑧", "⑨"];

function dotPipLayout(rank: number): PipPosition[] {
  const layouts: Record<number, PipPosition[]> = {
    1: [[1, 1]],
    2: [
      [0, 2],
      [2, 0],
    ],
    3: [
      [0, 0],
      [1, 1],
      [2, 2],
    ],
    4: [
      [0, 0],
      [0, 2],
      [2, 0],
      [2, 2],
    ],
    5: [
      [0, 0],
      [0, 2],
      [1, 1],
      [2, 0],
      [2, 2],
    ],
    6: [
      [0, 0],
      [1, 0],
      [2, 0],
      [0, 2],
      [1, 2],
      [2, 2],
    ],
    7: [
      [0, 0],
      [0, 1],
      [0, 2],
      [1, 1],
      [2, 0],
      [2, 1],
      [2, 2],
    ],
    8: [
      [0, 0],
      [0, 1],
      [0, 2],
      [1, 0],
      [1, 2],
      [2, 0],
      [2, 1],
      [2, 2],
    ],
    9: [
      [0, 0],
      [0, 1],
      [0, 2],
      [1, 0],
      [1, 1],
      [1, 2],
      [2, 0],
      [2, 1],
      [2, 2],
    ],
  };
  return layouts[rank] ?? [[1, 1]];
}

function charTile(id: number, rank: number): TileFace {
  return {
    id,
    suit: "chars",
    label: `Wan ${rank}`,
    top: String(rank),
    bottom: CHARS[rank - 1],
    color: "#b91c1c",
    accent: "#7f1d1d",
  };
}

function bambooTile(id: number, rank: number): TileFace {
  return {
    id,
    suit: "bamboo",
    label: `Bamboo ${rank}`,
    top: rank === 1 ? "🐦" : String(rank),
    bottom: rank === 1 ? "Bamboo" : BAMBOO[rank - 1],
    color: "#15803d",
    accent: "#14532d",
  };
}

function dotTile(id: number, rank: number): TileFace {
  const colors = ["#1d4ed8", "#b91c1c", "#15803d"];
  return {
    id,
    suit: "dots",
    label: `Dots ${rank}`,
    top: "",
    bottom: "",
    pipPositions: dotPipLayout(rank),
    color: colors[(rank - 1) % 3],
    accent: "#1e3a5f",
  };
}

const WINDS = [
  { label: "East", char: "東" },
  { label: "South", char: "南" },
  { label: "West", char: "西" },
  { label: "North", char: "北" },
];

const DRAGONS = [
  { label: "Red", char: "中", color: "#b91c1c" },
  { label: "Green", char: "發", color: "#15803d" },
  { label: "White", char: "□", color: "#475569" },
];

const FLOWERS = ["Plum", "Orchid", "Chrysanthemum", "Bamboo"];
const SEASONS = ["Spring", "Summer", "Autumn", "Winter"];

export const TILE_FACES: TileFace[] = [];

let id = 0;
for (let r = 1; r <= 9; r++) TILE_FACES.push(charTile(id++, r));
for (let r = 1; r <= 9; r++) TILE_FACES.push(bambooTile(id++, r));
for (let r = 1; r <= 9; r++) TILE_FACES.push(dotTile(id++, r));
for (const w of WINDS) {
  TILE_FACES.push({
    id: id++,
    suit: "wind",
    label: w.label,
    top: w.label[0],
    bottom: w.char,
    color: "#1e3a5f",
    accent: "#0f172a",
  });
}
for (const d of DRAGONS) {
  TILE_FACES.push({
    id: id++,
    suit: "dragon",
    label: d.label,
    top: d.label[0],
    bottom: d.char,
    color: d.color,
    accent: "#0f172a",
  });
}
for (const f of FLOWERS) {
  TILE_FACES.push({
    id: id++,
    suit: "flower",
    label: f,
    top: "❀",
    bottom: f[0],
    color: "#a21caf",
    accent: "#701a75",
  });
}
for (const s of SEASONS) {
  TILE_FACES.push({
    id: id++,
    suit: "season",
    label: s,
    top: "季",
    bottom: s[0],
    color: "#c2410c",
    accent: "#9a3412",
  });
}

export const FLOWER_IDS = new Set(
  TILE_FACES.filter((f) => f.suit === "flower").map((f) => f.id)
);
export const SEASON_IDS = new Set(
  TILE_FACES.filter((f) => f.suit === "season").map((f) => f.id)
);

export function getTileFace(faceId: number): TileFace {
  return TILE_FACES[faceId % TILE_FACES.length];
}
