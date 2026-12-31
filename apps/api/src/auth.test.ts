import { createHash } from "node:crypto";
import { createOTP } from "@better-auth/utils/otp";
import { eq } from "drizzle-orm";
import { afterAll, afterEach, beforeAll, expect, test, vi } from "vitest";
import * as schema from "./schema.js";
import { type App, createCompany, startApp } from "./testing/app.js";

const password = "Correct horse battery 1";
const realFetch = globalThis.fetch;
let app: App;

/** Answers for Have I Been Pwned, so tests need no internet. Other requests go through. */
function leakedPasswords(...leaked: string[]) {
  const hashes = leaked.map((word) => createHash("sha1").update(word).digest("hex").toUpperCase());
  vi.stubGlobal("fetch", async (input: string | URL | Request, init?: RequestInit) => {
    const url = input instanceof Request ? input.url : String(input);
    if (!url.startsWith("https://api.pwnedpasswords.com/range/")) return realFetch(input, init);
    const matches = hashes.filter((hash) => url.endsWith(hash.slice(0, 5)));
    return new Response(matches.map((hash) => `${hash.slice(5)}:3`).join("\n"));
  });
}

beforeAll(async () => {
  app = await startApp();
});
afterAll(() => app.close());
afterEach(() => vi.unstubAllGlobals());

async function signUp(email: string) {
  const browser = app.browser();
  leakedPasswords();
  const { body } = await browser.post("/auth/sign-up/email", { name: "Sam", email, password });
  return { browser, body };
}

test("signing up needs the code sent by email", async () => {
  const email = "new@example.com";
  const { browser } = await signUp(email);
  expect((await browser.post("/auth/sign-in/email", { email, password })).status).toBe(403);
  expect((await browser.get("/auth/get-session")).body).toBeNull();

  const otp = app.codeFor(email);
  expect((await browser.post("/auth/email-otp/verify-email", { email, otp })).status).toBe(200);
  expect((await browser.get("/auth/get-session")).body.user.email).toBe(email);
});

test("rejects a password that has leaked", async () => {
  leakedPasswords("Password123456");
  const { status, body } = await app.browser().post("/auth/sign-up/email", {
    name: "Sam",
    email: "a@example.com",
    password: "Password123456",
  });
  expect(status).toBe(400);
  expect(body.code).toBe("PASSWORD_COMPROMISED");
});

test("a new password must meet every rule shown while typing it", async () => {
  const email = "rules@example.com";
  for (const weak of ["Short1", "No numbers here", "NO LOWERCASE 1", "no uppercase 1"]) {
    const { status } = await app
      .browser()
      .post("/auth/sign-up/email", { name: "Sam", email, password: weak });
    expect(status).toBe(400);
  }
  const { browser } = await signUp(email);
  await browser.post("/auth/email-otp/verify-email", { email, otp: app.codeFor(email) });
  const change = (newPassword: string) =>
    browser.post("/auth/change-password", { currentPassword: password, newPassword });
  expect((await change("no uppercase 1")).status).toBe(400);
  expect((await change("Another horse 2")).status).toBe(200);
});

test("signing up again does not reveal that the account exists", async () => {
  const email = "twice@example.com";
  const first = await signUp(email);
  const second = await signUp(email);
  expect(Object.keys(second.body.user).sort()).toEqual(Object.keys(first.body.user).sort());
  expect(app.lastEmail(email)?.subject).toBe("You already have a Mizan account");
});

test("signs in with an emailed code, but creates no account from it", async () => {
  const { user } = await app.signedIn();
  const browser = app.browser();
  const type = "sign-in";
  await browser.post("/auth/email-otp/send-verification-otp", { email: user.email, type });
  const otp = app.codeFor(user.email);
  expect((await browser.post("/auth/sign-in/email-otp", { email: user.email, otp })).status).toBe(
    200,
  );

  const stranger = "stranger@example.com";
  expect(
    (await browser.post("/auth/email-otp/send-verification-otp", { email: stranger, type })).status,
  ).toBe(200);
  expect(app.lastEmail(stranger)).toBeUndefined();
});

test("two-factor accounts cannot skip the second factor", async () => {
  const email = "careful@example.com";
  const { browser } = await signUp(email);
  await browser.post("/auth/email-otp/verify-email", { email, otp: app.codeFor(email) });
  const { totpURI, backupCodes } = (await browser.post("/auth/two-factor/enable", { password }))
    .body;
  const uri = new URL(totpURI);
  // The address holds the secret in base32, which authenticator apps decode.
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const bits = [...(uri.searchParams.get("secret") ?? "")]
    .map((letter) => alphabet.indexOf(letter).toString(2).padStart(5, "0"))
    .join("");
  const secret = (bits.match(/.{8}/g) ?? [])
    .map((byte) => String.fromCharCode(Number.parseInt(byte, 2)))
    .join("");
  const code = await createOTP(secret).totp();
  expect((await browser.post("/auth/two-factor/verify-totp", { code })).status).toBe(200);

  const other = app.browser();
  const { body } = await other.post("/auth/sign-in/email", { email, password });
  expect(body.twoFactorRedirect).toBe(true);
  expect((await other.get("/auth/get-session")).body).toBeNull();
  await other.post("/auth/two-factor/verify-backup-code", { code: backupCodes[0] });
  expect((await other.get("/auth/get-session")).body.user.email).toBe(email);

  const before = app.lastEmail(email);
  await app.browser().post("/auth/email-otp/send-verification-otp", { email, type: "sign-in" });
  expect(app.lastEmail(email)).toBe(before);
});

test("an invited person joins with the role they were given", async () => {
  const owner = await app.signedIn();
  await createCompany(owner, "Acme");
  const guest = await app.signedIn();
  const invitation = await owner.post("/auth/organization/invite-member", {
    email: guest.user.email,
    role: "analyst",
  });
  const invitationId = invitation.body.id;
  expect(app.lastEmail(guest.user.email)?.text).toContain(`/invite/${invitationId}`);

  const stranger = await app.signedIn();
  const accept = "/auth/organization/accept-invitation";
  expect((await stranger.post(accept, { invitationId })).status).toBe(403);
  expect((await guest.post(accept, { invitationId })).status).toBe(200);
  const member = (await guest.get("/auth/organization/get-active-member")).body;
  expect(member.role).toBe("analyst");
});

test.each([
  ["admin", true, true],
  ["analyst", false, true],
  ["member", false, false],
])("a company %s can invite: %s, and import data: %s", async (role, invites, imports) => {
  const owner = await app.signedIn();
  const company = await createCompany(owner, "Roles");
  const person = await app.signedIn();
  await app.auth.api.addMember({
    body: { userId: person.user.id, organizationId: company.id, role: role as "admin" },
  });
  await person.post("/auth/organization/set-active", { organizationId: company.id });
  const can = async (permissions: object) =>
    (await person.post("/auth/organization/has-permission", { permissions })).body.success;
  expect(await can({ invitation: ["create"] })).toBe(invites);
  expect(await can({ data: ["import"] })).toBe(imports);
  expect(await can({ data: ["read"] })).toBe(true);
  expect((await person.get("/directory")).status).toBe(invites ? 200 : 403);
});

test("a company is closed to people outside it", async () => {
  const company = await createCompany(await app.signedIn(), "Closed");
  const outsider = await app.signedIn();
  const { status } = await outsider.get(
    `/auth/organization/get-full-organization?organizationId=${company.id}`,
  );
  expect(status).toBe(403);
  expect((await outsider.get("/directory")).status).toBe(403);
  expect((await app.browser().get("/directory")).status).toBe(401);
});

test("only the site owner manages accounts, and cannot become someone else", async () => {
  const person = await app.signedIn();
  const siteOwner = await app.signedIn({ role: "admin" });
  const userId = person.user.id;
  expect((await person.get("/auth/admin/list-users")).status).toBe(403);
  expect((await siteOwner.get("/auth/admin/list-users")).body.users.length).toBeGreaterThan(1);
  expect((await siteOwner.post("/auth/admin/impersonate-user", { userId })).status).toBe(403);

  expect((await siteOwner.post("/auth/admin/ban-user", { userId })).status).toBe(200);
  expect((await person.get("/auth/get-session")).body).toBeNull();
  const [banned] = await app.db.select().from(schema.user).where(eq(schema.user.id, userId));
  expect(banned?.banned).toBe(true);
});

test("sign-in attempts are limited per visitor, and the address cannot be made up", async () => {
  const limited = await startApp({ limitAttempts: true });
  const attempt = async (headers: Record<string, string>) => {
    const response = await fetch(`${limited.url}/api/auth/sign-in/email`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: "http://localhost:3100", ...headers },
      body: JSON.stringify({ email: "guess@example.com", password }),
    });
    return response.status;
  };
  try {
    for (const last of [1, 2, 3]) {
      expect(await attempt({ "x-client-ip": `203.0.113.${last}` })).toBe(401);
    }
    expect(await attempt({ "x-client-ip": "203.0.113.4" })).toBe(429);
    const secret = { "x-proxy-secret": "only-used-by-the-automated-tests" };
    expect(await attempt({ "x-client-ip": "203.0.113.5", ...secret })).toBe(401);
  } finally {
    await limited.close();
  }
});

test("opening pages is not counted as an attempt, however many people share an address", async () => {
  const limited = await startApp({ limitAttempts: true });
  try {
    // Better Auth allows 100 requests, and starts again only after ten quiet seconds.
    for (let page = 0; page < 101; page++) {
      const response = await fetch(`${limited.url}/api/auth/get-session`);
      expect(response.status).toBe(200);
    }
  } finally {
    await limited.close();
  }
});
