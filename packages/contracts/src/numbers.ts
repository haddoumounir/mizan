/** Writes numbers and texts in one language. The API and the AI always work with English. */
export function writerFor(
  language: "en" | "fr",
  t: (text: string, values?: Record<string, string | number>) => string,
) {
  const whole = new Intl.NumberFormat(language, { maximumFractionDigits: 0 });
  const oneDecimal = new Intl.NumberFormat(language, { maximumFractionDigits: 1 });
  const amount = (value: number) => whole.format(value).replace("-0", "0").replace("-", "−");
  return {
    t,
    amount,
    /** With one decimal at most, and without its sign: "4.5". */
    decimal: (value: number) => oneDecimal.format(Math.abs(value)),
    /** All amounts are in euros, as in the app. */
    money: (value: number) =>
      language === "fr" ? `${amount(value)}\u00a0€` : amount(value).replace(/\d/, "€$&"),
    /** Without its sign: 0.125 is "12.5%". */
    percent: (ratio: number) =>
      `${oneDecimal.format(Math.abs(ratio) * 100)}${language === "fr" ? "\u00a0%" : "%"}`,
  };
}
export type Writer = ReturnType<typeof writerFor>;

export const english = writerFor("en", (text, values = {}) =>
  text.replace(/\{(\w+)\}/g, (gap, name: string) => String(values[name] ?? gap)),
);
export const { amount, money, percent } = english;
export const signed = (value: number, text: string) =>
  `${value > 0 ? "+" : value < 0 ? "−" : ""}${text}`;

const number = /(\d(?:[\d,]*\d)?(?:\.\d+)?)\s?(%?)/g;
const normal = (digits: string, percent: string) =>
  `${Number(digits.replaceAll(",", ""))}${percent}`;

/** Each number in a text, with its % sign, however it is written: "5,000" and "5000.0" match. */
export const numbersIn = (text: string) =>
  [...text.matchAll(number)].map(([, digits = "", percent = ""]) => normal(digits, percent));

/** The numbers in a text that the facts do not have. */
export function inventedNumbers(text: string, facts: string) {
  const known = new Set(numbersIn(facts));
  return [...new Set(numbersIn(text))].filter((found) => !known.has(found));
}

/** Cuts a text around its numbers, so that each can lead to where it came from. */
export function splitAtNumbers(text: string) {
  const parts: { text: string; number?: string }[] = [];
  let end = 0;
  // With the sign and the euro in front, which belong to the number for a reader.
  for (const match of text.matchAll(/([+−-]?€?)(\d(?:[\d,]*\d)?(?:\.\d+)?)(\s?%)?/g)) {
    const [found, , digits = "", sign] = match;
    if (match.index > end) parts.push({ text: text.slice(end, match.index) });
    parts.push({ text: found, number: normal(digits, sign ? "%" : "") });
    end = match.index + found.length;
  }
  if (end < text.length) parts.push({ text: text.slice(end) });
  return parts;
}
