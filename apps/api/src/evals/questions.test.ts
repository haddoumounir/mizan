import { MetricQuery, type MetricResult, ProfitChangeQuery } from "@workspace/contracts";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { demoSales } from "../demo-sales.js";
import { env } from "../env.js";
import { organization } from "../schema.js";
import { evalCompany } from "./company.js";
import { expected, isRight, lastDay, questions, rightRun } from "./questions.js";

vi.setConfig({ testTimeout: 30_000, hookTimeout: 30_000 });

let company: Awaited<ReturnType<typeof evalCompany>>;
beforeAll(async () => {
  company = await evalCompany(env.DATABASE_URL);
});
afterAll(async () => {
  await company.database.db.delete(organization).where(eq(organization.id, company.id));
  await company.database.onApplicationShutdown();
});

const demo = demoSales(new Date(`${lastDay}T12:00:00Z`));
type Sale = (typeof demo)[number];
const shift = (date: string, days: number) =>
  new Date(Date.parse(date) + days * 86_400_000).toISOString().slice(0, 10);
const yearLater = (date: string) => `${Number(date.slice(0, 4)) + 1}${date.slice(4)}`;

/** The same answers worked out a second time, from the raw rows and without the database. */
function workedOut(query: MetricQuery): MetricResult {
  const { metric, groupBy, compare, from, to } = query;
  const chosen = demo.filter(
    (sale) =>
      (!query.country || sale.country === query.country) &&
      (!query.store || sale.store === query.store) &&
      (!query.category || sale.category === query.category) &&
      (!query.subcategory || sale.subcategory === query.subcategory) &&
      (!query.product || sale.product?.toLowerCase() === query.product.toLowerCase()),
  );
  const length = (Date.parse(to) - Date.parse(from)) / 86_400_000 + 1;
  const shownOn = (sale: Sale) =>
    compare === "year" ? yearLater(sale.date) : shift(sale.date, length);
  const within = (date: string) => date >= from && date <= to;
  const now = chosen.filter(({ date }) => within(date));
  const then = compare ? chosen.filter((sale) => within(shownOn(sale))) : [];

  const sum = (sales: Sale[], amount: (sale: Sale) => number) =>
    sales.reduce((total, sale) => total + amount(sale), 0);
  const value = (sales: Sale[]) => {
    const revenue = sum(sales, (sale) => Number(sale.quantity) * Number(sale.price));
    const cost = sum(sales, (sale) => Number(sale.quantity) * Number(sale.cost));
    const full = sum(sales, (sale) => Number(sale.quantity) * Number(sale.listPrice));
    const units = sum(sales, (sale) => Number(sale.quantity));
    const back = -sum(sales, (sale) => Math.min(0, Number(sale.quantity)));
    return {
      revenue,
      profit: revenue - cost,
      units,
      margin: (revenue - cost) / revenue,
      discount: 1 - revenue / full,
      returns: back / (units + back),
    }[metric];
  };
  const both = (matches: (sale: Sale) => boolean) => ({
    value: value(now.filter(matches)),
    before: compare ? value(then.filter(matches)) : null,
  });
  const total = both(() => true);
  if (!groupBy || groupBy === "month") return { total, rows: [], hidden: 0 };
  const key = (sale: Sale) => sale[groupBy === "store" ? "store" : groupBy] ?? "";
  const rows = [...new Set([...now, ...then].map(key))].map((name) => ({
    key: name,
    name: groupBy === "store" ? (demo.find(({ store }) => store === name)?.storeName ?? "") : name,
    ...both((sale) => key(sale) === name),
  }));
  const order = (row: (typeof rows)[number]) =>
    ({
      highest: row.value,
      lowest: -row.value,
      rose: row.value - (row.before ?? 0),
      fell: (row.before ?? 0) - row.value,
    })[query.sort];
  return { total, rows: rows.sort((a, b) => order(b) - order(a)), hidden: 0 };
}

test("there are 50 questions, and ten that must be refused", () => {
  expect(questions).toHaveLength(50);
  expect(new Set(questions.map(({ ask }) => ask)).size).toBe(50);
  expect(questions.filter((question) => "refuse" in question)).toHaveLength(10);
});

test.each(questions.filter((question) => "query" in question))(
  "the numbers are right: $ask",
  async (question) => {
    const run = await rightRun(question, company.run);
    if (run?.kind !== "metric") throw new Error("This is not a metric");
    const other = workedOut(run.query);
    expect(run.result.total.value).toBeCloseTo(other.total.value ?? Number.NaN, 4);
    if (other.total.before !== null) {
      expect(run.result.total.before).toBeCloseTo(other.total.before, 4);
    }
    expect(run.result.rows[0]?.name).toBe(other.rows[0]?.name);
    if (other.rows[0]) {
      expect(run.result.rows[0]?.value).toBeCloseTo(other.rows[0].value ?? Number.NaN, 4);
    }
    expect(expected(question, run).length).toBeGreaterThan(0);
  },
);

test("a query and the profit page give the same profit", async () => {
  const change = await company.run.change(ProfitChangeQuery.parse({}));
  const total = await company.run.metric(
    MetricQuery.parse({ from: "2025-07-01", to: lastDay, compare: "before" }),
  );
  if (change.kind !== "change" || total.kind !== "metric") throw new Error("Wrong kinds");
  expect(total.result.total.value).toBeCloseTo(change.result.current.profit, 4);
  expect(total.result.total.before).toBeCloseTo(change.result.previous.profit, 4);
});

test("the score needs the right number, the right name, or a refusal", async () => {
  const best = questions.find(({ ask }) => ask.startsWith("Which country made the most profit"));
  if (!best) throw new Error("The question is missing");
  const run = await rightRun(best, company.run);
  const wanted = expected(best, run);
  const reply = (answer: string, status: "answered" | "refused" = "answered") => ({
    status,
    answer,
    sources: [],
  });
  const [name = "", amount = ""] = wanted;
  expect(isRight(best, wanted, reply(`${name} made €${amount}.`))).toBe(true);
  expect(isRight(best, wanted, reply(`${name} made the most.`))).toBe(false);
  expect(isRight(best, wanted, reply(`Portugal made €${amount}.`))).toBe(false);
  expect(isRight({ ask: "?", refuse: true }, [], reply("No.", "refused"))).toBe(true);
  expect(isRight({ ask: "?", refuse: true }, [], reply("€5."))).toBe(false);
});
