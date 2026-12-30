import { Injectable } from "@nestjs/common";
import {
  type Overview,
  type OverviewRange,
  overviewRanges,
  type Totals,
} from "@workspace/contracts";
import { sql } from "drizzle-orm";
import { CompanyData } from "./company-data.js";

/** The one definition of every number, for sales joined as `s`. */
const revenue = sql.raw("s.quantity * s.price");
const profit = sql.raw("s.quantity * (s.price - s.cost)");
const units = sql.raw("s.quantity");

@Injectable()
export class Overviews {
  constructor(private readonly companyData: CompanyData) {}

  /** Null when the company has no sales yet. */
  show(organizationId: string, range: OverviewRange): Promise<Overview | null> {
    const { days, points } = overviewRanges[range];
    return this.companyData.run(organizationId, async (tx) => {
      const { rows } = await tx.execute<{ last: string | null; first: string | null }>(
        sql`select max(date)::text as last, min(date)::text as first from sale`,
      );
      const { last, first } = rows[0] ?? {};
      if (!last || !first) return null;

      // `period` is 1 for the chosen days, and 0 for the same number of days before them.
      const start = sql`(${last}::date - ${days - 1}::int)`;
      const sales = sql`(
        select *, case when date >= ${start} then 1 else 0 end as period,
          case when date >= ${start} then date - ${start} else date - ${start} + ${days}::int end as day
        from sale where date > ${last}::date - ${days * 2}::int
      ) s`;
      const now = sql.raw("filter (where s.period = 1)");
      const before = sql.raw("filter (where s.period = 0)");

      const totals = await tx.execute<Totals & { period: number }>(sql`
        select period, sum(${revenue})::float8 as revenue, sum(${profit})::float8 as profit,
          sum(${units})::float8 as units
        from ${sales} group by period`);
      const profitOverTime = await tx.execute<Overview["profitOverTime"][number]>(sql`
        select (${start} + ceil(point * ${days}::numeric / ${points}::int)::int)::text as "from",
          coalesce(sum(${profit}) ${now}, 0)::float8 as current,
          coalesce(sum(${profit}) ${before}, 0)::float8 as previous
        from generate_series(0, ${points - 1}::int) point
        left join ${sales} on s.day * ${points}::int / ${days}::int = point
        group by point order by point`);
      const products = await tx.execute<Overview["products"][number]>(sql`
        select coalesce(p.name, p.sku) as name, coalesce(p.category, 'No category') as category,
          sum(${revenue})::float8 as revenue, sum(${units})::float8 as units
        from ${sales} join product p using (organization_id, sku)
        where s.period = 1 group by p.sku, p.name, p.category
        order by sum(${revenue}) desc limit 8`);
      const countries = await tx.execute<Overview["countries"][number]>(sql`
        select coalesce(t.country, 'No country') as name,
          coalesce(sum(${revenue}) ${now}, 0)::float8 as current,
          coalesce(sum(${revenue}) ${before}, 0)::float8 as previous
        from ${sales} join store t on t.organization_id = s.organization_id and t.code = s.store_code
        group by 1 order by 2 desc`);

      const total = (period: number) => {
        const found = totals.rows.find((row) => row.period === period);
        return found ? { revenue: found.revenue, profit: found.profit, units: found.units } : null;
      };
      return {
        lastDay: last,
        current: total(1) ?? { revenue: 0, profit: 0, units: 0 },
        previous: total(0),
        profitOverTime: profitOverTime.rows,
        products: products.rows,
        countries: withOther(countries.rows, 5),
      };
    });
  }
}

/** The largest ones, and the rest added up, so that the parts still make the whole. */
function withOther(countries: Overview["countries"], largest: number) {
  if (countries.length <= largest) return countries;
  const rest = countries.slice(largest - 1);
  const sum = (key: "current" | "previous") => rest.reduce((total, row) => total + row[key], 0);
  return [
    ...countries.slice(0, largest - 1),
    { name: "Other", current: sum("current"), previous: sum("previous") },
  ];
}
