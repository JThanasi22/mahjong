import { Show, SignInButton, UserButton } from "@clerk/nextjs";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ProfileStats } from "@/components/profile/ProfileStats";

type Props = {
  params: Promise<{ locale: string }>;
};

export default async function ProfilePage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("profile");
  const authT = await getTranslations("auth");

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-gold">{t("title")}</h1>
        <Show when="signed-in">
          <UserButton />
        </Show>
      </div>

      <ProfileStats />

      <Show when="signed-out">
        <div className="rounded-xl border border-gold/20 bg-crimson/20 p-4">
          <h2 className="font-semibold text-cream">{t("guestTitle")}</h2>
          <p className="mt-2 text-sm text-cream/80">{t("guestDesc")}</p>
          <SignInButton mode="modal">
            <button type="button" className="btn-primary mt-4 w-full">
              {authT("signIn")}
            </button>
          </SignInButton>
        </div>
      </Show>
    </div>
  );
}
