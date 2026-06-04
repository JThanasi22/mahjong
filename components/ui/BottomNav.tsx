"use client";

import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";

export function BottomNav() {
  const t = useTranslations("nav");
  const pathname = usePathname();

  const links = [
    {
      href: "/" as const,
      label: t("home"),
      match: (p: string) => p === "/" || p === "",
    },
    {
      href: "/leaderboard" as const,
      label: t("leaderboard"),
      match: (p: string) => p.includes("/leaderboard"),
    },
    {
      href: "/profile" as const,
      label: t("profile"),
      match: (p: string) => p.includes("/profile"),
    },
  ];

  return (
    <nav className="bottom-nav fixed bottom-0 left-0 right-0 z-50 grid grid-cols-3 border-t backdrop-blur-md pb-safe">
      {links.map((link) => {
        const active = link.match(pathname);
        return (
          <Link
            key={link.href}
            href={link.href}
            className={`flex min-h-[52px] flex-col items-center justify-center text-xs font-medium ${
              active ? "text-gold" : "text-cream/70"
            }`}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
