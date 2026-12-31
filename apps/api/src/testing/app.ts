import type { AddressInfo } from "node:net";
import { Test } from "@nestjs/testing";
import type { LanguageModel } from "ai";
import { betterAuth } from "better-auth";
import { testUtils } from "better-auth/plugins";
import { AppModule } from "../app.module.js";
import { authOptions } from "../auth.js";
import { Database } from "../database.js";
import { AUTH } from "../database.module.js";
import { DRAFT_MODEL } from "../decisions.js";
import type { Email } from "../email.js";
import { env } from "../env.js";
import { FORECASTER, type Forecaster } from "../forecasts.js";

// biome-ignore lint/suspicious/noExplicitAny: tests check the fields they read.
type Reply = { status: number; headers: Headers; body: any };

/** Starts the real API, except that emails are kept here and one local login server is trusted. */
export async function startApp({
  loginServer,
  limitAttempts = false,
  draftModel,
  forecaster,
}: {
  loginServer?: string;
  limitAttempts?: boolean;
  /** Stands in for the AI. Tests never ask a real one. */
  draftModel?: LanguageModel;
  forecaster?: Forecaster;
} = {}) {
  const emails: Email[] = [];
  const database = new Database(env.DATABASE_URL);
  const options = authOptions({
    database,
    sendEmail: async (email) => void emails.push(email),
    webUrl: env.WEB_URL,
    adminUrl: env.ADMIN_URL,
    secret: env.BETTER_AUTH_SECRET,
  });
  const auth = betterAuth({
    ...options,
    // Wait for emails, so that tests can read them right after the request. The origin check is
    // normally off in tests.
    advanced: { ...options.advanced, backgroundTasks: undefined, disableOriginCheck: false },
    rateLimit: { ...options.rateLimit, enabled: limitAttempts },
    trustedOrigins: loginServer ? [loginServer] : options.trustedOrigins,
    plugins: [...options.plugins, testUtils()],
  });
  const module = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(Database)
    .useValue(database)
    .overrideProvider(AUTH)
    .useValue(auth)
    .overrideProvider(DRAFT_MODEL)
    .useValue(draftModel)
    .overrideProvider(FORECASTER)
    .useValue(forecaster)
    .compile();
  const app = module.createNestApplication({ logger: false, bodyParser: false });
  await app.listen(0, "127.0.0.1");
  const url = `http://127.0.0.1:${(app.getHttpServer().address() as AddressInfo).port}`;
  const { test } = await auth.$context;
  const lastEmail = (to: string) => emails.filter((email) => email.to === to).at(-1);

  /** Keeps cookies between requests, like a browser. */
  function browser(cookies = new Map<string, string>()) {
    async function send(method: string, path: string, body?: unknown): Promise<Reply> {
      const response = await fetch(path.startsWith("http") ? path : `${url}/api${path}`, {
        method,
        redirect: "manual",
        headers: {
          origin: env.WEB_URL,
          cookie: [...cookies].map(([name, value]) => `${name}=${value}`).join("; "),
          ...(body ? { "content-type": "application/json" } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
      });
      for (const cookie of response.headers.getSetCookie()) {
        const [, name = "", value = ""] = /^([^=]+)=([^;]*)/.exec(cookie) ?? [];
        if (value) cookies.set(name, value);
        else cookies.delete(name);
      }
      const text = await response.text();
      const isJson = response.headers.get("content-type")?.includes("json");
      return {
        status: response.status,
        headers: response.headers,
        body: isJson && text ? JSON.parse(text) : text,
      };
    }
    return {
      get: (path: string) => send("GET", path),
      post: (path: string, body: unknown = {}) => send("POST", path, body),
      delete: (path: string) => send("DELETE", path),
    };
  }

  let count = 0;
  return {
    url,
    auth,
    db: database.db,
    browser,
    close: () => app.close(),
    lastEmail,
    codeFor: (to: string) => /\b\d{6}\b/.exec(lastEmail(to)?.text ?? "")?.[0],
    /** Someone with a confirmed email who is signed in. */
    async signedIn(fields: Record<string, unknown> = {}) {
      count += 1;
      const user = await test.saveUser(
        test.createUser({ email: `person${count}-${crypto.randomUUID()}@example.com`, ...fields }),
      );
      const cookies = await test.getCookies({ userId: user.id });
      return { user, ...browser(new Map(cookies.map(({ name, value }) => [name, value]))) };
    },
  };
}

export type App = Awaited<ReturnType<typeof startApp>>;

export async function createCompany(owner: Awaited<ReturnType<App["signedIn"]>>, name: string) {
  const slug = `${name.toLowerCase()}-${Date.now()}`;
  const { body } = await owner.post("/auth/organization/create", { name, slug });
  return { id: body.id as string, slug };
}
