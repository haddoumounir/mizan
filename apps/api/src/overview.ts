import { Injectable } from "@nestjs/common";
import {
  canSimulate,
  type Figures,
  type FilterChoices,
  firstTest,
  type Overview,
  type OverviewQuery,
  overviewRanges,
  type PriceIdea,
  type ProfitChange,
  type ProfitChangeQuery,
  simulate,
  type Totals,
} from "@workspace/contracts";
import { sql } from "drizzle-orm";
import { CompanyData } from "./company-data.js";
import { explainProfit, type Group } from "./explain-profit.js";
import { fullPrice, profit, returned, revenue, salesInPeriods, splits, units } from "./metrics.js";

const nothing: Totals = { revenue: 0, profit: 0, units: 0 };
const noFigures: Figures = { ...nothing, fullPrice: 0, returned: 0 };

/** What fits in a chart and can still be read. */
const mostProducts = 30;
const mostMovers = 10;
const mostIdeas = 8;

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

      const dates = await tx.execute<{ from: string; previousFrom: string }>(sql`
        select (${start} + skipped)::text as "from",
          (${start} + skipped - ${days}::int)::text as "previousFrom"
        from generate_series(0, ${points - 1}::int) point,
          lateral (select ceil(point * ${days}::numeric / ${points}::int)::int as skipped) s
        order by point`);
      // A row for each point, and one without a point for the whole period.
      const { rows: figures } = await tx.execute<
        Figures & { period: number; point: number | null }
      >(sql`
        select period, point, sum(${revenue})::float8 as revenue, sum(${profit})::float8 as profit,
          sum(${units})::float8 as units, sum(${fullPrice})::float8 as "fullPrice",
          sum(${returned})::float8 as returned
        from ${sales}, lateral (select s.day * ${points}::int / ${days}::int as point) p
        group by grouping sets ((period), (period, point))`);
      const products = await tx.execute<
        Overview["products"][number] & { previous: number; bySize: number; byChange: number }
      >(sql`
        select * from (
          select *, row_number() over (order by revenue desc, sku)::int as "bySize",
            row_number() over (order by abs(profit - previous) desc, sku)::int as "byChange"
          from (
            select p.sku, ${splits.product.name} as name, ${splits.category.name} as category,
              coalesce(sum(${revenue}) ${now}, 0)::float8 as revenue,
              coalesce(sum(${profit}) ${now}, 0)::float8 as profit,
              coalesce(sum(${profit}) ${before}, 0)::float8 as previous
            from ${sales} join product p using (organization_id, sku)
            group by p.sku, p.name, p.category
          ) product
        ) ranked
        where "bySize" <= ${mostProducts}::int or "byChange" <= ${mostMovers}::int
        order by "bySize"`);
      const countries = await tx.execute<Overview["countries"][number]>(sql`
        select ${splits.country.name} as name,
          coalesce(sum(${profit}) ${now}, 0)::float8 as current,
          coalesce(sum(${profit}) ${before}, 0)::float8 as previous
        from ${sales} join store t on t.organization_id = s.organization_id and t.code = s.store_code
        group by 1 order by 2 desc, 1`);

      const figuresOf = (period: number, point: number | null) => {
        const found = figures.find((row) => row.period === period && row.point === point);
        if (!found) return null;
        const { period: _period, point: _point, ...amounts } = found;
        return amounts;
      };
      return {
        lastDay: last,
        current: figuresOf(1, null) ?? noFigures,
        previous: figuresOf(0, null),
        overTime: dates.rows.map((day, point) => ({
          ...day,
          current: figuresOf(1, point) ?? noFigures,
          previous: figuresOf(0, point) ?? noFigures,
        })),
        products: products.rows
          .filter(({ bySize, revenue }) => bySize <= mostProducts && revenue > 0)
          .map(({ sku, name, category, revenue, profit }) => ({
            sku,
            name,
            category,
            revenue,
            profit,
          })),
        movers: products.rows
          .filter(({ byChange, profit, previous }) => byChange <= mostMovers && profit !== previous)
          .sort((a, b) => a.byChange - b.byChange)
          .map(({ sku, name, profit, previous }) => ({ sku, name, current: profit, previous })),
        countries: countries.rows,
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

  /** The products whose price is most worth testing, best first. */
  priceIdeas(organizationId: string, query: OverviewQuery): Promise<PriceIdea[]> {
    return this.companyData.run(organizationId, async (tx) => {
      const found = await salesInPeriods(tx, query);
      if (!found) return [];
      // Names are easier to read than codes, but two products can share one.
      const { rows } = await tx.execute<PriceIdea>(sql`
        select case when count(*) over (partition by lower(${splits.product.name})) = 1
            then ${splits.product.name} else p.sku end as product,
          ${splits.product.name} as name, sum(${revenue})::float8 as revenue,
          sum(${profit})::float8 as profit, sum(${units})::float8 as units
        from ${found.sales} join product p using (organization_id, sku)
        where s.period = 1
        group by p.sku, p.name`);
      const gain = (current: PriceIdea) =>
        simulate({ current, discount: 0 }, firstTest).cases.middle.profit - current.profit;
      return rows
        .filter((idea) => canSimulate({ current: idea }) && idea.profit > 0 && gain(idea) > 0)
        .sort((a, b) => gain(b) - gain(a))
        .slice(0, mostIdeas);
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
