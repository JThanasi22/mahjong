import { Show, SignInButton, SignUpButton } from "@clerk/nextjs";
import { getTranslations, setRequestLocale } from "next-intl/server";
import Link from "next/link";
import { HomePoints } from "@/components/home/HomePoints";
import { TIER_CONFIGS, TIERS } from "@/lib/game/tiers";
import type { Tier } from "@/lib/game/types";

type Props = {
  params: Promise<{ locale: string }>;
};

export default async function HomePage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  const tierLabels = await getTranslations("tiers");
  const gameT = await getTranslations("game");

  return (
    <div className="flex flex-col gap-6">
      <header className="text-center">
        <h1 className="text-2xl font-bold text-gold">{t("app.title")}</h1>
        <p className="mt-1 text-sm text-cream/80">{t("app.tagline")}</p>
        <HomePoints />
      </header>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-gold/80">
          {tierLabels("select")}
        </h2>
        <div className="grid gap-3">
          {TIERS.map((tier) => {
            const config = TIER_CONFIGS[tier];
            return (
              <Link
                key={tier}
                href={`/${locale}/play?tier=${tier}`}
                className="tier-card block"
              >
                <span className="text-lg font-bold text-cream">
                  {tierLabels(tier)}
                </span>
                <span className="mt-1 block text-xs text-cream/70">
                  {tierLabels("tileCount", { count: config.tileCount })} ·{" "}
                  {config.basePoints} {gameT("points").toLowerCase()}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="flex flex-col gap-2">
        <Show when="signed-out">
          <SignInButton mode="modal">
            <button type="button" className="btn-primary w-full">
              {t("auth.signIn")}
            </button>
          </SignInButton>
          <SignUpButton mode="modal">
            <button type="button" className="btn-secondary w-full">
              {t("auth.signUp")}
            </button>
          </SignUpButton>
          <p className="text-center text-xs text-cream/60">{t("auth.guestHint")}</p>
        </Show>
        <Show when="signed-in">
          <Link href={`/${locale}/profile`} className="btn-secondary block text-center">
            {t("nav.profile")}
          </Link>
        </Show>
      </section>
    </div>
  );
}
