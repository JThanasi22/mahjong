"use client";

import { useAuth } from "@clerk/nextjs";
import { useTranslations } from "next-intl";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter } from "@/i18n/navigation";
import { Board } from "./Board";
import { GameControlIcon } from "./GameControlIcon";
import { MatchPraise } from "./MatchPraise";
import { trySelectPair, getHintPair, isWin } from "@/lib/game/engine";
import {
  createMatchStreakState,
  onInvalidPick,
  onSuccessfulMatch,
  resetMatchStreak,
  type PraiseKey,
} from "@/lib/game/matchStreak";
import { generateLevel, newGameSeed } from "@/lib/game/generator";
import { aspectBucket, estimateAvailableArea } from "@/lib/game/playArea";
import { calcPoints, getTierConfig } from "@/lib/game/tiers";
import type { Tier, TileInstance } from "@/lib/game/types";
import {
  addGuestPoints,
  getOrCreateGuestId,
} from "@/lib/storage/db";
import { recordCompletedRun, registerOnlineSync } from "@/lib/storage/sync";

type GameClientProps = {
  tier: Tier;
  initialSeed?: string;
};

export function GameClient({ tier, initialSeed }: GameClientProps) {
  const t = useTranslations("game");
  const router = useRouter();
  const { isSignedIn } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [seed, setSeed] = useState(initialSeed ?? "");
  const [tiles, setTiles] = useState<TileInstance[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hintIds, setHintIds] = useState<[string, string] | null>(null);
  const [usedHint, setUsedHint] = useState(false);
  const [startedAt, setStartedAt] = useState(0);
  const [won, setWon] = useState(false);
  const [wonPoints, setWonPoints] = useState(0);
  const [shake, setShake] = useState(false);
  const [paused, setPaused] = useState(false);
  // Increments on every generated board so <Board> remounts per level and
  // captures a fresh tile size (it stays fixed for the rest of that level).
  const [levelKey, setLevelKey] = useState(0);
  const [praiseMessage, setPraiseMessage] = useState<string | null>(null);
  const [praiseToastId, setPraiseToastId] = useState(0);
  const shakeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const praiseHideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const matchStreakRef = useRef(createMatchStreakState());
  const lastPraiseShownAt = useRef(0);
  // Base seed + aspect bucket the current board was generated for, so we can
  // reshape it (regenerate) when the device is rotated to a new orientation.
  const baseSeedRef = useRef(initialSeed ?? "");
  const bucketRef = useRef<string | null>(null);

  const applyBoard = useCallback((nextSeed: string) => {
    baseSeedRef.current = nextSeed;
    const { w, h } = estimateAvailableArea();
    bucketRef.current = aspectBucket(w, h);
    const board = generateLevel(tier, nextSeed, w / h);
    setSeed(board.seed);
    setLevelKey((k) => k + 1);
    setTiles(board.tiles);
    setSelectedId(null);
    setHintIds(null);
    setUsedHint(false);
    setWon(false);
    setWonPoints(0);
    setStartedAt(Date.now());
    setPaused(false);
    setIsLoading(false);
    matchStreakRef.current = resetMatchStreak();
    setPraiseMessage(null);
  }, [tier]);

  const loadLevel = useCallback(
    (nextSeed: string) => {
      setIsLoading(true);
      try {
        applyBoard(nextSeed);
      } catch {
        setIsLoading(false);
      }
    },
    [applyBoard]
  );

  useEffect(() => {
    loadLevel(initialSeed ?? newGameSeed());
  }, [tier, initialSeed, loadLevel]);

  useEffect(() => {
    return registerOnlineSync();
  }, []);

  // After a win, leave the message up for 3s so it can be read, then send the
  // player back to the home page. Cancelled if they navigate away first.
  useEffect(() => {
    if (!won) return;
    const id = setTimeout(() => router.push("/"), 3000);
    return () => clearTimeout(id);
  }, [won, router]);

  // Reshape the board to fill the screen after an orientation change. Minor
  // resizes only change the bucket-quantized aspect when significant, and the
  // Board itself rescales for everything smaller, so this fires rarely.
  useEffect(() => {
    const onResize = () => {
      if (won) return;
      const { w, h } = estimateAvailableArea();
      if (aspectBucket(w, h) === bucketRef.current) return;
      loadLevel(baseSeedRef.current);
    };
    window.addEventListener("resize", onResize, { passive: true });
    window.addEventListener("orientationchange", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("orientationchange", onResize);
    };
  }, [won, loadLevel]);

  useEffect(() => {
    return () => {
      if (praiseHideTimer.current) clearTimeout(praiseHideTimer.current);
    };
  }, []);

  const showPraise = useCallback(
    (key: PraiseKey) => {
      const now = Date.now();
      if (now - lastPraiseShownAt.current < 1000) return;
      lastPraiseShownAt.current = now;
      setPraiseMessage(t(`praise.${key}`));
      setPraiseToastId(now);
      if (praiseHideTimer.current) clearTimeout(praiseHideTimer.current);
      praiseHideTimer.current = setTimeout(() => setPraiseMessage(null), 1400);
    },
    [t]
  );

  const finishGame = useCallback(async () => {
    const durationMs = Date.now() - startedAt;
    const points = calcPoints(tier, durationMs, usedHint);
    setWon(true);
    setWonPoints(points);
    const guestId = getOrCreateGuestId();
    await addGuestPoints(guestId, points, tier, seed);
    await recordCompletedRun(
      { tier, seed, pointsEarned: points, durationMs },
      !!isSignedIn
    );
  }, [startedAt, tier, usedHint, seed, isSignedIn]);

  const handleSelect = useCallback(
    (id: string) => {
      if (paused || won || isLoading) return;
      const result = trySelectPair(tiles, selectedId, id);
      if (result.invalid) {
        matchStreakRef.current = onInvalidPick();
        if (shakeTimer.current) clearTimeout(shakeTimer.current);
        setShake(true);
        shakeTimer.current = setTimeout(() => setShake(false), 350);
      }
      setSelectedId(result.selectedId);
      if (result.tiles !== tiles) setTiles(result.tiles);
      if (result.matched) {
        setHintIds(null);
        const { state, praiseKey } = onSuccessfulMatch(
          matchStreakRef.current,
          Date.now()
        );
        matchStreakRef.current = state;
        if (praiseKey) showPraise(praiseKey);
      }
      if (isWin(result.tiles)) void finishGame();
    },
    [paused, won, isLoading, tiles, selectedId, finishGame, showPraise]
  );

  const handleHint = useCallback(() => {
    if (paused || won || isLoading) return;
    const pair = getHintPair(tiles);
    if (pair) {
      setHintIds([pair[0].id, pair[1].id]);
      setUsedHint(true);
    }
  }, [paused, won, isLoading, tiles]);

  const handleNewLevel = useCallback(() => {
    loadLevel(newGameSeed());
  }, [loadLevel]);

  const tierLabel = useMemo(() => getTierConfig(tier), [tier]);

  return (
    <>
      <div
        className={`game-play-layout ${shake ? "game-shake" : ""}`}
      >
        <MatchPraise message={praiseMessage} toastId={praiseToastId} />
        <div className="game-hud">
          <div className="text-sm text-gold/90">
            {isLoading
              ? t("loading")
              : t("tilesLeft", { count: tiles.length })}
          </div>
          <div className="text-sm font-semibold text-cream">
            {t("points")}: {tierLabel.basePoints}+
          </div>
        </div>

        <div className="game-board-slot">
          <Board
            key={levelKey}
            tiles={tiles}
            selectedId={selectedId}
            hintIds={hintIds}
            onSelect={handleSelect}
          />
          {isLoading && (
            <div className="game-board-loading-overlay">
              <span className="text-sm text-cream/70">{t("loading")}</span>
            </div>
          )}
        </div>

        {won && (
          <div className="game-win-overlay">
            <div className="win-banner rounded-xl p-4 text-center">
              <p className="text-xl font-bold text-gold">{t("win")}</p>
              <p className="text-cream">
                {t("wonPoints", { points: wonPoints })}
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="game-controls-dock">
        <div className="game-controls grid grid-cols-4 gap-2">
          <button
            type="button"
            className="btn-secondary game-control-btn"
            onClick={() => setPaused((p) => !p)}
            disabled={isLoading || tiles.length === 0}
            aria-label={paused ? t("resume") : t("pause")}
          >
            <GameControlIcon kind={paused ? "resume" : "pause"} />
          </button>
          <button
            type="button"
            className="btn-secondary game-control-btn"
            onClick={handleHint}
            disabled={isLoading || tiles.length === 0}
            aria-label={t("hint")}
          >
            <GameControlIcon kind="hint" />
          </button>
          <button
            type="button"
            className="btn-secondary game-control-btn"
            onClick={handleNewLevel}
            disabled={isLoading}
            aria-label={t("newLevel")}
          >
            <GameControlIcon kind="newLevel" />
          </button>
          <button
            type="button"
            className="btn-primary game-control-btn"
            onClick={handleNewLevel}
            disabled={isLoading}
            aria-label={t("restart")}
          >
            <GameControlIcon kind="restart" />
          </button>
        </div>
      </div>
    </>
  );
}
