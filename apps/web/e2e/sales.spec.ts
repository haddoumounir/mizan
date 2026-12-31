import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { createAccount } from "./people";

const lines = [
  "Order ID;Line;Order date;SKU;Product;Category;Store;Country;Qty;Net price;Unit cost",
  "A1;1;31/01/2026;P1;Théière;Maison;CAS;Maroc;2;1.250,50;1000",
  "A1;2;31/01/2026;P2;Lamp;Home;PAR;France;1;100,00;60",
  "A2;1;31/02/2026;P2;Lamp;Home;PAR;France;1;100,00;60",
];

test("a company imports its sales, sees its profit, and cannot open site admin", async ({
  page,
}) => {
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(message.text());
  });

  await page.goto("/sign-up");
  await createAccount(page, "Sana Sales", `sales-${crypto.randomUUID().slice(0, 8)}@example.com`);
  await page.getByLabel("Company name").fill("Souk Shops");
  await page.getByRole("button", { name: "Create company" }).click();
  await page.getByRole("link", { name: "Import sales" }).click();

  // The example file is one that Mizan reads without help.
  const example = page.waitForEvent("download");
  await page.getByRole("button", { name: "Example file" }).click();
  await page.locator('input[type="file"]').setInputFiles({
    name: (await example).suggestedFilename(),
    mimeType: "text/csv",
    buffer: await readFile(await (await example).path()),
  });
  await expect(page.getByRole("button", { name: "Import 3 rows" })).toBeEnabled();
  await page.reload();

  // In the encoding Excel uses, twice: the second time must change nothing.
  const file = {
    name: "sales.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(lines.join("\r\n"), "latin1"),
  };
  for (const outcome of [/2 rows new, 0 changed, 0 already/, /0 rows new, 0 changed, 2 already/]) {
    await page.locator('input[type="file"]').setInputFiles(file);
    await expect(page.getByLabel("Price paid per unit")).toHaveText("Net price");
    await expect(page.getByLabel("Dates are written as")).toHaveText("DD/MM/YYYY");
    await expect(page.getByText("Row 4: Date is not DD/MM/YYYY: 31/02/2026")).toBeVisible();
    await page.getByRole("button", { name: "Import 2 rows" }).click();
    await expect(page.getByRole("status").getByText(outcome)).toBeVisible();
  }

  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download 1 rejected rows" }).first().click();
  expect((await download).suggestedFilename()).toBe("rejected-rows.csv");

  await page.getByRole("link", { name: "Overview" }).click();
  await expect(page.getByRole("heading", { name: "Best sellers and their margin" })).toBeVisible();
  // The map and its list light up together, also when the file names the country in French.
  const morocco = page
    .getByRole("list", { name: "Gross profit by country" })
    .getByRole("listitem")
    .filter({ hasText: "Maroc" });
  const litOnMap = page.locator("[data-slot=country-map] .choropleth-features > path");
  await expect(litOnMap).toHaveCount(0);
  await morocco.hover();
  await expect(litOnMap).toHaveCount(1);
  const shape = await litOnMap.boundingBox();
  if (!shape) throw new Error("Morocco is not on the map.");
  await page.getByRole("heading", { name: "Profit by country" }).hover();
  await expect(morocco).not.toHaveAttribute("data-hovered");
  await page.mouse.move(shape.x + shape.width / 2, shape.y + shape.height / 2);
  await expect(morocco).toHaveAttribute("data-hovered");
  await morocco.hover();
  await expect(litOnMap).toHaveCount(1);
  await expect(page.getByRole("listitem").filter({ hasText: "Revenue" })).toContainText("€2.6K");

  await page.getByRole("link", { name: "Data" }).click();
  await page.getByRole("button", { name: "Delete all sales" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete all sales" }).click();
  await expect(page.getByText("Nothing has been imported yet.")).toBeVisible();

  await page.getByRole("link", { name: "Overview" }).click();
  await page.getByRole("button", { name: "Add demo data" }).click();
  // Saves two years of sales, which a busy CI machine can need more than the usual 5 seconds for.
  await expect(page.getByRole("heading", { name: "Best sellers and their margin" })).toBeVisible({
    timeout: 15_000,
  });
  await expect(page.getByText("1 of 4 steps done.")).toBeVisible();
  await page.getByRole("button", { name: /Date range/ }).click();
  await page.getByRole("menuitemradio", { name: /Last 30 days/ }).click();
  await expect(page).toHaveURL(/range=30d/);

  // The demo's story: more profit, because costs fell and France stopped its discounts.
  await page.getByRole("link", { name: "Profit change", exact: true }).click();
  const chart = page.getByRole("table", { name: "What changed gross profit" });
  await expect(chart.getByRole("row", { name: /^Unit cost \+/ })).toBeAttached();
  await page.getByRole("button", { name: "Country", exact: true }).click();
  const causes = page.getByRole("table", { name: "Every cause by country" });
  await causes.getByRole("link", { name: "France" }).click();
  await expect(page).toHaveURL(/country=France&by=category|by=category&country=France/);
  await expect(page.getByRole("button", { name: "Country: France" })).toBeVisible();
  await expect(page.getByRole("table", { name: "Every cause by category" })).toBeVisible();

  // From "profit grew" to an approved decision, for the same part of the sales.
  await page.getByRole("link", { name: "Test a change" }).click();
  await expect(page.getByRole("button", { name: "Country: France" })).toBeVisible();
  const breakEven = page.getByText(/^Profit grows unless units fall by more than \d/);
  const before = await breakEven.textContent();
  await page.getByRole("slider", { name: "Price" }).press("ArrowRight");
  await expect(page.getByLabel("Name")).toHaveValue("Price +3.5%: All sales in France");
  expect(await breakEven.textContent()).not.toBe(before);
  await page.getByRole("button", { name: "Save scenario" }).click();
  await expect(page.getByRole("status").getByText("Scenario saved")).toBeVisible();
  await page
    .getByRole("table", { name: "Saved scenarios" })
    .getByRole("row", { name: /Price \+3\.5%: All sales in France/ })
    .getByRole("button", { name: "Write decision" })
    .click();
  await expect(page.getByRole("button", { name: "Send for approval" })).toBeDisabled();
  await page.getByLabel("Recommendation").fill("Raise prices in France, and look again in March.");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page.getByRole("button", { name: "Send for approval" }).click();
  await expect(page.getByText("Step 2 of 3: Waiting for approval")).toBeVisible();
  await expect(page.getByText("1 waiting for approval")).toBeAttached();
  await page.getByRole("button", { name: "Approve" }).click();
  await expect(page.getByText("Sana Sales approved it")).toBeVisible();
  await expect(page.getByLabel("Recommendation")).toBeHidden();
  await expect(page.getByText("Step 3 of 3: Approved")).toBeVisible();
  await expect(page.getByText("1 waiting for approval")).toBeHidden();

  const printed = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download PDF" }).click();
  const pdf = await readFile(await (await printed).path());
  expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");

  // The first decision is made, so the overview no longer explains how to get there.
  await page.getByRole("link", { name: "Overview" }).click();
  await expect(page.getByRole("heading", { name: "Best sellers and their margin" })).toBeVisible();
  await expect(page.getByText("Make your first decision")).toBeHidden();

  // Both apps share their cookies here, because they only differ in port.
  await page.goto(`http://localhost:${process.env.MIZAN_ADMIN_PORT ?? 3200}/accounts`);
  await expect(page.getByText("This account is not a site admin")).toBeVisible();
  expect(problems).toEqual([]);
});
