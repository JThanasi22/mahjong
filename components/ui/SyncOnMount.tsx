"use client";

import { useAuth } from "@clerk/nextjs";
import { useEffect } from "react";
import { apiUrl } from "@/lib/api/url";
import {
  getGuestProgress,
  getOrCreateGuestId,
} from "@/lib/storage/db";
import { flushPendingRuns, registerOnlineSync } from "@/lib/storage/sync";

export function SyncOnMount() {
  const { isSignedIn, isLoaded } = useAuth();

  useEffect(() => registerOnlineSync(), []);

  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;

    const run = () => {
      void (async () => {
        const guestId = getOrCreateGuestId();
        const progress = await getGuestProgress(guestId);
        if (progress.totalPoints <= 0 && progress.levelsCompleted <= 0) {
          void flushPendingRuns();
          return;
        }
        try {
          const res = await fetch(apiUrl("/api/sync/merge-guest"), {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              guestPoints: progress.totalPoints,
              guestLevels: progress.levelsCompleted,
            }),
          });
          if (res.ok) {
            progress.totalPoints = 0;
            progress.levelsCompleted = 0;
            const { saveGuestProgress } = await import("@/lib/storage/db");
            await saveGuestProgress(progress);
          }
        } catch {
          /* retry on next online */
        }
        void flushPendingRuns();
      })();
    };

    if ("requestIdleCallback" in window) {
      const id = requestIdleCallback(run, { timeout: 2500 });
      return () => cancelIdleCallback(id);
    }
    const t = setTimeout(run, 800);
    return () => clearTimeout(t);
  }, [isLoaded, isSignedIn]);

  return null;
}
