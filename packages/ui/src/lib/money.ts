import { formatCurrency } from "@workspace/ui/lib/dashboardblocks/format";

// shortcut: every amount is in euros, keep a currency for each company when one sells in another.
export const moneyFormat = {
  style: "currency",
  currency: "EUR",
  notation: "compact",
  minimumFractionDigits: 0,
  maximumFractionDigits: 1,
} as const;

/** With a real minus, in front of the sign: `−€1,250`. */
const write = (value: number, options: Parameters<typeof formatCurrency>[1]) =>
  `${value < 0 ? "−" : ""}${formatCurrency(Math.abs(value), { currency: moneyFormat.currency, ...options })}`;

/** `€429,099` */
export const formatMoney = (value: number) => write(Math.round(value), {});
/** `€429.1K` */
export const formatMoneyCompact = (value: number) => write(value, { compact: true });
/** `€36.98`, for one unit. */
export const formatUnitMoney = (value: number) => write(value, { precision: "exact" });
