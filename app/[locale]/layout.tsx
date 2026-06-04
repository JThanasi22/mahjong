import { NextIntlClientProvider } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { AppHeader } from "@/components/ui/AppHeader";
import { NavigationLoader } from "@/components/ui/NavigationLoader";
import { BottomNav } from "@/components/ui/BottomNav";
import { OfflineBanner } from "@/components/ui/OfflineBanner";
import { RegisterPWA } from "@/components/ui/RegisterPWA";
import { SyncOnMount } from "@/components/ui/SyncOnMount";
import { LocaleHtmlAttr } from "@/components/ui/LocaleHtmlAttr";
import { ThemeProvider } from "@/components/ui/ThemeProvider";
import { routing, type AppLocale } from "@/i18n/routing";

type Props = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({ children, params }: Props) {
  const { locale } = await params;
  if (!routing.locales.includes(locale as AppLocale)) {
    notFound();
  }
  setRequestLocale(locale);
  const messages = await getMessages();

  return (
    <NextIntlClientProvider messages={messages}>
      <ThemeProvider>
        <NavigationLoader>
          <div className="app-shell">
            <LocaleHtmlAttr />
            <RegisterPWA />
            <SyncOnMount />
            <OfflineBanner />
            <AppHeader />
            <main className="app-main">{children}</main>
            <BottomNav />
          </div>
        </NavigationLoader>
      </ThemeProvider>
    </NextIntlClientProvider>
  );
}
