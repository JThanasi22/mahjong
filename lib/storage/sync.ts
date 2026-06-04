"use client";

import { apiUrl } from "@/lib/api/url";
import {
  getPendingRuns,
  removePendingRun,
  type PendingRun,
} from "./db";

export async function flushPendingRuns(): Promise<void> {
  if (typeof window === "undefined" || !navigator.onLine) return;
  const runs = await getPendingRuns();
  for (const run of runs) {
    try {
      const res = await fetch(apiUrl("/api/sync/run"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(run),
      });
      if (res.ok) await removePendingRun(run.id);
    } catch {
      break;
    }
  }
}

export function registerOnlineSync() {
  if (typeof window === "undefined") return;
  const sync = () => void flushPendingRuns();
  window.addEventListener("online", sync);
  sync();
  return () => window.removeEventListener("online", sync);
}

export async function recordCompletedRun(
  run: Omit<PendingRun, "id" | "createdAt">,
  isSignedIn: boolean
) {
  const payload: PendingRun = {
    ...run,
    id: crypto.randomUUID(),
    createdAt: Date.now(),
  };
  if (isSignedIn && navigator.onLine) {
    try {
      const res = await fetch(apiUrl("/api/sync/run"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) return;
    } catch {
      /* queue offline */
    }
  }
  const { queuePendingRun } = await import("./db");
  await queuePendingRun(payload);
}
