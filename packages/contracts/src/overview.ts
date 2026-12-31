import { z } from "zod";

/** The periods the overview offers: how many days each covers, and how many points its chart has. */
export const overviewRanges = {
  "30d": { days: 30, points: 30 },
  "90d": { days: 90, points: 15 },
  "12m": { days: 365, points: 12 },
} as const;

export const OverviewRange = z.enum(["30d", "90d", "12m"]);
export type OverviewRange = z.infer<typeof OverviewRange>;

export const Totals = z.object({ revenue: z.number(), profit: z.number(), units: z.number() });
export type Totals = z.infer<typeof Totals>;

/** The totals, and what the rates below need. */
export const Figures = Totals.extend({
  /** Revenue without discounts. */
  fullPrice: z.number(),
  /** Units that came back, already taken off `units`. */
  returned: z.number(),
});
export type Figures = z.infer<typeof Figures>;

/** The one definition of every rate, as a share. Null when there is nothing to divide by. */
const share = (part: number, whole: number) => (whole > 0 ? part / whole : null);
export const margin = ({ profit, revenue }: Pick<Totals, "profit" | "revenue">) =>
  share(profit, revenue);
export const averageDiscount = ({ revenue, fullPrice }: Figures) =>
  share(Math.max(0, fullPrice - revenue), fullPrice);
export const returnRate = ({ units, returned }: Figures) => share(returned, units + returned);

/** The lowest margin the company accepts for a category, or for all sales when it is null. */
export const MarginLimit = z.object({
  category: z.string().min(1).max(1000).nullable(),
  lowest: z
    .number()
    .min(0, "Choose a margin from 0% to 100%")
    .max(1, "Choose a margin from 0% to 100%"),
});
export type MarginLimit = z.infer<typeof MarginLimit>;

/** A limit next to the margin of the last 30 days. Null when nothing was sold. */
export const MarginCheck = MarginLimit.extend({ margin: z.number().nullable() });
export type MarginCheck = z.infer<typeof MarginCheck>;
export const isBelowLimit = ({ margin, lowest }: MarginCheck) => margin !== null && margin < lowest;

export const Overview = z.object({
  /** The last day with sales, which every period ends on. */
  lastDay: z.iso.date(),
  current: Figures,
  /** The same number of days just before. Null when there were no sales yet. */
  previous: Figures.nullable(),
  /** Each point covers the same days of its period, now and before. */
  overTime: z.array(
    z.object({
      from: z.iso.date(),
      previousFrom: z.iso.date(),
      current: Figures,
      previous: Figures,
    }),
  ),
  /** The products with the most revenue. */
  products: z.array(
    z.object({
      sku: z.string(),
      name: z.string(),
      category: z.string(),
      revenue: z.number(),
      profit: z.number(),
    }),
  ),
  /** The products whose profit changed most, up or down. */
  movers: z.array(
    z.object({ sku: z.string(), name: z.string(), current: z.number(), previous: z.number() }),
  ),
  /** The profit of each country. */
  countries: z.array(z.object({ name: z.string(), current: z.number(), previous: z.number() })),
});
export type Overview = z.infer<typeof Overview>;
