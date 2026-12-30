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

export const Overview = z.object({
  /** The last day with sales, which every period ends on. */
  lastDay: z.iso.date(),
  current: Totals,
  /** The same number of days just before. Null when there were no sales yet. */
  previous: Totals.nullable(),
  profitOverTime: z.array(
    z.object({ from: z.iso.date(), current: z.number(), previous: z.number() }),
  ),
  products: z.array(
    z.object({ name: z.string(), category: z.string(), revenue: z.number(), units: z.number() }),
  ),
  countries: z.array(z.object({ name: z.string(), current: z.number(), previous: z.number() })),
});
export type Overview = z.infer<typeof Overview>;
