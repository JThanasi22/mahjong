"use client";

import { useAuth } from "@clerk/nextjs";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { apiUrl } from "@/lib/api/url";
import { getGuestProgress, getOrCreateGuestId } from "@/lib/storage/db";

export function ProfileStats() {
  const t = useTranslations("profile");
  const { isSignedIn, isLoaded } = useAuth();
  const [points, setPoints] = useState(0);
  const [levels, setLevels] = useState(0);

  useEffect(() => {
    const load = async () => {
      if (isSignedIn) {
        try {
          const res = await fetch(apiUrl("/api/profile"));
          if (res.ok) {
            const data = await res.json();
            setPoints(data.total_points ?? 0);
            return;
          }
        } catch {
          /* guest fallback */
        }
      }
      const guestId = getOrCreateGuestId();
      const progress = await getGuestProgress(guestId);
      setPoints(progress.totalPoints);
      setLevels(progress.levelsCompleted);
    };
    if (isLoaded) void load();
  }, [isSignedIn, isLoaded]);

  return (
    <div className="grid grid-cols-2 gap-3">
      <div className="rounded-xl border border-gold/20 bg-charcoal/60 p-4">
        <p className="text-xs text-cream/60">{t("totalPoints")}</p>
        <p className="text-2xl font-bold text-gold">{points}</p>
      </div>
      <div className="rounded-xl border border-gold/20 bg-charcoal/60 p-4">
        <p className="text-xs text-cream/60">{t("levelsCompleted")}</p>
        <p className="text-2xl font-bold text-cream">{levels}</p>
      </div>
    </div>
  );
}
