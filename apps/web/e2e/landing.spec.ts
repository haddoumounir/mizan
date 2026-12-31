import { expect, test } from "@playwright/test";
import { change, overview } from "../components/landing/shop";

test("the numbers of the home page add up", () => {
  const parts = Object.values(change.parts).reduce((sum, part) => sum + part, 0);
  // Each number is rounded, so the sum can be a few off.
  expect(Math.abs(parts - (change.current.profit - change.previous.profit))).toBeLessThan(5);
  for (const time of ["current", "previous"] as const) {
    const { profit } = overview[time] ?? { profit: 0 };
    const months = overview.overTime.reduce((sum, month) => sum + month[time].profit, 0);
    const countries = overview.countries.reduce((sum, country) => sum + country[time], 0);
    expect(Math.abs(months - profit)).toBeLessThan(5);
    expect(Math.abs(countries - profit)).toBeLessThan(5);
  }
});

test("a visitor tries a price and a decision on the home page", async ({ page }) => {
  await page.goto("/");
  const causes = page.locator("#causes");
  await expect(causes.getByText("Profit grows unless units fall by more than 6.5%.")).toBeVisible();
  const price = causes.getByRole("slider", { name: "Move the price" });
  await price.press("Home");
  await expect(causes.getByText(/^Units must grow by more than/)).toBeVisible();

  const decisions = page.locator("#decisions");
  await decisions.getByLabel("Title").fill("Close the shop in Lyon");
  await decisions.getByRole("button", { name: "Send for approval" }).click();
  await expect(decisions.getByRole("heading", { name: "Close the shop in Lyon" })).toBeVisible();
  await decisions.getByRole("button", { name: "Reject" }).click();
  await expect(decisions.getByText("Say why you reject it")).toBeVisible();
  await decisions.getByLabel("Comment (needed to reject)").fill("It still earns money.");
  await decisions.getByRole("button", { name: "Reject" }).click();
  await expect(decisions.getByText("It still earns money.")).toBeVisible();
  await decisions.getByRole("button", { name: "Change it" }).click();
  await decisions.getByRole("button", { name: "Send for approval" }).click();
  await decisions.getByRole("button", { name: "Approve" }).click();
  await expect(decisions.getByText("approved it")).toBeVisible();
});

test("the example decision types itself, and can be used at any moment", async ({ page }) => {
  await page.goto("/");
  const decisions = page.locator("#decisions");
  const typing = decisions.locator("[data-typed]");
  const title = decisions.getByLabel("Title");
  await expect(typing).toHaveCount(3);
  await title.scrollIntoViewIfNeeded();
  await expect(typing).toHaveCount(3);
  await expect(title).toHaveValue("Raise prices by 3%");
  await expect(typing).toHaveCount(0, { timeout: 15_000 });

  await decisions.getByRole("button", { name: "Send for approval" }).click();
  await decisions.getByRole("button", { name: "Approve" }).click();
  await decisions.getByRole("button", { name: "Start again" }).click();
  await expect(typing).toHaveCount(3);
  await title.focus();
  await expect(typing).toHaveCount(0);
});

test("nothing types itself for a visitor who wants less motion", async ({ page }) => {
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(error.message));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const decisions = page.locator("#decisions");
  await decisions.getByLabel("Title").scrollIntoViewIfNeeded();
  await expect(decisions.locator("[data-typed]")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Play the tour" })).toBeVisible();
  expect(problems).toEqual([]);
});

test("the window on the first screen plays, until a visitor uses it", async ({ page }) => {
  await page.goto("/");
  const app = page.getByRole("region", { name: "Mizan, with an example shop" });
  await expect(
    app.getByText("You earned €429.1K, €86.3K more than the year before."),
  ).toBeVisible();
  await expect(app.getByRole("heading", { name: "Profit change" })).toBeVisible({ timeout: 8000 });

  await app.getByRole("button", { name: "Decisions" }).click();
  await app.getByRole("button", { name: "Send for approval" }).click();
  // Longer than the window stays on this step when it plays.
  await page.waitForTimeout(2500);
  await app.getByRole("button", { name: "Approve" }).click();
  await expect(app.getByText("approved it")).toBeVisible();
});
