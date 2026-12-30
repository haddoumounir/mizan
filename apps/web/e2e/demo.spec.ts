import { expect, test } from "@playwright/test";

test("a visitor tries the demo without an account, then signs up", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Try the demo" }).click();
  // Saves two years of sales, which a busy CI machine can need more than the usual 5 seconds for.
  await expect(page.getByRole("heading", { name: "Demo Shop" })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText("This is a demo with made-up sales.")).toBeVisible();
  await expect(page.getByText("1 of 4 steps done.")).toBeVisible();

  await page.getByRole("link", { name: "Data" }).click();
  await expect(page.getByText("Demo data")).toBeVisible();
  await expect(page.getByRole("button", { name: "Delete all sales" })).toHaveCount(0);

  await page.goto("/");
  await page.getByRole("link", { name: "Open Mizan" }).click();
  await expect(page.getByRole("heading", { name: "Demo Shop" })).toBeVisible();
  await page.getByRole("link", { name: "Create an account" }).click();
  await expect(page.getByRole("button", { name: "Create account" })).toBeVisible();
});
