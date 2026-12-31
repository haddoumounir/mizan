import { type DecisionText, inventedNumbers, outcomeText } from "@workspace/contracts";
import { generateText, Output } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { z } from "zod";
import { openRouterModel } from "./draft.js";
import { member, organization } from "./schema.js";
import { type App, createCompany, startApp } from "./testing/app.js";

type Person = Awaited<ReturnType<App["signedIn"]>>;

/** What the pretend AI answers, one after the other, and what it was asked. */
let answers: DecisionText[] = [];
const model = new MockLanguageModelV4({
  doGenerate: async () => {
    const answer = answers.shift();
    if (!answer) throw new Error("The AI is down");
    return {
      content: [{ type: "text", text: JSON.stringify(answer) }],
      finishReason: { unified: "stop", raw: undefined },
      usage: {
        inputTokens: { total: 1, noCache: 1, cacheRead: undefined, cacheWrite: undefined },
        outputTokens: { total: 1, text: 1, reasoning: undefined },
      },
      warnings: [],
    };
  },
});

let app: App;
beforeAll(async () => {
  app = await startApp({ draftModel: model });
});
afterAll(() => app.close());
beforeEach(() => {
  answers = [];
  model.doGenerateCalls.length = 0;
});

const format = { date: "YYYY-MM-DD", decimal: "." };
const changes = { price: 3, cost: 0, discount: 0, sensitivity: 1 };
const text = { title: "Raise prices", recommendation: "Do it.", assumptions: "Few leave." };

/** 100 units at 10 each, bought for 4.50, with a full price of 12.50. */
async function company() {
  const owner = await app.signedIn({ name: "Olga Owner" });
  const { id } = await createCompany(owner, "Decide");
  const { body } = await owner.post("/imports", { fileName: "sales.csv", format });
  const row = { date: "2026-01-31", sku: "P1", store: "S1", quantity: "100", price: "10" };
  await owner.post(`/imports/${body.id}/rows`, {
    firstRow: 2,
    rows: [{ ...row, order: "1", cost: "4.5", listPrice: "12.5" }],
  });
  await owner.post(`/imports/${body.id}/publish`);
  return { owner, id };
}

async function join(organizationId: string, role: string) {
  const person = await app.signedIn({ name: `The ${role}` });
  await app.db.insert(member).values({
    id: crypto.randomUUID(),
    organizationId,
    userId: person.user.id,
    role,
    createdAt: new Date(),
  });
  await person.post("/auth/organization/set-active", { organizationId });
  return person;
}

const save = (person: Person, more = {}) =>
  person.post("/scenarios", { name: "Prices +3%", query: {}, changes, ...more });

async function startDecision(person: Person) {
  const scenario = await save(person);
  const { body } = await person.post("/decisions", { scenarioId: scenario.body.id });
  return { url: `/decisions/${body.id}`, scenarioId: scenario.body.id as string };
}

test("a scenario is worked out by the API, and later sales do not change it", async () => {
  const { owner } = await company();
  const { status, body } = await save(owner);
  expect(status).toBe(201);
  expect(body.baseline.current).toEqual({ revenue: 1000, profit: 550, units: 100 });
  expect(body.baseline.discount).toBeCloseTo(0.2, 10);
  expect(body.result.breakEven).toBeCloseTo(-0.03 / 0.58, 10);

  await owner.delete("/sales");
  expect((await owner.get("/scenarios")).body).toEqual([body]);

  expect((await save(owner)).body.message).toBe("There are no sales here to change");
  const nothing = { ...changes, price: 0 };
  expect((await save(owner, { changes: nothing })).status).toBe(400);
  expect((await save(owner, { changes: { ...changes, price: 500 } })).status).toBe(400);
});

const oneDay = 86_400_000;
const isoDay = (time: number) => new Date(time).toISOString().slice(0, 10);

/** One order a day, and an approved decision to raise prices by 3%. */
async function approved(orders: { date: string; quantity: number; price: number }[]) {
  const owner = await app.signedIn();
  await createCompany(owner, "Measured");
  const { body: file } = await owner.post("/imports", { fileName: "sales.csv", format });
  const rows = orders.map(({ date, quantity, price }) => ({
    order: date,
    date,
    sku: "P1",
    store: "S1",
    quantity: String(quantity),
    price: String(price),
    cost: "5",
  }));
  expect((await owner.post(`/imports/${file.id}/rows`, { firstRow: 2, rows })).status).toBe(204);
  await owner.post(`/imports/${file.id}/publish`);
  const { url } = await startDecision(owner);
  await owner.post(`${url}/text`, { ...text, version: 1 });
  await owner.post(`${url}/proposal`, { version: 2 });
  await owner.post(`${url}/answer`, { version: 3, approved: true, comment: "" });
  return { owner, url };
}

test("an approved change is compared with the same season, not with the weeks before it", async () => {
  // Sales double in autumn every year, and this year there are 20% more of them.
  const start = Date.parse("2026-10-01");
  const soldOn = (daysBefore: number) => {
    if (daysBefore <= 0) return 24;
    if (daysBefore <= 200) return 12;
    return daysBefore > 273 && daysBefore <= 364 ? 20 : 10;
  };
  const orders = Array.from({ length: 640 }, (_, index) => {
    const time = Date.parse("2026-12-30") - index * oneDay;
    const price = time >= start ? 10.3 : 10;
    return { date: isoDay(time), quantity: soldOn((start - time) / oneDay), price };
  });
  const { owner, url } = await approved(orders);
  expect((await owner.get(url)).body).toMatchObject({ startedOn: null, outcome: null });

  expect((await owner.post(`${url}/start`, { version: 3, startedOn: "2026-10-01" })).status).toBe(
    409,
  );
  const begun = await owner.post(`${url}/start`, { version: 4, startedOn: "2026-10-01" });
  expect(begun.status).toBe(204);
  const { body } = await owner.get(url);
  expect(body).toMatchObject({ ...text, status: "approved", startedOn: "2026-10-01" });
  expect(body.history.at(-1)).toMatchObject({ action: "started", comment: "2026-10-01" });

  const { outcome } = body;
  expect(outcome).toMatchObject({ to: "2026-12-30", days: 91, bySeason: true });
  // 24 a day, although only 12 a day were sold in the weeks before.
  expect(outcome.without.units).toBeCloseTo(24 * 91, 6);
  expect(outcome.without.profit).toBeCloseTo(24 * 91 * 5, 6);
  expect(outcome.expected.units).toBeCloseTo((24 * 91) / 1.03, 6);
  expect(outcome.actual.profit).toBeCloseTo(24 * 91 * 5.3, 6);
  expect(outcomeText(outcome)).toEqual({
    title: "It did at least as well as expected",
    text: "Gross profit: +€655 compared with no change. You expected +€318.",
  });
});

test("without a year of sales, the weeks before the change are the comparison", async () => {
  const orders = Array.from({ length: 40 }, (_, index) => ({
    date: isoDay(Date.parse("2026-12-30") - index * oneDay),
    quantity: index < 10 ? 8 : 10,
    price: 10,
  }));
  const { owner, url } = await approved(orders);
  await owner.post(`${url}/start`, { version: 4, startedOn: "2026-12-21" });
  const { outcome } = (await owner.get(url)).body;
  expect(outcome).toMatchObject({ days: 10, bySeason: false });
  expect(outcome.without.units).toBeCloseTo(100, 6);
  expect(outcome.actual).toEqual({ units: 80, revenue: 800, profit: 400 });
  expect(outcomeText(outcome).title).toBe("Too early to say");

  // Before the first sale, or after the last one, there is nothing to compare.
  for (const [version, startedOn] of [
    [5, "2026-11-01"],
    [6, "2027-02-01"],
  ]) {
    expect((await owner.post(`${url}/start`, { version, startedOn })).status).toBe(204);
    expect((await owner.get(url)).body).toMatchObject({ startedOn, outcome: null });
  }
});

test("only an approved decision can start, by someone who may write", async () => {
  const { owner, id } = await company();
  const { url } = await startDecision(owner);
  const start = { version: 1, startedOn: "2026-01-31" };
  expect((await owner.post(`${url}/start`, start)).status).toBe(409);
  expect((await owner.post(`${url}/start`, { ...start, startedOn: "soon" })).status).toBe(400);
  expect((await (await join(id, "member")).post(`${url}/start`, start)).status).toBe(403);
  const stranger = await app.signedIn();
  await createCompany(stranger, "Other");
  expect((await stranger.post(`${url}/start`, start)).status).toBe(404);
});

test("a decision goes from draft to approved, and the history says who did what", async () => {
  const { owner, id } = await company();
  const analyst = await join(id, "analyst");
  const { url, scenarioId } = await startDecision(analyst);

  expect((await analyst.post(`${url}/proposal`, { version: 1 })).body.message).toBe(
    "Write and save a recommendation first",
  );
  expect((await analyst.post(`${url}/text`, { ...text, version: 1 })).status).toBe(204);
  expect((await analyst.post(`${url}/proposal`, { version: 2 })).status).toBe(204);

  // Only an owner or admin answers, and a proposed text can no longer change.
  const yes = { version: 3, approved: true, comment: "Start in March" };
  expect((await analyst.post(`${url}/answer`, yes)).status).toBe(403);
  expect((await analyst.post(`${url}/text`, { ...text, version: 3 })).status).toBe(409);
  expect((await owner.post(`${url}/answer`, yes)).status).toBe(204);
  expect((await owner.post(`${url}/text`, { ...text, version: 4 })).status).toBe(409);

  const { body } = await owner.get(url);
  expect(body).toMatchObject({ ...text, status: "approved", version: 4 });
  expect(
    body.history.map((entry: Record<string, string>) => [
      entry.userName,
      entry.action,
      entry.comment,
    ]),
  ).toEqual([
    ["The analyst", "created", null],
    ["The analyst", "edited", null],
    ["The analyst", "proposed", null],
    ["Olga Owner", "approved", "Start in March"],
  ]);
  expect(body.history[1].content).toEqual(text);
  expect((await owner.get("/decisions")).body).toMatchObject([
    { title: text.title, status: "approved" },
  ]);
  expect((await owner.delete(`/scenarios/${scenarioId}`)).status).toBe(409);
});

test("a rejection needs a reason, and sends the decision back to be changed", async () => {
  const { owner } = await company();
  const { url } = await startDecision(owner);
  await owner.post(`${url}/text`, { ...text, version: 1 });
  await owner.post(`${url}/proposal`, { version: 2 });
  const no = { version: 3, approved: false, comment: " " };
  expect((await owner.post(`${url}/answer`, no)).body.message).toBe("Say why you reject it");
  expect((await owner.post(`${url}/answer`, { ...no, comment: "Too soon" })).status).toBe(204);
  expect((await owner.post(`${url}/text`, { ...text, version: 4 })).status).toBe(204);
  expect((await owner.get(url)).body.status).toBe("draft");
});

test("nobody overwrites or approves a text they have not seen", async () => {
  const { owner } = await company();
  const { url } = await startDecision(owner);
  const edits = ["First", "Second"].map((recommendation) =>
    owner.post(`${url}/text`, { ...text, recommendation, version: 1 }),
  );
  const statuses = (await Promise.all(edits)).map(({ status }) => status);
  expect(statuses.sort()).toEqual([204, 409]);
  expect((await owner.get(url)).body.history).toHaveLength(2);
});

test("a viewer reads scenarios and decisions, and changes nothing", async () => {
  const { owner, id } = await company();
  const { url, scenarioId } = await startDecision(owner);
  const viewer = await join(id, "member");
  expect((await viewer.get("/scenarios")).body).toHaveLength(1);
  expect((await viewer.get(url)).status).toBe(200);
  expect((await save(viewer)).status).toBe(403);
  expect((await viewer.post("/decisions", { scenarioId })).status).toBe(403);
  expect((await viewer.post(`${url}/text`, { ...text, version: 1 })).status).toBe(403);
  expect((await viewer.post(`${url}/draft`)).status).toBe(403);
  expect((await viewer.delete(`/scenarios/${scenarioId}`)).status).toBe(403);
});

test("the AI suggests a text from the facts, and saves nothing", async () => {
  const { owner } = await company();
  const { url } = await startDecision(owner);
  const draft = {
    title: "Raise prices by 3%",
    recommendation: "Raise prices by 3%. Profit grows unless units fall by more than 5.2%.",
    assumptions: "Competitors keep their prices.",
  };
  answers = [draft];
  const reply = await owner.post(`${url}/draft`);
  expect(reply.status).toBe(201);
  expect(reply.body).toEqual(draft);
  const asked = JSON.stringify(model.doGenerateCalls[0]?.prompt);
  expect(asked).toContain("Gross profit: €550");
  expect(asked).not.toContain("2026");

  const { body } = await owner.get(url);
  expect(body).toMatchObject({ recommendation: "", canDraft: true });
  expect(body.history.at(-1)).toMatchObject({ action: "drafted", userName: "Olga Owner" });
});

test("a draft with a made-up number is asked for again, then refused", async () => {
  const { owner } = await company();
  const { url } = await startDecision(owner);
  const invented = { ...text, recommendation: "Profit grows by 42%." };
  answers = [invented, text];
  expect((await owner.post(`${url}/draft`)).body).toEqual(text);
  expect(JSON.stringify(model.doGenerateCalls[1]?.prompt)).toContain("not in these facts: 42%");

  answers = [invented, invented];
  const refused = await owner.post(`${url}/draft`);
  expect(refused.status).toBe(502);
  expect(refused.body.message).toContain("thrown away");
});

test("a company can ask for 20 drafts a day, failed ones included", async () => {
  const { owner } = await company();
  const { url } = await startDecision(owner);
  answers = Array.from({ length: 19 }, () => text);
  for (let ask = 0; ask < 19; ask += 1) await owner.post(`${url}/draft`);
  answers = [{ ...text, title: "" }];
  expect((await owner.post(`${url}/draft`)).status).toBe(502);
  answers = [text];
  expect((await owner.post(`${url}/draft`)).status).toBe(409);
});

test("numbers match however they are written, but an amount is not a percentage", () => {
  const facts = "Gross profit 5,200 (−8.1%), units 1,000.5";
  expect(inventedNumbers("5200, 5,200.0 and 8.1 %, or 1000.50.", facts)).toEqual([]);
  expect(inventedNumbers("8.1 more, 5200% and 7", facts)).toEqual(["8.1", "5200%", "7"]);
});

test("deleting a company deletes its decisions and their history", async () => {
  const { owner, id } = await company();
  const { url } = await startDecision(owner);
  await app.db.delete(organization).where(eq(organization.id, id));
  expect((await owner.get(url)).status).not.toBe(200);
});

test("OpenRouter is asked for the exact format, at a provider that does not collect the data", async () => {
  const send = vi.spyOn(globalThis, "fetch").mockImplementation(async () =>
    Response.json({
      id: "1",
      model: "z-ai/glm-5.3:free",
      choices: [
        {
          index: 0,
          finish_reason: "stop",
          message: { role: "assistant", content: '{"title":"Hi"}' },
        },
      ],
      usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 },
    }),
  );
  const { output } = await generateText({
    model: openRouterModel("test-key", "z-ai/glm-5.3:free"),
    prompt: "Hello",
    output: Output.object({ schema: z.object({ title: z.string() }) }),
  });
  const [url, request] = send.mock.calls[0] ?? [];
  send.mockRestore();
  expect(output).toEqual({ title: "Hi" });

  expect(String(url)).toBe("https://openrouter.ai/api/v1/chat/completions");
  expect(JSON.parse(String(request?.body))).toMatchObject({
    model: "z-ai/glm-5.3:free",
    provider: { data_collection: "deny", require_parameters: true },
    response_format: { type: "json_schema", json_schema: { strict: true } },
  });
});
