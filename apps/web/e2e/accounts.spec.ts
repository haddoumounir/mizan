import { createHmac } from "node:crypto";
import { expect, test } from "@playwright/test";
import { createAccount, password, readEmail } from "./people";

/** What an authenticator app shows for this key. */
function authenticatorCode(key: string) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const bits = [...key].map((c) => alphabet.indexOf(c).toString(2).padStart(5, "0")).join("");
  const secret = Buffer.from((bits.match(/.{8}/g) ?? []).map((byte) => Number.parseInt(byte, 2)));
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000)));
  const hash = createHmac("sha1", secret).update(counter).digest();
  const offset = (hash.at(-1) ?? 0) & 15;
  return String((hash.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}

test("a team gets started, and its owner turns on two-factor", async ({ page, browser }) => {
  const id = crypto.randomUUID().slice(0, 8);
  const owner = `owner-${id}@example.com`;
  const guest = `guest-${id}@example.com`;

  await page.goto("/sign-up");
  await createAccount(page, "Olivia Owner", owner);
  await page.getByLabel("Company name").fill("Acme Shops");
  await page.getByRole("button", { name: "Create company" }).click();
  await expect(page.getByRole("heading", { name: "Acme Shops" })).toBeVisible();
  await expect(page.getByText("You are signed in as Owner.")).toBeVisible();

  await page.getByRole("link", { name: "Team" }).click();
  await page.getByLabel("Email").fill(guest);
  await page.getByLabel("Role", { exact: true }).click();
  await page.getByRole("option", { name: "Analyst" }).click();
  await page.getByRole("button", { name: "Send invitation" }).click();
  await expect(page.getByText("Invited", { exact: true })).toBeVisible();

  const link = /\S+\/invite\/\S+/.exec(await readEmail(guest, "Join Acme Shops on Mizan"))?.[0];
  const guestPage = await (await browser.newContext()).newPage();
  await guestPage.goto(link ?? "");
  await guestPage.getByRole("link", { name: "Sign up" }).click();
  await createAccount(guestPage, "Gus Guest", guest);
  await guestPage.getByRole("button", { name: "Accept invitation" }).click();
  await expect(guestPage.getByText("You are signed in as Analyst.")).toBeVisible();
  await guestPage.getByRole("link", { name: "Team" }).click();
  await expect(guestPage.getByText("Olivia Owner")).toBeVisible();
  await expect(guestPage.getByRole("button", { name: "Send invitation" })).toHaveCount(0);

  await page.getByRole("button", { name: "Olivia Owner" }).click();
  await page.getByRole("menuitem", { name: "Your account" }).click();
  await page.getByLabel("Your password").fill(password);
  await page.getByRole("button", { name: "Set up two-factor" }).click();
  const key = await page.getByLabel("Or type this key", { exact: true }).inputValue();
  await page.getByLabel("Code from the app").fill(authenticatorCode(key));
  await page.getByRole("button", { name: "Turn on" }).click();
  await expect(page.getByText("Save these codes somewhere safe.")).toBeVisible();

  await page.getByRole("button", { name: "Olivia Owner" }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await page.getByLabel("Email").fill(owner);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.getByLabel("Code").fill(authenticatorCode(key));
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { name: "Acme Shops" })).toBeVisible();
});

test("what was typed before the page was ready is kept", async ({ page }) => {
  // As on a slow phone: the form is there, its scripts are not.
  let scriptsArrive = () => {};
  const arrived = new Promise<void>((resolve) => {
    scriptsArrive = resolve;
  });
  await page.route("**/*.js", async (route) => {
    await arrived;
    await route.continue();
  });
  await page.goto("/sign-in", { waitUntil: "commit" });
  await page.getByLabel("Email").fill("early@example.com");
  await page.getByLabel("Password", { exact: true }).fill(password);
  scriptsArrive();
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Show password" }).click();
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByText("Invalid email or password")).toBeVisible();
  await expect(page.getByLabel("Email")).toHaveValue("early@example.com");
  await expect(page.getByLabel("Password", { exact: true })).toHaveValue(password);
});
