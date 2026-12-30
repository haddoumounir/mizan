import { expect, test } from "@playwright/test";

test("a visitor tries the demo without an account, then signs up", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("banner").getByRole("button", { name: "Try the demo" }).click();
  // Saves two years of sales, which a busy CI machine can need more than the usual 5 seconds for.
  await expect(page.getByRole("heading", { name: "Demo Shop" })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText("This is a demo with made-up sales.")).toBeVisible();
  await expect(page.getByText("1 of 4 steps done.")).toBeVisible();
  // A chart and its table light up together, in both directions.
  const movers = page
    .locator("[data-slot=card]")
    .filter({ has: page.getByRole("heading", { name: "Products that moved profit" }) });
  await movers.getByRole("button", { name: "View as table" }).click();
  const rows = movers.locator("tbody tr");
  await rows.nth(1).hover();
  await expect(rows.nth(1)).toHaveAttribute("data-hovered");
  await expect(movers.getByText("Before")).toBeVisible();
  // Again until it works, because a chart takes no pointer while it is still being drawn.
  await expect(async () => {
    await movers.getByRole("figure").hover({ position: { x: 200, y: 20 } });
    await expect(rows.nth(0)).toHaveAttribute("data-hovered", { timeout: 300 });
  }).toPass({ timeout: 5000 });
  await expect(rows.nth(1)).not.toHaveAttribute("data-hovered");

  await page.getByRole("heading", { name: "Margin and discount" }).scrollIntoViewIfNeeded();
  await expect(page.getByText("This is a demo with made-up sales.")).toBeInViewport();

  await page.getByRole("link", { name: "Data" }).click();
  await expect(page.getByText("Demo data")).toBeVisible();
  await expect(page.getByRole("button", { name: "Delete all sales" })).toHaveCount(0);
  // A new page starts at its top, and going back returns to the same place.
  await expect(page.getByRole("heading", { name: "Data", exact: true })).toBeInViewport();
  await page.goBack();
  await expect(page.getByRole("heading", { name: "Margin and discount" })).toBeInViewport();
  await expect(page.getByRole("heading", { name: "Demo Shop" })).not.toBeInViewport();

  await page.goto("/");
  await page.getByRole("banner").getByRole("link", { name: "Open Mizan" }).click();
  await expect(page.getByRole("heading", { name: "Demo Shop" })).toBeVisible();
  await page.getByRole("link", { name: "Create an account" }).click();
  await expect(page.getByRole("button", { name: "Create account" })).toBeVisible();
});
