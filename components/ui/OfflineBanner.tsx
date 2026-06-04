"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

export function OfflineBanner() {
  const t = useTranslations("offline");
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  if (!offline) return null;

  return (
    <div className="fixed left-0 right-0 top-0 z-[60] bg-crimson/90 px-3 py-2 text-center text-xs text-cream">
      {t("banner")}
    </div>
  );
}
