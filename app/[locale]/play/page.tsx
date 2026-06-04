import dynamic from "next/dynamic";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { TIERS } from "@/lib/game/tiers";
import type { Tier } from "@/lib/game/types";

const GameClient = dynamic(
  () =>
    import("@/components/game/GameClient").then((m) => ({
      default: m.GameClient,
    })),
  {
    loading: () => (
      <div className="flex min-h-[280px] items-center justify-center text-sm text-cream/70">
        …
      </div>
    ),
  }
);

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ tier?: string }>;
};

export default async function PlayPage({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { tier: tierParam } = await searchParams;
  const tierLabels = await getTranslations("tiers");

  const tier: Tier = TIERS.includes(tierParam as Tier)
    ? (tierParam as Tier)
    : "beginner";

  return (
    <div className="play-page">
      <h1 className="play-page-title">{tierLabels(tier)}</h1>
      <GameClient tier={tier} />
    </div>
  );
}
