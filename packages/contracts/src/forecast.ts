import { z } from "zod";
import { Metric } from "./metric.js";
import { SalesFilters } from "./profit-change.js";

/** Rates cannot be added up by week, so they are not forecast. */
export const ForecastMetric = Metric.extract(["profit", "revenue", "units"]);
export type ForecastMetric = z.infer<typeof ForecastMetric>;

export const ForecastQuery = SalesFilters.extend({ metric: ForecastMetric.default("profit") });
export type ForecastQuery = z.infer<typeof ForecastQuery>;

export const ForecastMethod = z.enum([
  "last_year",
  "last_year_with_growth",
  "last_year_with_recent_growth",
  "recent",
  "combined",
]);
export type ForecastMethod = z.infer<typeof ForecastMethod>;

const week = z.object({ from: z.iso.date(), to: z.iso.date(), value: z.number() });
const share = z.number().nullable();

export const Forecast = z.object({
  /** Whole weeks, the last of which ends on the last day with sales. */
  past: z.array(week),
  /** The next 13 weeks. About 8 of 10 weeks are expected between `low` and `high`. */
  next: z.array(week.extend({ low: z.number(), high: z.number() })),
  method: ForecastMethod,
  /** The simple guess that the method has to beat. The same as the method when nothing beat it. */
  baseline: ForecastMethod,
  /** The average miss on past weeks that were not used to choose the method. 0.1 is 10%. */
  error: share,
  baselineError: share,
  /** The share of those weeks that were really between low and high. */
  coverage: share,
  testedWeeks: z.int(),
});
export type Forecast = z.infer<typeof Forecast>;

export const ForecastReply = z.discriminatedUnion("status", [
  z.object({ status: z.literal("ready"), forecast: Forecast }),
  /** Less than half a year of sales, the forecast service failed, or this Mizan has none. */
  z.object({ status: z.enum(["short", "down", "off"]) }),
]);
export type ForecastReply = z.infer<typeof ForecastReply>;

/** The parts of Mizan that need another service, and whether they are there. */
export const Features = z.object({ ask: z.boolean(), forecast: z.boolean() });
