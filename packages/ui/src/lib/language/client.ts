"use client";

import { createContext, createElement, type ReactNode, use } from "react";
import { type Reader, textsFor } from "./texts";

export type { Language, Text } from "./texts";

const english: Reader = { language: "en", words: null };
const ReaderContext = createContext(english);
/** A browser has one reader, so event handlers may ask too. A server renders for many at once. */
let browserReader = english;

export function LanguageProvider({ language, words, children }: Reader & { children: ReactNode }) {
  const reader = { language, words };
  if (typeof window !== "undefined") browserReader = reader;
  return createElement(ReaderContext, { value: reader }, children);
}

// `use` may be called in any function that runs while a component renders, which these do.
export const { t, tl, tr, currentLanguage, currentLocale } = textsFor(() =>
  typeof window === "undefined" ? use(ReaderContext) : browserReader,
);
