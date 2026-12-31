import { sql } from "drizzle-orm";
import { afterAll, beforeAll, expect, test } from "vitest";
import { CompanyData } from "./company-data.js";
import { Database } from "./database.js";
import { env } from "./env.js";
import { answers, model, sales, says } from "./testing/ai.js";
import { type App, createCompany, startApp } from "./testing/app.js";

const companyTables = [
  "audit_log",
  "decision",
  "import_error",
  "import_row",
  "margin_limit",
  "product",
  "query_log",
  "question",
  "sale",
  "sales_import",
  "scenario",
  "store",
];
/** Not even the company itself can delete these. */
const keptForever = ["audit_log", "decision", "query_log", "question"];
const format = { date: "YYYY-MM-DD", decimal: "." };
const row = {
  order: "1",
  date: "2026-01-31",
  sku: "SECRET",
  store: "S1",
  quantity: "1",
  price: "10",
  cost: "4",
};

type Person = Awaited<ReturnType<App["signedIn"]>>;
let app: App;
let database: Database;
let companyData: CompanyData;
let victim: Person & {
  company: string;
  importId: string;
  openImport: string;
  scenario: string;
  decision: string;
};
let attacker: Person & { company: string };

beforeAll(async () => {
  app = await startApp({ draftModel: model });
  database = new Database(env.DATABASE_URL);
  companyData = new CompanyData(database);

  const owner = await app.signedIn();
  const { id } = await createCompany(owner, "Victim");
  const start = async (rows: object[]) => {
    const { body } = await owner.post("/imports", { fileName: "secret.csv", format });
    await owner.post(`/imports/${body.id}/rows`, { firstRow: 2, rows });
    return body.id as string;
  };
  const importId = await start([row, { ...row, order: "2", quantity: "?" }]);
  await owner.post(`/imports/${importId}/publish`);
  // Left open, so that every company table holds a row of the victim.
  const openImport = await start([{ ...row, order: "3" }]);
  const changes = { price: 3, cost: 0, discount: 0, sensitivity: 1 };
  const scenario = await owner.post("/scenarios", { name: "Secret", query: {}, changes });
  const decision = await owner.post("/decisions", { scenarioId: scenario.body.id });
  await owner.post("/margin-limits", { category: null, lowest: 0.5 });
  answers.push(
    sales({ metric: "profit", from: "2026-01-01", to: "2026-01-31" }),
    says("You earned €6."),
  );
  await owner.post("/questions", { text: "What did we earn?" });
  victim = {
    ...owner,
    company: id,
    importId,
    openImport,
    scenario: scenario.body.id,
    decision: decision.body.id,
  };

  const other = await app.signedIn();
  attacker = { ...other, company: (await createCompany(other, "Attacker")).id };
});
afterAll(async () => {
  await app.close();
  await database.onApplicationShutdown();
});

/** Read by the server's own user, which sees everything. */
async function count(table: string, organizationId: string) {
  const { rows } = await database.db.execute<{ count: number }>(
    sql`select count(*)::int as count from ${sql.identifier(table)} where organization_id = ${organizationId}`,
  );
  return rows[0]?.count;
}

test("every table with company data is locked by Postgres", async () => {
  const { rows } = await database.db.execute(sql`
    select c.relname as name from pg_class c
    where c.relkind = 'r' and c.relrowsecurity and c.relforcerowsecurity
      and exists (select from pg_policy p where p.polrelid = c.oid)
    order by 1`);
  expect(rows.map(({ name }) => name)).toEqual(companyTables);

  // The restricted role can reach these tables and nothing else, such as accounts or sessions.
  const reachable = await database.db.execute(sql`
    select c.relname as name from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where c.relkind in ('r', 'v', 'm', 'p') and n.nspname not in ('pg_catalog', 'information_schema')
      and has_table_privilege('mizan_company', c.oid, 'select, insert, update, delete, truncate')
    order by 1`);
  expect(reachable.rows.map(({ name }) => name)).toEqual(companyTables);

  const role = await database.db.execute(
    sql`select rolsuper, rolbypassrls, rolcanlogin from pg_roles where rolname = 'mizan_company'`,
  );
  expect(role.rows).toEqual([{ rolsuper: false, rolbypassrls: false, rolcanlogin: false }]);
});

test.each(companyTables)("%s: another company cannot read, change or add rows", async (table) => {
  const name = sql.identifier(table);
  const before = await count(table, victim.company);
  expect(before).toBeGreaterThan(0);

  // Queries without any filter, as if a developer forgot it.
  const seen = await companyData.run(attacker.company, async (tx) => {
    const { rows } = await tx.execute(sql`select * from ${name}`);
    if (!keptForever.includes(table)) await tx.execute(sql`delete from ${name}`);
    return rows;
  });
  expect(seen).toEqual([]);
  expect(await count(table, victim.company)).toBe(before);

  // Writing into, or moving a row to, the victim's company.
  const planted = companyData.run(attacker.company, (tx) =>
    tx.execute(sql`
      insert into ${name} overriding system value select (jsonb_populate_record(null::${name},
        ${JSON.stringify({
          organization_id: victim.company,
          order_number: "9",
          line: "9",
          date: "2026-01-01",
          sku: "SECRET",
          code: "S9",
          store_code: "S1",
          quantity: 1,
          price: 1,
          cost: 1,
          id: table === "audit_log" ? 99 : crypto.randomUUID(),
          import_id: victim.openImport,
          row: 99,
          problem: "planted",
          data: {},
          file_name: "planted.csv",
          format,
          created_at: "2026-01-01",
          added: 0,
          updated: 0,
          unchanged: 0,
          rejected: 0,
          name: "Planted",
          query: {},
          changes: {},
          baseline: {},
          result: {},
          scenario_id: victim.scenario,
          decision_id: victim.decision,
          status: "approved",
          version: 1,
          title: "Planted",
          recommendation: "",
          assumptions: "",
          updated_at: "2026-01-01",
          at: "2026-01-01",
          user_id: "nobody",
          user_name: "Nobody",
          action: "approved",
          text: "Planted",
          question_id: crypto.randomUUID(),
          run: {},
          category: "Planted",
          lowest: 0,
        })}::jsonb)).*`),
  );
  await expect(planted).rejects.toMatchObject({
    cause: { message: expect.stringContaining("row-level security") },
  });
});

test("the history only grows, and a saved scenario never changes", async () => {
  for (const change of [
    sql`update audit_log set user_name = 'Someone else'`,
    sql`delete from audit_log`,
    sql`delete from decision`,
    sql`update query_log set run = '{}'`,
    sql`update question set text = 'Something else'`,
    sql`delete from question`,
    sql`update scenario set result = '{}'`,
  ]) {
    await expect(companyData.run(victim.company, (tx) => tx.execute(change))).rejects.toMatchObject(
      { cause: { code: "42501" } },
    );
  }
});

test("a row cannot refer to another company's product or store", async () => {
  const insert = companyData.run(attacker.company, (tx) =>
    tx.execute(sql`
      insert into sale (organization_id, order_number, line, date, sku, store_code, quantity, price, cost)
      values (${attacker.company}, '1', '1', '2026-01-01', 'SECRET', 'S1', 1, 1, 1)`),
  );
  await expect(insert).rejects.toMatchObject({ cause: { code: "23503" } });
});

test("company requests cannot read accounts, and see nothing without a company", async () => {
  const accounts = companyData.run(attacker.company, (tx) =>
    tx.execute(sql`select * from session`),
  );
  await expect(accounts).rejects.toMatchObject({ cause: { code: "42501" } });
  const nobody = await companyData.run("", (tx) => tx.execute(sql`select * from sale`));
  expect(nobody.rows).toEqual([]);
});

test("the restriction ends with the transaction, and does not leak to the next request", async () => {
  await companyData.run(victim.company, async () => {});
  const { rows } = await database.db.execute(
    sql`select current_user as name, current_setting('app.organization_id', true) as company`,
  );
  expect(rows[0]?.name).not.toBe("mizan_company");
  expect(rows[0]?.company || null).toBeNull();
});

test("the API refuses another company's import", async () => {
  const { importId, openImport } = victim;
  expect((await attacker.get(`/imports/${importId}/rejected`)).body).toEqual([]);
  expect((await attacker.get("/imports")).body).toEqual([]);
  expect((await attacker.post(`/imports/${openImport}/publish`)).status).toBe(404);
  const part = { firstRow: 2, rows: [row] };
  expect((await attacker.post(`/imports/${openImport}/rows`, part)).status).toBe(404);

  const choices = (await attacker.get("/filter-choices")).body;
  expect(choices).toEqual({ countries: [], stores: [], categories: [] });
  expect((await attacker.get("/profit-change")).body.profitChange).toBeNull();
  expect((await attacker.get("/questions")).body.questions).toEqual([]);
  expect((await attacker.get("/margin-limits")).body).toEqual([]);
  const everything = "/metrics?metric=revenue&from=2026-01-01&to=2026-12-31";
  expect((await attacker.get(everything)).body.total.value).toBe(0);

  const { scenario, decision } = victim;
  expect((await attacker.get("/scenarios")).body).toEqual([]);
  expect((await attacker.get("/decisions")).body).toEqual([]);
  expect((await attacker.get(`/decisions/${decision}`)).status).toBe(404);
  expect((await attacker.post("/decisions", { scenarioId: scenario })).status).toBe(404);
  const text = { version: 1, title: "Mine", recommendation: "Mine", assumptions: "" };
  expect((await attacker.post(`/decisions/${decision}/text`, text)).status).toBe(404);
  await attacker.delete(`/scenarios/${scenario}`);
  expect(await count("scenario", victim.company)).toBe(1);

  // Opening the company by its id does not work either.
  await attacker.post("/auth/organization/set-active", { organizationId: victim.company });
  expect((await attacker.get("/overview")).body.overview?.current.units).not.toBe(1);

  await attacker.delete("/sales");
  expect(await count("sale", victim.company)).toBe(1);
});
