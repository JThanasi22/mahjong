import type { TileFace } from "@/lib/game/tileThemes";

type Props = {
  face: TileFace;
};

export function TileFaceContent({ face }: Props) {
  if (face.suit === "dots" && face.pipPositions?.length) {
    return (
      <div
        className="tile-pips"
        style={{ color: face.color }}
        aria-hidden
      >
        {face.pipPositions.map(([row, col], i) => (
          <span
            key={i}
            className="tile-pip"
            style={{ gridRow: row + 1, gridColumn: col + 1 }}
          />
        ))}
      </div>
    );
  }

  return (
    <>
      {face.top ? (
        <span className="tile-3d-top" style={{ color: face.color }}>
          {face.top}
        </span>
      ) : null}
      <span className="tile-3d-bottom" style={{ color: face.color }}>
        {face.bottom}
      </span>
    </>
  );
}
