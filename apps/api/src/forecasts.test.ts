import { afterAll, beforeAll, beforeEach, expect, test } from "vitest";
import type { Forecaster } from "./forecasts.js";
import { type App, createCompany, startApp } from "./testing/app.js";

let app: App;
let asked: number[][];
let service: Forecaster;
const flat = (value: number) => Array<number>(13).fill(value);
const answer = {
  method: "recent",
  baseline: "last_year",
  error: 0.1,
  baseline_error: 0.2,
  coverage: 0.8,
  tested_weeks: 91,
  values: flat(10),
  low: flat(8),
  high: flat(12),
};
beforeAll(async () => {
  app = await startApp({
    forecaster: (values, horizon) => {
      asked.push(values);
      return service(values, horizon);
    },
  });
});
afterAll(() => app.close());
beforeEach(() => {
  asked = [];
  service = async () => answer;
});

/** Sells one hat a week in Paris, for 30 euros, on the days that are this many days ago. */
async function company(daysAgo: number[]) {
  const owner = await app.signedIn();
  await createCompany(owner, "Weeks");
  const format = { date: "YYYY-MM-DD", decimal: "." };
  const { body } = await owner.post("/imports", { fileName: "sales.csv", format });
  const last = Date.parse("2026-06-30");
  await owner.post(`/imports/${body.id}/rows`, {
    firstRow: 2,
    rows: daysAgo.map((ago, index) => ({
      order: String(index),
      date: new Date(last - ago * 86_400_000).toISOString().slice(0, 10),
      sku: "H",
      store: ago % 2 ? "PAR" : "MAD",
      quantity: "1",
      price: "30",
      cost: "20",
    })),
  });
  await owner.post(`/imports/${body.id}/publish`);
  return owner;
}
const weekly = (weeks: number) => Array.from({ length: weeks }, (_, week) => week * 7);

test("sales are added up into whole weeks, and only those numbers are sent", async () => {
  // 30 weeks, without the third last one, and three days of a week before them.
  const owner = await company([...weekly(30).filter((ago) => ago !== 14), 209, 211]);
  const { body } = await owner.get("/forecast?metric=revenue");
  expect(asked).toEqual([[60, ...Array(26).fill(30), 0, 30, 30]]);
  expect(body.status).toBe("ready");
  const { past, next, error, baselineError } = body.forecast;
  expect(past).toHaveLength(30);
  expect(past.at(-1)).toEqual({ from: "2026-06-24", to: "2026-06-30", value: 30 });
  expect(next[0]).toEqual({ from: "2026-07-01", to: "2026-07-07", value: 10, low: 8, high: 12 });
  expect(next.at(-1).to).toBe("2026-09-29");
  expect([error, baselineError]).toEqual([0.1, 0.2]);

  await owner.get("/forecast?store=PAR");
  expect(asked[1]?.reduce((total, value) => total + value)).toBeCloseTo(16 * 10);
  expect((await owner.get("/forecast?metric=margin")).status).toBe(400);
});

test("too few weeks, and a service that fails or answers nonsense, are said plainly", async () => {
  expect((await (await company(weekly(20))).get("/forecast")).body).toEqual({ status: "short" });
  expect((await (await company([])).get("/forecast")).body).toEqual({ status: "short" });
  expect(asked).toEqual([]);

  const owner = await company(weekly(40));
  service = async () => {
    throw new Error("Connection refused");
  };
  expect((await owner.get("/forecast")).body).toEqual({ status: "down" });
  service = async () => ({ ...answer, values: [1] });
  expect((await owner.get("/forecast")).body).toEqual({ status: "down" });
  expect((await owner.get("/features")).body).toEqual({ ask: false, forecast: true });
});
