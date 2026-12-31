import {
  type OverviewRange,
  overviewRanges,
  type SalesFilters,
  type SplitBy,
} from "@workspace/contracts";
import { type SQL, sql } from "drizzle-orm";
import type { Transaction } from "./database.js";

/** The one definition of every number, for sales read as `s`. */
export const revenue = sql.raw("s.quantity * s.price");
export const profit = sql.raw("s.quantity * (s.price - s.cost)");
export const units = sql.raw("s.quantity");
/** Units that came back. */
export const returned = sql.raw("greatest(-s.quantity, 0)");
/** Revenue without discounts. A sale without a list price counts as sold at full price. */
export const fullPrice = sql.raw("s.quantity * greatest(s.list_price, s.price)");

/** How sales can be divided: `p` is the product and `t` the store. */
const country = "coalesce(t.country, 'No country')";
const category = "coalesce(p.category, 'No category')";
const subcategory = "coalesce(p.subcategory, 'No subcategory')";
export const splits: Record<SplitBy, { key: SQL; name: SQL }> = {
  country: { key: sql.raw(country), name: sql.raw(country) },
  store: { key: sql.raw("t.code"), name: sql.raw("coalesce(t.name, t.code)") },
  category: { key: sql.raw(category), name: sql.raw(category) },
  subcategory: { key: sql.raw(subcategory), name: sql.raw(subcategory) },
  product: { key: sql.raw("p.sku"), name: sql.raw("coalesce(p.name, p.sku)") },
};

/** What a sale must have to belong to the chosen part of the sales. */
export function chosenSales({
  country,
  store,
  category,
  subcategory,
  product,
}: SalesFilters & { product?: string | undefined }) {
  const matching = (split: SplitBy, value: string | undefined) =>
    value === undefined ? [] : [sql`${splits[split].key} = ${value}`];
  const products = [...matching("category", category), ...matching("subcategory", subcategory)];
  if (product !== undefined) {
    products.push(sql`lower(${product}) in (lower(p.sku), lower(p.name))`);
  }
  const stores = [...matching("country", country), ...matching("store", store)];
  const where: SQL[] = [];
  if (products.length) {
    where.push(sql`sku in (select p.sku from product p where ${sql.join(products, sql` and `)})`);
  }
  if (stores.length) {
    where.push(
      sql`store_code in (select t.code from store t where ${sql.join(stores, sql` and `)})`,
    );
  }
  return where;
}

/**
 * Postgres expects a filter on a category or country to match one row, and would then compare
 * every sale with every product: over half a minute, not 50 ms, on a million sales.
 */
export const joinInBulk = (tx: Transaction) =>
  tx.execute(sql`select set_config('enable_nestloop', 'off', true)`);

/**
 * The company's sales in the chosen days and the same number of days before them, as `s`:
 * `period` is 1 or 0, and `day` counts from the start of its period. Null without any sales.
 */
export async function salesInPeriods(
  tx: Transaction,
  { range, ...filters }: SalesFilters & { range: OverviewRange },
) {
  await joinInBulk(tx);
  // Every filter ends on the same day, so that their numbers can be compared.
  const { rows } = await tx.execute<{ last: string | null }>(
    sql`select max(date)::text as last from sale`,
  );
  const last = rows[0]?.last;
  if (!last) return null;

  const { days } = overviewRanges[range];
  const start = sql`(${last}::date - ${days - 1}::int)`;
  const where = [sql`date > ${last}::date - ${days * 2}::int`, ...chosenSales(filters)];
  const sales = sql`(
    select *, case when date >= ${start} then 1 else 0 end as period,
      case when date >= ${start} then date - ${start} else date - ${start} + ${days}::int end as day
    from sale where ${sql.join(where, sql` and `)}
  ) s`;
  return { last, start, sales };
}
