import type { RawSalesRow, SalesFormat, SalesRow } from "@workspace/contracts";
import { sql } from "drizzle-orm";
import {
  date,
  foreignKey,
  index,
  integer,
  jsonb,
  numeric,
  pgPolicy,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { organization } from "./schema.js";

/**
 * Tables holding a company's own data. Postgres itself hides every row of other companies, see
 * company-data.ts. Keys start with the company, so that rows cannot point into another one's data.
 */
const organizationId = () =>
  text("organization_id")
    .notNull()
    .references(() => organization.id, { onDelete: "cascade" });

const ownCompanyOnly = () =>
  pgPolicy("own_company_only", {
    using: sql`organization_id = (select current_setting('app.organization_id', true))`,
  });

export const product = pgTable(
  "product",
  {
    organizationId: organizationId(),
    sku: text().notNull(),
    name: text(),
    category: text(),
    subcategory: text(),
  },
  (t) => [primaryKey({ columns: [t.organizationId, t.sku] }), ownCompanyOnly()],
);

export const store = pgTable(
  "store",
  {
    organizationId: organizationId(),
    code: text().notNull(),
    name: text(),
    country: text(),
  },
  (t) => [primaryKey({ columns: [t.organizationId, t.code] }), ownCompanyOnly()],
);

/** One row per order line. Returned goods have a negative quantity. */
export const sale = pgTable(
  "sale",
  {
    organizationId: organizationId(),
    orderNumber: text("order_number").notNull(),
    line: text().notNull(),
    date: date().notNull(),
    sku: text().notNull(),
    storeCode: text("store_code").notNull(),
    quantity: numeric({ precision: 14, scale: 3 }).notNull(),
    listPrice: numeric("list_price", { precision: 14, scale: 4 }),
    price: numeric({ precision: 14, scale: 4 }).notNull(),
    cost: numeric({ precision: 14, scale: 4 }).notNull(),
  },
  (t) => [
    // Importing the same order line again updates it, so nothing is ever counted twice.
    primaryKey({ columns: [t.organizationId, t.orderNumber, t.line] }),
    foreignKey({
      columns: [t.organizationId, t.sku],
      foreignColumns: [product.organizationId, product.sku],
    }),
    foreignKey({
      columns: [t.organizationId, t.storeCode],
      foreignColumns: [store.organizationId, store.code],
    }),
    index("sale_organization_date_idx").on(t.organizationId, t.date),
    ownCompanyOnly(),
  ],
);

export const salesImport = pgTable(
  "sales_import",
  {
    organizationId: organizationId(),
    id: uuid().notNull().defaultRandom(),
    fileName: text("file_name").notNull(),
    format: jsonb().$type<SalesFormat>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    /** Empty until every row has arrived and the sales are published. */
    finishedAt: timestamp("finished_at", { withTimezone: true }),
    added: integer().notNull().default(0),
    updated: integer().notNull().default(0),
    unchanged: integer().notNull().default(0),
    rejected: integer().notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.organizationId, t.id] }), ownCompanyOnly()],
);

/** Checked rows wait here until the whole file has arrived. */
export const importRow = pgTable(
  "import_row",
  {
    organizationId: organizationId(),
    importId: uuid("import_id").notNull(),
    row: integer().notNull(),
    data: jsonb().$type<SalesRow>().notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.organizationId, t.importId, t.row] }),
    foreignKey({
      columns: [t.organizationId, t.importId],
      foreignColumns: [salesImport.organizationId, salesImport.id],
    }).onDelete("cascade"),
    ownCompanyOnly(),
  ],
);

export const importError = pgTable(
  "import_error",
  {
    organizationId: organizationId(),
    importId: uuid("import_id").notNull(),
    row: integer().notNull(),
    problem: text().notNull(),
    data: jsonb().$type<RawSalesRow>().notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.organizationId, t.importId, t.row] }),
    foreignKey({
      columns: [t.organizationId, t.importId],
      foreignColumns: [salesImport.organizationId, salesImport.id],
    }).onDelete("cascade"),
    ownCompanyOnly(),
  ],
);
