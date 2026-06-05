"use client";

import { motion } from "framer-motion";
import { memo, useCallback } from "react";
import { Z_LIFT, Z_SHIFT_X } from "@/lib/game/boardLayout";
import { getTileFace } from "@/lib/game/tileThemes";
import type { TileInstance } from "@/lib/game/types";
import { TileFaceContent } from "./TileFaceContent";

type Tile3DProps = {
  tile: TileInstance;
  selected: boolean;
  hinted: boolean;
  onSelect: (id: string) => void;
  scale: number;
  originX: number;
  originY: number;
  minX: number;
  minY: number;
};

function Tile3DInner({
  tile,
  selected,
  hinted,
  onSelect,
  scale,
  originX,
  originY,
  minX,
  minY,
}: Tile3DProps) {
  const face = getTileFace(tile.faceId);
  const w = scale * 2;
  const h = scale * 2.35;
  // Stacked tiles are drawn up and to the left so each reveals the green edge of
  // the tile beneath it (see Z_LIFT / Z_SHIFT_X in boardLayout).
  const left =
    originX + (tile.position.x - minX) * scale - tile.position.z * scale * Z_SHIFT_X;
  const top =
    originY +
    (tile.position.y - minY) * scale -
    tile.position.z * scale * Z_LIFT;

  const handleClick = useCallback(() => {
    onSelect(tile.id);
  }, [onSelect, tile.id]);

  return (
    <motion.button
      type="button"
      onClick={handleClick}
      className={`tile-3d absolute touch-manipulation select-none ${
        selected ? "tile-3d-selected" : ""
      } ${hinted ? "tile-3d-hinted" : ""}`}
      style={{
        left,
        top,
        width: w,
        height: h,
        zIndex: tile.position.z * 20 + tile.position.x + tile.position.y,
      }}
      // Matched tiles are removed from `tiles`; AnimatePresence keeps them
      // mounted just long enough to play this shrink-and-fade as they vanish.
      exit={{ opacity: 0, scale: 0.3, transition: { duration: 0.2, ease: "easeOut" } }}
      aria-label={face.label}
    >
      <div className="tile-3d-inner">
        <div
          className={`tile-3d-face tile-3d-face-classic ${
            face.suit === "dots" ? "tile-3d-face-dots" : ""
          }`}
        >
          <TileFaceContent face={face} />
        </div>
      </div>
    </motion.button>
  );
}

export const Tile3D = memo(Tile3DInner, (prev, next) => {
  return (
    prev.tile.id === next.tile.id &&
    prev.tile.faceId === next.tile.faceId &&
    prev.selected === next.selected &&
    prev.hinted === next.hinted &&
    prev.scale === next.scale &&
    prev.originX === next.originX &&
    prev.originY === next.originY &&
    prev.minX === next.minX &&
    prev.minY === next.minY &&
    prev.onSelect === next.onSelect
  );
});
