import { Show } from "@clerk/nextjs";
import { getTranslations, setRequestLocale } from "next-intl/server";
import Link from "next/link";
import { LeaderboardTable } from "@/components/leaderboard/LeaderboardTable";

type Props = {
  params: Promise<{ locale: string }>;
};

export default async function LeaderboardPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("leaderboard");
  const authT = await getTranslations("auth");

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-bold text-gold">{t("title")}</h1>
      <Show when="signed-out">
        <p className="text-sm text-cream/80">{authT("leaderboardCta")}</p>
        <Link href={`/${locale}`} className="btn-primary text-center">
          {authT("signIn")}
        </Link>
      </Show>
      <LeaderboardTable />
    </div>
  );
}
