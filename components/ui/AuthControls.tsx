"use client";

import { Show, SignInButton, SignUpButton } from "@clerk/nextjs";
import { useTranslations } from "next-intl";

export function AuthControls() {
  const t = useTranslations("auth");

  return (
    <div className="flex items-center justify-end gap-2">
      <Show when="signed-out">
        <SignInButton mode="modal">
          <button
            type="button"
            className="rounded-lg px-3 py-2 text-sm font-medium text-cream/90 active:scale-95"
          >
            {t("signIn")}
          </button>
        </SignInButton>
        <SignUpButton mode="modal">
          <button
            type="button"
            className="rounded-lg border border-gold/30 bg-crimson/50 px-3 py-2 text-sm font-semibold text-cream active:scale-95"
          >
            {t("signUp")}
          </button>
        </SignUpButton>
      </Show>
    </div>
  );
}
