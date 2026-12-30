import { afterAll, beforeAll, expect, test } from "vitest";
import { env } from "./env.js";
import { type App, createCompany, startApp } from "./testing/app.js";

let app: App;
beforeAll(async () => {
  app = await startApp();
});
afterAll(() => app.close());

test("only site admins see how Mizan is used", async () => {
  const owner = await app.signedIn();
  await createCompany(owner, "Curious");
  for (const path of ["/site/overview", "/site/companies"]) {
    expect((await app.browser().get(path)).status).toBe(401);
    // Owning a company is not enough.
    expect((await owner.get(path)).status).toBe(403);
  }
});

test("the site overview counts accounts and companies", async () => {
  const admin = await app.signedIn({ role: "admin" });
  const day = 24 * 60 * 60 * 1000;
  await app.signedIn({ createdAt: new Date(Date.now() - 40 * day) });
  const { body } = await admin.get("/site/overview");
  const sum = (key: "current" | "previous") =>
    body.newAccountsPerDay.reduce(
      (total: number, point: Record<string, number>) => total + (point[key] ?? Number.NaN),
      0,
    );
  expect(body.newAccountsPerDay).toHaveLength(30);
  expect(sum("current")).toBe(body.newAccounts.current);
  expect(sum("previous")).toBe(body.newAccounts.previous);
  expect(body.newAccounts.previous).toBeGreaterThan(0);
  expect(body.accounts.current).toBe(body.accounts.previous + body.newAccounts.current);
});

test("companies can be searched by name, with their number of people", async () => {
  const admin = await app.signedIn({ role: "admin" });
  const name = `100%_${crypto.randomUUID()}`;
  await createCompany(await app.signedIn(), name);
  const found = await admin.get(`/site/companies?search=${encodeURIComponent(name.slice(0, 12))}`);
  expect(found.body).toMatchObject({ total: 1, companies: [{ name, members: 1 }] });
  expect((await admin.get("/site/companies?search=100x_&page=-1")).body.total).toBe(0);
});

test("the admin app can sign in, and other sites cannot", async () => {
  const signIn = (origin: string) =>
    fetch(`${app.url}/api/auth/sign-in/email`, {
      method: "POST",
      headers: { origin, cookie: "a=b", "content-type": "application/json" },
      body: JSON.stringify({ email: "nobody@example.com", password: "Wrong-password-1" }),
    });
  expect((await signIn(env.ADMIN_URL)).status).toBe(401);
  expect((await signIn("https://evil.example")).status).toBe(403);
});
