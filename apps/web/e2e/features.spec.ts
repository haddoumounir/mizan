import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

test("a visitor explores, forecasts, sets a limit and closes a store, then reads it in French", async ({
  page,
}) => {
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(error.message));

  await page.goto("/");
  await page.getByRole("banner").getByRole("button", { name: "Try Mizan" }).click();
  // Saves two years of sales, which a busy CI machine can need more than the usual 5 seconds for.
  await expect(page.getByRole("heading", { name: "Demo Shop" })).toBeVisible({ timeout: 15_000 });

  // A limit that nobody reaches warns at once.
  await page.getByRole("button", { name: "Set a limit" }).click();
  await page.getByLabel("Lowest margin, in %").fill("95");
  await page.getByRole("button", { name: "Save limit" }).click();
  await expect(page.getByText(/below the limit/)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByText("The margin of the last 30 days is below your limit")).toBeVisible();

  await page.getByRole("link", { name: "Explore" }).click();
  await page.getByLabel("Number").click();
  await page.getByRole("option", { name: "Margin", exact: true }).click();
  await page.getByLabel("Split by").click();
  await page.getByRole("option", { name: "Country" }).click();
  const margins = page.getByRole("table", { name: "Margin by country" });
  await expect(margins.getByRole("row", { name: /^France/ })).toBeVisible();
  // The calendar opens on the chosen day, and has no days without sales.
  const firstDay = page.getByRole("button", { name: /^First day/ });
  const before = await firstDay.innerText();
  await firstDay.click();
  await page.getByRole("button", { name: "Go to the Next Month" }).click();
  await page.getByRole("gridcell").getByRole("button", { name: /15th/ }).click();
  await expect(page.getByRole("grid")).toBeHidden();
  await expect(firstDay).toContainText(" 15, ");
  expect(await firstDay.innerText()).not.toBe(before);
  await expect(page).toHaveURL(/from=\d{4}-\d{2}-15/);
  const saved = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download" }).click();
  expect(await readFile(await (await saved).path(), "utf8")).toContain("Country,Margin");

  await page.getByRole("link", { name: "Ask" }).click();
  await expect(page.getByRole("heading", { name: "Ask", exact: true })).toBeVisible();

  await page.getByRole("link", { name: "Forecast" }).click();
  await expect(page.getByRole("heading", { name: "How far to trust it" })).toBeVisible();
  const weeks = page.getByRole("table", { name: "Forecast by week" });
  await expect(weeks.locator("tbody tr")).toHaveCount(13);

  // Closing a store, from the question to slides for the meeting.
  await page.getByRole("link", { name: "Scenarios" }).click();
  // The forecast has a store menu too.
  await expect(page.getByRole("heading", { name: "Scenarios", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "All stores" }).click();
  await page.getByRole("menuitemradio").nth(1).click();
  await page.getByRole("button", { name: "Close the store" }).click();
  await expect(page.getByText("Closing saves nothing until you enter")).toBeVisible();
  await page.getByLabel("What it costs to run in this period, in €").fill("30000");
  await expect(page.getByText(/^Closing pays off/)).toBeVisible();
  await page.getByRole("button", { name: "Save scenario" }).click();
  await expect(page.getByRole("status").getByText("Scenario saved")).toBeVisible();
  await page.getByRole("button", { name: "Write decision" }).first().click();
  const slides = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download slides" }).click();
  // PowerPoint files are zip files.
  const file = await readFile(await (await slides).path());
  expect(file.subarray(0, 2).toString()).toBe("PK");

  await page.getByRole("button", { name: /Demo visitor/ }).click();
  await page.getByRole("menuitem", { name: "Français" }).click();
  await expect(page.getByRole("link", { name: "Télécharger les diapositives" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  await page.getByRole("link", { name: "Vue d’ensemble" }).click();
  await expect(page.getByText(/votre limite est 95\s%/)).toBeVisible();
  expect(problems).toEqual([]);
});

test("a price worth testing becomes a decision, and its result is followed", async ({ page }) => {
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(error.message));
  await page.goto("/");
  await page.getByRole("banner").getByRole("button", { name: "Try Mizan" }).click();
  await expect(page.getByRole("heading", { name: "Demo Shop" })).toBeVisible({ timeout: 15_000 });

  await page.getByRole("link", { name: "Scenarios" }).click();
  const ideas = page.getByRole("table", { name: "Which price to test first?" });
  await expect(ideas.locator("tbody tr")).toHaveCount(8);
  const product = await ideas.locator("tbody tr").first().getByRole("cell").first().innerText();
  await ideas.getByRole("link", { name: `Test the price of ${product}`, exact: true }).click();
  await expect(page).toHaveURL(/product=/);
  // The simulator is above the list, so the page has to go back up to it.
  await expect(page.getByRole("heading", { name: "Scenarios", exact: true })).toBeInViewport();
  await expect(page.getByRole("button", { name: `Product: ${product}` })).toBeVisible();
  await expect(ideas).toBeHidden();

  await page.getByRole("button", { name: "Save scenario" }).click();
  await page.getByRole("button", { name: "Write decision" }).first().click();
  await page.getByLabel("Title").fill(`Raise the price of ${product}`);
  await page.getByLabel("Recommendation").fill("Raise it by 3%.");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page.getByRole("button", { name: "Send for approval" }).click();
  await expect(page.getByText("Did it work?")).toBeHidden();
  await page.getByRole("button", { name: "Approve" }).click();

  await expect(page.getByText("Did it work?")).toBeVisible();
  await page.getByRole("button", { name: /^First day of the change/ }).click();
  await page.getByRole("button", { name: "Go to the Previous Month" }).click();
  await page.getByRole("gridcell").getByRole("button", { name: /15th/ }).click();
  const outcome = page.getByRole("table", { name: "What was expected, and what happened" });
  await expect(outcome.getByRole("row", { name: /^Gross profit/ })).toBeVisible();
  await expect(page.getByText(/compared with no change\. You expected/)).toBeVisible();
  await expect(page.getByText("entered the day it started")).toBeVisible();

  // The next one waits for an answer, and the overview says so.
  await page.getByRole("link", { name: "Scenarios" }).click();
  await page.getByRole("button", { name: "Write decision" }).first().click();
  await page.getByLabel("Title").fill("A second rise");
  await page.getByLabel("Recommendation").fill("Raise it again.");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page.getByRole("button", { name: "Send for approval" }).click();
  await page.getByRole("link", { name: "Overview" }).click();
  await expect(page.getByText("A decision is waiting for your answer")).toBeVisible();
  await page.getByRole("link", { name: "Open the decision" }).click();
  await expect(page.getByRole("button", { name: "Approve" })).toBeVisible();
  expect(problems).toEqual([]);
});

test("the site speaks the language of the browser", async ({ browser }) => {
  const context = await browser.newContext({ locale: "fr-FR" });
  const page = await context.newPage();
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/bénéfice a changé/);
  await page.getByRole("banner").getByRole("button", { name: "English" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/profit changed/);
  await context.close();
});
