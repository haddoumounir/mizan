import { eq } from "drizzle-orm";
import { afterAll, beforeAll, expect, test } from "vitest";
import * as schema from "./schema.js";
import { type App, createCompany, startApp } from "./testing/app.js";
import { startLoginServer } from "./testing/login-server.js";

let app: App;
let loginServer: Awaited<ReturnType<typeof startLoginServer>>;
let count = 0;

beforeAll(async () => {
  loginServer = await startLoginServer();
  app = await startApp({ loginServer: loginServer.url });
});
afterAll(async () => {
  await app.close();
  loginServer.close();
});

const registration = (organizationId: string | undefined, domain: string, server: string) => ({
  providerId: organizationId ?? "none",
  issuer: server,
  domain,
  organizationId,
  oidcConfig: {
    clientId: "mizan",
    clientSecret: "secret",
    skipDiscovery: true,
    authorizationEndpoint: `${server}/authorize`,
    tokenEndpoint: `${server}/token`,
    jwksEndpoint: `${server}/keys`,
  },
});

/** A company with its own login server, on a domain it has proven unless told otherwise. */
async function companyWithSso({ verified = true } = {}) {
  count += 1;
  const domain = `company${count}.test`;
  const owner = await app.signedIn();
  const company = await createCompany(owner, `Company${count}`);
  const { body } = await owner.post(
    "/auth/sso/register",
    registration(company.id, domain, loginServer.url),
  );
  if (verified) {
    await app.db
      .update(schema.ssoProvider)
      .set({ domainVerified: true })
      .where(eq(schema.ssoProvider.providerId, body.providerId));
  }
  return { owner, company, domain, providerId: body.providerId as string };
}

/** Signs in through the company's login server as this email. */
async function workSignIn(providerId: string, email: string) {
  Object.assign(loginServer.person, { sub: `id-of-${email}`, email });
  const browser = app.browser();
  const start = await browser.post("/auth/sign-in/sso", {
    providerId,
    callbackURL: "/",
    errorCallbackURL: "/sign-in",
  });
  if (start.status !== 200) return { status: start.status };
  const { headers } = await browser.get(`/auth${loginServer.approve(start.body.url).slice(5)}`);
  const location = new URL(headers.get("location") ?? "", "http://localhost:3100");
  return { browser, error: location.searchParams.get("error") };
}

async function rolesIn(organizationId: string) {
  const rows = await app.db
    .select({ email: schema.user.email, role: schema.member.role })
    .from(schema.member)
    .innerJoin(schema.user, eq(schema.user.id, schema.member.userId))
    .where(eq(schema.member.organizationId, organizationId));
  return Object.fromEntries(rows.map(({ email, role }) => [email, role]));
}

test("work sign-in creates the person and adds them to their company", async () => {
  const { company, domain, providerId } = await companyWithSso();
  const { browser, error } = await workSignIn(providerId, `ana@${domain}`);
  expect(error).toBeNull();
  const session = (await browser?.get("/auth/get-session"))?.body;
  expect(session.user.email).toBe(`ana@${domain}`);
  expect((await rolesIn(company.id))[`ana@${domain}`]).toBe("member");
});

test("work sign-in is refused until the company proves it owns the domain", async () => {
  const { domain, providerId } = await companyWithSso({ verified: false });
  expect((await workSignIn(providerId, `ana@${domain}`)).status).toBe(401);
});

test("a login server cannot sign in people from another domain", async () => {
  const { company, providerId } = await companyWithSso();
  const { user } = await app.signedIn();
  expect((await workSignIn(providerId, user.email)).error).toBe("email_not_allowed");
  expect((await workSignIn(providerId, "nobody@elsewhere.test")).error).toBe("email_not_allowed");
  expect(Object.keys(await rolesIn(company.id))).toHaveLength(1);
});

test("work sign-in does not skip a person's second factor", async () => {
  const { domain, providerId } = await companyWithSso();
  await app.signedIn({ email: `careful@${domain}`, twoFactorEnabled: true });
  expect((await workSignIn(providerId, `careful@${domain}`)).error).toBe("two_factor_required");
});

test("only a company's admins can add a login server, never one on a private network", async () => {
  const { company } = await companyWithSso();
  const stranger = await app.signedIn();
  const register = "/auth/sso/register";
  const server = "https://login.example.com";
  expect((await stranger.post(register, registration(undefined, "x.test", server))).status).toBe(
    400,
  );
  expect((await stranger.post(register, registration(company.id, "x.test", server))).status).toBe(
    400,
  );

  const owner = await app.signedIn();
  const own = await createCompany(owner, "Own");
  const internal = registration(own.id, "x.test", "http://169.254.169.254");
  expect((await owner.post(register, internal)).body.code).toBe("discovery_private_host");
});

/** Talks to the API the way a company's staff directory does. */
function directoryClient(token: string) {
  return async (method: string, path: string, body?: object) => {
    const response = await fetch(`${app.url}/api/auth/scim/v2${path}`, {
      method,
      headers: { authorization: `Bearer ${token}`, "content-type": "application/scim+json" },
      body: body && JSON.stringify(body),
    });
    const text = await response.text();
    return { status: response.status, body: text ? JSON.parse(text) : undefined };
  };
}

const newUser = (email: string) => ({
  schemas: ["urn:ietf:params:scim:schemas:core:2.0:User"],
  userName: email,
  externalId: `id-of-${email}`,
  emails: [{ value: email, primary: true }],
});
const patch = (Operations: object[]) => ({
  schemas: ["urn:ietf:params:scim:api:messages:2.0:PatchOp"],
  Operations,
});

async function companyWithDirectory() {
  const company = await companyWithSso();
  const { status, body } = await company.owner.post("/directory");
  expect(status).toBe(201);
  return { ...company, token: body.token as string, directory: directoryClient(body.token) };
}

test("a directory needs a proven domain", async () => {
  const { owner } = await companyWithSso({ verified: false });
  expect((await owner.post("/directory")).status).toBe(409);
});

test("a directory adds people, sets roles from groups and removes access", async () => {
  const { company, domain, providerId, directory } = await companyWithDirectory();
  const email = `ben@${domain}`;
  const created = await directory("POST", "/Users", newUser(email));
  expect(created.status).toBe(201);
  expect((await rolesIn(company.id))[email]).toBe("member");

  const group = await directory("POST", "/Groups", {
    schemas: ["urn:ietf:params:scim:schemas:core:2.0:Group"],
    displayName: "Mizan Analysts",
    members: [{ value: created.body.id }],
  });
  expect(group.status).toBe(201);
  expect((await rolesIn(company.id))[email]).toBe("analyst");

  // The account the directory made is the one work sign-in opens, in the right company.
  const { browser, error } = await workSignIn(providerId, email);
  expect(error).toBeNull();
  const session = (await browser?.get("/auth/get-session"))?.body;
  expect(session.session.activeOrganizationId).toBe(company.id);

  const off = patch([{ op: "replace", path: "active", value: false }]);
  expect((await directory("PATCH", `/Users/${created.body.id}`, off)).status).toBe(200);
  expect(await rolesIn(company.id)).not.toHaveProperty(email);
  expect((await browser?.get("/auth/get-session"))?.body).toBeNull();
  expect((await workSignIn(providerId, email)).error).toBe("not_in_directory");
});

test("a directory cannot reach accounts outside the company's domain", async () => {
  const { company, domain, directory } = await companyWithDirectory();
  const { user } = await app.signedIn();
  expect((await directory("POST", "/Users", newUser(user.email))).status).toBe(409);
  expect((await directory("POST", "/Users", newUser("nobody@elsewhere.test"))).status).toBe(400);
  const strangers = await app.db
    .select()
    .from(schema.user)
    .where(eq(schema.user.email, "nobody@elsewhere.test"));
  expect(strangers).toHaveLength(0);

  const { body } = await directory("POST", "/Users", newUser(`eva@${domain}`));
  const move = patch([
    { op: "replace", path: "emails", value: [{ value: "thief@elsewhere.test", primary: true }] },
  ]);
  expect((await directory("PATCH", `/Users/${body.id}`, move)).status).toBe(400);
  expect(await rolesIn(company.id)).toHaveProperty(`eva@${domain}`);
});

test("a directory cannot change or remove the company's owner", async () => {
  const { company, domain, directory } = await companyWithDirectory();
  const boss = await app.signedIn({ email: `boss@${domain}` });
  await app.auth.api.addMember({
    body: { userId: boss.user.id, organizationId: company.id, role: "owner" },
  });
  const { status, body } = await directory("POST", "/Users", newUser(boss.user.email));
  expect(status).toBe(201);
  await directory("DELETE", `/Users/${body.id}`);
  expect((await rolesIn(company.id))[boss.user.email]).toBe("owner");
});

test("a replaced token stops working, and disconnecting removes the people it added", async () => {
  const { owner, company, domain, directory } = await companyWithDirectory();
  await directory("POST", "/Users", newUser(`ida@${domain}`));

  const { body } = await owner.post("/directory/token");
  expect((await directory("GET", "/Users")).status).toBe(401);
  const renewed = directoryClient(body.token);
  expect((await renewed("GET", "/Users")).body.totalResults).toBe(1);

  expect((await owner.delete("/directory")).status).toBe(204);
  expect((await renewed("GET", "/Users")).status).toBe(401);
  expect((await owner.get("/directory")).body.connection).toBeNull();
  expect(Object.keys(await rolesIn(company.id))).toEqual([owner.user.email]);
});
