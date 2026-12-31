import { type DecisionOutcome, type Scenario, simulate, type Totals } from "@workspace/contracts";
import { sql } from "drizzle-orm";
import type { Transaction } from "./database.js";
import { chosenSales, joinInBulk, profit, revenue, units } from "./metrics.js";

/** Whole weeks, so that Saturdays are compared with Saturdays. */
const year = 364;
const recentDays = 91;

type Sums = Totals & {
  to: string;
  days: number;
  /** How many of the 13 weeks before the change the company has sales for. */
  before: number;
  hasLastYear: boolean;
  recentUnits: number;
  recentRevenue: number;
  recentProfit: number;
  lastYearUnits: number;
  lastYearRecentUnits: number;
};

/**
 * What happened since a change started, next to what would have happened without it: the units of
 * the same days a year earlier, with the growth of the 13 weeks before the change, sold at the
 * prices and costs of those weeks. Null while there is nothing to compare.
 */
export async function measureOutcome(
  tx: Transaction,
  { query, changes, baseline }: Pick<Scenario, "query" | "changes" | "baseline">,
  startedOn: string,
): Promise<DecisionOutcome | null> {
  // The sales of a closed store have moved to others, which this cannot see.
  if (changes.closing) return null;
  await joinInBulk(tx);
  const start = sql`${startedOn}::date`;
  const between = (from: number, to: number) =>
    sql`filter (where s.date between ${start} - ${from}::int and ${start} - ${to}::int)`;
  const since = sql`filter (where s.date >= ${start})`;
  const recent = between(recentDays, 1);
  const { rows } = await tx.execute<Sums>(sql`
    select d.last::text as "to", d.last - ${start} + 1 as days,
      least(${start} - d.first, ${recentDays}::int) as before,
      d.first <= ${start} - ${year + recentDays}::int as "hasLastYear",
      coalesce(sum(${units}) ${since}, 0)::float8 as units,
      coalesce(sum(${revenue}) ${since}, 0)::float8 as revenue,
      coalesce(sum(${profit}) ${since}, 0)::float8 as profit,
      coalesce(sum(${units}) ${recent}, 0)::float8 as "recentUnits",
      coalesce(sum(${revenue}) ${recent}, 0)::float8 as "recentRevenue",
      coalesce(sum(${profit}) ${recent}, 0)::float8 as "recentProfit",
      coalesce(sum(${units}) filter (where s.date between ${start} - ${year}::int
        and d.last - ${year}::int), 0)::float8 as "lastYearUnits",
      coalesce(sum(${units}) ${between(year + recentDays, year + 1)}, 0)::float8
        as "lastYearRecentUnits"
    from (
      select min(date) as first, least(max(date), ${start} + ${year - 1}::int) as last from sale
    ) d
    left join sale s on ${sql.join(
      [sql`s.date between ${start} - ${year + recentDays}::int and d.last`, ...chosenSales(query)],
      sql` and `,
    )}
    group by d.first, d.last`);
  const [sums] = rows;
  if (!sums || !(sums.days > 0) || sums.recentUnits <= 0 || sums.recentRevenue <= 0) return null;

  const { to, days, recentUnits } = sums;
  const bySeason = sums.hasLastYear && sums.lastYearUnits > 0 && sums.lastYearRecentUnits > 0;
  const expectedUnits = bySeason
    ? sums.lastYearUnits * (recentUnits / sums.lastYearRecentUnits)
    : days * (recentUnits / sums.before);
  const without = {
    units: expectedUnits,
    revenue: sums.recentRevenue * (expectedUnits / recentUnits),
    profit: sums.recentProfit * (expectedUnits / recentUnits),
  };
  const { sensitivity, ...expected } = simulate(
    { current: without, discount: baseline.discount },
    changes,
  ).cases.middle;
  const actual = { units: sums.units, revenue: sums.revenue, profit: sums.profit };
  return { to, days, bySeason, without, expected, actual };
}
