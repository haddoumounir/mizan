import { splitAtNumbers } from "@workspace/contracts";
import { afterAll, beforeAll, beforeEach, expect, test } from "vitest";
import { question } from "./company-schema.js";
import { member } from "./schema.js";
import { answers, explains, model, refuses, sales, says } from "./testing/ai.js";
import { type App, createCompany, startApp } from "./testing/app.js";

let app: App;
beforeAll(async () => {
  app = await startApp({ draftModel: model });
});
afterAll(() => app.close());
beforeEach(() => {
  answers.length = 0;
  model.doGenerateCalls.length = 0;
});

const format = { date: "YYYY-MM-DD", decimal: "." };
const january = { from: "2026-01-01", to: "2026-01-31" };

/** Boots earned 60 in January 2025 and 90 in January 2026. Hats earned 10 in 2026 only. */
async function company() {
  const owner = await app.signedIn({ name: "Olga Owner" });
  const { id } = await createCompany(owner, "Ask");
  const { body } = await owner.post("/imports", { fileName: "sales.csv", format });
  const boots = { product: "Boots", category: "Shoes", country: "France", store: "PAR" };
  const line = { ...boots, sku: "B", quantity: "3", price: "50", cost: "20", listPrice: "60" };
  await owner.post(`/imports/${body.id}/rows`, {
    firstRow: 2,
    rows: [
      { ...line, order: "1", date: "2025-01-10", quantity: "2" },
      { ...line, order: "2", date: "2026-01-10" },
      { ...line, order: "3", date: "2026-01-11", quantity: "-1", price: "0", cost: "0" },
      {
        order: "4",
        date: "2026-01-31",
        sku: "H",
        product: "Hat",
        store: "MAD",
        country: "Spain",
        quantity: "1",
        price: "30",
        cost: "20",
      },
    ],
  });
  await owner.post(`/imports/${body.id}/publish`);
  return { owner, id };
}
const search = (query: object) => new URLSearchParams(Object.entries(query)).toString();
type Person = Pick<Awaited<ReturnType<App["signedIn"]>>, "post">;
const ask = (person: Person, text = "What did we earn?") => person.post("/questions", { text });

test("a query adds up, compares and sorts", async () => {
  const { owner } = await company();
  const run = async (query: object) => (await owner.get(`/metrics?${search(query)}`)).body;
  expect(await run({ ...january, compare: "year", groupBy: "product" })).toEqual({
    total: { value: 100, before: 60 },
    rows: [
      { key: "B", name: "Boots", value: 90, before: 60 },
      { key: "H", name: "Hat", value: 10, before: 0 },
    ],
    hidden: 0,
  });
  const one = await run({ ...january, groupBy: "product", sort: "lowest", limit: "1" });
  expect(one).toMatchObject({ rows: [{ name: "Hat" }], hidden: 1 });
  expect((await run({ ...january, metric: "returns", product: "boots" })).total.value).toBe(1 / 3);
  expect((await run({ ...january, metric: "margin", country: "Italy" })).total.value).toBeNull();
  const months = await run({ from: "2025-01-01", to: "2026-01-31", groupBy: "month" });
  expect(months.rows.map(({ key }: { key: string }) => key)).toEqual(["2025-01", "2026-01"]);

  for (const wrong of [
    { from: "2026-02-01", to: "2026-01-01" },
    { ...january, compare: "before", groupBy: "month" },
    { ...january, sort: "fell" },
    { from: "2020-01-01", to: "2026-01-01", compare: "year" },
    { ...january, metric: "profit; drop table sale" },
  ]) {
    expect((await owner.get(`/metrics?${search(wrong)}`)).status, JSON.stringify(wrong)).toBe(400);
  }
});

test("an answer comes with the queries behind it, and is kept", async () => {
  const { owner } = await company();
  answers.push(
    sales({ metric: "profit", ...january, compare: "year" }),
    says("You earned €100 in January 2026, 66.7% more than a year earlier."),
  );
  const { status, body } = await ask(owner);
  expect(status).toBe(201);
  expect(body).toMatchObject({
    status: "answered",
    userName: "Olga Owner",
    sources: [{ kind: "metric", result: { total: { value: 100, before: 60 } } }],
  });
  // The AI sees finished numbers, so that it never has to calculate.
  const seen = JSON.stringify(model.doGenerateCalls[1]?.prompt);
  expect(seen).toContain("Total: €100, before €60, change +66.7%");
  expect(seen).toContain("Countries: France, Spain");

  await owner.delete("/sales");
  const { questions, left, canAsk } = (await owner.get("/questions")).body;
  expect(questions).toEqual([body]);
  expect([left, canAsk]).toEqual([29, true]);
});

test("a made-up number is asked for again, then thrown away", async () => {
  const { owner } = await company();
  answers.push(
    sales({ metric: "profit", ...january }),
    says("About €123."),
    says("You earned €100."),
  );
  expect((await ask(owner)).body).toMatchObject({ status: "answered", answer: "You earned €100." });
  expect(JSON.stringify(model.doGenerateCalls[2]?.prompt)).toContain("no tool gave you: 123");

  answers.push(sales({ metric: "profit", ...january }), says("About €123."), says("Or €124."));
  const { body } = await ask(owner);
  expect(body.status).toBe("failed");
  expect(body.answer).not.toContain("124");
});

test("an answer without any query behind it does not count", async () => {
  const { owner } = await company();
  answers.push(says("Your shop does great."), says("Really great."));
  expect((await ask(owner)).body.status).toBe("failed");
});

test("the AI can explain a change, and can say that the sales do not know", async () => {
  const { owner } = await company();
  answers.push(explains({ range: "30d" }), says("There were no sales in the 30 days before."));
  expect((await ask(owner, "Why did profit change?")).body).toMatchObject({
    status: "answered",
    sources: [{ kind: "change" }],
  });
  answers.push(refuses("Sales do not say what is in stock."));
  expect((await ask(owner, "What is in stock?")).body).toMatchObject({
    status: "refused",
    answer: "Sales do not say what is in stock.",
    sources: [],
  });
});

test("when the AI is down, the question is kept as failed", async () => {
  const { owner } = await company();
  expect((await ask(owner)).body.status).toBe("failed");
  expect((await owner.get("/questions")).body.questions[0].status).toBe("failed");
});

test("viewers can ask, questions are limited per day, and need sales", async () => {
  const { owner, id } = await company();
  const viewer = await app.signedIn();
  const role = { organizationId: id, userId: viewer.user.id, role: "member" };
  await app.db.insert(member).values({ id: crypto.randomUUID(), createdAt: new Date(), ...role });
  await viewer.post("/auth/organization/set-active", { organizationId: id });
  answers.push(refuses("No."));
  expect((await ask(viewer)).status).toBe(201);
  expect((await owner.post("/questions", { text: " " })).body.message).toBe(
    "Write a question first",
  );

  await app.db.insert(question).values(
    Array.from({ length: 29 }, () => ({
      organizationId: id,
      userId: "x",
      userName: "X",
      text: "Again?",
    })),
  );
  expect((await ask(owner)).status).toBe(409);

  const newcomer = await app.signedIn();
  await createCompany(newcomer, "Empty");
  expect((await ask(newcomer)).body.message).toContain("Import sales first");
});

test("a margin limit is compared with the last 30 days, and a viewer cannot change it", async () => {
  const { owner, id } = await company();
  await owner.post("/margin-limits", { category: null, lowest: 0.5 });
  await owner.post("/margin-limits", { category: "Shoes", lowest: 0.9 });
  await owner.post("/margin-limits", { category: "Shoes", lowest: 0.7 });
  await owner.post("/margin-limits", { category: "Gone", lowest: 0.1 });
  expect((await owner.get("/margin-limits")).body).toEqual([
    { category: null, lowest: 0.5, margin: 100 / 180 },
    { category: "Gone", lowest: 0.1, margin: null },
    { category: "Shoes", lowest: 0.7, margin: 0.6 },
  ]);
  expect((await owner.post("/margin-limits", { category: null, lowest: 2 })).status).toBe(400);
  expect((await owner.post("/margin-limits/remove", { category: null })).status).toBe(204);
  expect((await owner.get("/margin-limits")).body).toHaveLength(2);

  const viewer = await app.signedIn();
  const role = { organizationId: id, userId: viewer.user.id, role: "member" };
  await app.db.insert(member).values({ id: crypto.randomUUID(), createdAt: new Date(), ...role });
  await viewer.post("/auth/organization/set-active", { organizationId: id });
  expect((await viewer.get("/margin-limits")).status).toBe(200);
  expect((await viewer.post("/margin-limits", { category: null, lowest: 0.1 })).status).toBe(403);
});

test("a text is cut around its numbers, and stays the same text", () => {
  const text = "Up +25.2 % to €1,250, in 2026.";
  const parts = splitAtNumbers(text);
  expect(parts.map((part) => part.text).join("")).toBe(text);
  expect(parts.flatMap(({ number }) => number ?? [])).toEqual(["25.2%", "1250", "2026"]);
});
