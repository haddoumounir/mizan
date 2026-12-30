import { guessColumns, guessFormat } from "@workspace/contracts";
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
  expect(before.current).toEqual({ revenue: 3751.5, profit: 751.5, units: 3 });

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
    const { current, previous, profitOverTime } = await overview(owner, range);
    const sum = (key: "current" | "previous") =>
      profitOverTime.reduce(
        (total: number, point: Record<string, number>) => total + (point[key] ?? Number.NaN),
        0,
      );
    expect(profitOverTime).toHaveLength(points);
    expect(sum("current")).toBeCloseTo(current.profit, 2);
    expect(sum("previous")).toBeCloseTo(previous.profit, 2);
  }
  // The story the demo tells: more was sold, for less profit.
  const { current, previous } = await overview(owner);
  expect(current.units).toBeGreaterThan(previous.units);
  expect(current.profit).toBeLessThan(previous.profit);

  expect((await owner.delete("/sales")).status).toBe(204);
  expect(await overview(owner)).toBeNull();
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
  expect((await viewer.post("/imports", { fileName: "a.csv", format })).status).toBe(403);
  expect((await viewer.post("/demo-sales")).status).toBe(403);
  expect((await viewer.delete("/sales")).status).toBe(403);
  expect((await analyst.delete("/sales")).status).toBe(403);
  expect((await app.browser().get("/overview")).status).toBe(401);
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
