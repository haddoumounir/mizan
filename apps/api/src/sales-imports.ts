import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import {
  type ImportRows,
  maxRowsPerRequest,
  type NewImport,
  parseSalesRow,
  type RawSalesRow,
  type RejectedRow,
  type SalesImport,
} from "@workspace/contracts";
import { asc, desc, eq, isNotNull, sql } from "drizzle-orm";
import { CompanyData } from "./company-data.js";
import { importError, importRow, sale, salesImport } from "./company-schema.js";
import type { Transaction } from "./database.js";
import { demoSales } from "./demo-sales.js";

const maxSalesPerCompany = 500_000;

/**
 * Loads sales files: rows are checked and set aside as they arrive, then published together, so a
 * half-sent file never shows up in the numbers.
 */
@Injectable()
export class SalesImports {
  constructor(private readonly companyData: CompanyData) {}

  start(organizationId: string, { fileName, format }: NewImport) {
    return this.companyData.run(organizationId, async (tx) => {
      // shortcut: counts every sale, keep a running total if companies outgrow the limit.
      if ((await tx.$count(sale)) >= maxSalesPerCompany) {
        throw new ConflictException(`A company can keep ${maxSalesPerCompany} sales for now`);
      }
      // Files that were never finished, for example because the browser was closed.
      await tx
        .delete(salesImport)
        .where(sql`finished_at is null and created_at < now() - interval '1 day'`);
      const [created] = await tx
        .insert(salesImport)
        .values({ organizationId, fileName, format })
        .returning({ id: salesImport.id });
      if (!created) throw new Error("The import was not created");
      return created;
    });
  }

  /** Sending the same part twice is safe: rows that already arrived are skipped. */
  addRows(organizationId: string, importId: string, { firstRow, rows }: ImportRows) {
    return this.companyData.run(organizationId, async (tx) => {
      const { format } = await this.unfinished(tx, importId);
      const good: (typeof importRow.$inferInsert)[] = [];
      const bad: (typeof importError.$inferInsert)[] = [];
      for (const [index, sent] of rows.entries()) {
        const raw = storable(sent);
        const place = { organizationId, importId, row: firstRow + index };
        const { row, problems } = parseSalesRow(raw, format);
        if (row) good.push({ ...place, data: row });
        else bad.push({ ...place, problem: problems.join(". "), data: raw });
      }
      if (good.length) await tx.insert(importRow).values(good).onConflictDoNothing();
      if (bad.length) await tx.insert(importError).values(bad).onConflictDoNothing();
    });
  }

  publish(organizationId: string, importId: string): Promise<SalesImport> {
    return this.companyData.run(organizationId, (tx) => this.publishWith(tx, importId));
  }

  /** Two years of made-up sales, loaded the same way as a file. */
  addDemo(organizationId: string, lastDay = new Date()): Promise<SalesImport> {
    return this.companyData.run(organizationId, async (tx) => {
      await this.lock(tx);
      if (await tx.$count(sale)) throw new ConflictException("This company already has sales");
      const [created] = await tx
        .insert(salesImport)
        .values({
          organizationId,
          fileName: "Demo data",
          format: { date: "YYYY-MM-DD", decimal: "." },
        })
        .returning({ id: salesImport.id });
      if (!created) throw new Error("The import was not created");
      const importId = created.id;
      const rows = demoSales(lastDay).map((data, index) => ({
        organizationId,
        importId,
        row: index + 2,
        data,
      }));
      for (let from = 0; from < rows.length; from += maxRowsPerRequest) {
        await tx.insert(importRow).values(rows.slice(from, from + maxRowsPerRequest));
      }
      return this.publishWith(tx, importId);
    });
  }

  list(organizationId: string): Promise<SalesImport[]> {
    return this.companyData.run(organizationId, async (tx) => {
      const imports = await tx
        .select()
        .from(salesImport)
        .where(isNotNull(salesImport.finishedAt))
        .orderBy(desc(salesImport.finishedAt))
        .limit(20);
      return imports.map(toResult);
    });
  }

  rejectedRows(organizationId: string, importId: string): Promise<RejectedRow[]> {
    return this.companyData.run(organizationId, (tx) =>
      tx
        .select({ row: importError.row, problem: importError.problem, data: importError.data })
        .from(importError)
        .where(eq(importError.importId, importId))
        .orderBy(asc(importError.row))
        .limit(5000),
    );
  }

  /** Removes the company's sales, products, stores and import history. */
  deleteAll(organizationId: string) {
    return this.companyData.run(organizationId, async (tx) => {
      await this.lock(tx);
      // Without a filter on purpose: Postgres only lets this reach the company's own rows.
      for (const table of ["sale", "product", "store", "sales_import"]) {
        await tx.execute(sql`delete from ${sql.identifier(table)}`);
      }
    });
  }

  /** One publication or deletion at a time per company, so that they cannot block each other. */
  private lock(tx: Transaction) {
    return tx.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(current_setting('app.organization_id'), 0))`,
    );
  }

  private async unfinished(tx: Transaction, importId: string) {
    const [found] = await tx
      .select()
      .from(salesImport)
      .where(eq(salesImport.id, importId))
      .for("update");
    if (!found) throw new NotFoundException("This import does not exist");
    if (found.finishedAt) throw new ConflictException("This import is already finished");
    return found;
  }

  private async publishWith(tx: Transaction, importId: string): Promise<SalesImport> {
    await this.lock(tx);
    await this.unfinished(tx, importId);
    // Postgres knows nothing yet about rows that just arrived, and would compare each with each.
    await tx.execute(sql`select set_config('enable_nestloop', 'off', true)`);

    // The same order line twice in one file: which one is right is not ours to guess.
    await tx.execute(sql`
      with numbered as (
        select row, min(row) over (partition by data->>'order', data->>'line') as first
        from import_row where import_id = ${importId}
      ), repeated as (
        delete from import_row using numbered
        where import_row.import_id = ${importId}
          and import_row.row = numbered.row and numbered.row > numbered.first
        returning import_row.organization_id, import_row.row, import_row.data, numbered.first
      )
      insert into import_error (organization_id, import_id, row, problem, data)
      select organization_id, ${importId}, row,
        'Same order and line as row ' || first, jsonb_strip_nulls(data)
      from repeated`);

    // A file without names or categories keeps the ones already known.
    await tx.execute(sql`
      insert into product (organization_id, sku, name, category, subcategory)
      select distinct on (data->>'sku') organization_id, data->>'sku',
        data->>'product', data->>'category', data->>'subcategory'
      from import_row where import_id = ${importId}
      order by data->>'sku', row desc
      on conflict (organization_id, sku) do update set
        name = coalesce(excluded.name, product.name),
        category = coalesce(excluded.category, product.category),
        subcategory = coalesce(excluded.subcategory, product.subcategory)`);
    await tx.execute(sql`
      insert into store (organization_id, code, name, country)
      select distinct on (data->>'store') organization_id, data->>'store',
        data->>'storeName', data->>'country'
      from import_row where import_id = ${importId}
      order by data->>'store', row desc
      on conflict (organization_id, code) do update set
        name = coalesce(excluded.name, store.name),
        country = coalesce(excluded.country, store.country)`);

    const { rows } = await tx.execute<{ added: number; updated: number; total: number }>(sql`
      with saved as (
        insert into sale (organization_id, order_number, line, date, sku, store_code,
          quantity, list_price, price, cost)
        select organization_id, data->>'order', data->>'line', (data->>'date')::date,
          data->>'sku', data->>'store', (data->>'quantity')::numeric,
          (data->>'listPrice')::numeric, (data->>'price')::numeric, (data->>'cost')::numeric
        from import_row where import_id = ${importId}
        on conflict (organization_id, order_number, line) do update set
          date = excluded.date, sku = excluded.sku, store_code = excluded.store_code,
          quantity = excluded.quantity, list_price = excluded.list_price,
          price = excluded.price, cost = excluded.cost
        where (sale.date, sale.sku, sale.store_code, sale.quantity, sale.list_price,
            sale.price, sale.cost)
          is distinct from (excluded.date, excluded.sku, excluded.store_code, excluded.quantity,
            excluded.list_price, excluded.price, excluded.cost)
        -- xmax is only set on rows that existed before.
        returning xmax = 0 as added
      )
      select count(*) filter (where added)::int as added,
        count(*) filter (where not added)::int as updated,
        (select count(*) from import_row where import_id = ${importId})::int as total
      from saved`);
    const { added = 0, updated = 0, total = 0 } = rows[0] ?? {};
    const rejected = await tx.$count(importError, eq(importError.importId, importId));
    await tx.delete(importRow).where(eq(importRow.importId, importId));
    const [finished] = await tx
      .update(salesImport)
      .set({
        finishedAt: new Date(),
        added,
        updated,
        unchanged: total - added - updated,
        rejected,
      })
      .where(eq(salesImport.id, importId))
      .returning();
    if (!finished) throw new Error("The import disappeared");
    return toResult(finished);
  }
}

function toResult(row: typeof salesImport.$inferSelect): SalesImport {
  const { id, fileName, added, updated, unchanged, rejected } = row;
  const finishedAt = (row.finishedAt ?? row.createdAt).toISOString();
  return { id, fileName, finishedAt, added, updated, unchanged, rejected };
}

/** Without the characters that Postgres cannot store as text. */
function storable(raw: RawSalesRow): RawSalesRow {
  return Object.fromEntries(
    Object.entries(raw).map(([key, value]) => [key, value?.replace(/[\0\p{Surrogate}]/gu, "")]),
  );
}
