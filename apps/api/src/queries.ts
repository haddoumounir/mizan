import { Injectable } from "@nestjs/common";
import {
  averageDiscount,
  type Figures,
  isRate,
  type Metric,
  type MetricQuery,
  type MetricResult,
  type MetricSort,
  margin,
  returnRate,
  type SalesDays,
} from "@workspace/contracts";
import { type SQL, sql } from "drizzle-orm";
import { CompanyData } from "./company-data.js";
import {
  chosenSales,
  fullPrice,
  joinInBulk,
  profit,
  returned,
  revenue,
  splits,
  units,
} from "./metrics.js";

/** The one way from sums to a value, for every page and for the AI. Null when nothing was sold. */
const calculate: Record<Metric, (figures: Figures) => number | null> = {
  profit: (figures) => figures.profit,
  revenue: (figures) => figures.revenue,
  units: (figures) => figures.units,
  margin,
  discount: averageDiscount,
  returns: returnRate,
};

type Row = MetricResult["rows"][number];
/** Missing values come last, whatever the order. */
const last = (value: number | null) => value ?? Number.NEGATIVE_INFINITY;
const moved = ({ value, before }: Row) =>
  value === null || before === null ? null : value - before;
const orders: Record<MetricSort, (row: Row) => number> = {
  highest: ({ value }) => last(value),
  lowest: ({ value }) => (value === null ? Number.NEGATIVE_INFINITY : -value),
  rose: (row) => last(moved(row)),
  fell: (row) => last(moved(row) === null ? null : -(moved(row) ?? 0)),
};

/** Answers any question that fits a MetricQuery. */
@Injectable()
export class Queries {
  constructor(private readonly companyData: CompanyData) {}

  days(organizationId: string): Promise<SalesDays> {
    return this.companyData.run(organizationId, async (tx) => {
      const { rows } = await tx.execute<{ first: string | null; last: string | null }>(
        sql`select min(date)::text as first, max(date)::text as last from sale`,
      );
      const { first, last } = rows[0] ?? {};
      return first && last ? { first, last } : null;
    });
  }

  run(organizationId: string, query: MetricQuery): Promise<MetricResult> {
    const { metric, groupBy, compare, from, to } = query;
    const start = sql`${from}::date`;
    const end = sql`${to}::date`;
    /** How far back the days to compare with are. */
    const back: SQL =
      compare === "year" ? sql`interval '1 year'` : sql`(${end} - ${start} + 1) * interval '1 day'`;
    const periods = [
      sql`select *, 1 as period, date as shown from sale
        where ${sql.join([sql`date between ${start} and ${end}`, ...chosenSales(query)], sql` and `)}`,
    ];
    if (compare) {
      const then = sql`date between (${start} - ${back})::date and (${end} - ${back})::date`;
      periods.push(sql`select *, 0 as period, (date + ${back})::date as shown from sale
        where ${sql.join([then, ...chosenSales(query)], sql` and `)}`);
    }
    const month = sql`to_char(s.shown, 'YYYY-MM')`;
    const { key, name } =
      groupBy === undefined
        ? { key: sql`''`, name: sql`''` }
        : groupBy === "month"
          ? { key: month, name: month }
          : splits[groupBy];

    return this.companyData.run(organizationId, async (tx) => {
      await joinInBulk(tx);
      const { rows } = await tx.execute<
        Figures & { period: number; key: string; name: string; whole: number }
      >(sql`
        select s.period, split.key, min(split.name) as name, grouping(split.key) as whole,
          sum(${revenue})::float8 as revenue, sum(${profit})::float8 as profit,
          sum(${units})::float8 as units, sum(${fullPrice})::float8 as "fullPrice",
          sum(${returned})::float8 as returned
        from (${sql.join(periods, sql` union all `)}) s
        join product p using (organization_id, sku)
        join store t on t.organization_id = s.organization_id and t.code = s.store_code,
        lateral (select ${key} as key, ${name} as name) split
        group by grouping sets ((s.period), (s.period, split.key))`);

      // Nothing sold is no profit, but it is not a margin of nothing.
      const none = isRate(metric) ? null : 0;
      const totalKey = "";
      const found = new Map(
        rows.map((row) => [`${row.period}${row.whole ? totalKey : `:${row.key}`}`, row]),
      );
      const value = (period: number, key: string) => {
        const figures = found.get(`${period}${key}`);
        return figures ? calculate[metric](figures) : none;
      };
      const both = (key: string) => ({
        value: value(1, key),
        before: compare ? value(0, key) : null,
      });
      const total = both(totalKey);
      if (!groupBy) return { total, rows: [], hidden: 0 };

      const names = new Map(rows.filter(({ whole }) => !whole).map(({ key, name }) => [key, name]));
      const groups = [...names].map(([key, name]): Row => ({ key, name, ...both(`:${key}`) }));
      if (groupBy === "month") {
        // The latest ones, when there are too many.
        const months = groups.sort((a, b) => a.key.localeCompare(b.key));
        return {
          total,
          rows: months.slice(-query.limit),
          hidden: Math.max(0, months.length - query.limit),
        };
      }
      const order = orders[query.sort];
      groups.sort((a, b) => order(b) - order(a) || a.name.localeCompare(b.name));
      return {
        total,
        rows: groups.slice(0, query.limit),
        hidden: Math.max(0, groups.length - query.limit),
      };
    });
  }
}
