import { Injectable } from "@nestjs/common";
import {
  type FilterChoices,
  type Overview,
  type OverviewQuery,
  overviewRanges,
  type ProfitChange,
  type ProfitChangeQuery,
  type Totals,
} from "@workspace/contracts";
import { sql } from "drizzle-orm";
import { CompanyData } from "./company-data.js";
import { explainProfit, type Group } from "./explain-profit.js";
import { fullPrice, profit, revenue, salesInPeriods, splits, units } from "./metrics.js";

const nothing: Totals = { revenue: 0, profit: 0, units: 0 };

@Injectable()
export class Overviews {
  constructor(private readonly companyData: CompanyData) {}

  /** Null when the company has no sales yet. */
  show(organizationId: string, query: OverviewQuery): Promise<Overview | null> {
    const { days, points } = overviewRanges[query.range];
    return this.companyData.run(organizationId, async (tx) => {
      const found = await salesInPeriods(tx, query);
      if (!found) return null;
      const { last, start, sales } = found;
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
        select ${splits.product.name} as name, ${splits.category.name} as category,
          sum(${revenue})::float8 as revenue, sum(${units})::float8 as units
        from ${sales} join product p using (organization_id, sku)
        where s.period = 1 group by p.sku, p.name, p.category
        order by sum(${revenue}) desc limit 8`);
      const countries = await tx.execute<Overview["countries"][number]>(sql`
        select ${splits.country.name} as name,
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
        current: total(1) ?? nothing,
        previous: total(0),
        profitOverTime: profitOverTime.rows,
        products: products.rows,
        countries: withOther(countries.rows, 5),
      };
    });
  }

  /** Why profit changed since the period before. Null when the company has no sales yet. */
  explain(organizationId: string, query: ProfitChangeQuery): Promise<ProfitChange | null> {
    const { days } = overviewRanges[query.range];
    const { key, name } = splits[query.by];
    return this.companyData.run(organizationId, async (tx) => {
      const found = await salesInPeriods(tx, query);
      if (!found) return null;
      const { last, start, sales } = found;
      const dates = await tx.execute<{ from: string; previousFrom: string }>(
        sql`select ${start}::text as "from", (${start} - ${days}::int)::text as "previousFrom"`,
      );
      const { rows } = await tx.execute<
        Totals & { fullPrice: number; key: string; name: string; period: number }
      >(sql`
        select ${key} as key, min(${name}) as name, s.period,
          sum(${revenue})::float8 as revenue, sum(${profit})::float8 as profit,
          sum(${units})::float8 as units, sum(${fullPrice})::float8 as "fullPrice"
        from ${sales} join product p using (organization_id, sku)
        join store t on t.organization_id = s.organization_id and t.code = s.store_code
        group by 1, s.period`);

      const groups = new Map<string, Group>();
      const totals = { previous: { ...nothing }, current: { ...nothing } };
      let fullPriceNow = 0;
      for (const { key, name, period, fullPrice, ...amounts } of rows) {
        const group = groups.get(key) ?? { key, name, previous: nothing, current: nothing };
        const when = period === 1 ? "current" : "previous";
        groups.set(key, { ...group, [when]: amounts });
        totals[when].revenue += amounts.revenue;
        totals[when].profit += amounts.profit;
        totals[when].units += amounts.units;
        if (period === 1) fullPriceNow += fullPrice;
      }
      const [day] = dates.rows;
      if (!day) throw new Error("The period has no dates");
      // Returns can make this fall outside what a discount can be.
      const discount =
        fullPriceNow > 0 ? Math.max(0, 1 - totals.current.revenue / fullPriceNow) : 0;
      return { ...day, to: last, ...totals, discount, ...explainProfit([...groups.values()]) };
    });
  }

  choices(organizationId: string): Promise<FilterChoices> {
    return this.companyData.run(organizationId, async (tx) => {
      const { rows } = await tx.execute<FilterChoices>(sql`
        select
          (select coalesce(json_agg(distinct ${splits.country.key}), '[]') from store t) as countries,
          (select coalesce(json_agg(json_build_object('code', t.code, 'name', ${splits.store.name})
            order by ${splits.store.name}), '[]') from store t) as stores,
          (select coalesce(json_agg(c order by c.name), '[]') from (
            select ${splits.category.key} as name,
              json_agg(distinct ${splits.subcategory.key}) as subcategories
            from product p group by 1
          ) c) as categories`);
      if (!rows[0]) throw new Error("The filters were not read");
      return rows[0];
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
