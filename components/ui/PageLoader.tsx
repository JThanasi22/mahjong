"use client";

import { useTranslations } from "next-intl";

type PageLoaderProps = {
  inline?: boolean;
};

export function PageLoader({ inline = false }: PageLoaderProps) {
  const t = useTranslations("common");

  return (
    <div
      className={inline ? "page-loader page-loader-inline" : "page-loader"}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="page-loader-tiles" aria-hidden="true">
        <span className="page-loader-tile" />
        <span className="page-loader-tile" />
        <span className="page-loader-tile" />
      </div>
      <p className="page-loader-label">{t("loadingPage")}</p>
    </div>
  );
}
