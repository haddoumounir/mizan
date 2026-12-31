import { AsyncLocalStorage } from "node:async_hooks";
import { cache } from "react";
import { french } from "./french";
import { type Language, type Reader, textsFor } from "./texts";

export { LanguageProvider } from "./client";
export type { Language, Text } from "./texts";

export const readerOf = (language: Language): Reader => ({
  language,
  words: language === "fr" ? french : null,
});

/** One for each request of a page. */
const request = cache((): { reader: Reader } => ({ reader: readerOf("en") }));
/** Files such as a PDF are made outside of a page. */
const file = new AsyncLocalStorage<Reader>();

export const setLanguage = (language: Language) => {
  request().reader = readerOf(language);
};
export const inLanguage = <T>(language: Language, work: () => T) =>
  file.run(readerOf(language), work);

export const { t, tl, tr, currentLanguage, currentLocale } = textsFor(
  () => file.getStore() ?? request().reader,
);
