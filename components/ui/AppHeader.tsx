"use client";

import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { routing } from "@/i18n/routing";
import { AuthControls } from "./AuthControls";
import { useNavigationLoading } from "./NavigationLoader";
import { useTheme } from "./ThemeProvider";

function ThemeIcon({ mode }: { mode: "light" | "dark" }) {
  if (mode === "dark") {
    return (
      <svg
        className="toolbar-icon"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        aria-hidden
      >
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
      </svg>
    );
  }
  return (
    <svg
      className="toolbar-icon"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden
    >
      <path d="M14.5 2.5a8.5 8.5 0 1 0 9 9 7.5 7.5 0 0 1-9-9Z" />
    </svg>
  );
}

export function AppHeader() {
  const t = useTranslations("settings");
  const locale = useLocale() as AppLocale;
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const { startNavigation } = useNavigationLoading();

  const switchLocale = (next: AppLocale) => {
    if (next === locale) return;
    startNavigation();
    router.replace(pathname, { locale: next });
  };

  return (
    <header className="app-toolbar">
      <div className="app-toolbar-inner">
        <div className="app-toolbar-group" role="group" aria-label={t("language")}>
          {routing.locales.map((loc) => (
            <button
              key={loc}
              type="button"
              onClick={() => switchLocale(loc)}
              className={`toolbar-btn toolbar-btn-locale ${
                locale === loc ? "toolbar-btn-active" : ""
              }`}
              aria-label={`${t("language")}: ${loc}`}
              aria-pressed={locale === loc}
            >
              {loc}
            </button>
          ))}
        </div>
        <div className="app-toolbar-group app-toolbar-group-end">
          <button
            type="button"
            onClick={toggleTheme}
            className="toolbar-btn toolbar-btn-icon"
            aria-label={theme === "dark" ? t("themeLight") : t("themeDark")}
          >
            <ThemeIcon mode={theme === "dark" ? "dark" : "light"} />
          </button>
          <AuthControls />
        </div>
      </div>
    </header>
  );
}
