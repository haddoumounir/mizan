import { randomUUID } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { member, organization, user } from "./schema.js";
import { type App, createCompany, startApp } from "./testing/app.js";

// Each demo saves two years of sales, which takes seconds on a busy CI machine.
vi.setConfig({ testTimeout: 30_000 });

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
const twoDaysAgo = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);

let app: App;
beforeAll(async () => {
  app = await startApp();
});
afterAll(() => app.close());

async function openDemo(from = app) {
  const visitor = from.browser();
  const { status, body } = await visitor.post("/auth/sign-in/anonymous");
  expect(status).toBe(200);
  const { session } = (await visitor.get("/auth/get-session")).body;
  return {
    ...visitor,
    userId: body.user.id as string,
    company: session.activeOrganizationId as string,
  };
}

/** From sales to an approved decision, so that every step of the demo leaves something behind. */
async function decide(visitor: Awaited<ReturnType<typeof openDemo>>) {
  const changes = { price: 3, cost: 0, discount: 0, sensitivity: 1 };
  const scenario = await visitor.post("/scenarios", { name: "Prices", query: {}, changes });
  const { body } = await visitor.post("/decisions", { scenarioId: scenario.body.id });
  const url = `/decisions/${body.id}`;
  const text = { title: "Raise prices", recommendation: "Do it.", assumptions: "" };
  await visitor.post(`${url}/text`, { ...text, version: 1 });
  await visitor.post(`${url}/proposal`, { version: 2 });
  await visitor.post(`${url}/answer`, { version: 3, approved: true, comment: "" });
  return visitor.get(url);
}

const rowsOf = async (company: string) =>
  Object.fromEntries(
    await Promise.all(
      companyTables.map(async (table) => {
        const { rows } = await app.db.execute<{ total: number }>(
          sql`select count(*)::int as total from ${sql.identifier(table)} where organization_id = ${company}`,
        );
        return [table, rows[0]?.total];
      }),
    ),
  );

test("a visitor without an account gets sales of their own, and can decide on them", async () => {
  const [one, two] = await Promise.all([openDemo(), openDemo()]);
  expect(one.company).toMatch(/^demo-/);
  expect(two.company).not.toBe(one.company);
  expect((await one.get("/overview")).body.overview.current.units).toBeGreaterThan(0);

  const { body } = await decide(one);
  expect(body).toMatchObject({ status: "approved", history: { length: 4 } });
  expect(body.history.at(-1)).toMatchObject({ userName: "Demo visitor", action: "approved" });
  expect((await two.get("/decisions")).body).toEqual([]);
  expect((await two.get(`/decisions/${body.id}`)).status).toBe(404);
});

test("a demo cannot send emails, store files or become a real company", async () => {
  const visitor = await openDemo();
  const { company: organizationId } = visitor;
  const refused: [string, object][] = [
    [
      "/auth/organization/invite-member",
      { email: "a@example.com", role: "member", organizationId },
    ],
    ["/auth/organization/update", { data: { name: "My bank" }, organizationId }],
    ["/auth/organization/create", { name: "Mine", slug: randomUUID() }],
    ["/imports", { fileName: "a.csv", format: { date: "YYYY-MM-DD", decimal: "." } }],
    ["/demo-sales", {}],
    ["/directory", {}],
    [
      "/auth/sso/register",
      {
        providerId: organizationId,
        organizationId,
        issuer: "https://example.com",
        domain: "x.test",
      },
    ],
  ];
  for (const [path, body] of refused) {
    expect((await visitor.post(path, body)).status, path).toBe(403);
  }
  expect((await visitor.delete("/sales")).status).toBe(403);
  expect((await visitor.get("/site/overview")).status).toBe(403);
  const [left] = await app.db
    .select()
    .from(organization)
    .where(eq(organization.id, organizationId));
  expect(left?.name).toBe("Demo Shop");
});

test("a new demo removes those from before yesterday, and nothing else", async () => {
  const [old, fresh] = await Promise.all([openDemo(), openDemo()]);
  await decide(old);
  const owner = await app.signedIn({ createdAt: twoDaysAgo });
  const real = await createCompany(owner, "Real");
  await owner.post("/demo-sales");
  await app.db
    .update(organization)
    .set({ createdAt: twoDaysAgo })
    .where(eq(organization.id, real.id));
  await app.db
    .update(organization)
    .set({ createdAt: twoDaysAgo })
    .where(eq(organization.id, old.company));
  await app.db.update(user).set({ createdAt: twoDaysAgo }).where(eq(user.id, old.userId));
  const before = await rowsOf(real.id);
  expect((await rowsOf(old.company)).audit_log).toBeGreaterThan(0);

  await openDemo();
  expect(Object.values(await rowsOf(old.company))).toEqual(companyTables.map(() => 0));
  expect((await old.get("/auth/get-session")).body).toBeNull();
  expect(await rowsOf(real.id)).toEqual(before);
  expect((await owner.get("/overview")).body.overview).not.toBeNull();
  expect((await fresh.get("/overview")).status).toBe(200);
});

test("the oldest demos make room when there are too many", async () => {
  const visitor = await openDemo();
  const values = Array.from({ length: 25 }, () => {
    const id = `demo-${randomUUID()}`;
    return { id, slug: id, name: "Crowd", createdAt: new Date(Date.now() + 60_000) };
  });
  await app.db.insert(organization).values(values);
  await openDemo();
  const { rows } = await app.db.execute<{ total: number }>(
    sql`select count(*)::int as total from ${organization} where id like 'demo-%'`,
  );
  expect(rows[0]?.total).toBe(20);
  const kept = await app.db.select().from(member).where(eq(member.userId, visitor.userId));
  expect(kept).toEqual([]);
  await app.db.delete(organization).where(eq(organization.name, "Crowd"));
});

test("site admins do not see demos among the real companies", async () => {
  const admin = await app.signedIn({ role: "admin" });
  await openDemo();
  expect((await admin.get("/site/companies?search=Demo%20Shop")).body.total).toBe(0);
});

test("one visitor can only open a few demos an hour", async () => {
  const limited = await startApp({ limitAttempts: true });
  try {
    const visitor = await openDemo(limited);
    // Asking again from inside a demo opens nothing, but counts.
    for (let times = 2; times <= 5; times += 1) {
      expect((await visitor.post("/auth/sign-in/anonymous")).status).toBe(400);
    }
    const { status } = await limited.browser().post("/auth/sign-in/anonymous");
    expect(status).toBe(429);
  } finally {
    await limited.close();
  }
});
