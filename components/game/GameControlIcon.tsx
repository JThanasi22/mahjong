type ControlIconKind = "pause" | "resume" | "hint" | "newLevel" | "restart";

type Props = {
  kind: ControlIconKind;
};

export function GameControlIcon({ kind }: Props) {
  switch (kind) {
    case "pause":
      return (
        <svg className="game-control-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
          <rect x="6" y="5" width="4" height="14" rx="1" />
          <rect x="14" y="5" width="4" height="14" rx="1" />
        </svg>
      );
    case "resume":
      return (
        <svg className="game-control-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
          <path d="M8 5.5v13l11-6.5-11-6.5z" />
        </svg>
      );
    case "hint":
      return (
        <svg className="game-control-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
          <path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2Zm-2 15h4v2h-4v-2Z" />
        </svg>
      );
    case "newLevel":
      return (
        <svg
          className="game-control-icon"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden
        >
          <rect x="3" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" />
          <path strokeLinecap="round" d="M17.5 14v7M14 17.5h7" />
        </svg>
      );
    case "restart":
      return (
        <svg
          className="game-control-icon"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M4 12a8 8 0 0 1 13.5-5.7M20 7v5h-5M20 12a8 8 0 0 1-13.5 5.7M4 17v-5h5"
          />
        </svg>
      );
  }
}
