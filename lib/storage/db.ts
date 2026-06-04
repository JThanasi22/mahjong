"use client";

import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { Tier } from "@/lib/game/types";

export type PendingRun = {
  id: string;
  tier: Tier;
  seed: string;
  pointsEarned: number;
  durationMs: number;
  createdAt: number;
};

export type GuestProgress = {
  guestId: string;
  totalPoints: number;
  levelsCompleted: number;
  lastTier: Tier | null;
  lastSeed: string | null;
  updatedAt: number;
};

interface MahjongDB extends DBSchema {
  progress: {
    key: string;
    value: GuestProgress;
  };
  pendingRuns: {
    key: string;
    value: PendingRun;
    indexes: { "by-created": number };
  };
}

let dbPromise: Promise<IDBPDatabase<MahjongDB>> | null = null;

function getDb() {
  if (!dbPromise) {
    dbPromise = openDB<MahjongDB>("mahjong-albania", 1, {
      upgrade(db) {
        db.createObjectStore("progress", { keyPath: "guestId" });
        const runs = db.createObjectStore("pendingRuns", { keyPath: "id" });
        runs.createIndex("by-created", "createdAt");
      },
    });
  }
  return dbPromise;
}

export function getOrCreateGuestId(): string {
  if (typeof window === "undefined") return "server";
  const key = "mahjong_guest_id";
  let id = localStorage.getItem(key);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(key, id);
  }
  return id;
}

export async function getGuestProgress(
  guestId: string
): Promise<GuestProgress> {
  const db = await getDb();
  const existing = await db.get("progress", guestId);
  if (existing) return existing;
  const fresh: GuestProgress = {
    guestId,
    totalPoints: 0,
    levelsCompleted: 0,
    lastTier: null,
    lastSeed: null,
    updatedAt: Date.now(),
  };
  await db.put("progress", fresh);
  return fresh;
}

export async function saveGuestProgress(progress: GuestProgress) {
  const db = await getDb();
  await db.put("progress", { ...progress, updatedAt: Date.now() });
}

export async function addGuestPoints(
  guestId: string,
  points: number,
  tier: Tier,
  seed: string
) {
  const progress = await getGuestProgress(guestId);
  progress.totalPoints += points;
  progress.levelsCompleted += 1;
  progress.lastTier = tier;
  progress.lastSeed = seed;
  await saveGuestProgress(progress);
  return progress;
}

export async function queuePendingRun(run: PendingRun) {
  const db = await getDb();
  await db.put("pendingRuns", run);
}

export async function getPendingRuns(): Promise<PendingRun[]> {
  const db = await getDb();
  return db.getAllFromIndex("pendingRuns", "by-created");
}

export async function removePendingRun(id: string) {
  const db = await getDb();
  await db.delete("pendingRuns", id);
}
