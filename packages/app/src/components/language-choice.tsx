"use client";

import { Button } from "@workspace/ui/components/button";
import { currentLanguage } from "@workspace/ui/lib/language";
import type { ComponentProps } from "react";

/** Each language in its own words, so that everyone finds theirs. */
export const otherLanguage = () =>
  currentLanguage() === "fr"
    ? ({ lang: "en", name: "English" } as const)
    : ({ lang: "fr", name: "Français" } as const);

export function changeLanguage() {
  // biome-ignore lint/suspicious/noDocumentCookie: Firefox has no cookie store before 2025.
  document.cookie = `language=${otherLanguage().lang}; path=/; max-age=31536000; samesite=lax`;
  // Texts that are already on the page would stay as they are.
  window.location.reload();
}

export function LanguageChoice(props: ComponentProps<typeof Button>) {
  const { lang, name } = otherLanguage();
  return (
    <Button variant="ghost" size="sm" {...props} onClick={changeLanguage}>
      <span lang={lang}>{name}</span>
    </Button>
  );
}
