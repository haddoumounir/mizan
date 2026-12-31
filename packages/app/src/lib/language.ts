import "server-only";
import type { Language, Text } from "@workspace/ui/lib/language";
import { tl } from "@workspace/ui/lib/language";
import { setLanguage } from "@workspace/ui/lib/language/server";
import type { Metadata } from "next";
import { cookies, headers } from "next/headers";

/** What the person chose, or what their browser asks for first. */
export async function readLanguage(): Promise<Language> {
  const chosen = (await cookies()).get("language")?.value;
  const wanted = chosen ?? (await headers()).get("accept-language") ?? "";
  return wanted.startsWith("fr") ? "fr" : "en";
}

/** Every page waits for this before its first text. Reading company data does it too. */
export async function loadLanguage() {
  const language = await readLanguage();
  setLanguage(language);
  return language;
}

export const pageTitle = (title: Text) => async (): Promise<Metadata> => {
  await loadLanguage();
  return { title: tl(title) };
};
