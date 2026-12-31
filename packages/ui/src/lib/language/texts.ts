import { createElement, Fragment, type ReactNode } from "react";
import type { french } from "./french";

export type Language = "en" | "fr";
/** Every text that has a French version, by its English one. */
export type Text = keyof typeof french;
export type Words = Partial<Record<string, string>>;
export type Reader = { language: Language; words: Words | null };
type Values = Record<string, string | number>;

/** `Hello {name}` with the name filled in. */
export const fill = (text: string, values: Values = {}) =>
  text.replace(/\{(\w+)\}/g, (gap, name: string) => String(values[name] ?? gap));

/** The functions every page writes its texts with, for the person who reads now. */
export function textsFor(reader: () => Reader) {
  /** For a text that comes from data or a variable. It stays English without a French version. */
  const tl = (text: string, values?: Values) => fill(reader().words?.[text] ?? text, values);
  /** For a text with links or marks in it: `Read <link>the guide</link> first`. */
  const tr = (
    text: Text,
    tags: Record<string, (inner: string) => ReactNode>,
    values?: Values,
  ): ReactNode[] =>
    tl(text, values)
      .split(/(<\w+>.*?<\/\w+>)/)
      .map((part, index) => {
        const [, tag = "", inner = ""] = /^<(\w+)>(.*)<\/\w+>$/.exec(part) ?? [];
        return createElement(Fragment, { key: index }, tags[tag]?.(inner) ?? part);
      });
  return {
    tl,
    tr,
    /** For a text written on the spot: TypeScript refuses one without a French version. */
    t: (text: Text, values?: Values) => tl(text, values),
    currentLanguage: () => reader().language,
    /** Dates and numbers look different too: `30 déc. 2026`, `1 250 €`. */
    currentLocale: () => (reader().language === "fr" ? "fr-FR" : "en-US"),
  };
}
