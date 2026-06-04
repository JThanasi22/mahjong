"use client";

import {
  computeBoardLayout,
  getBoardMetrics,
} from "@/lib/game/boardLayout";
import { estimateAvailableArea } from "@/lib/game/playArea";
import { AnimatePresence } from "framer-motion";
import { memo, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { TileInstance } from "@/lib/game/types";
import { Tile3D } from "./Tile3D";

type BoardProps = {
  // Board is remounted per level (via a React `key` in GameClient), so the
  // initial `tiles` here is always the full freshly-generated board.
  tiles: TileInstance[];
  selectedId: string | null;
  hintIds: [string, string] | null;
  onSelect: (id: string) => void;
};

function measureSlot(el: HTMLElement): { w: number; h: number } | null {
  const slot = el.closest(".game-board-slot") as HTMLElement | null;
  const target = slot ?? el;
  const w = target.clientWidth;
  let h = target.clientHeight;
  if (slot) {
    const pb = parseFloat(getComputedStyle(slot).paddingBottom) || 0;
    h = slot.clientHeight - pb;
  }
  if (w < 40 || h < 40) return null;
  return { w: Math.floor(w), h: Math.floor(h) };
}

function BoardInner({
  tiles,
  selectedId,
  hintIds,
  onSelect,
}: BoardProps) {
  const areaRef = useRef<HTMLDivElement>(null);
  const [areaSize, setAreaSize] = useState(estimateAvailableArea);

  useLayoutEffect(() => {
    const el = areaRef.current;
    if (!el) return;

    let rafId = 0;

    const apply = () => {
      const next = measureSlot(el);
      if (!next) return;
      setAreaSize(next);
    };

    const schedule = () => {
      apply();
      rafId = requestAnimationFrame(apply);
    };

    schedule();
    const ro = new ResizeObserver(schedule);
    ro.observe(el);
    const slot = el.closest(".game-board-slot");
    if (slot) ro.observe(slot);

    window.addEventListener("resize", schedule, { passive: true });
    window.addEventListener("orientationchange", schedule);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener("resize", schedule);
      window.removeEventListener("orientationchange", schedule);
    };
  }, []);

  // Tile size is captured once, from the full board at level creation. Because
  // Board remounts per level, this initializer runs exactly once per level with
  // the complete tile set — so removing tiles during play never resizes them.
  const [baseMetrics] = useState(() => getBoardMetrics(tiles));

  const layout = useMemo(() => {
    if (!baseMetrics) return null;
    return computeBoardLayout(baseMetrics, areaSize.w, areaSize.h);
  }, [baseMetrics, areaSize]);

  const hintA = hintIds?.[0] ?? null;
  const hintB = hintIds?.[1] ?? null;

  return (
    <div ref={areaRef} className="board-area">
      <div className="board-viewport">
        <div className="board-stage board-stage-felt relative">
          <AnimatePresence initial={false}>
            {layout &&
              tiles.map((tile) => (
                <Tile3D
                  key={tile.id}
                  tile={tile}
                  selected={selectedId === tile.id}
                  hinted={tile.id === hintA || tile.id === hintB}
                  onSelect={onSelect}
                  scale={layout.scale}
                  originX={layout.originX}
                  originY={layout.originY}
                  minX={layout.minX}
                  minY={layout.minY}
                />
              ))}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

export const Board = memo(BoardInner);
