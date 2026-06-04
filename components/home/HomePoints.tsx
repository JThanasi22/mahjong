"use client";

import { useAuth } from "@clerk/nextjs";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { apiUrl } from "@/lib/api/url";
import { getGuestProgress, getOrCreateGuestId } from "@/lib/storage/db";

export function HomePoints() {
  const t = useTranslations("home");
  const { isSignedIn, isLoaded } = useAuth();
  const [points, setPoints] = useState<number | null>(null);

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
          /* fallback guest */
        }
      }
      const guestId = getOrCreateGuestId();
      const progress = await getGuestProgress(guestId);
      setPoints(progress.totalPoints);
    };
    if (isLoaded) void load();
  }, [isSignedIn, isLoaded]);

  if (points === null) return null;

  return (
    <p className="mt-2 text-sm text-gold">{t("totalPoints", { points })}</p>
  );
}
