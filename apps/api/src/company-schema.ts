import type {
  DecisionAction,
  DecisionStatus,
  DecisionText,
  QueryRun,
  Question,
  RawSalesRow,
  SalesFormat,
  SalesRow,
  Scenario,
} from "@workspace/contracts";
import { sql } from "drizzle-orm";
import {
  bigint,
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

/** Never changed once saved, so a decision keeps the numbers it was made on. */
export const scenario = pgTable(
  "scenario",
  {
    organizationId: organizationId(),
    id: uuid().notNull().defaultRandom(),
    name: text().notNull(),
    query: jsonb().$type<Scenario["query"]>().notNull(),
    changes: jsonb().$type<Scenario["changes"]>().notNull(),
    baseline: jsonb().$type<Scenario["baseline"]>().notNull(),
    result: jsonb().$type<Scenario["result"]>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.organizationId, t.id] }), ownCompanyOnly()],
);

export const decision = pgTable(
  "decision",
  {
    organizationId: organizationId(),
    id: uuid().notNull().defaultRandom(),
    scenarioId: uuid("scenario_id").notNull(),
    status: text().$type<DecisionStatus>().notNull().default("draft"),
    /** Goes up with every change, so that nobody approves or overwrites a text they did not see. */
    version: integer().notNull().default(1),
    title: text().notNull(),
    recommendation: text().notNull().default(""),
    assumptions: text().notNull().default(""),
    /** The first day of an approved change, entered by a person. */
    startedOn: date("started_on"),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.organizationId, t.id] }),
    foreignKey({
      columns: [t.organizationId, t.scenarioId],
      foreignColumns: [scenario.organizationId, scenario.id],
    }),
    index("decision_organization_scenario_idx").on(t.organizationId, t.scenarioId),
    ownCompanyOnly(),
  ],
);

/** Who did what to a decision. Company requests can add to it, but never change or delete it. */
export const auditLog = pgTable(
  "audit_log",
  {
    organizationId: organizationId(),
    decisionId: uuid("decision_id").notNull(),
    id: bigint({ mode: "number" }).notNull().generatedAlwaysAsIdentity(),
    at: timestamp({ withTimezone: true }).notNull().defaultNow(),
    /** The name is copied, and the account is not linked, so that both outlive the account. */
    userId: text("user_id").notNull(),
    userName: text("user_name").notNull(),
    action: text().$type<DecisionAction>().notNull(),
    comment: text(),
    /** The whole text after it was created or edited. */
    content: jsonb().$type<DecisionText>(),
  },
  (t) => [
    primaryKey({ columns: [t.organizationId, t.decisionId, t.id] }),
    foreignKey({
      columns: [t.organizationId, t.decisionId],
      foreignColumns: [decision.organizationId, decision.id],
    }),
    ownCompanyOnly(),
  ],
);

/** What people asked about the sales, and what they were told. */
export const question = pgTable(
  "question",
  {
    organizationId: organizationId(),
    id: uuid().notNull().defaultRandom(),
    at: timestamp({ withTimezone: true }).notNull().defaultNow(),
    /** The name is copied, and the account is not linked, so that both outlive the account. */
    userId: text("user_id").notNull(),
    userName: text("user_name").notNull(),
    text: text().notNull(),
    status: text().$type<Question["status"]>().notNull().default("asked"),
    answer: text(),
  },
  (t) => [
    primaryKey({ columns: [t.organizationId, t.id] }),
    index("question_organization_at_idx").on(t.organizationId, t.at),
    ownCompanyOnly(),
  ],
);

type WithoutId<T> = T extends unknown ? Omit<T, "id"> : never;

/** Each query behind an answer, with its result, so that a number can always be traced back. */
export const queryLog = pgTable(
  "query_log",
  {
    organizationId: organizationId(),
    id: uuid().notNull(),
    questionId: uuid("question_id").notNull(),
    at: timestamp({ withTimezone: true }).notNull().defaultNow(),
    run: jsonb().$type<WithoutId<QueryRun>>().notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.organizationId, t.id] }),
    foreignKey({
      columns: [t.organizationId, t.questionId],
      foreignColumns: [question.organizationId, question.id],
    }),
    index("query_log_organization_question_idx").on(t.organizationId, t.questionId),
    ownCompanyOnly(),
  ],
);

/** The lowest margin the company accepts, as a share. An empty category stands for all sales. */
export const marginLimit = pgTable(
  "margin_limit",
  {
    organizationId: organizationId(),
    category: text().notNull(),
    lowest: numeric({ precision: 4, scale: 3, mode: "number" }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.organizationId, t.category] }), ownCompanyOnly()],
);
