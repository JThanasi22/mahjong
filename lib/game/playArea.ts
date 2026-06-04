// Shared estimate of the play-area (board slot) size.
//
// Level generation only needs the *aspect ratio* of the available area so it can
// shape the board to fill it; Board.tsx still measures the real pixel size for
// the final scale. Keeping this estimate in one place means the generator and
// the renderer agree on what "the available space" is.

const REM = 16;

// Vertical chrome subtracted to estimate the *board area* height. This must
// match what Board.tsx's `measureSlot` actually yields, which is the slot's
// `min-height` (app/globals.css `.game-board-slot`) minus its `padding-bottom`:
//   slot min-height = 100dvh - toolbar - nav - controls - 5.5rem
//   board area      = slot height - padding-bottom(controls + 0.35rem)
// so the controls-dock height is reserved twice. Getting this right keeps the
// generated board aspect aligned with the real area so it fills both axes.
const VERTICAL_CHROME_PX =
  3.25 * REM + // --app-toolbar-h
  3.75 * REM + // --bottom-nav-h
  4.5 * REM + // --game-controls-h (slot min-height)
  4.5 * REM + // --game-controls-h again (slot padding-bottom for the fixed dock)
  5.5 * REM + // HUD + assorted slack
  0.35 * REM; // padding-bottom extra

const MAX_CONTENT_W = 32 * REM; // .play-page max-width
const HORIZONTAL_PADDING_PX = 2 * REM; // .play-page left + right padding (1rem each)

// Portrait fallback used during SSR and in Node (tests/scripts) where there is
// no window to measure.
const PORTRAIT_DEFAULT = { w: 360, h: 480 } as const;

export function estimateAvailableArea(): { w: number; h: number } {
  if (typeof window === "undefined") return { ...PORTRAIT_DEFAULT };
  const w = Math.min(window.innerWidth, MAX_CONTENT_W) - HORIZONTAL_PADDING_PX;
  const h = window.innerHeight - VERTICAL_CHROME_PX;
  return {
    w: Math.max(120, Math.floor(w)),
    h: Math.max(160, Math.floor(h)),
  };
}

export function playAreaAspect(w: number, h: number): number {
  return w / h;
}

// Quantizes the aspect ratio so that small resizes do not change the bucket
// (and therefore do not trigger a board regeneration); ~0.1 granularity.
export function aspectBucket(w: number, h: number): string {
  return (w / h).toFixed(1);
}
