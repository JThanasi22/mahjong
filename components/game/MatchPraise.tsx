"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

type MatchPraiseProps = {
  message: string | null;
  toastId: number;
};

export function MatchPraise({ message, toastId }: MatchPraiseProps) {
  const reduceMotion = useReducedMotion();
  const visible = message !== null;

  return (
    <div className="game-match-praise" aria-live="polite">
      <AnimatePresence mode="wait">
        {visible && (
          <motion.div
            key={toastId}
            className="game-match-praise-inner"
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -12, scale: 0.85 }}
            animate={
              reduceMotion
                ? { opacity: 1 }
                : { opacity: 1, y: 0, scale: 1 }
            }
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.95 }}
            transition={
              reduceMotion
                ? { duration: 0 }
                : { type: "spring", stiffness: 420, damping: 24 }
            }
          >
            <span className="game-match-praise-spark" aria-hidden />
            <span className="game-match-praise-spark game-match-praise-spark-2" aria-hidden />
            <span className="game-match-praise-spark game-match-praise-spark-3" aria-hidden />
            <p className="game-match-praise-text">{message}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
