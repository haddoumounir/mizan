import { z } from "zod";
import { english, money, percent, signed } from "./numbers.js";
import { ProfitChange, ProfitChangeQuery, SalesFilters, SplitBy } from "./profit-change.js";

export const Metric = z.enum(["profit", "revenue", "units", "margin", "discount", "returns"]);
export type Metric = z.infer<typeof Metric>;

export const metricLabels: Record<Metric, string> = {
  profit: "Gross profit",
  revenue: "Revenue",
  units: "Units sold",
  margin: "Margin",
  discount: "Average discount",
  returns: "Returned goods",
};

/** Rates are shares of something else, so they cannot be added up or divided into parts. */
const rates: Metric[] = ["margin", "discount", "returns"];
export const isRate = (metric: Metric) => rates.includes(metric);

export const GroupBy = z.enum(["month", ...SplitBy.options]);
export type GroupBy = z.infer<typeof GroupBy>;

export const MetricSort = z.enum(["highest", "lowest", "rose", "fell"]);
export type MetricSort = z.infer<typeof MetricSort>;

const daysBetween = (from: string, to: string) => (Date.parse(to) - Date.parse(from)) / 86_400_000;

/**
 * One question about the sales, in the only form there is: the Explore page fills it in with menus,
 * and the AI fills in the same one. Neither ever writes SQL.
 */
export const MetricQuery = SalesFilters.extend({
  metric: Metric.default("profit"),
  groupBy: GroupBy.optional(),
  from: z.iso.date(),
  to: z.iso.date(),
  /** The name or the code of one product. */
  product: z.string().trim().min(1).max(200).optional(),
  /** With the same number of days just before, or with the same days a year earlier. */
  compare: z.enum(["before", "year"]).optional(),
  /** Months always stay in order. */
  sort: MetricSort.default("highest"),
  limit: z.coerce.number().int().min(1).max(50).default(20),
})
  .refine(({ from, to }) => from <= to, "The first day must come before the last one")
  .refine(({ from, to }) => daysBetween(from, to) < 3660, "Choose ten years or less")
  .refine(
    ({ from, to, compare }) => compare !== "year" || daysBetween(from, to) < 366,
    "Only a year or less can be compared with the year before",
  )
  .refine(
    ({ groupBy, compare }) => groupBy !== "month" || compare !== "before",
    "Months can only be compared with those of the year before",
  )
  .refine(
    ({ sort, compare }) => compare || sort === "highest" || sort === "lowest",
    "Choose what to compare with first",
  );
export type MetricQuery = z.infer<typeof MetricQuery>;

/** Null when there is nothing to divide by, such as the margin of a month without sales. */
const value = z.number().nullable();

export const MetricResult = z.object({
  /** Everything the query is about, not only the rows shown. */
  total: z.object({ value, before: value }),
  rows: z.array(z.object({ key: z.string(), name: z.string(), value, before: value })),
  /** How many groups were left out. */
  hidden: z.int(),
});
export type MetricResult = z.infer<typeof MetricResult>;

/** The first and last day with sales. Null without any. */
export const SalesDays = z.object({ first: z.iso.date(), last: z.iso.date() }).nullable();
export type SalesDays = z.infer<typeof SalesDays>;

/** A value the way it is written everywhere: "€429,099", "11,600" or "43.2%". */
export function metricText(
  metric: Metric,
  value: number | null,
  { amount, money, percent } = english,
) {
  if (value === null) return "–";
  if (isRate(metric)) return value < 0 ? `−${percent(value)}` : percent(value);
  return metric === "units" ? amount(value) : money(value);
}

/** "+25.2%", or in points for a rate. Null when there is nothing to compare with. */
export function metricChange(
  metric: Metric,
  value: number | null,
  before: number | null,
  { t, percent, decimal } = english,
) {
  if (value === null || before === null) return null;
  if (isRate(metric)) {
    const points = Math.round((value - before) * 1000) / 10;
    return t("{change} points", { change: signed(points, decimal(points)) });
  }
  if (before <= 0) return null;
  return signed(value - before, percent(value / before - 1));
}

/** What a query asks, in words. */
export function metricTitle({ metric, groupBy, ...query }: MetricQuery, { t } = english) {
  const where = [query.product, query.subcategory, query.category, query.store, query.country]
    .filter(Boolean)
    .join(", ");
  return `${t(metricLabels[metric])}${groupBy ? t(` by ${groupBy}`) : ""}${where ? `: ${where}` : ""}`;
}

/**
 * A query that was run, kept as it was: what was asked and what came out. A number in an answer
 * leads here, also after new sales have arrived.
 */
export const QueryRun = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("metric"),
    id: z.uuid(),
    query: MetricQuery,
    result: MetricResult,
  }),
  z.object({
    kind: z.literal("change"),
    id: z.uuid(),
    query: ProfitChangeQuery,
    result: ProfitChange.omit({ groups: true }).extend({
      groups: z.array(z.object({ name: z.string(), change: z.number() })),
    }),
  }),
]);
export type QueryRun = z.infer<typeof QueryRun>;

const days = (from: string, to: string) => `${from} to ${to} (${daysBetween(from, to) + 1} days)`;

/** Every number of a result, written the way an answer has to write it. The AI reads this. */
export function describeRun(run: QueryRun): string {
  if (run.kind === "change") {
    const { from, to, previousFrom, current, previous, parts, groups } = run.result;
    const change = (value: number) => signed(value, money(Math.abs(value)));
    const total = current.profit - previous.profit;
    return [
      `Why gross profit changed, ${days(from, to)}, compared with the same number of days from ${previousFrom}.`,
      `Gross profit: ${money(current.profit)}, before ${money(previous.profit)}, change ${change(total)}${
        previous.profit > 0 ? ` (${metricChange("profit", current.profit, previous.profit)})` : ""
      }`,
      `Causes, which add up to that change: price ${change(parts.price)}, unit cost ${change(parts.cost)} (positive means goods got cheaper to buy), volume ${change(parts.volume)}, mix ${change(parts.mix)}, new ${change(parts.new)}, dropped ${change(parts.dropped)}`,
      `By ${run.query.by}: ${groups.map(({ name, change: moved }) => `${name} ${change(moved)}`).join("; ")}`,
    ].join("\n");
  }
  const { query, result } = run;
  const { metric } = query;
  const line = (name: string, value: number | null, before: number | null) => {
    const change = metricChange(metric, value, before);
    const share =
      name !== "Total" && !isRate(metric) && value && result.total.value && result.total.value > 0
        ? `, ${percent(value / result.total.value)} of the total`
        : "";
    const compared = query.compare
      ? `, before ${metricText(metric, before)}${change ? `, change ${change}` : ""}`
      : "";
    return `${name}: ${metricText(metric, value)}${share}${compared}`;
  };
  const compared =
    query.compare === "year"
      ? ", compared with the same days a year earlier"
      : query.compare === "before"
        ? ", compared with the same number of days before"
        : "";
  return [
    `${metricTitle(query)}, ${days(query.from, query.to)}${compared}.`,
    line("Total", result.total.value, result.total.before),
    ...result.rows.map(({ name, value, before }) => line(name, value, before)),
    ...(result.hidden ? [`${result.hidden} more are not shown.`] : []),
  ].join("\n");
}
