import { expect, type Page } from "@playwright/test";

const inbox = `http://localhost:${process.env.MIZAN_INBOX_PORT ?? 8025}/api/v1`;
export const password = `Mizan-${crypto.randomUUID()}`;

/** Waits for the newest email with this subject, and returns its text. */
export async function readEmail(to: string, subject: string) {
  let text = "";
  await expect(async () => {
    const query = encodeURIComponent(`to:"${to}" subject:"${subject}"`);
    const { messages } = await (await fetch(`${inbox}/search?query=${query}`)).json();
    const message = await (await fetch(`${inbox}/message/${messages[0].ID}`)).json();
    text = message.Text;
  }).toPass({ timeout: 10_000 });
  return text;
}

/** Signs up, and confirms the email. */
export async function createAccount(page: Page, name: string, email: string) {
  await page.getByLabel("Name").fill(name);
  await page.getByLabel("Work email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  // Sign-up asks an outside service whether the password has leaked, which can take seconds.
  await expect(page.getByLabel("Code")).toBeVisible({ timeout: 15_000 });
  const text = await readEmail(email, "Confirm your email for Mizan");
  await page.getByLabel("Code").fill(/\d{6}/.exec(text)?.[0] ?? "");
  await page.getByRole("button", { name: "Confirm email" }).click();
}
