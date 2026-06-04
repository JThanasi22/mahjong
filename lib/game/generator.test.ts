import { describe, expect, it } from "vitest";
import { getBoardMetrics } from "./boardLayout";
import { generateLevel } from "./generator";
import { verifySolvable } from "./solver";
import { TIERS, getTierConfig } from "./tiers";

const ASPECTS = [0.5, 0.62, 0.8, 1.3];

describe("level generator", () => {
  it.each(TIERS)("generates valid, solvable %s levels", (tier) => {
    const want = getTierConfig(tier).tileCount;
    for (const aspect of ASPECTS) {
      for (let i = 0; i < 4; i++) {
        const board = generateLevel(tier, `test-${tier}-${i}`, aspect);

        // Exact, even tile count keeps tier difficulty/points consistent.
        expect(board.tiles.length).toBe(want);
        expect(board.tiles.length % 2).toBe(0);

        // Depth is restored (no longer a flat grid).
        const maxZ = Math.max(...board.tiles.map((t) => t.position.z));
        expect(maxZ).toBeGreaterThanOrEqual(1);

        // Core guarantee: every generated board is solvable.
        expect(verifySolvable(board.tiles)).toBe(true);
      }
    }
  });

  it("shapes the board to fill the play-area aspect ratio", () => {
    // The rendered board aspect (spanX/spanY) should track the requested
    // play-area aspect so the renderer fills both axes instead of leaving a band.
    for (const aspect of [0.55, 0.75, 1.3]) {
      const board = generateLevel("normal", "fill", aspect);
      const m = getBoardMetrics(board.tiles)!;
      const boardAspect = m.spanX / m.spanY;
      expect(boardAspect).toBeGreaterThan(aspect * 0.7);
      expect(boardAspect).toBeLessThan(aspect * 1.4);
    }
  });
});
