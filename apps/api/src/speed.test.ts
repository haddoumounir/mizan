import { writeFile } from "node:fs/promises";
import { maxRowsPerFile, maxRowsPerRequest } from "@workspace/contracts";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { expect, test } from "vitest";
import { env } from "./env.js";
import { createCompany, startApp } from "./testing/app.js";

const sales = 1_000_000;
const rounds = 40;

/** Three years of orders in one step: 2,000 products and 70 stores in seven countries. */
async function fill(organizationId: string, orders: number) {
  const db = drizzle(env.DATABASE_URL);
  await db.execute(sql`
    insert into product (organization_id, sku, name, category, subcategory)
    select ${organizationId}, 'P' || n, 'Product ' || n, 'Category ' || n % 8, 'Subcategory ' || n % 32
    from generate_series(1, 2000) n`);
  await db.execute(sql`
    insert into store (organization_id, code, name, country)
    select ${organizationId}, 'S' || n, 'Store ' || n, 'Country ' || n % 7
    from generate_series(1, 70) n`);
  await db.execute(sql`
    insert into sale
      (organization_id, order_number, line, date, sku, store_code, quantity, list_price, price, cost)
    select ${organizationId}, 'O' || n / 3, (n % 3)::text, date '2026-12-31' - (random() * 1094)::int,
      -- Some products and stores sell far more than others.
      'P' || 1 + (random() ^ 2 * 1999)::int, 'S' || 1 + (random() ^ 2 * 69)::int,
      1 + (random() * 3)::int, 100, 80 + (random() * 20)::int, 40 + (random() * 15)::int
    from generate_series(1, ${orders}::int) n`);
  await db.execute(sql`vacuum analyze sale`);
  await db.$client.end();
}

const filters = ["", "&country=Country 3", "&store=S1", "&category=Category 2"];
const months = "from=2026-01-01&to=2026-12-31";
const pages = {
  "Overview, 12 months": (filter: string) => `/overview?range=12m${filter}`,
  "Overview, 30 days": (filter: string) => `/overview?range=30d${filter}`,
  "Profit change, 12 months": (filter: string) => `/profit-change?range=12m${filter}`,
  "Explore, profit by month": (filter: string) =>
    `/metrics?metric=profit&groupBy=month&compare=year&${months}${filter}`,
  "Explore, revenue by product": (filter: string) =>
    `/metrics?metric=revenue&groupBy=product&${months}${filter}`,
};

/** Published numbers, not a check that can fail by chance: `pnpm --filter api speed`. */
test.skipIf(!process.env.SPEED)("a million sales", { timeout: 600_000 }, async () => {
  const app = await startApp();
  const owner = await app.signedIn();
  await fill((await createCompany(owner, "Large")).id, sales);
  const other = await app.signedIn();
  await fill((await createCompany(other, "Other")).id, sales / 5);

  const lines = ["| Page | Half are faster than | 95% are faster than |", "|---|---|---|"];
  for (const [page, path] of Object.entries(pages)) {
    const times: number[] = [];
    // The first round only warms up, as nobody publishes the speed of an empty cache.
    for (let round = -filters.length; round < rounds; round++) {
      const started = performance.now();
      const { status } = await owner.get(path(filters.at(round % filters.length) ?? ""));
      if (round >= 0) times.push(performance.now() - started);
      expect(status).toBe(200);
    }
    times.sort((a, b) => a - b);
    const at = (share: number) =>
      `${Math.round(times[Math.ceil(times.length * share) - 1] ?? 0)} ms`;
    lines.push(`| ${page} | ${at(0.5)} | ${at(0.95)} |`);
  }

  // The largest file allowed, sent in parts like the web app does.
  const buyer = await app.signedIn();
  await createCompany(buyer, "Import");
  const started = performance.now();
  const format = { date: "YYYY-MM-DD", decimal: "." };
  const { body } = await buyer.post("/imports", { fileName: "sales.csv", format });
  for (let first = 0; first < maxRowsPerFile; first += maxRowsPerRequest) {
    const rows = Array.from({ length: maxRowsPerRequest }, (_, index) => ({
      order: String(first + index),
      date: `2026-${String((index % 12) + 1).padStart(2, "0")}-15`,
      sku: `P${index % 500}`,
      store: `S${index % 20}`,
      quantity: "1",
      price: "30",
      cost: "20",
    }));
    await buyer.post(`/imports/${body.id}/rows`, { firstRow: first + 2, rows });
  }
  const published = await buyer.post(`/imports/${body.id}/publish`);
  expect(published.body.added).toBe(maxRowsPerFile);
  const seconds = Math.round((performance.now() - started) / 1000);
  lines.push(
    "",
    `A file with ${maxRowsPerFile} sales is checked and stored in ${seconds} seconds.`,
  );
  await writeFile("speed-results.md", `${lines.join("\n")}\n`);
  await app.close();
});
