"use client";

import { useAuth } from "@clerk/nextjs";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { apiUrl } from "@/lib/api/url";

type Row = {
  id: string;
  display_name: string | null;
  total_points: number;
  clerk_user_id: string;
};

export function LeaderboardTable() {
  const t = useTranslations("leaderboard");
  const gameT = useTranslations("game");
  const { userId, isSignedIn } = useAuth();
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isSignedIn) {
      setLoading(false);
      return;
    }
    fetch(apiUrl("/api/leaderboard"))
      .then((r) => r.json())
      .then((data) => setRows(data.rows ?? []))
      .catch(() => setRows([]))
      .finally(() => setLoading(false));
  }, [isSignedIn]);

  if (!isSignedIn) return null;

  if (loading) {
    return <p className="text-sm text-cream/60">{gameT("loading")}</p>;
  }

  if (rows.length === 0) {
    return <p className="text-sm text-cream/60">{t("empty")}</p>;
  }

  return (
    <div className="overflow-hidden rounded-xl border border-gold/20">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gold/20 bg-crimson/30 text-left text-gold">
            <th className="px-3 py-2">{t("rank")}</th>
            <th className="px-3 py-2">{t("player")}</th>
            <th className="px-3 py-2 text-right">{t("points")}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr
              key={row.id}
              className={`border-b border-gold/10 ${
                row.clerk_user_id === userId ? "bg-gold/10" : ""
              }`}
            >
              <td className="px-3 py-2 text-cream/80">{i + 1}</td>
              <td className="px-3 py-2 font-medium text-cream">
                {row.display_name || t("player")}
                {row.clerk_user_id === userId ? ` (${t("you")})` : ""}
              </td>
              <td className="px-3 py-2 text-right text-gold">{row.total_points}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
