import {
  averageDiscount,
  guessColumns,
  guessFormat,
  margin,
  returnRate,
} from "@workspace/contracts";
import { afterAll, beforeAll, expect, test } from "vitest";
import { type App, createCompany, startApp } from "./testing/app.js";

let app: App;
beforeAll(async () => {
  app = await startApp();
});
afterAll(() => app.close());

const format = { date: "DD/MM/YYYY", decimal: "," };
const line = {
  order: "1001",
  line: "1",
  date: "31/01/2026",
  sku: "P1",
  product: "Rain jacket",
  store: "CAS",
  country: "Morocco",
  quantity: "2",
  price: "1.250,50",
  cost: "1000",
};

type Person = Awaited<ReturnType<App["signedIn"]>>;

async function company(name: string) {
  const owner = await app.signedIn();
  return { owner, ...(await createCompany(owner, name)) };
}

async function importFile(person: Person, rows: object[], file = "sales.csv") {
  const { body } = await person.post("/imports", { fileName: file, format });
  const sent = await person.post(`/imports/${body.id}/rows`, { firstRow: 2, rows });
  expect(sent.status).toBe(204);
  const published = await person.post(`/imports/${body.id}/publish`);
  expect(published.status).toBe(201);
  return published.body;
}

const overview = async (person: Person, range = "12m") =>
  (await person.get(`/overview?range=${range}`)).body.overview;

test("importing the same file twice changes nothing", async () => {
  const { owner } = await company("Twice");
  const rows = [line, { ...line, line: "2", quantity: "1" }];
  expect(await importFile(owner, rows)).toMatchObject({ added: 2, updated: 0, unchanged: 0 });
  const before = await overview(owner);
  expect(before.current).toEqual({
    revenue: 3751.5,
    profit: 751.5,
    units: 3,
    fullPrice: 3751.5,
    returned: 0,
  });

  expect(await importFile(owner, rows)).toMatchObject({ added: 0, updated: 0, unchanged: 2 });
  expect(await overview(owner)).toEqual(before);

  const corrected = [{ ...line, quantity: "5" }];
  expect(await importFile(owner, corrected)).toMatchObject({ added: 0, updated: 1 });
  expect((await overview(owner)).current.units).toBe(6);
});

test("bad rows are listed with their reasons, and the rest is imported", async () => {
  const { owner } = await company("Bad");
  const result = await importFile(owner, [
    line,
    { ...line, line: "2", date: "31/02/2026" },
    { ...line, line: "3", price: "12.50", sku: "" },
    { ...line, quantity: "9" },
    { ...line, line: "4", product: "nul\0 and \ud800", quantity: "x" },
  ]);
  expect(result).toMatchObject({ added: 1, rejected: 4 });
  const { body } = await owner.get(`/imports/${result.id}/rejected`);
  expect(body.map(({ row, problem }: { row: number; problem: string }) => [row, problem])).toEqual([
    [3, "Date is not DD/MM/YYYY: 31/02/2026"],
    [4, "Product code is missing. Price paid per unit is not a number: 12.50"],
    [5, "Same order and line as row 2"],
    [6, "Quantity is not a number: x"],
  ]);
});

test("a file only counts once all of it is published", async () => {
  const { owner } = await company("Half");
  const { body } = await owner.post("/imports", { fileName: "half.csv", format });
  const part = { firstRow: 2, rows: [line] };
  await owner.post(`/imports/${body.id}/rows`, part);
  // A part that is sent again, because the connection dropped.
  expect((await owner.post(`/imports/${body.id}/rows`, part)).status).toBe(204);
  expect(await overview(owner)).toBeNull();
  expect((await owner.get("/imports")).body).toEqual([]);

  expect((await owner.post(`/imports/${body.id}/publish`)).body.added).toBe(1);
  expect((await owner.post(`/imports/${body.id}/publish`)).status).toBe(409);
  expect((await owner.post(`/imports/${body.id}/rows`, part)).status).toBe(409);
});

test("a later file without names keeps the ones already known", async () => {
  const { owner } = await company("Names");
  await importFile(owner, [line]);
  const { product: _product, country: _country, ...bare } = line;
  await importFile(owner, [{ ...bare, order: "1002" }]);
  const { products, countries } = await overview(owner);
  expect(products[0].name).toBe("Rain jacket");
  expect(countries[0].name).toBe("Morocco");
});

test("demo data adds up in every period, and can be removed", async () => {
  const { owner } = await company("Demo");
  const demo = await owner.post("/demo-sales");
  expect(demo.status).toBe(201);
  expect(demo.body).toMatchObject({ rejected: 0, updated: 0, unchanged: 0 });
  expect((await owner.post("/demo-sales")).status).toBe(409);

  for (const [range, points] of [
    ["30d", 30],
    ["90d", 15],
    ["12m", 12],
  ] as const) {
    const { current, previous, overTime, movers, countries } = await overview(owner, range);
    const sum = (key: "current" | "previous") =>
      overTime.reduce(
        (total: number, point: Record<string, Record<string, number>>) =>
          total + (point[key]?.profit ?? Number.NaN),
        0,
      );
    expect(overTime).toHaveLength(points);
    expect(sum("current")).toBeCloseTo(current.profit, 2);
    expect(sum("previous")).toBeCloseTo(previous.profit, 2);
    const changes = (rows: Record<"current" | "previous", number>[]) =>
      rows.map((row) => row.current - row.previous);
    const byCountry = changes(countries).reduce((total, change) => total + change, 0);
    expect(byCountry).toBeCloseTo(current.profit - previous.profit, 2);
    const sizes = changes(movers).map(Math.abs);
    expect(sizes).toHaveLength(10);
    expect(sizes).toEqual([...sizes].sort((a, b) => b - a));
  }
  // The story the demo tells: more was sold, for more profit, in every country.
  const { current, previous, countries } = await overview(owner);
  expect(current.units).toBeGreaterThan(previous.units);
  expect(current.profit).toBeGreaterThan(previous.profit);
  expect(countries).toHaveLength(5);
  for (const country of countries) {
    expect(country.current, country.name).toBeGreaterThan(country.previous);
  }

  expect((await owner.delete("/sales")).status).toBe(204);
  expect(await overview(owner)).toBeNull();
});

const parameters = (query: Record<string, string>) => new URLSearchParams(query).toString();
const profitChange = async (person: Person, query: Record<string, string> = {}) =>
  (await person.get(`/profit-change?${parameters(query)}`)).body.profitChange;
const sumOf = (values: Record<string, number>) =>
  Object.values(values).reduce((total, value) => total + value, 0);

test("the breakdown explains the change that the overview shows, however it is split", async () => {
  const { owner } = await company("Explain");
  expect(await profitChange(owner)).toBeNull();
  await owner.post("/demo-sales");

  const views: Record<string, string>[] = [
    {},
    { country: "France" },
    { category: "Shoes", store: "BER" },
  ];
  for (const filters of views) {
    for (const range of ["30d", "12m"]) {
      const shown = (await owner.get(`/overview?${parameters({ ...filters, range })}`)).body
        .overview;
      for (const by of ["category", "subcategory", "product", "country", "store"]) {
        const { current, previous, parts, groups } = await profitChange(owner, {
          ...filters,
          range,
          by,
        });
        expect(current.profit).toBeCloseTo(shown.current.profit, 4);
        expect(previous.profit).toBeCloseTo(shown.previous.profit, 4);
        expect(sumOf(parts)).toBeCloseTo(current.profit - previous.profit, 4);
        const changes = groups.map((row: { parts: Record<string, number> }) => sumOf(row.parts));
        expect(sumOf(changes)).toBeCloseTo(current.profit - previous.profit, 4);
      }
    }
  }

  // The story the demo tells: costs fell everywhere, and prices rose because of France.
  const { parts, groups, to, from } = await profitChange(owner, { by: "country" });
  expect(from < to).toBe(true);
  expect(parts.cost).toBeGreaterThan(0);
  expect(parts.volume).toBeGreaterThan(0);
  const france = groups.find(({ key }: { key: string }) => key === "France");
  expect(france.parts.price).toBeGreaterThan(0.8 * parts.price);
});

test("discounts and returned goods are counted once, from the rows themselves", async () => {
  const { owner } = await company("Rates");
  await importFile(owner, [
    { ...line, quantity: "8", listPrice: "1.563,125", sku: "A" },
    { ...line, line: "2", quantity: "-2", listPrice: "1.563,125", sku: "A" },
  ]);
  const { current, products } = await overview(owner);
  expect(current).toMatchObject({ units: 6, returned: 2 });
  expect(averageDiscount(current)).toBeCloseTo(0.2, 6);
  expect(returnRate(current)).toBeCloseTo(0.25, 6);
  expect(products).toHaveLength(1);
  expect(margin(products[0])).toBeCloseTo(current.profit / current.revenue, 6);
});

test("filters list what the company sells, and narrow every number", async () => {
  const { owner } = await company("Filters");
  await importFile(owner, [
    { ...line, category: "Clothing", subcategory: "Jackets" },
    { ...line, line: "2", sku: "P2", store: "PAR", storeName: "Paris", country: "France" },
  ]);
  expect((await owner.get("/filter-choices")).body).toEqual({
    countries: ["France", "Morocco"],
    stores: [
      { code: "CAS", name: "CAS" },
      { code: "PAR", name: "Paris" },
    ],
    categories: [
      { name: "Clothing", subcategories: ["Jackets"] },
      { name: "No category", subcategories: ["No subcategory"] },
    ],
  });
  const unitsFor = async (query: Record<string, string>) =>
    (await owner.get(`/overview?${parameters(query)}`)).body.overview.current.units;
  expect(await unitsFor({})).toBe(4);
  expect(await unitsFor({ country: "France" })).toBe(2);
  expect(await unitsFor({ category: "No category" })).toBe(2);
  expect(await unitsFor({ country: "France", category: "Clothing" })).toBe(0);
  expect(await unitsFor({ country: "' or 1=1 --" })).toBe(0);
  for (const bad of ["range=5y", "by=customer", "country=", "country=a&country=b"]) {
    expect((await owner.get(`/profit-change?${bad}`)).status).toBe(400);
  }
});

test("each role can do only its own part", async () => {
  const { owner, id } = await company("Roles");
  const join = async (role: string) => {
    const person = await app.signedIn();
    const member = await owner.post("/auth/organization/invite-member", {
      email: person.user.email,
      role,
      organizationId: id,
    });
    await person.post("/auth/organization/accept-invitation", { invitationId: member.body.id });
    return person;
  };
  const viewer = await join("member");
  const analyst = await join("analyst");
  await importFile(analyst, [line]);

  expect((await overview(viewer)).current.units).toBe(2);
  expect((await profitChange(viewer)).current.units).toBe(2);
  expect((await viewer.post("/imports", { fileName: "a.csv", format })).status).toBe(403);
  expect((await viewer.post("/demo-sales")).status).toBe(403);
  expect((await viewer.delete("/sales")).status).toBe(403);
  expect((await analyst.delete("/sales")).status).toBe(403);
  for (const path of ["/overview", "/profit-change", "/filter-choices"]) {
    expect((await app.browser().get(path)).status).toBe(401);
  }
  expect((await (await app.signedIn()).get("/overview")).status).toBe(403);

  // Someone who was removed loses access at once, although their session is still open.
  await owner.post("/auth/organization/remove-member", {
    memberIdOrEmail: viewer.user.email,
    organizationId: id,
  });
  expect((await viewer.get("/overview")).status).toBe(403);
});

test("columns and formats of a file are recognised", () => {
  expect(guessColumns(["Order_ID", "SKU", "Price", "Net Price", "Unit Cost", "QTY", ""])).toEqual({
    order: "Order_ID",
    sku: "SKU",
    price: "Net Price",
    cost: "Unit Cost",
    quantity: "QTY",
  });
  expect(guessFormat([{ date: "2026-01-02", price: "1,250" }])).toEqual({
    date: "YYYY-MM-DD",
    decimal: ".",
  });
  expect(guessFormat([{ date: "01/02/2026" }, { date: "01/13/2026" }]).date).toBe("MM/DD/YYYY");
  expect(guessFormat([{ date: "01/02/2026", cost: "12,5" }])).toEqual({
    date: "DD/MM/YYYY",
    decimal: ",",
  });
});

test("prices to test start with big sales at a thin margin, and each can be tested alone", async () => {
  const { owner } = await company("Ideas");
  expect((await owner.get("/price-ideas")).body).toEqual([]);
  const product = (sku: string, name: string, price: string, cost: string, quantity: string) => ({
    ...line,
    ...{ line: sku, sku, product: name, price, cost, quantity },
  });
  await importFile(owner, [
    product("A", "Mug", "10", "8", "100"),
    product("B", "Bowl", "10", "8", "10"),
    product("C", "Bowl", "10", "5", "100"),
    // Nine tenths of its price is profit, so losing customers costs more than the price brings.
    product("D", "Ring", "10", "1", "100"),
    product("E", "Sold at a loss", "10", "12", "100"),
  ]);
  const ideas = (await owner.get("/price-ideas")).body;
  // Two products are called Bowl, so those are told apart by their code.
  expect(ideas.map((idea: Record<string, string>) => [idea.product, idea.name])).toEqual([
    ["Mug", "Mug"],
    ["C", "Bowl"],
    ["B", "Bowl"],
  ]);
  const { body } = await owner.get(`/profit-change?${parameters({ product: "C" })}`);
  expect(body.profitChange.current).toEqual({ units: 100, revenue: 1000, profit: 500 });
});
